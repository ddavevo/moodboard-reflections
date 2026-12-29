/**
 * TakeawayEditor — Step 5 writing surface
 *
 * Receives: draft with writing, concepts and optional phrases. busy and readOnly lock editing.
 * Manages: editorRef points to the browser-owned writing surface. initialRef seeds it once.
 * The browser keeps the selection, composition and native undo history across autosaves.
 * Sends out: onEdit receives a full draft after an input event.
 * Saves through: TakeawayFields forwards changes to WeeklyTakeaway or temporary practice state.
 * Used by: TakeawayFields in active reflection, review and practice.
 */
'use client'

import { useLayoutEffect, useRef } from 'react'
import type { TakeawayDraft } from '../../_lib/history'
import { getSegments, getWriting, type Segment } from '../_lib/takeaway'

function showWriting(editor: HTMLElement, draft: TakeawayDraft) {
  editor.replaceChildren()
  for (const { text, phrase } of getSegments(draft)) {
    if (!phrase) {
      editor.append(text)
      continue
    }
    const block = document.createElement('mark')
    block.contentEditable = 'false'
    block.dataset.phrase = phrase.id
    block.textContent = text
    editor.append(block)
  }
  if (draft.text.endsWith('\n')) editor.append(document.createElement('br'))
}

function readWriting(editor: HTMLElement, initial: TakeawayDraft) {
  const segments: Segment[] = []
  for (const node of editor.childNodes) {
    // Browsers leave a final newline or BR to hold the caret on an empty last line.
    if (node === editor.lastChild && node.nodeValue === '\n') continue
    if (node instanceof HTMLBRElement) {
      if (node.nextSibling) segments.push({ text: '\n' })
      continue
    }
    const id = node instanceof HTMLElement && node.dataset.phrase
    const phrase = initial.linkedPhrases?.find(item => item.id === id)
    segments.push({ text: node.textContent ?? '', phrase })
  }
  return getWriting(segments)
}

export function TakeawayEditor({ draft, busy, readOnly, onEdit }: {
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

  const words = draft.text.match(/\S+/gu)?.length ?? 0
  return <>
    <div ref={editorRef} id="answer" role="textbox" aria-labelledby="takeaway-prompt"
      aria-multiline="true" aria-required="true" aria-readonly={readOnly} aria-disabled={busy}
      contentEditable={busy || readOnly ? false : 'plaintext-only'} tabIndex={busy ? -1 : 0}
      className="takeaway-editor w-full flex-1 rounded-lg border border-stone-300 bg-white p-5 text-lg"
      onInput={event => {
        if (!busy && !readOnly) onEdit({ ...draft, ...readWriting(event.currentTarget, initialRef.current) })
      }} />
    <p className="text-right">{words} {words === 1 ? 'word' : 'words'}</p>
  </>
}
