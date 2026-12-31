/**
 * ReflectionPanel — Step 5 reading companion
 *
 * Shows group reflections before pin reflections, keeping binder order within each type.
 *
 * Receives:
 * - picker opens a searchable list with temporary selections until onApply or onCancel.
 * - activeBlock anchors the supporting reflections for activePhrase.
 * - concepts: Optional names for the week. busy locks edits and readOnly hides controls.
 * - binder: Step 4 entries and group icons for cards and picker results.
 *
 * Manages:
 * - A temporary mark previews the proposed wording above the pointer during drag start.
 * - ReflectionPicker tracks its own query and selected reflections. Panel query filters cards. editingKey keeps a search match visible during renaming. Native details elements manage expansion. Name concept opens the card and focuses its input. popupRef tracks the floating controls.
 *
 * Sends out:
 * - onInsert and onDrag pass a reflection and wording. onClose and onUnlink act on the inspected phrase.
 * - onRenameConcept sends the name and abbreviated answer for automatic wording.
 *
 * Saves through:
 * - TakeawayFields forwards changes to the weekly draft or temporary practice state.
 *
 * Used by:
 * - Reflection and ReflectionPractice through TakeawayFields.
 */
import { Plus } from 'lucide-react'
import { Input } from '@/app/_components/ui/input'
import { Button } from '@/app/_components/ui/button'
import { showGroups } from './takeaway-editor'
import { Fragment, useLayoutEffect, useRef, useState } from 'react'
import { PinPreview } from '../../../_components/pin-preview'
import { reflectionKey, type LinkedPhrase, type ReflectionReference, type TakeawayDraft } from '../../../_lib/history'
import { getReflectionGroups, type Binder } from '../../_lib/takeaway'
import { Mark } from '../mark'

export type ReflectionInsert = { reflection: ReflectionReference, wording: string }

function getWording(name: string, answer: string) {
  if (name.trim()) return name.trim()
  const words = answer.trim().split(/\s+/)
  return words.slice(0, 5).join(' ') + (words.length > 5 ? '…' : '')
}

export type ReflectionPickerMode =
  | { kind: 'mention' }
  | { kind: 'link', text: string }
  | { kind: 'update', text: string, phrase: LinkedPhrase }

type Groups = ReturnType<typeof getReflectionGroups>

function GroupMarks({ groups }: { groups: Groups }) {
  return <>{groups.map(({uid, name, icon}) =>
    <span key={uid} title={name} className="reflection-symbol"><Mark icon={icon} /></span>)}</>
}

type Choice = ReflectionInsert & { groups: Groups, context: string, answers: string[][], pins: { title: string | null }[] }

type PickerProps = {
  picker: ReflectionPickerMode
  busy: boolean
  onCancel: () => void
  onApply: (reflections: ReflectionReference[]) => void
  onInsert: (item: ReflectionInsert) => void
}

function ReflectionPicker({ picker, busy, choices, onCancel, onApply, onInsert }: PickerProps & { choices: Choice[] }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<ReflectionReference[]>(picker.kind === 'update' ? picker.phrase.reflections : [])
  const search = query.trim().toLowerCase()
  const matches = choices.filter(item =>
    [item.wording, item.context, ...item.answers.map(([, answer]) => answer), ...item.pins.map(pin => pin.title)]
      .some(value => value?.toLowerCase().includes(search)))
  const unavailable = selected.filter(reflection =>
    !choices.some(choice => reflectionKey(choice.reflection) === reflectionKey(reflection)))
  const mention = picker.kind === 'mention'
  const canApply = !busy && (picker.kind === 'update' || selected.length > 0)
  return <aside data-slot="reflection-picker" className="reflection-panel" aria-label="Choose reflections" onKeyDown={event => {
    if (event.key === 'Escape') {
      event.preventDefault()
      onCancel()
    }
  }}>
    <h2>{mention ? 'Mention a reflection' : 'Link reflections'}</h2>
    {!mention && <p className="line-clamp-2 wrap-anywhere">“{picker.text}”</p>}
    <Input data-slot="picker-search" autoFocus type="search" aria-label="Search reflections" placeholder="Search reflections"
      className="bg-surface" value={query} onChange={event => setQuery(event.target.value)}
      onKeyDown={event => {
        if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
        event.preventDefault()
        if (mention && matches.length && !busy) onInsert(matches[0])
      }} />
    <div className="reflection-list flex flex-col gap-2">
      {unavailable.map(reflection => <Button type="button" key={reflectionKey(reflection)}
        variant="secondary" data-slot="reflection-choice" className="reflection-choice" disabled={busy} aria-pressed="true"
        onClick={() => setSelected(selected.filter(item => item !== reflection))}>
        Unavailable {reflection.kind} reflection · Remove
      </Button>)}
      {!matches.length && <p>No matching reflections.</p>}
      {matches.map(item => {
        const key = reflectionKey(item.reflection)
        const checked = selected.some(reflection => reflectionKey(reflection) === key)
        return <Button key={key} type="button" variant="secondary" data-slot="reflection-choice" className="reflection-choice"
          disabled={busy} aria-pressed={mention ? undefined : checked}
          onClick={() => {
            if (mention) onInsert(item)
            else setSelected(checked ? selected.filter(reflection => reflectionKey(reflection) !== key)
              : [...selected, item.reflection])
          }}>
          <span className="block text-xs text-caption"><GroupMarks groups={item.groups} />{item.reflection.kind === 'pin' ? 'Pin' : 'Group'} · {item.context}</span>
          <strong>{checked && '✓ '}{item.wording}</strong>
          {item.answers[0][1] !== item.wording && <span className="block text-sm">{item.answers[0][1]}</span>}
        </Button>
      })}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
      {!mention && <>
        <Button type="button" disabled={!canApply} onClick={() => onApply(selected)}>
          {picker.kind === 'link' ? 'Link selection' : selected.length ? 'Update link' : 'Unlink'}
        </Button>
        <span aria-live="polite">{selected.length} selected</span>
      </>}
    </div>
  </aside>
}

