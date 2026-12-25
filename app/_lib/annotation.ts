// Define one pin’s answers and the conditions for moving past its reflection.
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
