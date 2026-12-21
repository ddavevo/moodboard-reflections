import { update, sorting, normalizeRanks } from '../../_lib/store.ts'
import { complete, type Annotation } from '../../_lib/annotation.ts'

export async function begin(start:string) {
  await update(start,w=>{ if (w.pins.some(p=>p.active)) w.saved ??= 'sort' })
  window.location.assign('/reflection?week='+start)
}

export async function choose(start:string, pinId:number, form:FormData) {
  const name = String(form.get('name') ?? '').trim()
  await update(start,w=>{
    const {pins,position,saved,categories} = sorting(w)
    const pin = pins[position]
    if (!saved || !name || pin?.id!==pinId) return
    let category = categories.find(c=>c.name.toLowerCase()===name.toLowerCase())
    if (!category) {
      category = {id:Math.max(...categories.map(c=>c.id))+1,name,is_misc:0,rank:null}
      categories.splice(categories.length-1,0,category)
    }
    if (pin.category_id!==category.id) pin.rank = null
    pin.category_id = category.id
    normalizeRanks(w)
    w.saved = 'sort:'+pinId
  })
}

export async function pick(start:string, screen:string, form:FormData) {
  const id = Number(form.get('pick'))
  await update(start,w=>{
    const state = sorting(w)
    if (!w.saved || state.screen!==screen) return
    const item = state.group ? state.group.pins.find(p=>p.id===id) :
      screen==='categories' && state.groups.some(g=>g.id===id) ? w.categories.find(c=>c.id===id) : null
    if (!item || (!item.rank && state.selected.length>=state.maximum)) return
    item.rank = item.rank ? null : state.selected.length+1
    normalizeRanks(w)
    w.saved = screen
  })
}

export function saveDraft(start:string, current:string, draft:Annotation) {
  return update(start,w=>{
    const {screen,notes} = sorting(w)
    const note = notes.find(n=>n.key===current)
    if (!w.saved || screen!==current || !note) return false
    note.pin.draft = {...draft,integrate_specifics:draft.integrate===1 ? draft.integrate_specifics : ''}
    w.saved = current
    return true
  })
}

export async function move(start:string, current:string, form:FormData) {
  await update(start,w=>{
    const {notes,saved,pins,position,missing,screen,top,group,ready} = sorting(w)
    const direction = form.get('direction')
    if (!saved || current !== screen || (direction !== 'back' && direction !== 'next')) return
    const delta = direction === 'next' ? 1 : -1
    if (position >= 0) {
      const pin = pins[position]
      if (current !== 'sort:'+pin.id || (delta === 1 && !pin.category_id)) return
      // Reimports may have added unsorted pins ahead of the current one.
      const target = pins[position + delta] ?? (delta === 1 ? pins[missing] : null)
      if (target) w.saved = 'sort:'+target.id
      else if (delta === 1 && missing < 0) w.saved = 'categories'
    } else {
      // Use the same ordered screens for Next and Back, including each category.
      const path = ['sort:'+pins[pins.length-1].id, 'categories',
        ...top.map(c => 'pins:'+c.id), ...notes.map(n => n.key), 'takeaway']
      const index = path.indexOf(current)
      if (delta === 1 && (current === 'categories' || group) && !ready) return
      const note = notes.find(n => n.key === current)
      if (delta === 1 && note && !complete(note.draft)) return
      const target = path[index+delta]
      if (index > 0 && target) w.saved = target
    }
  })
}

export function saveTakeaway(start:string, text:string) {
  return update(start,w=>{
    if (sorting(w).screen!=='takeaway') return false
    w.takeaway = text
    return true
  })
}

export async function finish(start:string,text:string) {
  const done = await update(start,w=>{
    const {screen,notes} = sorting(w)
    if (screen!=='takeaway' || !notes.length || !notes.every(n=>complete(n.draft)) || !text.trim()) return false
    w.takeaway = text
    w.completedAt = new Date().toISOString()
    return true
  })
  return done ? null : 'Review your answers and takeaway before completing this week.'
}
