/**
 * Weekly writing segments
 *
 * Inputs: Ordered, validated phrase ranges and text, or the editor's inline pieces.
 * Outputs: Plain writing interleaved with linked phrases, or a fresh text and range snapshot.
 * State and storage: Pure conversion only. TakeawayEditor sends snapshots to TakeawayFields.
 * Used by: TakeawayEditor and its tests.
 */
import type { LinkedPhrase, TakeawayDraft } from '../../_lib/history.ts'

export type Segment = { text: string, phrase?: Pick<LinkedPhrase, 'id' | 'reflections'> }

export function getSegments({ text, linkedPhrases = [] }: TakeawayDraft): Segment[] {
  const segments: Segment[] = []
  let offset = 0
  for (const { start, end, id, reflections } of linkedPhrases) {
    if (start > offset) segments.push({ text: text.slice(offset, start) })
    segments.push({ text: text.slice(start, end), phrase: { id, reflections } })
    offset = end
  }
  if (offset < text.length) segments.push({ text: text.slice(offset) })
  return segments
}

export function getWriting(segments: Segment[]) {
  let text = ''
  const linkedPhrases: LinkedPhrase[] = []
  for (const segment of segments) {
    const start = text.length
    text += segment.text
    if (segment.phrase && segment.text) {
      linkedPhrases.push({ ...segment.phrase, start, end: text.length })
    }
  }
  return { text, linkedPhrases: linkedPhrases.length ? linkedPhrases : undefined }
}
