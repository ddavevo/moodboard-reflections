/**
 * ReflectionSummary — Completed reflection
 *
 * Receives: The ordered binder and weeklyTakeaway with its writing, concepts and linked phrases.
 * State and refs: byGroup changes the collection layout. selection opens a phrase, group or pin.
 * Hover and keyboard focus preview references. answersRef scrolls to the selected answers.
 * enlargedPin opens a closeup. backRef and closeRef focus navigation controls.
 * rowRef remembers the exact row button and scroll position. collectionRef
 * stores the opening control key and scroll position for the remounted collection.
 * Output: Read-only takeaway, visual references and the selected saved answers.
 * Save path: None. WeeklyBoard remounts this component when the week changes.
 * Used by: WeeklyBoard and the ReflectionPractice session storage fallback.
 */
'use client'

import { ToggleGroup, ToggleGroupItem } from '@/app/_components/ui/toggle-group'
import './reflection-summary.css'
import { Button } from '@/app/_components/ui/button'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReflectionReference, TakeawayDraft } from '@/app/_lib/history'
import { PinPreview } from '@/app/_components/pin-preview'
import { getSummaryReflections } from '../../_lib/reflection-summary'
import { getSegments, type Binder, type Segment } from '../../_lib/takeaway'
import { showGroups } from '../5-takeaway/takeaway-editor'
import { ReflectionRows } from './reflection-rows'
import { Mark } from '../mark'

type Phrase = NonNullable<Segment['phrase']>
type PinReflection = Binder[number]['items'][number]

