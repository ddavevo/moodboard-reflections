/**
 * Reflection answers
 *
 * Defines the questions a pin must have answered before the user can continue.
 *
 * Inputs:
 * - isReflectionComplete takes an Annotation with three written answers and an integration decision.
 *
 * Outputs:
 * - blank supplies initial values. isReflectionComplete returns true when the answers are ready.
 * - A yes decision also requires details about how to use the idea.
 *
 * Used by:
 * - ReflectOnPin, ReflectionReviewAndPractice, store.ts and reflection actions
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

export function isReflectionComplete(pinReflection: Annotation) {
  return Boolean(pinReflection.creative_language.trim() && pinReflection.why_effective.trim() &&
    pinReflection.how_to_expand.trim() && (pinReflection.integrate === 0 ||
      (pinReflection.integrate === 1 && pinReflection.integrate_specifics.trim())))
}
