/**
 * Saved records and backup validation
 *
 * Defines the shape of a saved week and checks references between its records.
 *
 * Inputs:
 * - backup.parse accepts a versioned object containing an array of weeks.
 *
 * Outputs:
 * - Exports Pin, Group, Layout and Week types. The backup schema rejects invalid records and
 *   duplicate week dates before a restore can overwrite local data.
 *
 * Used by:
 * - DataBackup, store.ts and code that works with saved records
 */
import { z } from 'zod'
import { monday } from './week.ts'

const id = z.int().positive()
const priorityRank = id.max(3).nullable()
const pin = z.object({
  arena_block_id: id,
  type: z.string(),
  title: z.string().nullable(),
  source_url: z.url({protocol: /^https?$/}).nullable(),
  image_url: z.url({protocol: /^https$/}).nullable(),
  created_at: z.string()
})

export type Pin = z.infer<typeof pin>
const pinIds = z.array(id).refine(values => new Set(values).size === values.length)
const group = z.object({
  uid: z.string().min(1),
  icon: z.int().min(0).max(63),
  name: z.string(),
  pinIds,
  prioritizedPinIds: pinIds,
  priorityRank
})

export type Group = z.infer<typeof group>
const layout = z.object({
  mode: z.int().min(0).max(1),
  filter: z.int().min(0).max(2),
  active: z.string().nullable(),
  x: z.number(),
  y: z.number(),
  z: z.number().positive(),
  gridZoom: z.number().positive(),
  scroll: z.number(),
  gridPinIds: pinIds.optional(),
  reviewed: pinIds,

  positions: z.array(z.object({
    id,
    x: z.number(), y:z.number(),
    edit: z.tuple([z.string(),z.string()]).optional()
  }))
})

export type Layout = z.infer<typeof layout>
const week = z.object({
  start: z.iso.date().refine(day => monday(day) === day),
  savedScreen: z.string().nullable(),
  completedAt: z.iso.datetime().nullable(),
  weeklyTakeaway: z.string(),
  pinGroups: z.array(group).optional(),
  layout: layout.optional(),

  categories: z.array(z.object({
    id,
    name: z.string().trim().min(1),
    is_misc: z.number().int().min(0).max(1),
    priorityRank})),

  pins: z.array(pin.extend({
    id,
    active: z.boolean(),
    category_id: id.nullable(),
    priorityRank,

    draft: z.object({
      creative_language: z.string(),
      why_effective: z.string(),
      how_to_expand: z.string(),
      integrate: z.union([z.literal(0),z.literal(1),z.null()]),
      integrate_specifics: z.string()
    }).optional()
  }))

}).refine(weekRecord => {
  const categories = new Map(weekRecord.categories.map(c => [c.id, c]))
  const legacyPrioritizedPins = weekRecord.pins.filter(pinRecord => pinRecord.priorityRank)
  const prioritizedGroups = weekRecord.categories.filter(c => c.priorityRank)
  const pinGroups = weekRecord.pinGroups ?? []
  const known = new Set(weekRecord.pins.map(pinRecord => pinRecord.id))
  const ranked = pinGroups.filter(pinGroup => pinGroup.priorityRank)

  return new Set(pinGroups.map(pinGroup => pinGroup.uid)).size === pinGroups.length
    && new Set(ranked.map(pinGroup=>pinGroup.priorityRank)).size===ranked.length
    && pinGroups.every(pinGroup => pinGroup.pinIds.every(i => known.has(i))
    && pinGroup.prioritizedPinIds.length <= 3
    && (!pinGroup.prioritizedPinIds.length || pinGroup.priorityRank)
    && pinGroup.prioritizedPinIds.every(i => pinGroup.pinIds.includes(i)))
    && categories.size === weekRecord.categories.length
    && weekRecord.categories.filter(c => c.is_misc).length === 1

    && new Set(weekRecord.categories.map(c => c.name.toLowerCase())).size === categories.size
    && new Set(weekRecord.pins.map(pinRecord => pinRecord.id)).size === weekRecord.pins.length
    && new Set(weekRecord.pins.map(pinRecord => pinRecord.arena_block_id)).size === weekRecord.pins.length
    && weekRecord.pins.every(pinRecord => pinRecord.category_id === null || categories.has(pinRecord.category_id))
    && prioritizedGroups.every(c => !c.is_misc)
    && new Set(prioritizedGroups.map(c => c.priorityRank)).size === prioritizedGroups.length
    && legacyPrioritizedPins.every(pinRecord => pinRecord.active && pinRecord.category_id && categories.get(pinRecord.category_id)?.priorityRank)
    && new Set(legacyPrioritizedPins.map(pinRecord => pinRecord.category_id+':'+pinRecord.priorityRank)).size === legacyPrioritizedPins.length
})

export type Week = z.infer<typeof week>
// Both IndexedDB and JSON backups used these shorter names in version 1.
// Carry the original IDs, choice order, layout and written answers into version 2.
const legacyRankedItem = z.looseObject({ rank: priorityRank })
  .transform(({ rank, ...item }) => ({ ...item, priorityRank: rank }))

const legacyGroup = z.looseObject({ ids: pinIds, picks: pinIds, rank: priorityRank })
  .transform(({ ids, picks, rank, ...group }) => ({
    ...group, pinIds: ids, prioritizedPinIds: picks, priorityRank: rank
  }))

export const legacyWeek = z.looseObject({
  saved: z.string().nullable(),
  takeaway: z.string(),
  visual: z.array(legacyGroup).optional(),
  pins: z.array(legacyRankedItem),
  categories: z.array(legacyRankedItem)
}).transform(({ saved, takeaway, visual, ...record }) => ({
  ...record, savedScreen: saved, weeklyTakeaway: takeaway, pinGroups: visual
}))

const currentBackup = z.object({
  version: z.literal(2),
  weeks: z.array(week).refine(rows => new Set(rows.map(w => w.start)).size === rows.length)
})

// Validate converted records with the same rules as new exports before replacing any data.
export const backup = z.preprocess(input => {
  if (input && typeof input === 'object' && 'version' in input && input.version === 1) {
    const converted = z.object({ weeks: z.array(legacyWeek) }).safeParse(input)
    if (converted.success) return { version: 2, weeks: converted.data.weeks }
  }
  return input
}, currentBackup)
