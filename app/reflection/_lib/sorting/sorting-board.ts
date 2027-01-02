/**
 * SortingBoard — Interactive sorting model
 *
 * Tracks the workspace while the user moves pins and edits groups.
 *
 * Inputs:
 * - source: Display items. initial: Saved groups and optional layout. width: Available space.
 * - refresh asks React to redraw. submit continues and optional persist saves progress.
 *
 * Manages:
 * - state holds grid order, positions, groups and review progress. selected holds highlighted indexes.
 * - mode and filter control the view. history stores undo snapshots. dialog and toast show
 *   feedback.
 *
 * Outputs:
 * - Converts temporary pin indexes back to local pin IDs for the membership and layout
 *   callbacks.
 *
 * Saves through:
 * - SortPins connects submit and persist to the parent callbacks.
 *
 * Used by:
 * - SortPins, its controls and gesture handlers
 */
import type { Layout } from '../../../_lib/history'
import type { BoardState, Dialog, Initial, Save, Source } from './types'
import { BoardHistory } from './history'
import { label, nextIcon } from './icons'
import { reorder, toggle } from './selection'

// Keep the numeric values used by saved layouts.
export const pinFilters = { Grouped: 4, Unreviewed: 1, Shared: 2 } as const

type PinFilter = 0 | typeof pinFilters[keyof typeof pinFilters]

const historyInset = 74

export class SortingBoard {
  state: BoardState
  mode: number
  filter: PinFilter
  selected: number[] = []
  history = new BoardHistory()
  dialog: Dialog | null = null
  toast = ''
  private pending?: ReturnType<typeof setTimeout>
  private messageTimer?: ReturnType<typeof setTimeout>
  private edits = new Map<number, [string, string]>()

  constructor(readonly source: Source[], initial: Initial, width: number,
    readonly refresh: () => void, private submit: Save, readonly persist?: Save) {
    const { layout } = initial
    const index = new Map(source.map((p, i) => [p.id, i]))
    const indices = (pinIds: number[]) => pinIds.filter(id => index.has(id)).map(id => index.get(id)!)
    const saved = new Map(layout?.positions.map(p => [p.id, p]))
    const columns = Math.max(1, Math.floor(width / 182))
    let bottom = 0
    for (const p of saved.values()) bottom = Math.max(bottom, p.y + 222)
    const positions = source.map(({ id }, i) => {
      const p = saved.get(id)
      if (p?.edit) this.edits.set(i, p.edit)
      return p ? { x: p.x, y: p.y } : { x: i % columns * 180, y: bottom + Math.floor(i / columns) * 222 }
    })
    const groups = initial.groups.map(({ uid, name, icon, pinIds }) => ({ uid, name, icon, members: indices(pinIds) }))
    this.mode = layout?.mode ?? 0
    // Reopen older multi-filter views with all pins visible.
    this.filter = Object.values(pinFilters).find(value => value === layout?.filter) ?? 0
    this.state = {
      gridPinIndexes: [...new Set([...indices(layout?.gridPinIds ?? []), ...source.keys()])],
      groups, positions, active: groups.findIndex(g => g.uid === layout?.active),
      reviewed: indices(layout?.reviewed ?? []), scroll: layout?.scroll ?? 0,
      x: layout?.x ?? 32, y: layout?.y ?? historyInset, z: layout?.z ?? 1, gridZoom: layout?.gridZoom ?? 1
    }
  }

  title(i: number) { return this.edits.get(i)?.[0] || this.source[i].title || 'Study ' + (i + 1) }
  get groups() { return this.state.groups }
  get active() { return this.groups[this.state.active] }
  memberships(i: number) { return this.groups.filter(g => g.members.includes(i)) }
  reviewed(i: number) { return this.state.reviewed.includes(i) || this.groups.some(g => g.members.includes(i)) }

  matchesFilter(i: number) {
    switch (this.filter) {
      case pinFilters.Grouped: return this.memberships(i).length > 0
      case pinFilters.Shared: return this.memberships(i).length > 1
      case pinFilters.Unreviewed: return !this.reviewed(i)
      default: return true
    }
  }

  setFilter(filter: PinFilter) {
    this.filter = filter
    this.selected = []
    this.changed()
  }

