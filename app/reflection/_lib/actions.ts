/**
 * Reflection actions
 *
 * Applies user choices to the current unfinished week in the browser.
 *
 * Inputs:
 * - start identifies the week. screen or current identifies the step for a form event.
 * - pick and move read FormData. saveDraft takes answers. saveTakeaway and finish take text.
 *
 * Outputs:
 * - begin opens the reflection. pick changes ranks or picks. move changes the bookmark.
 * - finish records completion and returns null on success or a message if blocked.
 *
 * Saves through:
 * - update() in store.ts reads and writes the week in one transaction.
 *
 * Used by:
 * - Home, Reflection, Reflect and Takeaway
 */
import { update, sorting, groupsFor } from '../../_lib/store.ts'
import { complete, type Annotation } from '../../_lib/annotation.ts'

export async function begin(start: string) {
  await update(start, w => {
    if (!w.pins.some(p => p.active)) return

    if (!w.visual) {
      w.visual = groupsFor(w)
      w.saved = 'sort'
    }
    w.saved ??= 'sort'
  })

  window.location.assign('/reflection?week=' + start)
}

// The same form field identifies a group on step 2 and a pin on step 3.
export function pick(start: string, screen: string, form: FormData) {
  const id = Number(form.get('pick'))

  return update(start, w => {
    const state = sorting(w)
    if (state.screen !== screen || !w.visual) return

    const ids = state.selected.map(item => item.id)
    const options = state.group?.pins ?? state.groups
    if (!options.some(item => item.id === id)) return

    if (ids.includes(id)) ids.splice(ids.indexOf(id), 1)
    else if (ids.length < state.maximum) ids.push(id)

    if (state.group) w.visual[state.group.id - 1].picks = ids
    else w.visual.forEach((g, i) => {
      g.rank = ids.indexOf(i + 1) + 1 || null
      if (!g.rank) g.picks = []
    })
  })
}

export function saveDraft(start: string, current: string, draft: Annotation) {
  return update(start, w => {
    const { screen, notes } = sorting(w)
    const note = notes.find(n => n.key === current)

    if (!w.saved || screen !== current || !note) return false

    w.pins.find(p => p.id === note.pin.id)!.draft = { ...draft, integrate_specifics: draft.integrate === 1 ? draft.integrate_specifics : '' }
    w.saved = current

    return true
  })
}

// Build the route from actual choices so shared pins only need one reflection.
export async function move(start: string, current: string, form: FormData) {
  await update(start, w => {
    const { notes, saved, screen, top, group, ready } = sorting(w)
    const direction = form.get('direction')

    if (!saved || current !== screen || (direction !== 'back' && direction !== 'next')) return
    
    const delta = direction === 'next' ? 1 : -1
    const path = ['sort', 'categories', ...top.map(c => 'pins:' + c.uid), ...notes.map(n => n.key), 'takeaway']
    const index = path.indexOf(current)
    if (delta === 1 && (current === 'categories' || group) && !ready) return
    
    const note = notes.find(n => n.key === current)
    if (delta === 1 && note && !complete(note.draft)) return

    const target = path[index + delta]
    if (index > 0 && target) w.saved = target
  })
}

export function saveTakeaway(start: string, text: string) {
  return update(start, w => {
    if (sorting(w).screen !== 'takeaway') return false

    w.takeaway = text
    return true
  })
}

export async function finish(start: string, text: string) {
  const done = await update(start, w => {
    const { screen, notes } = sorting(w)
    if (screen !== 'takeaway' || !notes.length || !notes.every(n => complete(n.draft)) || !text.trim()) return false
    
    w.takeaway = text
    w.completedAt = new Date().toISOString()
    return true
  })
  
  return done ? null : 'Review your answers and takeaway before completing this week.'
}
