/**
 * Browser storage and reflection progress
 *
 * Keeps one record per Monday and calculates what the user can do next.
 *
 * Inputs:
 * - start selects a week. 
 * - importWeek takes incoming pins. 
 * - update takes a change function.
 * - restore accepts backup data. 
 * - getReflectionState reads a Week
 * - getGroupPrioritiesAndReflections reads pins and groups.
 *
 * Manages:
 * - db.weeks holds the records. 
 * - db.metadata tracks information such as the last export.
 *
 * Outputs:
 * - getActivePins returns active previews. 
 * - getWeekGroups also handles older category records.
 * - getReflectionState returns the screen, groups, selections and notes used to render a step.
 *
 * Saves through:
 * - Dexie transactions in IndexedDB. 
 * - update skips completed weeks. 
 * - restore replaces all weeks.
 *
 * Used by:
 * - Pages, DataBackup, ReflectionReviewAndPractice and reflection actions
 */
import Dexie, { type Table } from 'dexie'
import { backup, legacyWeek, type Pin, type Week } from './history.ts'
import { blank, isReflectionComplete } from './annotation.ts'
import { isValidSelection } from './selection.ts'

// One record per week keeps every reflection change atomic.
export const db = new Dexie('friday-reflection') as Dexie & {
  weeks: Table<Week, string>
  metadata: Table<{ key: string, value: string }, string>
}
db.version(1).stores({ weeks: 'start', metadata: 'key' })
db.version(2).stores({ weeks: 'start', metadata: 'key' }).upgrade(async transaction => {
  await transaction.table('weeks').toCollection().modify((record, context) => {
    context.value = legacyWeek.parse(record)
  })
})

export function emptyWeek(start: string): Week {
  return {
    start,
    savedScreen: null,
    completedAt: null,
    weeklyTakeaway: '',
    pins: [],
    categories: [{
      id: 1,
      name: 'Miscellaneous',
      is_misc: 1,
      priorityRank: null
    }]
  }
}

export function getActivePins(week: Week) {
  return week.pins.filter(pinRecord => pinRecord.active).map(
    ({ id, arena_block_id, type, title, source_url, image_url, created_at }) =>
      ({ id, arena_block_id, type, title, source_url, image_url, created_at })
  )
}

// Read and write in one transaction so each change starts from the latest unfinished week.
export async function updateWeek<T>(start: string, change: (week: Week) => T) {
  return db.transaction('rw', db.weeks, async () => {
    const week = await db.weeks.get(start)
    if (!week || week.completedAt) return

    const result = change(week)
    await db.weeks.put(week)
    return result
  })
}

export async function missingPinCount(start: string, incoming: Pin[]) {
  const known = new Set(getActivePins(await db.weeks.get(start) ?? emptyWeek(start)).map(pinRecord => pinRecord.arena_block_id))
  return incoming.filter(pinRecord => !known.has(pinRecord.arena_block_id)).length
}

// Reuse local IDs for returning blocks so drafts survive a refresh. Missing blocks become inactive.
export async function importWeek(start: string, incoming: Pin[]) {
  await db.transaction('rw', db.weeks, async () => {
    const week = await db.weeks.get(start) ?? emptyWeek(start)
    if (week.completedAt) return
    
    const byBlock = new Map(week.pins.map(pinRecord => [pinRecord.arena_block_id, pinRecord]))
    let id = 0

    for (const pinRecord of week.pins) {
      pinRecord.active = false
      id = Math.max(id, pinRecord.id)
    }

    for (const pin of incoming) {
      const existing = byBlock.get(pin.arena_block_id)
      if (existing) Object.assign(existing, pin, { active: true })
      else byBlock.set(pin.arena_block_id,
        {
          ...pin,
          id: ++id,
          active: true,
          category_id: null,
          priorityRank: null
        })
    }

    week.pins = [...byBlock.values()].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.arena_block_id - a.arena_block_id)
    for (const pin of week.pins) if (!pin.active) pin.priorityRank = null
    if (week.pinGroups) {
      const active = new Set(week.pins.filter(pinRecord => pinRecord.active).map(pinRecord => pinRecord.id))
      const previous = week.layout?.positions ?? []
      if (previous.length !== active.size || previous.some(pinRecord => !active.has(pinRecord.id))) week.savedScreen = 'sort'
      for (const currentGroup of week.pinGroups) {
        currentGroup.pinIds = currentGroup.pinIds.filter(id => active.has(id))
        currentGroup.prioritizedPinIds = currentGroup.prioritizedPinIds.filter(id => active.has(id))
        if (!currentGroup.pinIds.length) currentGroup.priorityRank = null
      }
      week.pinGroups.filter(pinGroup => pinGroup.priorityRank).sort(byRank).forEach((pinGroup, i) => pinGroup.priorityRank = i + 1)
    }
    await db.weeks.put(week)
  })
}