  private write(callback: Save, advance = false) {
    clearTimeout(this.pending)
    this.pending = undefined
    const { x, y, z, gridZoom, scroll, reviewed, positions } = this.state
    const pinId = (i: number) => this.source[i].id
    const layout: Layout = {
      x, y, z, gridZoom, scroll, mode: this.mode, filter: this.filter, active: this.active?.uid ?? null,
      gridPinIds: this.state.gridPinIndexes.map(pinId),
      reviewed: reviewed.map(pinId),
      positions: positions.map((p, i) => ({ ...p, id: pinId(i), edit: this.edits.get(i) }))
    }
    const groups = this.groups.filter(g => !advance || g.members.length)
      .map(({ uid, name, icon, members }) => ({ uid, name, icon, pinIds: members.map(pinId) }))
    callback(groups, layout)
  }

  save = () => { if (this.persist) this.write(this.persist) }
  flushPending = () => { if (this.pending) this.save() }
  saveView() {
    if (!this.persist) return
    clearTimeout(this.pending)
    this.pending = setTimeout(this.save, 120)
  }
  destroy() {
    clearTimeout(this.pending)
    clearTimeout(this.messageTimer)
  }
  syncNames(names: Map<string, string>) {
    for (const g of this.groups) g.name = names.get(g.uid) ?? g.name
    this.refresh()
  }
  message(text: string) {
    this.toast = text
    clearTimeout(this.messageTimer)
    this.messageTimer = setTimeout(() => { this.toast = ''; this.refresh() }, 2300)
    this.refresh()
  }
  show(dialog: Dialog | null) { this.dialog = dialog; this.refresh() }
  changed() { this.save(); this.refresh() }
  change(edit: () => void, clear = true) {
    this.history.record(this.state)
    edit()
    if (clear) this.selected = []
    this.dialog = null
    this.changed()
  }
  organizeSelection(board: HTMLElement) {
    if (this.selected.length < 2) return false
    if (this.mode) {
      // Reveal the selection even when the pins are already first.
      if (this.state.scroll) this.state = { ...this.state, scroll: 0 }
      const order = this.state.gridPinIndexes.filter(i => this.matchesFilter(i))
      const selected = new Set(this.selected)
      const moving = order.filter(i => selected.has(i))
      return this.reorderGrid(order, moving, 0)
    }
    const { positions } = this.state
    const order = [...this.selected].sort((a, b) =>
      positions[a].y - positions[b].y || positions[a].x - positions[b].x)
    const columns = Math.ceil(Math.sqrt(order.length))
    const rows = Math.ceil(order.length / columns)
    // Center the new rows on the old bounds in canvas coordinates.
    const xs = order.map(i => positions[i].x)
    const ys = order.map(i => positions[i].y)
    const left = (Math.min(...xs) + Math.max(...xs) - (columns - 1) * 180) / 2
    const top = (Math.min(...ys) + Math.max(...ys) - (rows - 1) * 222) / 2
    const next = order.map((i, j) => ({
      i, x: left + j % columns * 180, y: top + Math.floor(j / columns) * 222
    }))
    // Fit only the organized cards, with room for the floating controls on both edges.
    const width = (columns - 1) * 180 + 160
    const height = (rows - 1) * 222 + 200
    const w = board.clientWidth, h = board.clientHeight
    const inset = Math.min(historyInset, h / 4)
    const z = Math.max(.01, Math.min(4, (w - 40) / width, (h - 2 * inset) / height))
    const x = w / 2 - (left + width / 2) * z
    const y = h / 2 - (top + height / 2) * z
    if (this.state.x === x && this.state.y === y && this.state.z === z &&
        next.every(({ i, x, y }) => positions[i].x === x && positions[i].y === y)) return false
    this.change(() => {
      Object.assign(this.state, { x, y, z })
      for (const { i, x, y } of next) positions[i] = { x, y }
    }, false)
    return true
  }
  organizeAllPins(board: HTMLElement) {
    const { gridPinIndexes, positions } = this.state
    // Give each group two consecutive slots, exclusive pins then shared pins.
    const ranks = new Map<number, number>()
    this.groups.forEach((group, j) => {
      for (const i of group.members) {
        const first = ranks.get(i)
        if (first === undefined) ranks.set(i, 2 * j)
        else if (first % 2 === 0) ranks.set(i, first + 1)
      }
    })
    const ungrouped = 2 * this.groups.length
    for (const i of this.state.reviewed) {
      if (!ranks.has(i)) ranks.set(i, ungrouped)
    }
    const rank = (i: number) => ranks.get(i) ?? ungrouped + 1
    // Preserve the current reading order within each group and review status.
    const order = this.mode ? [...gridPinIndexes] : [...positions.keys()].sort((a, b) =>
      positions[a].y - positions[b].y || positions[a].x - positions[b].x)
    order.sort((a, b) => rank(a) - rank(b))
    if (this.mode) {
      if (order.some((i, j) => i !== gridPinIndexes[j])) {
        this.change(() => { this.state.gridPinIndexes = order }, false)
      }
      board.scrollTop = 0
      return
    }
    const columns = Math.max(1, Math.floor((board.clientWidth - 20) / 180))
    this.change(() => {
      order.forEach((i, j) => {
        positions[i] = { x: j % columns * 180, y: Math.floor(j / columns) * 222 }
      })
      Object.assign(this.state, { x: 20, y: historyInset, z: 1 })
    }, false)
  }
  reorderGrid(visible: number[], moving: number[], slot: number) {
    const selected = new Set(moving)
    const keep = (i: number) => !selected.has(i)
    const next = [...visible.slice(0, slot).filter(keep), ...moving, ...visible.slice(slot).filter(keep)]
    if (next.every((i, j) => i === visible[j])) return false
    // Keep filtered-out pins in their original slots.
    const shown = new Set(visible)
    this.change(() => {
      let j = 0
      this.state.gridPinIndexes = this.state.gridPinIndexes.map(i => shown.has(i) ? next[j++] : i)
    }, false)
    return true
  }
  restore(direction: 'undo' | 'redo') {
    const saved = this.history.restore(this.state, direction)
    if (!saved) return
    this.state = saved
    this.selected = []
    this.changed()
  }
  pick(i: number) { this.selected = toggle(this.selected, i); this.refresh() }
  add(j: number, pinIndexes = this.selected) {
    if (!pinIndexes.length) return
    this.change(() => {
      if (j === this.groups.length) {
        this.groups.push({ uid: crypto.randomUUID(), name: '', icon: nextIcon(this.groups), members: [] })
        this.state.active = j
      }
      const group = this.groups[j]
      group.members = [...new Set([...group.members, ...pinIndexes])]
      this.state.reviewed = this.state.reviewed.filter(i => !pinIndexes.includes(i))
    })
    this.message('Added to ' + label(this.groups[j]))
  }
  removePin(j: number, i: number) {
    const group = this.groups[j]
    this.change(() => { group.members = group.members.filter(id => id !== i) })
    this.message('Removed from ' + label(group) + ' · Undo available')
  }
  moveGroup(from: number, to: number) {
    if (from === to) return
    const active = this.active
    this.change(() => {
      const [group] = this.groups.splice(from, 1)
      this.groups.splice(to, 0, group)
      this.state.active = this.groups.indexOf(active)
    }, false)
  }
  movePin(j: number, i: number, before?: number) {
    const group = this.groups[j]
    if (before !== i) this.change(() => { group.members = reorder(group.members, i, before) })
  }
  removeGroup(j: number) {
    this.change(() => {
      this.groups.splice(j, 1)
      if (this.state.active === j) this.state.active = -1
      else if (this.state.active > j) this.state.active--
    })
  }
  markReviewed() {
    this.change(() => this.state.reviewed.push(...this.selected.filter(i => !this.reviewed(i))))
  }
  advance() {
    if (!this.groups.some(g => g.members.length)) return this.message('Group at least one pin to continue.')
    const count = this.source.filter((_, i) => !this.memberships(i).length).length
    if (count) this.show({ kind: 'continue', count })
    else this.finish()
  }
  finish() {
    this.show(null)
    this.write(this.submit, true)
  }
  zoom(mult: number, board: HTMLElement) {
    const d = this.state
    const w = board.clientWidth, h = board.clientHeight
    if (this.mode) d.gridZoom = mult ? Math.max(.55, Math.min(2, d.gridZoom * mult)) : 1
    else if (!mult) {
      const xs = d.positions.map(p => p.x), ys = d.positions.map(p => p.y)
      const x = Math.min(...xs), y = Math.min(...ys)
      d.z = Math.max(.01, Math.min((w - 40) / (Math.max(...xs) - x + 160), (h - historyInset - 20) / (Math.max(...ys) - y + 200)))
      d.x = 20 - x * d.z
      d.y = historyInset - y * d.z
    } else {
      const old = d.z
      d.z = Math.max(.05, Math.min(4, old * mult))
      d.x = w / 2 + (d.x - w / 2) * d.z / old
      d.y = h / 2 + (d.y - h / 2) * d.z / old
    }
    this.changed()
  }
}
