/**
 * Reflection choice limits
 *
 * Applies the same rule to choosing groups and choosing pins within a group.
 *
 * Inputs:
 * - count: Number chosen. available: Number of options.
 *
 * Outputs:
 * - isValidSelection returns a boolean. Choose one of one, one or two of two, or exactly three
 *   when at least three options are available. Zero options cannot pass.
 *
 * Used by:
 * - getReflectionState in store.ts and ReflectionReviewAndPractice
 */
export function isValidSelection(count: number, available: number) {
  if (available === 2) return count === 1 || count === 2
  return available > 0 && count === Math.min(3, available)
}
