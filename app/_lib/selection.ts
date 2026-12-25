/**
 * Reflection choice limits
 *
 * Applies the same rule to choosing groups and choosing pins within a group.
 *
 * Inputs:
 * - count: Number chosen. available: Number of options.
 *
 * Outputs:
 * - validSelection returns a boolean. Choose one of one, one or two of two, or exactly three
 *   when at least three options are available. Zero options cannot pass.
 *
 * Used by:
 * - sorting in store.ts and Walkthrough
 */
export function validSelection(count: number, available: number) {
  if (available === 2) return count === 1 || count === 2
  return available > 0 && count === Math.min(3, available)
}
