/**
 * TakeawayEditor — Step 5 writing surface
 *
 * Receives: draft with writing, concepts and optional phrases. busy and readOnly lock editing.
 * Manages: editorRef points to the browser-owned writing surface. initialRef seeds it once.
 * The browser keeps the selection, composition and native undo history across autosaves.
 * caretRef remembers the last writing position. draggedRef holds the local drag.
 * phrasesRef keeps references available after deletion for browser undo.
 * Sends out: ref exposes insert, unlink and drag actions. onInspect selects a phrase.
 * onEdit receives a full draft after an input event.
 * Saves through: TakeawayFields forwards changes to WeeklyTakeaway or temporary practice state.
 * Used by: TakeawayFields in active reflection, review and practice.
 */
'use client'

import type { ReflectionInsert } from './reflection-panel'
import { useImperativeHandle, useLayoutEffect, useRef, type Ref } from 'react'
import type { LinkedPhrase, TakeawayDraft } from '../../_lib/history'
import { getSegments, getWriting, type Segment } from '../_lib/takeaway'

export type EditorActions = {
  insert: (item: ReflectionInsert) => void
  unlink: (id: string) => void
  setDragged: (item: ReflectionInsert | null) => void
}

function createBlock(id: string, text: string) {
  const block = document.createElement('mark')
  block.contentEditable = 'false'
  block.tabIndex = 0
  block.setAttribute('role', 'button')
  block.title = 'Show supporting reflections'
  block.dataset.phrase = id
  block.textContent = text
  return block
}

function blockAt(target: EventTarget | null) {
  return target instanceof Element ? target.closest<HTMLElement>('mark[data-phrase]') : null
}

function dropRange(editor: HTMLElement, x: number, y: number) {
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

export function TakeawayEditor({ ref, draft, busy, readOnly, onEdit, onInspect }: {
  ref: Ref<EditorActions>
  onInspect: (id: string | null) => void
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
  const caretRef = useRef<Range | null>(null)
  const draggedRef = useRef<ReflectionInsert | null>(null)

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
    range.collapse(false)
    caretRef.current = range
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
    onInspect(null)
  }

  function insert(item: ReflectionInsert, position?: Range) {
    const editor = editorRef.current
    if (!editor || busy || readOnly) return
    const range = position ?? caretRef.current ?? document.createRange()
    if (!editor.contains(range.startContainer)) {
      range.selectNodeContents(editor)
      range.collapse(false)
    }
    const id = crypto.randomUUID()
    // Insert at a collapsed range so a selection never replaces existing writing.
    const block = createBlock(id, item.wording)
    phrasesRef.current.set(id, { id, reflections: [item.reflection], start: 0, end: item.wording.length })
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

  useImperativeHandle(ref, () => ({
    insert,
    setDragged(item) { draggedRef.current = item },
    unlink(id) {
      if (busy || readOnly || !editorRef.current) return
      const block = Array.from(editorRef.current.querySelectorAll('mark')).find(node => node.dataset.phrase === id)
      if (!block) return
      const text = document.createTextNode(block.textContent)
      block.replaceWith(text)
      continueAfter(text)
      saveWriting()
    }
  }))

  function editBlock(block: HTMLElement) {
    if (busy || readOnly || block.firstElementChild) return
    const wording = document.createElement('span')
    wording.contentEditable = 'plaintext-only'
    wording.tabIndex = 0
    wording.setAttribute('aria-label', 'Phrase wording')
    wording.textContent = block.textContent
    wording.dataset.original = block.textContent
    block.replaceChildren(wording)
    wording.focus()
    window.getSelection()?.selectAllChildren(wording)
  }

  const words = draft.text.match(/\S+/gu)?.length ?? 0
  return <>
    <div ref={editorRef} id="answer" role="textbox" aria-labelledby="takeaway-prompt"
      aria-multiline="true" aria-required="true" aria-readonly={readOnly} aria-disabled={busy}
      contentEditable={busy || readOnly ? false : 'plaintext-only'} tabIndex={busy ? -1 : 0}
      className="takeaway-editor w-full flex-1 rounded-lg border border-stone-300 bg-white p-5 text-lg"
      onSelect={rememberCaret} onKeyUp={rememberCaret} onMouseUp={rememberCaret}
      onDragOver={event => {
        if (draggedRef.current) {
          event.preventDefault()
          event.dataTransfer.dropEffect = 'copy'
        }
      }}
      onDrop={event => {
        const item = draggedRef.current
        if (!item) return
        event.preventDefault()
        draggedRef.current = null
        insert(item, dropRange(event.currentTarget, event.clientX, event.clientY))
      }}
      onClick={event => onInspect(blockAt(event.target)?.dataset.phrase ?? null)}
      onDoubleClick={event => {
        const block = blockAt(event.target)
        if (block) editBlock(block)
      }}
      onKeyDown={event => {
        const block = blockAt(event.target)
        if (!block || event.nativeEvent.isComposing) return
        if (event.target === block) {
          if (event.key === 'Enter' || event.key === ' ' || event.key === 'F2') {
            event.preventDefault()
            onInspect(block.dataset.phrase!)
            if (event.key === 'F2') editBlock(block)
          }
          return
        }
        if (event.key !== 'Enter' && event.key !== 'Escape') return
        event.preventDefault()
        const wording = event.target as HTMLElement
        if (event.key === 'Escape') {
          wording.textContent = wording.dataset.original ?? ''
          saveWriting()
        }
        continueAfter(block)
      }}
      onBlur={event => {
        const block = blockAt(event.target)
        if (!block || block === event.target) return
        block.textContent = block.textContent
        if (!block.textContent) block.remove()
      }}
      onInput={() => {
        rememberCaret()
        saveWriting()
      }} />
    <div className="flex justify-between gap-3">
      <p>{readOnly ? 'Select a phrase to see its reflections.' : 'Drag a reflection or use + to insert it. Double-click a phrase to edit.'}</p>
      <p className="shrink-0">{words} {words === 1 ? 'word' : 'words'}</p>
    </div>
  </>
}