function byRank(a: { priorityRank: number | null }, b: { priorityRank: number | null }) {
  return (a.priorityRank ?? 0) - (b.priorityRank ?? 0)
}

export async function restore(input: unknown) {
  const { weeks } = backup.parse(input)
  await db.transaction('rw', db.weeks, db.metadata, async () => {
    await db.weeks.clear()
    await db.weeks.bulkAdd(weeks)
    await db.metadata.clear()
  })
}

// Older weeks already contain the membership and pick order needed for review.
export function getWeekGroups(week: Week) {
  if (week.pinGroups) return week.pinGroups
  return week.categories.flatMap((c, i) => {
    const pins = week.pins.filter(pinRecord => pinRecord.active && pinRecord.category_id === c.id)
    if (c.is_misc || !pins.length) return []
    return [{
      uid: 'category-' + c.id,
      icon: i % 64,
      name: c.name,
      priorityRank: c.priorityRank,
      pinIds: pins.map(pinRecord => pinRecord.id),
      prioritizedPinIds: pins.filter(pinRecord => pinRecord.priorityRank).sort(byRank).map(pinRecord => pinRecord.id)
    }]
  })
}

// Treat savedScreen as a bookmark. Missing choices can send the user back to an earlier step.
export function getReflectionState(week: Week) {
  const { categories, savedScreen } = week
  const pins = week.pins.filter(pinRecord => pinRecord.active)
  const { groups, prioritizedGroups, pinReflections } = getGroupPrioritiesAndReflections(pins, getWeekGroups(week))
  let currentScreen = savedScreen
  const hasValidGroupSelection = isValidSelection(prioritizedGroups.length, groups.length) && prioritizedGroups.every(pinGroup => pinGroup.name)
  const incomplete = prioritizedGroups.find(pinGroup => !isValidSelection(pinGroup.prioritizedPinIds.length, pinGroup.pins.length))

  if (!groups.length || savedScreen?.startsWith('sort')) currentScreen = 'sort'
  else if (!hasValidGroupSelection || savedScreen === 'categories') currentScreen = 'categories'
  else if (!prioritizedGroups.some(pinGroup => savedScreen === 'pins:' + pinGroup.uid)) {
    const unfinished = pinReflections.find(reflection => !isReflectionComplete(reflection.draft))
    if (incomplete) currentScreen = 'pins:' + incomplete.uid
    else if (!pinReflections.some(reflection => savedScreen === reflection.key)) currentScreen = unfinished?.key ?? 'takeaway'
  }

  const currentGroupIndex = prioritizedGroups.findIndex(pinGroup => currentScreen === 'pins:' + pinGroup.uid)
  const currentGroup = prioritizedGroups[currentGroupIndex]
  const prioritizedItems = currentGroup ? currentGroup.pins.filter(pinRecord => pinRecord.priorityRank).sort(byRank) : prioritizedGroups
  const prioritizationLimit = Math.min(3, currentGroup ? currentGroup.pins.length : groups.length)
  const canContinue = currentGroup ? isValidSelection(prioritizedItems.length, prioritizationLimit) : hasValidGroupSelection
  return { pinReflections, pins, categories, savedScreen, groups, prioritizedGroups, currentGroup, currentGroupIndex, currentScreen, prioritizedItems, prioritizationLimit, canContinue }
}

// A pin can belong to several groups. Give it one note listing all groups that picked it.
export function getGroupPrioritiesAndReflections(pins: Week['pins'], pinGroups: NonNullable<Week['pinGroups']>) {
  const byId = new Map(pins.map(pinRecord => [pinRecord.id, pinRecord]))
  const groups = pinGroups.map((pinGroup, i) => ({
    uid: pinGroup.uid,
    prioritizedPinIds: pinGroup.prioritizedPinIds,
    priorityRank: pinGroup.priorityRank,
    id: i + 1,
    is_misc: 0,
    name: pinGroup.name.trim(),
    pins: pinGroup.pinIds.flatMap(id => {
      const pin = byId.get(id)
      return pin
        ? [{ ...pin, category_id: i + 1, priorityRank: pinGroup.prioritizedPinIds.indexOf(id) + 1 || null }]
        : []
    })
  }))

  const prioritizedGroups = groups.filter(pinGroup => pinGroup.priorityRank).sort(byRank)
  const pinReflections = prioritizedGroups.flatMap(pinGroup => pinGroup.pins.filter(pinRecord => pinRecord.priorityRank).sort(byRank).map(pin => ({
    pin,
    category: pinGroup.name,
    key: 'annotate:' + pin.id,
    draft: pin.draft ?? blank
  }))).filter((reflection, i, list) => list.findIndex(item => item.key === reflection.key) === i)
    .map(pinReflection => ({ ...pinReflection, category: prioritizedGroups.filter(pinGroup => pinGroup.prioritizedPinIds.includes(pinReflection.pin.id)).map(pinGroup => pinGroup.name).join(' · ') }))

  return { groups, prioritizedGroups, pinReflections }
}
