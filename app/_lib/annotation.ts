/**
 * Reflection answers
 *
 * Defines the questions a pin must have answered before the user can continue.
 *
 * Inputs:
 * - complete takes an Annotation with three written answers and an integration decision.
 *
 * Outputs:
 * - blank supplies initial values. complete returns true when the answers are ready.
 * - A yes decision also requires details about how to use the idea.
 *
 * Used by:
 * - Reflect, Walkthrough, store.ts and reflection actions
 */
export type Annotation = {
  creative_language: string
  why_effective: string
  how_to_expand: string
  integrate: 0 | 1 | null
  integrate_specifics: string
}

export const blank: Annotation = {
  creative_language: '', why_effective: '', how_to_expand: '',
  integrate: null, integrate_specifics: ''
}

export function complete(note: Annotation) {
  return Boolean(note.creative_language.trim() && note.why_effective.trim() &&
    note.how_to_expand.trim() && (note.integrate === 0 ||
      (note.integrate === 1 && note.integrate_specifics.trim())))
}
