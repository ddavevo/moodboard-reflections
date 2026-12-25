// Apply the same choice limits to groups and to pins within a group.
export function validSelection(count: number, available: number) {
  if (available === 2) return count === 1 || count === 2
  return available > 0 && count === Math.min(3, available)
}
