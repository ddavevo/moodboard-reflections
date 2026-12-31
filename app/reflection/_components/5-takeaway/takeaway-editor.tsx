/**
 * TakeawayEditor — Step 5 writing surface
 *
 * Receives: binder supplies pin tints and group icons. draft with writing, concepts and optional phrases. busy and readOnly lock editing.
 * Manages: editorRef points to the browser-owned writing surface. initialRef seeds it once.
 * The browser keeps the selection, composition and native undo history across autosaves.
 * caretRef remembers the last writing position. The + button uses the nearest word boundary. draggedRef holds a reflection insertion or an existing phrase element.
 * data-end-caret shows the typing position after a final linked phrase.
 * dropCaretRef previews the insertion point outside the editable text.
 * phrasesRef keeps references and wording modes available after deletion for browser undo.
 * Concept edits update automatic blocks in place without rebuilding the writing surface.
 * selectionRef preserves selected writing during search. mentionRef tracks a typed @.
 * hint explains invalid selections. picking disables competing toolbar actions.
 * Sends out: onPick opens the panel. ref exposes insert, link, unlink, cancel and drag actions. onInspect selects a phrase.
 * onEdit receives a full draft after an input event.
 * Saves through: TakeawayFields forwards changes to WeeklyTakeaway or temporary practice state.
 * ReflectionPanel and ReflectionSummary use showGroups for drag previews and saved phrases.
 * Used by: TakeawayFields in active reflection and practice.
 */
'use client'

