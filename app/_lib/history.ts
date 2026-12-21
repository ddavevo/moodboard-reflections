import { z } from 'zod'
import { monday } from './week.ts'

const id = z.int().positive()
const rank = id.max(3).nullable()
const pin = z.object({
  arena_block_id:id, type:z.string(), title:z.string().nullable(),
  source_url:z.url({protocol:/^https?$/}).nullable(),
  image_url:z.url({protocol:/^https$/}).nullable(), created_at:z.string()
})
export type Pin = z.infer<typeof pin>
const week = z.object({
  start:z.iso.date().refine(day=>monday(day)===day),
  saved:z.string().nullable(), completedAt:z.iso.datetime().nullable(), takeaway:z.string(),
  categories:z.array(z.object({id,name:z.string().trim().min(1),is_misc:z.number().int().min(0).max(1),rank})),
  pins:z.array(pin.extend({id,active:z.boolean(),category_id:id.nullable(),rank,
    draft:z.object({
      creative_language:z.string(),why_effective:z.string(),how_to_expand:z.string(),
      integrate:z.union([z.literal(0),z.literal(1),z.null()]),integrate_specifics:z.string()
    }).optional()
  }))
}).refine(w=>{
  const categories = new Map(w.categories.map(c=>[c.id,c]))
  const picks = w.pins.filter(p=>p.rank)
  const top = w.categories.filter(c=>c.rank)
  return categories.size===w.categories.length && w.categories.filter(c=>c.is_misc).length===1 &&
    new Set(w.categories.map(c=>c.name.toLowerCase())).size===categories.size &&
    new Set(w.pins.map(p=>p.id)).size===w.pins.length &&
    new Set(w.pins.map(p=>p.arena_block_id)).size===w.pins.length &&
    w.pins.every(p=>p.category_id===null || categories.has(p.category_id)) &&
    top.every(c=>!c.is_misc) && new Set(top.map(c=>c.rank)).size===top.length &&
    picks.every(p=>p.active && p.category_id && categories.get(p.category_id)?.rank) &&
    new Set(picks.map(p=>p.category_id+':'+p.rank)).size===picks.length
})
export type Week = z.infer<typeof week>
export const backup = z.object({
  version:z.literal(1),weeks:z.array(week).refine(rows=>new Set(rows.map(w=>w.start)).size===rows.length)
})