export function ReflectionSummary({ reflectionState, weeklyTakeaway }: {
  reflectionState: { binder: Binder }
  weeklyTakeaway: TakeawayDraft
}) {
  const [byGroup, setByGroup] = useState(false)
  const [selection, setSelection] = useState<ReflectionReference | Phrase | null>(null)
  const [hoveredPhrase, setHoveredPhrase] = useState<Phrase | null>(null)
  const [focusedPhrase, setFocusedPhrase] = useState<Phrase | null>(null)
  const answersRef = useRef<HTMLDivElement>(null)
  const [enlargedPin, setEnlargedPin] = useState<PinReflection['pin'] | null>(null)
  const backRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const rowRef = useRef<{ button: HTMLButtonElement, scrollY: number } | null>(null)
  const collectionRef = useRef<{ key: string, scrollY: number, byGroup: boolean } | null>(null)
  const { binder } = reflectionState
  const activePhrase = selection && 'reflections' in selection ? selection : null
  const { sections, pinReflections } = getSummaryReflections(
    binder, activePhrase?.reflections ?? (selection && 'kind' in selection ? [selection] : undefined))
  const preview = hoveredPhrase ?? focusedPhrase
  const highlightedPinIds = new Set(preview && !selection
    ? getSummaryReflections(binder, preview.reflections).pinReflections.map(({ pin }) => pin.id)
    : [])

  function openSelection(next: ReflectionReference | Phrase, trigger: HTMLElement) {
    collectionRef.current = { key: trigger.dataset.opener!, scrollY: window.scrollY, byGroup }
    rowRef.current = null
    setEnlargedPin(null)
    setSelection(next)
  }

  function closeSelection() {
    rowRef.current = null
    setEnlargedPin(null)
    setSelection(null)
  }

  useEffect(() => {
    if (!selection) return
    function dismiss(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || document.querySelector('dialog[open]')) return
      if (enlargedPin) setEnlargedPin(null)
      else closeSelection()
    }
    document.addEventListener('keydown', dismiss)
    return () => document.removeEventListener('keydown', dismiss)
  }, [selection, enlargedPin])

  useLayoutEffect(() => {
    if (enlargedPin) {
      backRef.current?.focus({ preventScroll: true })
      backRef.current?.parentElement?.scrollIntoView({ block: 'start' })
    } else if (rowRef.current) {
      // Rows stay mounted so a shared pin returns to the exact group it came from.
      const { button, scrollY } = rowRef.current
      rowRef.current = null
      button.focus({ preventScroll: true })
      window.scrollTo(0, scrollY)
    } else if (selection) {
      if ('kind' in selection && !answersRef.current?.contains(document.activeElement)) {
        closeRef.current?.focus({ preventScroll: true })
      }
      answersRef.current?.scrollIntoView({ block: 'start' })
    } else if (collectionRef.current) {
      const { key, scrollY, byGroup: originalView } = collectionRef.current
      collectionRef.current = null
      const summary = answersRef.current?.closest('.reflection-summary')
      const opener = summary?.querySelector<HTMLElement>('[data-opener="' + CSS.escape(key) + '"]')
      const target = opener ?? answersRef.current?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
      target?.focus({ preventScroll: true })
      if (opener && originalView === byGroup) window.scrollTo(0, scrollY)
      else target?.scrollIntoView({ block: 'nearest' })
    }
  }, [selection, enlargedPin, byGroup])

  function renderSegment({ text, phrase }: Segment) {
    if (!phrase || !getSummaryReflections(binder, phrase.reflections).pinReflections.length) return text
    const selected = activePhrase?.id === phrase.id
    return <mark data-slot="summary-phrase" className="linked-phrase" key={phrase.id} role="button" data-opener={'phrase:' + phrase.id} tabIndex={0} aria-pressed={selected} aria-label={text}
      ref={block => { if (block) showGroups(block, binder, phrase.reflections) }}
      onMouseEnter={() => setHoveredPhrase(phrase)} onMouseLeave={() => setHoveredPhrase(null)}
      onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setFocusedPhrase(phrase) }}
      onBlur={() => setFocusedPhrase(null)}
      onClick={event => selected ? closeSelection() : openSelection(phrase, event.currentTarget)}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          if (!event.repeat) event.currentTarget.click()
        }
      }}><span>{text}</span></mark>
  }

  function collection(items: PinReflection[]) {
    return <ul data-slot="summary-pins" className="summary-pins">
      {items.map(({ pin, key }) => {
        const title = pin.title?.trim() || pin.type
        return <li key={pin.id} data-highlighted={highlightedPinIds.size ? highlightedPinIds.has(pin.id) : undefined}>
          <Button data-slot="summary-pin" variant="secondary" aria-label={'Open ' + title}
            data-opener={key}
            onClick={event => openSelection({ kind: 'pin', pinId: pin.id }, event.currentTarget)}>
            <PinPreview key={pin.image_url} src={pin.image_url} title={title} />
            {pin.image_url && <span className="block truncate mt-2">{title}</span>}
          </Button>
        </li>
      })}
    </ul>
  }

  return <section data-slot="reflection-summary" className="reflection-summary" aria-label="Reflection summary">
    <div data-slot="summary-takeaway" className="summary-takeaway" role="region" aria-label="My takeaway" tabIndex={0}>
      <h2>My takeaway</h2>
      <div className="whitespace-pre-wrap">{getSegments(weeklyTakeaway).map(renderSegment)}</div>
    </div>
    <div className="min-w-0">
      {enlargedPin && <section data-slot="summary-closeup" className="summary-closeup" aria-label="Pin closeup">
        <div className="summary-closeup-controls scroll-mt-6">
          <h3>{enlargedPin.title?.trim() || enlargedPin.type}</h3>
          <Button ref={backRef} variant="secondary" onClick={() => setEnlargedPin(null)}>Back to notes</Button>
        </div>
        <PinPreview src={enlargedPin.image_url} title={enlargedPin.title?.trim() || enlargedPin.type} />
        {enlargedPin.source_url && <a href={enlargedPin.source_url} target="_blank" rel="noreferrer">
          {new URL(enlargedPin.source_url).hostname} ↗
        </a>}
      </section>}
      <div hidden={!!enlargedPin}>
        <div data-slot="summary-controls" ref={answersRef} className="summary-controls scroll-mt-6">
          {selection && <span aria-live="polite">{pinReflections.length} {pinReflections.length === 1 ? 'pin' : 'pins'}</span>}
          <ToggleGroup label="Reference view" className="gap-1.5 min-[801px]:ml-auto"
            value={byGroup ? 'groups' : 'pins'} onValueChange={value => setByGroup(value === 'groups')}>
            <ToggleGroupItem data-slot="summary-all-pins" value="pins">All pins</ToggleGroupItem>
            <ToggleGroupItem data-slot="summary-by-group" value="groups">By group</ToggleGroupItem>
          </ToggleGroup>
          {selection && <Button ref={closeRef} variant="secondary" onClick={closeSelection}>Close</Button>}
        </div>
        {selection ? <ReflectionRows sections={sections} pinReflections={pinReflections}
          binder={binder} concepts={weeklyTakeaway.concepts} byGroup={byGroup}
          onEnlarge={(pin, button) => {
            rowRef.current = { button, scrollY: window.scrollY }
            setEnlargedPin(pin)
          }}
          selectedGroupUid={'kind' in selection && selection.kind === 'group' ? selection.groupUid : undefined} /> : <>
          {!pinReflections.length ? <p>No reflected pins this week.</p> : !byGroup ? collection(pinReflections) :
            sections.map(({ uid, name, icon, items }) => {
              const label = <>{icon !== null && <Mark icon={icon} />}{name || 'Unnamed group'}
                <small>{items.length}</small></>
              return <section data-slot="summary-group" key={uid} className="summary-group">
                <h3>{uid ? <Button variant="secondary" data-opener={'group:' + uid}
                  onClick={event => openSelection({ kind: 'group', groupUid: uid }, event.currentTarget)}>
                  {label}
                </Button> : label}</h3>
                {collection(items)}
              </section>
            })}
        </>}
      </div>
    </div>
  </section>
}
