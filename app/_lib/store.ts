/**
 * Browser storage and reflection progress
 *
 * Keeps one record per Monday and calculates what the user can do next.
 *
 * Inputs:
 * - start selects a week. importWeek takes incoming pins. update takes a change function.
 * - restore accepts backup data. sorting reads a Week and visualState reads pins and groups.
 *
 * Manages:
 * - db.weeks holds the records. db.metadata tracks information such as the last export.
 *
 * Outputs:
 * - pinsFor returns active previews. groupsFor also handles older category records.
 * - sorting returns the screen, groups, selections and notes used to render a step.
 *
 * Saves through:
 * - Dexie transactions in IndexedDB. update skips completed weeks. restore replaces all weeks.
 *
 * Used by:
 * - Pages, DataBackup, Walkthrough and reflection actions
 */
import Dexie, { type Table } from 'dexie'
import { backup, type Pin, type Week } from './history.ts'
import { blank, complete } from './annotation.ts'
import { validSelection } from './selection.ts'

// One record per week keeps every reflection change atomic.
export const db = new Dexie('friday-reflection') as Dexie & {
  weeks: Table<Week, string>
  metadata: Table<{key: string, value: string}, string>
}
db.version(1).stores({weeks:'start', metadata:'key'})

export function emptyWeek(start: string): Week {
  return {
    start,
    saved: null,
    completedAt: null,
    takeaway: '',
    pins:[],
    categories:[{
      id: 1,
      name: 'Miscellaneous',
      is_misc: 1,
      rank: null
    }]}
}

export function pinsFor(week: Week) {
  return week.pins.filter(p => p.active).map(
    ({id, arena_block_id, type, title, source_url, image_url, created_at}) =>
    ({id, arena_block_id, type, title, source_url, image_url, created_at})
  )
}

// Read and write in one transaction so each change starts from the latest unfinished week.
export async function update<T>(start: string, change: (week: Week) => T) {
  return db.transaction('rw', db.weeks, async() => {
    const week = await db.weeks.get(start)
    if (!week || week.completedAt) return
    
    const result = change(week)
    await db.weeks.put(week)
    return result
  })
}

export async function missingPinCount(start: string, incoming: Pin[]) {
  const known = new Set(pinsFor(await db.weeks.get(start) ?? emptyWeek(start)).map(p => p.arena_block_id))
  return incoming.filter(p => !known.has(p.arena_block_id)).length
}

// Reuse local IDs for returning blocks so drafts survive a refresh. Missing blocks become inactive.
export async function importWeek(start: string, incoming: Pin[]) {
  await db.transaction('rw', db.weeks, async() => {
    const week = await db.weeks.get(start) ?? emptyWeek(start)
    if (week.completedAt) return
    const byBlock = new Map(week.pins.map(p => [p.arena_block_id, p]))
    let id = 0

    for (const p of week.pins) {
      p.active = false
      id = Math.max(id, p.id)
    }

    for (const pin of incoming) {
      const existing = byBlock.get(pin.arena_block_id)
      if (existing) Object.assign(existing,pin, {active: true})
      else byBlock.set(pin.arena_block_id, 
        {...pin, 
          id: ++id, 
          active: true, 
          category_id: null, 
          rank: null
        })
    }

    week.pins = [...byBlock.values()].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.arena_block_id-a.arena_block_id)
    for (const pin of week.pins) if (!pin.active) pin.rank = null
    if (week.visual) {
      const active = new Set(week.pins.filter(p => p.active).map(p => p.id))
      const previous = week.layout?.positions ?? []
      if (previous.length! == active.size || previous.some(p => !active.has(p.id))) week.saved = 'sort'
      for (const group of week.visual) {
        group.ids = group.ids.filter(id => active.has(id))
        group.picks = group.picks.filter(id => active.has(id))
        if (!group.ids.length) group.rank = null
      }
      week.visual.filter(g => g.rank).sort(byRank).forEach((g, i) => g.rank = i + 1)
    }
    await db.weeks.put(week)
  })
}

function byRank(a: {rank: number | null}, b: {rank: number | null}) {
  return (a.rank ?? 0)-(b.rank ?? 0)
}

export async function restore(input: unknown) {
  const {weeks} = backup.parse(input)
  await db.transaction('rw', db.weeks, db.metadata, async() => {
    await db.weeks.clear()
    await db.weeks.bulkAdd(weeks)
    await db.metadata.clear()
  })
}

// Older weeks already contain the membership and pick order needed for review.
export function groupsFor(week: Week) {
  if (week.visual) return week.visual
  return week.categories.flatMap((c, i) => {
    const pins = week.pins.filter(p => p.active && p.category_id === c.id)
    if (c.is_misc || !pins.length) return []
    return [{
      uid: 'category-'+c.id, 
      icon: i%64, 
      name: c.name, 
      rank: c.rank,
      ids: pins.map(p => p.id), 
      picks: pins.filter(p => p.rank).sort(byRank).map(p => p.id)}]
  })
}

// Treat saved as a bookmark. Missing choices can send the user back to an earlier step.
export function sorting(week: Week) {
  const {categories, saved} = week
  const pins = week.pins.filter(p => p.active)
  const {groups, top, notes} = visualState(pins, groupsFor(week))
  let screen = saved
  const chosen = validSelection(top.length, groups.length) && top.every(g => g.name)
  const incomplete = top.find(g => !validSelection(g.picks.length, g.pins.length))
  
  if (!groups.length || saved?.startsWith('sort')) screen = 'sort'
  else if (!chosen || saved === 'categories') screen = 'categories'
  else if (!top.some(g => saved === 'pins:'+g.uid)) {
    const unfinished = notes.find(n => !complete(n.draft))
    if (incomplete) screen = 'pins:'+incomplete.uid
    else if (!notes.some(n => saved === n.key)) screen = unfinished?.key ?? 'takeaway'
  }

  const groupIndex = top.findIndex(g => screen === 'pins:'+g.uid)
  const group = top[groupIndex]
  const selected = group ? group.pins.filter(p => p.rank).sort(byRank) : top
  const maximum = Math.min(3, group ? group.pins.length : groups.length)
  const ready = group ? validSelection(selected.length,maximum) : chosen
  return { notes, pins, categories, saved, groups, top, group, groupIndex, screen, selected, maximum, ready }
}

// A pin can belong to several groups. Give it one note listing all groups that picked it.
export function visualState(pins: Week['pins'], visual: NonNullable<Week['visual']>) {
  const byId = new Map(pins.map(p => [p.id, p]))
  const groups = visual.map((g, i) => ({
    uid: g.uid,
    picks: g.picks,
    rank: g.rank, 
    id: i+1,
    is_misc: 0,
    name: g.name.trim(),
    pins: g.ids.flatMap(id => {
      const pin = byId.get(id)
      return pin 
      ? [{...pin, category_id: i+1, rank: g.picks.indexOf(id)+1 || null}] 
      : []
    })
  }))

  const top = groups.filter(g => g.rank).sort(byRank)
  const notes = top.flatMap(g => g.pins.filter(p => p.rank).sort(byRank).map(pin => ({
    pin,
    category: g.name,
    key: 'annotate:'+pin.id,
    draft: pin.draft ?? blank
  }))).filter((n, i, list) => list.findIndex(item => item.key === n.key) === i)
    .map(note => ({...note, category: top.filter(g => g.picks.includes(note.pin.id)).map(g => g.name).join(' · ')}))
  
    return {groups, top, notes}
}
