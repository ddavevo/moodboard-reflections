import Dexie, { type Table } from 'dexie'
import { backup, type Pin, type Week } from './history.ts'
import { blank, complete } from './annotation.ts'
import { validSelection } from './selection.ts'

// One record per week keeps every reflection change atomic.
export const db = new Dexie('friday-reflection') as Dexie & {
  weeks:Table<Week,string>
  metadata:Table<{key:string,value:string},string>
}
db.version(1).stores({weeks:'start',metadata:'key'})

export function emptyWeek(start:string):Week {
  return {start,saved:null,completedAt:null,takeaway:'',pins:[],
    categories:[{id:1,name:'Miscellaneous',is_misc:1,rank:null}]}
}

export function pinsFor(week:Week) {
  return week.pins.filter(p=>p.active).map(({id,arena_block_id,type,title,source_url,image_url,created_at})=>
    ({id,arena_block_id,type,title,source_url,image_url,created_at}))
}

export async function update<T>(start:string, change:(week:Week)=>T) {
  return db.transaction('rw',db.weeks,async()=>{
    const week = await db.weeks.get(start)
    if (!week || week.completedAt) return
    const result = change(week)
    await db.weeks.put(week)
    return result
  })
}

export async function missingPinCount(start:string,incoming:Pin[]) {
  const known = new Set(pinsFor(await db.weeks.get(start) ?? emptyWeek(start)).map(p=>p.arena_block_id))
  return incoming.filter(p=>!known.has(p.arena_block_id)).length
}

export async function importWeek(start:string, incoming:Pin[]) {
  await db.transaction('rw',db.weeks,async()=>{
    const week = await db.weeks.get(start) ?? emptyWeek(start)
    if (week.completedAt) return
    const byBlock = new Map(week.pins.map(p=>[p.arena_block_id,p]))
    let id = 0
    for (const p of week.pins) {
      p.active = false
      id = Math.max(id,p.id)
    }
    for (const pin of incoming) {
      const existing = byBlock.get(pin.arena_block_id)
      if (existing) Object.assign(existing,pin,{active:true})
      else byBlock.set(pin.arena_block_id,{...pin,id:++id,active:true,category_id:null,rank:null})
    }
    week.pins = [...byBlock.values()].sort((a,b)=>b.created_at.localeCompare(a.created_at) || b.arena_block_id-a.arena_block_id)
    normalizeRanks(week)
    await db.weeks.put(week)
  })
}

function byRank(a:{rank:number|null},b:{rank:number|null}) {
  return (a.rank ?? 0)-(b.rank ?? 0)
}

export function normalizeRanks(week:Week) {
  const active = new Set(week.pins.filter(p=>p.active).map(p=>p.category_id))
  const top = new Map(week.categories.filter(c=>c.rank && active.has(c.id)).sort(byRank).map((c,i)=>[c.id,i+1]))
  for (const c of week.categories) c.rank = top.get(c.id) ?? null
  const counts = new Map<number,number>()
  for (const p of [...week.pins].sort(byRank)) {
    if (!p.rank || !p.active || !p.category_id || !top.has(p.category_id)) p.rank = null
    else {
      p.rank = (counts.get(p.category_id) ?? 0)+1
      counts.set(p.category_id,p.rank)
    }
  }
}

export async function restore(input:unknown) {
  const {weeks} = backup.parse(input)
  await db.transaction('rw',db.weeks,db.metadata,async()=>{
    await db.weeks.clear()
    await db.weeks.bulkAdd(weeks)
    await db.metadata.clear()
  })
}

export function sorting(week:Week) {
  const {categories,saved} = week
  const pins = week.pins.filter(p=>p.active)
  // Pin IDs keep the cursor stable if a later import changes the order.
  const cursor = pins.findIndex(pin => saved === 'sort:' + pin.id)
  const missing = pins.findIndex(pin => pin.category_id === null)
  const position = cursor >= 0 ? cursor : missing
  const groups = categories.filter(c => !c.is_misc).map(c => ({
    ...c, pins: pins.filter(p => p.category_id === c.id)
  }))
  const available = groups.filter(c => c.pins.length > 0)
  const categoryCount = Math.min(3, available.length)
  const top = available.filter(c => c.rank !== null).sort(byRank)
  const active = top.find(c => saved === 'pins:' + c.id)
  const incomplete = top.find(c => !validSelection(c.pins.filter(p => p.rank !== null).length, c.pins.length))
  const notes = top.flatMap(category => category.pins.filter(p => p.rank !== null)
    .sort(byRank).map(pin => ({
      pin, category:category.name, key:'annotate:'+pin.id, draft:pin.draft ?? blank
    })))
  // Older preview sessions must pass the new gates before resuming later steps.
  let screen = saved
  if (position >= 0) screen = 'sort:' + pins[position].id
  else if (!validSelection(top.length, categoryCount) || saved === 'categories') screen = 'categories'
  else if (active || incomplete) screen = 'pins:' + (active ?? incomplete)!.id
  else if (saved === 'pins') screen = 'pins:' + top[0].id
  else if (saved && notes.length && !notes.some(note => note.key === saved)) {
    const unfinished = notes.find(note => !complete(note.draft))
    if (unfinished || saved.startsWith('annotate')) screen = (unfinished ?? notes[0]).key
  }
  // Resume sessions paused on the former recap step.
  if (screen === 'recap') screen = 'takeaway'
  const groupIndex = top.findIndex(c => screen === 'pins:' + c.id)
  const group = top[groupIndex]
  const selected = group ? group.pins.filter(p => p.rank !== null).sort(byRank) : top
  const maximum = group ? Math.min(3, group.pins.length) : categoryCount
  const ready = validSelection(selected.length, maximum)
  return {notes, pins, categories, saved, position, missing, groups:available, top, group, groupIndex, screen, selected, maximum, ready}
}
