'use server'

import { redirect } from 'next/navigation'
import { refresh } from 'next/cache'
import { saveStep, sorting, assignCategory, togglePick, writeNote, writeTakeaway, completeWeek, weekResult } from '../store'
import { monday } from '../week'
import { complete, type Annotation } from '../annotation'
import { steps } from './steps'

export async function begin(start: string) {
  if (monday(start) !== start) redirect('/')
  // Existing sessions have a step already, so this only initializes new ones.
  saveStep(start, steps[0].id, null)
  redirect('/reflection?week=' + start)
}

export async function choose(start:string, pinId:number, form:FormData) {
  assignCategory(start,pinId,String(form.get('name') ?? ''))
  refresh()
}

export async function pick(start:string, screen:string, form:FormData) {
  togglePick(start,screen,Number(form.get('pick')))
  refresh()
}

export async function saveDraft(start:string, current:string, draft:Annotation) {
  return writeNote(start,current,draft)
}

export async function move(start:string, current:string, form:FormData) {
  const {notes,saved,pins,position,missing,screen,top,group,ready} = sorting(start)
  const direction = form.get('direction')
  if (!saved || current !== screen || (direction !== 'back' && direction !== 'next')) return
  if (current === 'takeaway' && direction === 'next' && !weekResult(start).takeaway.trim()) return
  const delta = direction === 'next' ? 1 : -1
  if (position >= 0) {
    const pin = pins[position]
    if (current !== 'sort:'+pin.id || (delta === 1 && !pin.category_id)) return
    // Reimports may have added unsorted pins ahead of the current one.
    const target = pins[position + delta] ?? (delta === 1 ? pins[missing] : null)
    if (target) saveStep(start,'sort:'+target.id,saved)
    else if (delta === 1 && missing < 0) saveStep(start,'categories',saved)
  } else {
    // Use the same ordered screens for Next and Back, including each category.
    const path = ['sort:'+pins[pins.length-1].id, 'categories',
      ...top.map(c => 'pins:'+c.id), ...notes.map(n => n.key), 'takeaway', 'recap']
    const index = path.indexOf(current)
    if (delta === 1 && (current === 'categories' || group) && !ready) return
    const note = notes.find(n => n.key === current)
    if (delta === 1 && note && !complete(note.draft)) return
    const target = path[index+delta]
    if (index > 0 && target) saveStep(start,target,saved)
  }
  refresh()
}

export async function saveTakeaway(start:string, text:string) {
  return writeTakeaway(start,text)
}

export async function finish(start:string) {
  try {
    completeWeek(start)
    if (!weekResult(start).completed) return 'Review your answers and takeaway before completing this week.'
  } catch {
    return 'Could not save your reflection. Please try again.'
  }
  redirect('/?week='+encodeURIComponent(start)+'&result=completed')
}
