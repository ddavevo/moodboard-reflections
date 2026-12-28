/**
 * Pin and group reflection answers
 *
 * Inputs: A saved or editable draft, including earlier four-question reflections.
 * Outputs: The backup schema, empty two-question draft and completion check.
 * Used by: history, store, reflection actions, ReflectOnPin and ReflectionReviewAndPractice.
 * Storage: The editor saves the draft on its pin or by group UID on the week.
 */
import { z } from 'zod'

const pinReflection = z.object({
  observation: z.string(),
  contributingFactors: z.string()
})

const legacyAnnotation = z.object({
  creative_language: z.string(),
  why_effective: z.string(),
  how_to_expand: z.string(),
  integrate: z.union([z.literal(0), z.literal(1), z.null()]),
  integrate_specifics: z.string()
})

export const annotation = z.union([pinReflection, legacyAnnotation])
export type Annotation = z.infer<typeof annotation>
export const blank: z.infer<typeof pinReflection> = { observation: '', contributingFactors: '' }

export function isReflectionComplete(draft: Annotation) {
  if ('observation' in draft) return Boolean(draft.observation.trim() && draft.contributingFactors.trim())
  return Boolean(draft.creative_language.trim() && draft.why_effective.trim() &&
    draft.how_to_expand.trim() && (draft.integrate === 0 ||
      (draft.integrate === 1 && draft.integrate_specifics.trim())))
}

export const groupReflection = z.object({
  observation: z.string(),
  differences: z.string()
})
export type GroupReflectionDraft = z.infer<typeof groupReflection>

export function isGroupReflectionComplete(draft: GroupReflectionDraft) {
  return Boolean(draft.observation.trim() && draft.differences.trim())
}