type Concepts = TakeawayDraft['concepts']

export function ReflectionPanel({
  binder, concepts, busy, readOnly, onRenameConcept, activePhrase, activeBlock, onClose, onUnlink, onInsert, onDrag,
  picker, onCancel, onEditLink, onApply
}: {
  picker: ReflectionPickerMode | null
  onCancel: () => void
  onEditLink: () => void
  onApply: PickerProps['onApply']
  activeBlock: HTMLElement | null
  activePhrase?: LinkedPhrase
  onClose: () => void
  onUnlink: () => void
  onInsert: (item: ReflectionInsert) => void
  onDrag: (item: ReflectionInsert | null) => void
  binder: Binder
  concepts: Concepts
  busy: boolean
  readOnly: boolean
  onRenameConcept: (reflection: ReflectionReference, name: string, fallback: string) => void
}) {
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const names = new Map(concepts.map(({ reflection, name }) => [reflectionKey(reflection), name]))

  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  // Shared pins have several binder visits but only one reflection.
  const destinations = binder.flatMap(section => section.collective ? [...section.items, section.collective] : section.items)
  const cards = destinations.filter(item => !item.repeated).map(item => {
    const group = item.kind === 'group'
    const reflection: ReflectionReference = group
      ? { kind: 'group', groupUid: item.uid }
      : { kind: 'pin', pinId: item.pin.id }
    const key = reflectionKey(reflection)
    const pins = group ? item.items.map(entry => entry.pin) : [item.pin]
    const context = group ? item.name : item.category
    const answers = group ? [
      ['What do you notice when looking at these together?', item.draft.observation],
      ['How do these references approach it differently?', item.draft.differences]
    ] : 'observation' in item.draft ? [
      ['What stands out to you?', item.draft.observation],
      ['What factors contribute to that?', item.draft.contributingFactors]
    ] : [
      ['Creative language or decision', item.draft.creative_language],
      ['Why it works or doesn’t', item.draft.why_effective],
      ['How to expand or improve it', item.draft.how_to_expand],
      ['Integrate into my work?', item.draft.integrate ? item.draft.integrate_specifics : 'No']
    ]
    return { key, reflection, groups: getReflectionGroups(binder, [reflection]), name: names.get(key) ?? '', group, context, pins, answers }
  })

  const popupRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const popup = popupRef.current
    if (!popup || !activeBlock) return
    function position() {
      const rect = activeBlock!.getBoundingClientRect()
      const below = window.innerHeight - rect.bottom - 20
      const above = rect.top - 20
      const style = popup!.style
      style.left = Math.max(12, Math.min(rect.left, window.innerWidth - popup!.offsetWidth - 12)) + 'px'
      style.maxHeight = Math.max(140, above, below) + 'px'
      style.top = Math.max(12, below >= above ? rect.bottom + 8 : rect.top - popup!.offsetHeight - 8) + 'px'
    }
    function dismiss(event: PointerEvent) {
      const target = event.target as Node
      if (!popup!.contains(target) && !activeBlock!.contains(target)) onClose()
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
        activeBlock!.focus()
      }
    }
    position()
    window.addEventListener('resize', position)
    document.addEventListener('scroll', position, true)
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('resize', position)
      document.removeEventListener('scroll', position, true)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [activeBlock, onClose, picker])

  if (picker) return <ReflectionPicker picker={picker} busy={busy} onCancel={onCancel}
    onApply={onApply} onInsert={onInsert} choices={cards.map(card => ({
      ...card, wording: getWording(card.name, card.answers[0][1])
    }))} />

  return <>
    {renderPanel()}
    {activePhrase && <div data-slot="supporting-reflections" ref={popupRef} role="dialog" aria-label="Supporting reflections" className="phrase-popup">
      {renderPanel(activePhrase)}
    </div>}
  </>

  function renderPanel(activePhrase?: LinkedPhrase) {
    const reflections = cards.filter(({key, name, context, pins, answers}) =>
      activePhrase ? activePhrase.reflections.some(item => reflectionKey(item) === key) :
      key === editingKey || [name, context, ...answers.map(([, answer]) => answer), ...pins.map(pin => pin.title)]
        .some(value => value?.toLowerCase().includes(search)))

    // Only reorder the sidebar. The picker and supporting reflections keep binder order.
    if (!activePhrase) reflections.sort((a, b) => Number(b.group) - Number(a.group))

    return <aside data-slot="reflection-panel" className="reflection-panel" aria-label={activePhrase ? 'Linked reflections' : 'Your reflections'}>
      <div className="flex items-center justify-between">
        <h2>{activePhrase ? 'Supporting reflections' : 'Your reflections'}</h2>
        <span className="text-caption" aria-live="polite">{reflections.length} {reflections.length === 1 ? 'reflection' : 'reflections'}</span>
      </div>
      {activePhrase ? <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>Close</Button>
        {!readOnly && <Button type="button" variant="secondary" disabled={busy} onClick={onEditLink}>Edit link</Button>}
        {!readOnly && <Button type="button" disabled={busy} onClick={onUnlink}>Unlink</Button>}
      </div> : <Input data-slot="reflection-search" type="search" aria-label="Search reflections" placeholder="Search reflections"
        className="w-full bg-surface" value={query} onChange={event => setQuery(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter') event.preventDefault() }} />}
      <div data-slot="reflection-list" className="reflection-list">
        {!reflections.length && <p>{activePhrase ? 'The linked reflection is unavailable.' : search ? 'No matching reflections. Try another search.' : 'No reflections this week.'}</p>}
        {reflections.map(({key, reflection, groups, name, group, context, pins, answers}) => {
          const item = { reflection, wording: getWording(name, answers[0][1]) }
          const canInsert = !readOnly && !busy && !activePhrase && !!item.wording
          return <div data-slot="reflection-card" key={key} className="reflection-card">
            <details key={activePhrase?.id ?? 'list'} open={activePhrase ? true : undefined}>
              <summary draggable={canInsert}
                onDragStart={event => {
                  if (!canInsert) return event.preventDefault()
                  event.dataTransfer.effectAllowed = 'copy'
                  event.dataTransfer.setData('application/x-reflection', key)
                  const preview = document.createElement('mark')
                  preview.dataset.slot = 'reflection-drag-preview'
                  preview.className = 'linked-phrase reflection-drag-preview'
                  preview.textContent = item.wording
                  preview.setAttribute('aria-hidden', 'true')
                  showGroups(preview, binder, [reflection])
                  document.body.append(preview)
                  // Keep the drop caret clear while the browser captures the phrase.
                  event.dataTransfer.setDragImage(preview, 0, preview.offsetHeight + 18)
                  requestAnimationFrame(() => preview.remove())
                  onDrag(item)
                }}
                onDragEnd={() => onDrag(null)}>
                <span data-slot="reflection-previews" className="reflection-previews">
                  {pins.map(pin => <span key={pin.id}>
                    <PinPreview src={pin.image_url} title={pin.title || pin.type} />
                  </span>)}
                </span>
                <span>
                  <span className="block text-xs text-caption"><GroupMarks groups={groups} />{group ? 'Group' : 'Pin'} · {context}</span>
                  {name && <strong className="mt-1 block">{name}</strong>}
                  <span data-slot="reflection-excerpt" className="reflection-excerpt">{answers[0][1]}</span>
                  {!activePhrase && !readOnly && !name && <Button
                    type="button" variant="secondary" data-slot="name-concept" className="name-concept" disabled={busy}
                    onClick={event => {
                      event.preventDefault()
                      const details = event.currentTarget.closest('details')!
                      details.open = true
                      details.querySelector('input')?.focus()
                    }}>+ Name concept</Button>}
                </span>
              </summary>
              {!activePhrase && !readOnly && <label className="block px-4 pt-4 text-xs text-caption">
                Concept name (optional)
                <Input data-slot="concept-name" className="mt-1 block w-full bg-surface text-field-text" autoComplete="off"
                  value={name} disabled={busy} placeholder="Name this concept"
                  onFocus={() => setEditingKey(key)}
                  onBlur={() => setEditingKey(null)}
                  onChange={event => onRenameConcept(reflection, event.target.value, getWording('', answers[0][1]))}
                  onKeyDown={event => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                      event.preventDefault()
                      event.currentTarget.blur()
                    }
                  }} />
              </label>}
              <dl>
                {answers.map(([question, answer]) => <Fragment key={question}>
                  <dt>{question}</dt>
                  <dd>{answer}</dd>
                </Fragment>)}
              </dl>
            </details>
            {!readOnly && !activePhrase && <Button data-slot="reflection-insert" type="button" variant="secondary" className="insert-reflection"
              disabled={!canInsert} title="Insert into writing" aria-label={'Insert ' + item.wording}
              onClick={() => onInsert(item)}><Plus data-icon="only" aria-hidden="true" /></Button>}
          </div>
        })}
      </div>
    </aside>
  }
}
