import { DatabaseSync } from 'node:sqlite'
import { writeFileSync } from 'node:fs'
import { backup } from '../app/_lib/history.ts'
import { normalizeRanks } from '../app/_lib/store.ts'

const db = new DatabaseSync('data/reflection.sqlite',{readOnly:true})
db.exec('BEGIN')
const active = db.prepare('PRAGMA table_info(pins)').all().some(c=>c.name==='active') ? 'p.active' : '1'
const notes = db.prepare('SELECT creative_language,why_effective,how_to_expand,integrate,integrate_specifics FROM annotations WHERE pin_id=?')
const categories = db.prepare('SELECT id,name,is_misc,rank FROM categories WHERE week_id=? ORDER BY is_misc,id')
const pins = db.prepare(`SELECT p.id,p.arena_block_id,p.type,p.title,p.source_url,p.image_url,p.created_at,
  ${active} AS active,a.category_id,r.rank FROM pins p LEFT JOIN pin_assignments a ON a.pin_id=p.id
  LEFT JOIN prioritized_pins r ON r.pin_id=p.id WHERE p.week_id=? ORDER BY p.created_at DESC,p.arena_block_id DESC`)
const weeks = db.prepare('SELECT * FROM weeks').all().map(row=>{
  const week = {start:row.start_date,saved:row.current_step,completedAt:row.completed_at,
    takeaway:row.takeaway_text ?? '',categories:categories.all(row.id),
    pins:pins.all(row.id).map(p=>({...p,active:!!p.active,draft:notes.get(p.id)}))}
  normalizeRanks(week)
  return week
})
db.close()
const path = 'data/friday-'+Date.now()+'.json'
writeFileSync(path,JSON.stringify(backup.parse({version:1,weeks})),{flag:'wx',mode:0o600})
console.log('Exported',weeks.length,'weeks to',path)
