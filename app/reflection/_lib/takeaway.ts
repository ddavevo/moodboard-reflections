/**
 * Weekly writing segments
 *
 * Inputs: Concept name edits, ordered, validated phrase ranges and text, or the editor's inline pieces.
 * Outputs: Plain writing interleaved with linked phrases, or a fresh text and range snapshot.
 * State and storage: Pure conversion only. TakeawayEditor sends snapshots to TakeawayFields.
 * Used by: TakeawayFields, TakeawayEditor and their tests.
 */
import { reflectionKey, type ReflectionReference, type LinkedPhrase, type TakeawayDraft } from '../../_lib/history.ts'

export type Segment = { text: string, phrase?: Omit<LinkedPhrase, 'start' | 'end'> }

export function getSegments({ text, linkedPhrases = [] }: TakeawayDraft): Segment[] {
  const segments: Segment[] = []
  let offset = 0
  for (const { start, end, ...phrase } of linkedPhrases) {
    if (start > offset) segments.push({ text: text.slice(offset, start) })
    segments.push({ text: text.slice(start, end), phrase })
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

// The first reference is the reflection that supplied the inserted wording.
// Older links have no mode, so leave their wording untouched.
export function renameConcept(draft: TakeawayDraft, reflection: ReflectionReference,
  name: string, fallback: string): TakeawayDraft {
  const key = reflectionKey(reflection)
  const concepts = draft.concepts.filter(item => reflectionKey(item.reflection) !== key)
  if (name.trim()) concepts.push({ reflection, name })
  const segments = getSegments(draft)
  for (const segment of segments) {
    const phrase = segment.phrase
    if (phrase?.wordingMode === 'automatic' && reflectionKey(phrase.reflections[0]) === key) {
      segment.text = name.trim() || fallback || segment.text
    }
  }
  return { concepts, ...getWriting(segments) }
}
