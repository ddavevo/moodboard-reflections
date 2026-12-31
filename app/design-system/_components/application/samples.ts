/**
 * Sample weeks, pins, groups and reflection references for ApplicationExamples.
 * Static fixtures only. No props, state, refs, network requests or saves.
 */
import { SortingBoard } from '@/app/reflection/_lib/sorting/sorting-board'
import { getGroupPrioritiesAndReflections } from '@/app/_lib/store'
import type { Group } from '@/app/_lib/history'

export const weeks = [
  { start: '2026-12-14', label: 'Dec 14–20 · Three pins' },
  { start: '2026-12-07', label: 'Dec 7–13 · Empty week' },
]

const artwork = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 200"><rect width="230" height="200" fill="#ede3ca"/><circle cx="145" cy="80" r="58" fill="#c56844"/><path d="M0 170L85 65L210 200H0" fill="#384e47"/></svg>'

export const pins = ['Evening light', 'Quiet spaces', 'Paper textures'].map((title, index) => ({
  id: index + 1, arena_block_id: -index - 1, title, active: true,
  type: index === 0 ? 'Image' : 'Text', created_at: weeks[0].start,
  image_url: index === 0 ? 'data:image/svg+xml,' + encodeURIComponent(artwork) : null,
  source_url: null, category_id: null, priorityRank: null,
}))

export const groups: Group[] = [
  { uid: 'light', name: 'Light', icon: 3, pinIds: [1, 2], prioritizedPinIds: [1], priorityRank: 1 },
  { uid: 'texture', name: 'Texture', icon: 10, pinIds: [3], prioritizedPinIds: [], priorityRank: null },
]

// Grid mode keeps the two example pins in normal document flow.
export const board = new SortingBoard(
  pins.slice(0, 2).map(pin => ({ id: pin.id, title: pin.title, image: null, url: null })),
  { groups }, 320, () => {}, () => {}
)
board.mode = 1
board.selected = [1]
board.state.active = 0

// Phrase colors and symbols come from the binder's group memberships.
export const { binder } = getGroupPrioritiesAndReflections(pins, [
  { ...groups[0], prioritizedPinIds: groups[0].pinIds },
])
