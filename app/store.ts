import { blank, complete, type Annotation } from './annotation.ts'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { localDay, shift } from './week.ts'

mkdirSync('data/images', { recursive: true })
const db = new DatabaseSync('data/reflection.sqlite')
db.exec(`
  CREATE TABLE IF NOT EXISTS weeks (
    id INTEGER PRIMARY KEY, start_date TEXT UNIQUE NOT NULL,
    status TEXT DEFAULT 'in_progress', takeaway_text TEXT
  );
  CREATE TABLE IF NOT EXISTS pins (
    id INTEGER PRIMARY KEY, arena_block_id INTEGER UNIQUE NOT NULL,
    type TEXT, title TEXT, source_url TEXT, image_url TEXT,
    created_at TEXT NOT NULL, week_id INTEGER REFERENCES weeks(id)
  );
`)

// Upgrade existing boards without replacing weeks or their pins.
const columns = db.prepare('PRAGMA table_info(weeks)').all()
for (const [name, definition] of Object.entries({
  reflection_status: `TEXT NOT NULL DEFAULT 'not_started'
    CHECK (reflection_status IN ('not_started', 'in_progress', 'complete'))`,
  current_step: 'TEXT',
  completed_at: 'TEXT'
})) {
  if (!columns.some(column => column.name === name)) {
    db.exec(`ALTER TABLE weeks ADD COLUMN ${name} ${definition}`)
  }
}

type Pin = {
  arena_block_id: number
  type: string
  title: string | null
  source_url: string | null
  image_url: string | null
  created_at: string
}

export function pinsFor(start: string) {
  return db.prepare(`SELECT pins.* FROM pins JOIN weeks ON weeks.id = pins.week_id
    WHERE start_date = ? ORDER BY created_at DESC, arena_block_id DESC`).all(start) as (Pin & {id:number})[]
}

async function cacheImage(id: number, url: string | null) {
  if (!url || !Number.isSafeInteger(id)) return
  const host = new URL(url).hostname
  if (!['images.are.na','d2w9rnfcy7mm78.cloudfront.net'].includes(host)) return
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: 'error' })
    const format = response.headers.get('content-type')?.split(';')[0].split('/')[1]
    if (response.ok && format && ['jpeg','png','webp','gif','avif'].includes(format))
      writeFileSync(`data/images/${id}.${format}`, Buffer.from(await response.arrayBuffer()))
  } catch {
    // Keep the remote URL when the preview download fails.
    console.warn('Could not cache image', id)
  }
}