import { Button } from '@/app/_components/ui/button'
import type { ReflectionInsert, ReflectionPickerMode } from './reflection-panel'
import { useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { reflectionKey, type LinkedPhrase, type ReflectionReference, type TakeawayDraft } from '../../../_lib/history'
import { colors, forms, iconName } from '../../_lib/sorting/icons'
import { getReflectionGroups, getSegments, getWriting, type Binder, type Segment } from '../../_lib/takeaway'

export type EditorActions = {
  insert: (item: ReflectionInsert) => void
  restoreSelection: () => void
  link: (reflections: ReflectionReference[], id?: string) => void
  unlink: (id: string) => void
  setDragged: (item: ReflectionInsert | null) => void
}

function createBlock(id: string, text: string) {
  const block = document.createElement('mark')
  block.contentEditable = 'false'
  block.spellcheck = false
  block.tabIndex = 0
  block.setAttribute('role', 'button')
  block.title = 'Show supporting reflections'
  block.className = 'linked-phrase'
  block.dataset.slot = 'editor-phrase'
  block.dataset.phrase = id
  block.textContent = text
  return block
}

// The browser owns the editable DOM. Keep the same empty, colored shapes as
// the shared Mark component so copying and measuring the phrase only includes its wording.
export function showGroups(block: HTMLElement, binder: Binder, reflections: ReflectionReference[]) {
  const linkedGroups = reflections.filter(item => item.kind === 'group')
  const hasGroup = linkedGroups.length > 0
  const groups = getReflectionGroups(binder, hasGroup ? linkedGroups : reflections)
  const source = !hasGroup ? 'Pin' : linkedGroups.length === reflections.length ? 'Group' : 'Pin and group'
  const title = [source, ...groups.map(group => group.name)].join(' · ')
  const icons = groups.map(group => group.icon).join(',')
  if (block.dataset.icons === icons && block.title === title) return
  block.dataset.icons = icons
  block.title = title
  block.querySelectorAll('.mark').forEach(mark => mark.remove())
  block.toggleAttribute('data-has-group', hasGroup)
  if (hasGroup) {
    block.style.background = ''
    block.prepend(...groups.map(({icon}) => {
      const mark = document.createElement('i')
      mark.className = 'mark'
      mark.dataset.slot = 'phrase-group-mark'
      mark.dataset.shape = forms[icon % 8]
      mark.style.setProperty('--tone', colors[icon >> 3])
      mark.setAttribute('role', 'img')
      mark.setAttribute('aria-label', iconName(icon))
      return mark
    }))
    return
  }
  const tones = groups.map(({icon}) => colors[icon >> 3])
  block.style.background = tones.length > 1
    ? 'linear-gradient(105deg, ' + tones.map(color => color + '21').join(', ') + ')'
    : tones.length ? tones[0] + '21' : ''
}

function blockAt(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>('mark[data-phrase]') : null
}

function selectionProblem(editor: HTMLElement, range: Range | null) {
  if (!range || !range.toString().trim() || !editor.contains(range.commonAncestorContainer)) {
    return 'Select the words you want to link in your takeaway first.'
  }
  if (/[\r\n]/.test(range.toString()) || range.cloneContents().querySelector('mark, br') ||
      blockAt(range.startContainer.parentElement) || blockAt(range.endContainer.parentElement)) {
    return 'Choose unlinked words within one paragraph.'
  }
  return ''
}

// Edits can split a single word across adjacent text nodes. Measure the whole
// run without normalizing the DOM, which would change the browser's selection.
function snapToWordBoundary(range: Range) {
  const { startContainer, startOffset } = range
  const node = startContainer instanceof Text ? startContainer : startContainer.childNodes[startOffset]
  if (!(node instanceof Text)) return

  let first = node
  let offset = startContainer === node ? startOffset : 0
  while (first.previousSibling instanceof Text) {
    first = first.previousSibling
    offset += first.length
  }

  const words = /[\p{L}\p{M}\p{N}_]+(?:['’‐‑-][\p{L}\p{M}\p{N}_]+)*/gu
  for (const match of first.wholeText.matchAll(words)) {
    const start = match.index
    const end = start + match[0].length
    if (offset <= start) return
    if (offset >= end) continue
    let position = offset - start < end - offset ? start : end
    while (position > first.length && first.nextSibling instanceof Text) {
      position -= first.length
      first = first.nextSibling
    }
    range.setStart(first, position)
    return
  }
}

// Inserting a mark can split off empty text nodes with no measurable caret.
function finalPhraseAt(editor: HTMLElement, node: Node | null, offset: number) {
  let previous: ChildNode | null
  if (node === editor) previous = editor.childNodes[offset - 1] ?? null
  else if (node instanceof Text && !node.length && node.parentNode === editor) previous = node.previousSibling
  else return
  while (previous instanceof Text && !previous.length) previous = previous.previousSibling
  if (!(previous instanceof HTMLElement) || !previous.matches('mark[data-phrase]')) return
  let next = previous.nextSibling
  while (next instanceof Text && !next.length) next = next.nextSibling
  if (!next || (next instanceof HTMLBRElement && !next.nextSibling)) return previous
}

function dropRange(editor: HTMLElement, x: number, y: number, movingPhrase: boolean) {
  const point = document.caretPositionFromPoint?.(x, y)
  const range = point ? document.createRange() : document.caretRangeFromPoint?.(x, y)
  if (!range) return
  if (point) range.setStart(point.offsetNode, point.offset)
  if (!editor.contains(range.startContainer)) return
  const block = blockAt(range.startContainer.parentElement) ?? blockAt(range.startContainer)
  if (block) {
    const rect = block.getBoundingClientRect()
    if (x < rect.left + rect.width / 2) range.setStartBefore(block)
    else range.setStartAfter(block)
  }
  if (movingPhrase) snapToWordBoundary(range)
  range.collapse(true)
  return range
}

function showWriting(editor: HTMLElement, draft: TakeawayDraft) {
  editor.replaceChildren()
  for (const { text, phrase } of getSegments(draft)) {
    if (!phrase) {
      editor.append(text)
      continue
    }
    editor.append(createBlock(phrase.id, text))
  }
  if (draft.text.endsWith('\n')) editor.append(document.createElement('br'))
}

function readWriting(editor: HTMLElement, phrases: Map<string, LinkedPhrase>) {
  const segments: Segment[] = []
  for (const node of editor.childNodes) {
    // Browsers leave a final newline or BR to hold the caret on an empty last line.
    if (node === editor.lastChild && node.nodeValue === '\n') continue
    if (node instanceof HTMLBRElement) {
      if (node.nextSibling) segments.push({ text: '\n' })
      continue
    }
    const id = node instanceof HTMLElement && node.dataset.phrase
    const phrase = id ? phrases.get(id) : undefined
    segments.push({ text: node.textContent ?? '', phrase })
  }
  return getWriting(segments)
}

export function TakeawayEditor({ ref, binder, draft, busy, readOnly, onEdit, onInspect, onPick, picking }: {
  onPick: (mode: ReflectionPickerMode) => void
  binder: Binder
  picking: boolean
  ref: Ref<EditorActions>
  onInspect: (block: HTMLElement | null) => void
  draft: TakeawayDraft
  busy: boolean
  readOnly: boolean
  onEdit: (draft: TakeawayDraft) => void
}) {
  const editorRef = useRef<HTMLDivElement>(null)
  const initialRef = useRef(draft)
  useLayoutEffect(() => {
    if (editorRef.current) showWriting(editorRef.current, initialRef.current)
  }, [])

  const phrasesRef = useRef(new Map(draft.linkedPhrases?.map(phrase => [phrase.id, phrase])))
  useLayoutEffect(() => {
    const editor = editorRef.current
    if (!editor) return
    for (const block of editor.querySelectorAll<HTMLElement>('mark[data-phrase]')) {
      block.draggable = !busy && !readOnly && !block.querySelector('span')
      const phrase = draft.linkedPhrases?.find(item => item.id === block.dataset.phrase)
      if (!phrase) continue
      showGroups(block, binder, phrase.reflections)
      if (phrase.wordingMode !== 'automatic' || block.querySelector('span')) continue
      const wording = draft.text.slice(phrase.start, phrase.end)
      if (block.lastChild && block.textContent !== wording) block.lastChild.textContent = wording
    }
  }, [binder, draft, busy, readOnly])

  const caretRef = useRef<Range | null>(null)
  const selectionRef = useRef<Range | null>(null)
  const mentionRef = useRef<Range | null>(null)
  const [hint, setHint] = useState('')
  const draggedRef = useRef<ReflectionInsert | HTMLElement | null>(null)

  const dropCaretRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const editor = editorRef.current!
    function updateEndCaret() {
      const selection = window.getSelection()
      const atEnd = !busy && !readOnly && selection?.isCollapsed &&
        finalPhraseAt(editor, selection.focusNode, selection.focusOffset)
      editor.toggleAttribute('data-end-caret', !!atEnd)
    }
    updateEndCaret()
    document.addEventListener('selectionchange', updateEndCaret)
    return () => document.removeEventListener('selectionchange', updateEndCaret)
  }, [draft, busy, readOnly])

  function hideDropCaret() {
    if (dropCaretRef.current) dropCaretRef.current.hidden = true
  }

  function showDropCaret(editor: HTMLElement, x: number, y: number) {
    const caret = dropCaretRef.current
    const range = dropRange(editor, x, y, draggedRef.current instanceof HTMLElement)
    if (!caret || !range) return hideDropCaret()

    // A collapsed range between non-editable marks can have no rectangle.
    let rect = range.getBoundingClientRect()
    let left = rect.left
    if (!rect.height) {
      const { startContainer: parent, startOffset: index } = range
      const finalPhrase = finalPhraseAt(editor, parent, index)
      const next = finalPhrase ? null : parent.childNodes[index]
      const previous = finalPhrase ?? parent.childNodes[index - 1]
      const neighbor = next ?? previous
      if (neighbor) {
        range.selectNodeContents(neighbor)
        // Include the padding when previewing a drop next to a linked phrase.
        const lines = Array.from(neighbor instanceof HTMLElement && neighbor.matches('mark')
          ? neighbor.getClientRects()
          : range.getClientRects())
        rect = (next ? lines[0] : lines.at(-1)) ?? rect
        left = next ? rect.left : rect.right
      }
    }
    const bounds = editor.getBoundingClientRect()
    let top = rect.top
    let height = rect.height
    if (!height) {
      const style = getComputedStyle(editor)
      left = bounds.left + editor.clientLeft + parseFloat(style.paddingLeft)
      top = bounds.top + editor.clientTop + parseFloat(style.paddingTop)
      height = parseFloat(style.lineHeight)
    }
    if (top + height < bounds.top || top > bounds.bottom) return hideDropCaret()
    caret.style.left = left + 'px'
    caret.style.top = top + 'px'
    caret.style.height = height + 'px'
    caret.hidden = false
  }

  function saveWriting() {
    if (!busy && !readOnly && editorRef.current) {
      onEdit({ ...draft, ...readWriting(editorRef.current, phrasesRef.current) })
    }
  }

  function rememberCaret() {
    const selection = window.getSelection()
    if (!selection?.rangeCount) return
    const range = selection.getRangeAt(0).cloneRange()
    if (!editorRef.current?.contains(range.commonAncestorContainer)) return
    if (blockAt(range.endContainer.parentElement) || blockAt(range.endContainer)) return
    selectionRef.current = range.cloneRange()
    range.collapse(false)
    caretRef.current = range
  }

  function openPicker(mention: boolean) {
    rememberCaret()
    setHint('')
    mentionRef.current = null
    if (mention) return onPick({ kind: 'mention' })
    const range = selectionRef.current
    const problem = selectionProblem(editorRef.current!, range)
    if (!range || problem) return setHint(problem)
    onPick({ kind: 'link', text: range.toString() })
  }

  function restoreSelection() {
    mentionRef.current = null
    const range = selectionRef.current
    editorRef.current?.focus()
    if (!range || !editorRef.current?.contains(range.commonAncestorContainer)) return
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
  }

  function continueAfter(node: Node) {
    const range = document.createRange()
    range.setStartAfter(node)
    range.collapse(true)
    editorRef.current?.focus()
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    caretRef.current = range.cloneRange()
    selectionRef.current = range.cloneRange()
    onInspect(null)
  }

  function insert(item: ReflectionInsert, position?: Range) {
    const editor = editorRef.current
    if (!editor || busy || readOnly) return
    const trigger = mentionRef.current
    mentionRef.current = null
    const range = position ?? caretRef.current?.cloneRange() ?? document.createRange()
    if (trigger?.toString() === '@' && editor.contains(trigger.startContainer)) trigger.deleteContents()
    if (!editor.contains(range.startContainer)) {
      range.selectNodeContents(editor)
      range.collapse(false)
    }
    if (!position && !picking) {
      snapToWordBoundary(range)
      // Moving the start backwards can leave part of the word selected.
      range.collapse(true)
    }
    const id = crypto.randomUUID()
    // Insert at a collapsed range so a selection never replaces existing writing.
    const block = createBlock(id, item.wording)
    phrasesRef.current.set(id, { id, wordingMode: 'automatic', reflections: [item.reflection], start: 0, end: item.wording.length })
    placeBlock(editor, block, range)
  }

  function placeBlock(editor: HTMLElement, block: HTMLElement, range: Range) {
    const prefix = document.createRange()
    prefix.selectNodeContents(editor)
    prefix.setEnd(range.startContainer, range.startOffset)
    const before = prefix.toString()
    const after = editor.textContent.slice(before.length)
    const fragment = document.createDocumentFragment()
    if (/[^\s([{]$/u.test(before)) fragment.append(' ')
    fragment.append(block)
    if (/^[^\s.,!?;:)}\]]/u.test(after)) fragment.append(' ')
    range.insertNode(fragment)
    continueAfter(block)
    saveWriting()
  }

  function unlink(id: string) {
    if (busy || readOnly || !editorRef.current) return
    const block = Array.from(editorRef.current.querySelectorAll('mark')).find(node => node.dataset.phrase === id)
    if (!block) return
    const text = document.createTextNode(block.textContent)
    block.replaceWith(text)
    continueAfter(text)
    saveWriting()
  }

  function link(reflections: ReflectionReference[], id?: string) {
    if (busy || readOnly || !editorRef.current) return
    if (id) {
      if (!reflections.length) return unlink(id)
      const phrase = phrasesRef.current.get(id)
      if (!phrase) return
      const original = reflectionKey(phrase.reflections[0])
      const primary = reflections.find(item => reflectionKey(item) === original)
      if (phrase.wordingMode === 'automatic' && primary) {
        reflections = [primary, ...reflections.filter(item => item !== primary)]
      }
      phrasesRef.current.set(id, { ...phrase, reflections, wordingMode: primary ? phrase.wordingMode : 'custom' })
    } else {
      const range = selectionRef.current
      if (!range || !reflections.length || selectionProblem(editorRef.current, range)) return
      const text = range.toString()
      const phraseId = crypto.randomUUID()
      const block = createBlock(phraseId, text)
      phrasesRef.current.set(phraseId, { id: phraseId, wordingMode: 'custom', reflections, start: 0, end: text.length })
      range.deleteContents()
      range.insertNode(block)
      continueAfter(block)
    }
    saveWriting()
  }

  useImperativeHandle(ref, () => ({
    insert, unlink, link, restoreSelection,
    setDragged(item) {
      draggedRef.current = item
      if (!item) hideDropCaret()
    }
  }))

  function editBlock(block: HTMLElement) {
    if (busy || readOnly || block.querySelector('span')) return
    const wording = document.createElement('span')
    wording.contentEditable = 'plaintext-only'
    wording.spellcheck = false
    wording.tabIndex = 0
    wording.setAttribute('aria-label', 'Phrase wording')
    wording.textContent = block.textContent
    wording.dataset.original = block.textContent
    wording.dataset.slot = 'phrase-wording'
    wording.dataset.mode = phrasesRef.current.get(block.dataset.phrase!)?.wordingMode ?? 'custom'
    block.lastChild?.replaceWith(wording)
    block.draggable = false
    onInspect(null)
    wording.focus()
    window.getSelection()?.selectAllChildren(wording)
  }

  const words = draft.text.match(/\S+/gu)?.length ?? 0
  return <>
    {!readOnly && <div data-slot="takeaway-toolbar" className="takeaway-tools flex items-center gap-2">
      <Button type="button" variant="secondary" disabled={busy || picking}
        onMouseDown={event => event.preventDefault()} data-slot="mention-reflection" onClick={() => openPicker(true)}>@ Mention</Button>
      <Button type="button" variant="secondary" disabled={busy || picking}
        onMouseDown={event => event.preventDefault()} data-slot="link-reflections" onClick={() => openPicker(false)}>Link text</Button>
    </div>}
    {hint && <p role="alert">{hint}</p>}
    <div data-slot="takeaway-drop-caret" ref={dropCaretRef} className="takeaway-drop-caret" aria-hidden="true" hidden />
    <div data-slot="takeaway-editor" ref={editorRef} id="answer" role="textbox" aria-labelledby="takeaway-prompt"
      aria-multiline="true" aria-required="true" aria-readonly={readOnly} aria-disabled={busy}
      contentEditable={busy || readOnly ? false : 'plaintext-only'} tabIndex={busy ? -1 : 0}
      className="takeaway-editor w-full flex-1 rounded-lg border border-field-border bg-surface p-5 text-lg"
      onSelect={rememberCaret} onKeyUp={rememberCaret} onMouseUp={rememberCaret}
      onDragStart={event => {
        const block = blockAt(event.target)
        if (!block?.draggable || busy || readOnly) return
        draggedRef.current = block
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('application/x-linked-phrase', block.dataset.phrase!)
        onInspect(null)
      }}
      onDragEnd={() => {
        draggedRef.current = null
        hideDropCaret()
      }}
      onDragLeave={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) hideDropCaret()
      }}
      onDragOver={event => {
        if (draggedRef.current) {
          event.preventDefault()
          showDropCaret(event.currentTarget, event.clientX, event.clientY)
          event.dataTransfer.dropEffect = draggedRef.current instanceof HTMLElement ? 'move' : 'copy'
        }
      }}
      onDrop={event => {
        hideDropCaret()
        const item = draggedRef.current
        if (!item) return
        event.preventDefault()
        draggedRef.current = null
        const editor = event.currentTarget
        const range = dropRange(editor, event.clientX, event.clientY, item instanceof HTMLElement)
        if (!(item instanceof HTMLElement)) return insert(item, range)
        if (!range || busy || readOnly || !editor.contains(item)) return
        // A live range follows the destination as the source is removed.
        const source = document.createRange()
        source.selectNode(item)
        if (source.isPointInRange(range.startContainer, range.startOffset)) return
        // Inserting at a text edge can leave an empty node before or after the mark.
        let previous = item.previousSibling
        let next = item.nextSibling
        while (previous instanceof Text && !previous.length) previous = previous.previousSibling
        while (next instanceof Text && !next.length) next = next.nextSibling
        if (next instanceof Text && next.data.startsWith(' ') &&
            (!previous || previous.textContent?.endsWith(' '))) next.deleteData(0, 1)
        else if (!next && previous instanceof Text && previous.data.endsWith(' ')) {
          previous.deleteData(previous.length - 1, 1)
        }
        item.remove()
        placeBlock(editor, item, range)
      }}
      onClick={event => {
        setHint('')
        mentionRef.current = null
        onInspect(event.detail > 1 && !readOnly ? null : blockAt(event.target))
      }}
      onDoubleClick={event => {
        const block = blockAt(event.target)
        if (block) editBlock(block)
      }}
      onKeyDown={event => {
        if (!readOnly && !busy && !picking && event.target === event.currentTarget &&
            (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault()
          openPicker(false)
          return
        }
        const block = blockAt(event.target)
        if (!block || event.nativeEvent.isComposing) return
        if (event.target === block) {
          if (event.key === 'Enter' || event.key === ' ' || event.key === 'F2') {
            event.preventDefault()
            onInspect(block)
            if (event.key === 'F2') editBlock(block)
          }
          return
        }
        if (event.key !== 'Enter' && event.key !== 'Escape') return
        event.preventDefault()
        const wording = event.target as HTMLElement
        if (event.key === 'Escape') {
          wording.textContent = wording.dataset.original ?? ''
          const phrase = phrasesRef.current.get(block.dataset.phrase!)
          if (phrase) phrasesRef.current.set(phrase.id, {
            ...phrase, wordingMode: wording.dataset.mode === 'automatic' ? 'automatic' : 'custom'
          })
          saveWriting()
        }
        continueAfter(block)
      }}
      onBlur={event => {
        const block = blockAt(event.target)
        if (!block || block === event.target) return
        block.draggable = !busy && !readOnly
        event.target.replaceWith(document.createTextNode(event.target.textContent))
        if (!block.textContent) block.remove()
      }}
      onInput={event => {
        setHint('')
        const editing = blockAt(event.target)
        if (editing) {
          const phrase = phrasesRef.current.get(editing.dataset.phrase!)
          if (phrase) phrasesRef.current.set(phrase.id, { ...phrase, wordingMode: 'custom' })
        }
        if (picking) {
          mentionRef.current = null
          onInspect(null)
        }
        rememberCaret()
        saveWriting()
        const input = event.nativeEvent as InputEvent
        const caret = caretRef.current
        if (input.data === '@' && !input.isComposing && !blockAt(event.target) && caret &&
            caret.startContainer.nodeType === Node.TEXT_NODE && caret.startOffset > 0) {
          const prefix = document.createRange()
          prefix.selectNodeContents(event.currentTarget)
          prefix.setEnd(caret.startContainer, caret.startOffset)
          if (/(^|\s)@$/.test(prefix.toString())) {
            const trigger = caret.cloneRange()
            trigger.setStart(caret.startContainer, caret.startOffset - 1)
            mentionRef.current = trigger
            onPick({ kind: 'mention' })
          }
        }
      }} />
    <div className="flex justify-between gap-3">
      <p>{readOnly ? 'Select a phrase to see its reflections.' : 'Drag a reflection or use + to insert it. Drag a phrase to move it. Double-click a phrase to edit.'}</p>
      <p data-slot="takeaway-word-count" className="shrink-0">{words} {words === 1 ? 'word' : 'words'}</p>
    </div>
  </>
}