export async function importWeek(start: string) {
  const { ARENA_CHANNEL_SLUG: slug, ARENA_TOKEN: token } = process.env
  if (!slug || !token) throw Error('Missing Are.na configuration')
  const end = shift(start, 7)
  const pins: Pin[] = []
  for (let page = 1; ; page++) {
    const url = new URL(`https://api.are.na/v3/channels/${encodeURIComponent(slug)}/contents`)
    url.search = new URLSearchParams({page: String(page), per:'100', sort:'created_at_desc'}).toString()
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` }, cache:'no-store', signal: AbortSignal.timeout(30000)
    })
    if (!response.ok) throw Error(`Are.na HTTP ${response.status}`)
    const {data, meta} = await response.json()
    if (!Array.isArray(data) || typeof meta?.has_more_pages !== 'boolean') throw Error('Unexpected response')
    for (const block of data) {
      if (block.base_type === 'Channel' || block.type === 'Channel') continue
      const day = localDay(new Date(block.created_at))
      if (day < start || day >= end) continue
      const source = block.source?.url ?? block.embed?.source_url ?? block.embed?.url
      const image = block.image?.medium?.src ?? block.image?.src ?? block.embed?.thumbnail_url
      pins.push({
        arena_block_id: block.id, type: block.type, title: block.title ?? null,
        source_url: /^https?:\/\//i.test(source) && URL.canParse(source) ? source : null,
        image_url: /^https:\/\//i.test(image) && URL.canParse(image) ? image : null,
        created_at: block.created_at
      })
    }
    if (!meta.has_more_pages) break
  }

  for (const pin of pins) await cacheImage(pin.arena_block_id, pin.image_url)

  // Save only after all pages arrive. Reimporting preserves pin IDs.
  db.exec('BEGIN')
  try {
    db.prepare('INSERT OR IGNORE INTO weeks(start_date) VALUES (?)').run(start)
    const save = db.prepare(`INSERT INTO pins
      (arena_block_id,type,title,source_url,image_url,created_at,week_id)
      VALUES (?,?,?,?,?,?,(SELECT id FROM weeks WHERE start_date=?))
      ON CONFLICT(arena_block_id) DO UPDATE SET title=excluded.title, type=excluded.type,
        source_url=excluded.source_url, image_url=excluded.image_url`)
    for (const p of pins)
      save.run(p.arena_block_id,p.type,p.title,p.source_url,p.image_url,p.created_at,start)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function reflectionStep(start: string) {
  return db.prepare(`SELECT current_step FROM weeks
    WHERE start_date = ? AND reflection_status = 'in_progress'`).get(start)?.current_step as string | undefined
}

export function saveStep(start: string, step: string, previous: string | null) {
  // A stale tab should never move a newer session backwards.
  db.prepare(`UPDATE weeks SET reflection_status = 'in_progress', current_step = ?
    WHERE start_date = ? AND current_step IS ? AND reflection_status != 'complete'
    AND EXISTS (SELECT 1 FROM pins WHERE week_id = weeks.id)`).run(step, start, previous)
}

db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY, week_id INTEGER NOT NULL REFERENCES weeks(id),
    name TEXT NOT NULL COLLATE NOCASE, is_misc INTEGER NOT NULL DEFAULT 0,
    is_top INTEGER NOT NULL DEFAULT 0, rank INTEGER CHECK(rank BETWEEN 1 AND 3),
    UNIQUE(week_id, name)
  );
  CREATE TABLE IF NOT EXISTS pin_assignments (
    pin_id INTEGER PRIMARY KEY REFERENCES pins(id),
    category_id INTEGER NOT NULL REFERENCES categories(id)
  );
  CREATE TABLE IF NOT EXISTS annotations (
    pin_id INTEGER PRIMARY KEY REFERENCES pins(id),
    creative_language TEXT NOT NULL, why_effective TEXT NOT NULL, how_to_expand TEXT NOT NULL,
    integrate INTEGER CHECK(integrate IN (0,1)), integrate_specifics TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS prioritized_pins (
    pin_id INTEGER PRIMARY KEY REFERENCES pins(id),
    category_id INTEGER NOT NULL REFERENCES categories(id),
    rank INTEGER NOT NULL CHECK(rank BETWEEN 1 AND 3),
    UNIQUE(category_id,rank)
  );
  INSERT OR IGNORE INTO categories(week_id, name, is_misc)
    SELECT id, 'Miscellaneous', 1 FROM weeks;
  CREATE TRIGGER IF NOT EXISTS week_misc AFTER INSERT ON weeks BEGIN
    INSERT INTO categories(week_id,name,is_misc) VALUES(NEW.id,'Miscellaneous',1);
  END;
`)

function validSelection(count:number, available:number) {
  if (available === 2) return count === 1 || count === 2
  return available > 0 && count === Math.min(3, available)
}

export function sorting(start: string) {
  const pins = db.prepare(`SELECT pins.*, pin_assignments.category_id, prioritized_pins.rank FROM pins
    JOIN weeks ON weeks.id = pins.week_id
    LEFT JOIN pin_assignments ON pins.id = pin_assignments.pin_id
    LEFT JOIN prioritized_pins ON pins.id = prioritized_pins.pin_id
    WHERE start_date = ? ORDER BY created_at DESC, arena_block_id DESC`).all(start) as
    (Pin & {id:number, category_id:number|null, rank:number|null})[]
  const categories = db.prepare(`SELECT id,name,is_misc,rank FROM categories
    WHERE week_id=(SELECT id FROM weeks WHERE start_date=?) ORDER BY is_misc,id`)
    .all(start) as {id:number,name:string,is_misc:number,rank:number|null}[]
  const saved = reflectionStep(start)
  // Pin IDs keep the cursor stable if a later import changes the order.
  const cursor = pins.findIndex(pin => saved === 'sort:' + pin.id)
  const missing = pins.findIndex(pin => pin.category_id === null)
  const position = cursor >= 0 ? cursor : missing
  const groups = categories.filter(c => !c.is_misc).map(c => ({
    ...c, pins: pins.filter(p => p.category_id === c.id)
  }))
  const available = groups.filter(c => c.pins.length > 0)
  const categoryCount = Math.min(3, available.length)
  const top = groups.filter(c => c.rank !== null).sort(byRank)
  const active = top.find(c => saved === 'pins:' + c.id)
  const incomplete = top.find(c => !validSelection(c.pins.filter(p => p.rank !== null).length, c.pins.length))
  const notes = top.flatMap(category => category.pins.filter(p => p.rank !== null)
    .sort(byRank).map(pin => ({
      pin, category:category.name, key:'annotate:'+pin.id, draft:readNote(pin.id)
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
  if (screen === 'recap' && !weekResult(start).takeaway.trim()) screen = 'takeaway'
  const groupIndex = top.findIndex(c => screen === 'pins:' + c.id)
  const group = top[groupIndex]
  const selected = group ? group.pins.filter(p => p.rank !== null).sort(byRank) : top
  const maximum = group ? Math.min(3, group.pins.length) : categoryCount
  const ready = validSelection(selected.length, maximum)
  return {notes, pins, categories, saved, position, missing, groups:available, top, group, groupIndex, screen, selected, maximum, ready}
}

export function assignCategory(start:string, pinId:number, rawName:string) {
  const name = rawName.trim()
  const {pins,position,saved} = sorting(start)
  if (!saved || !name || pins[position]?.id !== pinId) return
  db.exec('BEGIN')
  try {
    db.prepare(`INSERT OR IGNORE INTO categories (week_id,name)
      SELECT week_id,? FROM pins WHERE id=?`).run(name,pinId)
    db.prepare(`INSERT INTO pin_assignments(pin_id,category_id)
      SELECT pins.id,categories.id FROM pins JOIN categories USING(week_id)
      WHERE pins.id=? AND categories.name=?
      ON CONFLICT(pin_id) DO UPDATE SET category_id=excluded.category_id`).run(pinId,name)
    // A moved pin cannot remain a pick in its former category.
    const old = pins[position].category_id
    if (old && db.prepare('SELECT category_id FROM pin_assignments WHERE pin_id=?').get(pinId)?.category_id !== old) {
      const {top} = sorting(start)
      const group = top.find(c => c.id === old)
      if (group && group.pins.length === 0) {
        setCategories(top,top.filter(c => c.id !== old).map(c => c.id))
      } else if (group) {
        setPins(old,group.pins.filter(p => p.rank !== null).sort(byRank).map(p => p.id))
      }
    }
    saveStep(start,'sort:'+pinId,saved)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function byRank(a:{rank:number|null}, b:{rank:number|null}) {
  return (a.rank ?? 0) - (b.rank ?? 0)
}

// Rewrite at most three ranks together so removing a pick closes the gap.
function setPins(category:number, ids:number[]) {
  db.prepare('DELETE FROM prioritized_pins WHERE category_id=?').run(category)
  const insert = db.prepare('INSERT INTO prioritized_pins(pin_id,category_id,rank) VALUES(?,?,?)')
  ids.forEach((id,i) => insert.run(id,category,i+1))
}

function setCategories(previous:{id:number}[], ids:number[]) {
  for (const category of previous) {
    if (ids.includes(category.id)) continue
    setPins(category.id,[])
    db.prepare('UPDATE categories SET is_top=0, rank=NULL WHERE id=?').run(category.id)
  }
  const update = db.prepare('UPDATE categories SET is_top=1, rank=? WHERE id=?')
  ids.forEach((id,i) => update.run(i+1,id))
}

export function togglePick(start:string, screen:string, id:number) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const state = sorting(start)
    const {group,groups,selected,top} = state
    const allowed = group
      ? group.pins.some(p => p.id === id)
      : screen === 'categories' && groups.some(c => c.id === id)
    if (state.saved && state.screen === screen && allowed) {
      const ids = selected.map(item => item.id)
      const next = ids.includes(id) ? ids.filter(value => value !== id) : [...ids,id]
      if (next.length <= state.maximum) {
        if (group) setPins(group.id,next)
        else setCategories(top,next)
        saveStep(start,screen,state.saved)
      }
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function readNote(id:number): Annotation {
  const row = db.prepare(`SELECT creative_language, why_effective, how_to_expand,
    integrate, integrate_specifics FROM annotations WHERE pin_id=?`).get(id)
  return row ? row as Annotation : blank
}

export function writeNote(start:string, current:string, note:Annotation) {
  const {saved,screen,notes} = sorting(start)
  const item = notes.find(n => n.key === current)
  if (!saved || current !== screen || !item) return false
  db.exec('BEGIN')
  try {
    db.prepare(`INSERT INTO annotations
      (pin_id,creative_language,why_effective,how_to_expand,integrate,integrate_specifics)
      VALUES(?,?,?,?,?,?) ON CONFLICT(pin_id) DO UPDATE SET
      creative_language=excluded.creative_language, why_effective=excluded.why_effective,
      how_to_expand=excluded.how_to_expand, integrate=excluded.integrate,
      integrate_specifics=excluded.integrate_specifics`).run(item.pin.id,
      note.creative_language,note.why_effective,note.how_to_expand,note.integrate,
      note.integrate === 1 ? note.integrate_specifics : '')
    // Keep the cursor on this pin even when the last answer becomes valid.
    saveStep(start,current,saved)
    db.exec('COMMIT')
    return true
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function weekResult(start:string) {
  const row = db.prepare('SELECT takeaway_text, completed_at FROM weeks WHERE start_date=?').get(start)
  return {
    takeaway: String(row?.takeaway_text ?? ''),
    completed: Boolean(row?.completed_at)
  }
}

export function writeTakeaway(start:string, text:string) {
  const {screen,saved} = sorting(start)
  if (screen !== 'takeaway' || !saved || typeof text !== 'string') return false
  return db.prepare(`UPDATE weeks SET takeaway_text=?, current_step='takeaway'
    WHERE start_date=? AND reflection_status='in_progress' AND current_step=?`)
    .run(text,start,saved).changes === 1
}

export function completeWeek(start:string) {
  // Recheck the persisted choices before closing the week.
  const {screen, notes} = sorting(start)
  if (screen !== 'recap' || !notes.length || !notes.every(n => complete(n.draft))) return
  if (!weekResult(start).takeaway.trim()) return
  db.prepare(`UPDATE weeks SET reflection_status='complete', status='complete', completed_at=?
    WHERE start_date=? AND reflection_status='in_progress' AND current_step='recap'`)
    .run(new Date().toISOString(),start)
}

export function savedWeeks() {
  return db.prepare(`SELECT start_date FROM weeks
    WHERE EXISTS (SELECT 1 FROM pins WHERE pins.week_id=weeks.id)
    ORDER BY start_date DESC`).all().map(row => String(row.start_date))
}
