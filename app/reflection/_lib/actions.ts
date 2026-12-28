/**
 * Reflection actions
 *
 * Applies user choices to the current unfinished week in the browser.
 *
 * Inputs:
 * - weekStart identifies the week. currentScreen or expectedScreen identifies the step for a form event.
 * - togglePriority and navigateReflection read FormData. savePinReflection takes answers. saveWeeklyTakeaway and completeReflection take text.
 *
 * Outputs:
 * - startReflection opens the reflection. togglePriority changes group ranks or pin priorities. navigateReflection changes the bookmark.
 * - completeReflection records completion and returns null on success or a message if blocked.
 *
 * Saves through:
 * - updateWeek() in store.ts reads and writes the week in one transaction.
 *
 * Used by:
 * - Home, Reflection, ReflectOnPin and WeeklyTakeaway
 */
import { updateWeek, getReflectionState, getWeekGroups } from '../../_lib/store.ts'
import { isReflectionComplete, type Annotation } from '../../_lib/annotation.ts'

export async function startReflection(weekStart: string) {
  await updateWeek(weekStart, weekRecord => {
    if (!weekRecord.pins.some(pinRecord => pinRecord.active)) return

    if (!weekRecord.pinGroups) {
      weekRecord.pinGroups = getWeekGroups(weekRecord)
      weekRecord.savedScreen = 'sort'
    }
    weekRecord.savedScreen ??= 'sort'
  })

  window.location.assign('/reflection?week=' + weekStart)
}

// The same form field identifies a group on step 2 and a pin on step 3.
export function togglePriority(weekStart: string, currentScreen: string, form: FormData) {
  const id = Number(form.get('pick'))

  return updateWeek(weekStart, weekRecord => {
    const reflectionState = getReflectionState(weekRecord)
    if (reflectionState.currentScreen !== currentScreen || !weekRecord.pinGroups) return

    const priorityIds = reflectionState.prioritizedItems.map(item => item.id)
    const options = reflectionState.currentGroup?.pins ?? reflectionState.groups
    if (!options.some(item => item.id === id)) return

    if (priorityIds.includes(id)) priorityIds.splice(priorityIds.indexOf(id), 1)
    else if (priorityIds.length < reflectionState.prioritizationLimit) priorityIds.push(id)

    if (reflectionState.currentGroup) weekRecord.pinGroups[reflectionState.currentGroup.id - 1].prioritizedPinIds = priorityIds
    else weekRecord.pinGroups.forEach((pinGroup, i) => {
      pinGroup.priorityRank = priorityIds.indexOf(i + 1) + 1 || null
      if (!pinGroup.priorityRank) pinGroup.prioritizedPinIds = []
    })
  })
}

export function savePinReflection(weekStart: string, expectedScreen: string, draft: Annotation) {
  return updateWeek(weekStart, weekRecord => {
    const { currentScreen, pinReflections } = getReflectionState(weekRecord)
    const pinReflection = pinReflections.find(reflection => reflection.key === expectedScreen)

    if (!weekRecord.savedScreen || currentScreen !== expectedScreen || !pinReflection) return false

    weekRecord.pins.find(pinRecord => pinRecord.id === pinReflection.pin.id)!.draft = 'integrate' in draft && draft.integrate !== 1
      ? { ...draft, integrate_specifics: '' }
      : { ...draft }
    weekRecord.savedScreen = expectedScreen

    return true
  })
}

// Build the route from actual choices so shared pins only need one reflection.
export async function navigateReflection(weekStart: string, expectedScreen: string, form: FormData) {
  await updateWeek(weekStart, weekRecord => {
    const { pinReflections, savedScreen, currentScreen, prioritizedGroups, currentGroup, canContinue } = getReflectionState(weekRecord)
    const direction = form.get('direction')

    if (!savedScreen || expectedScreen !== currentScreen || (direction !== 'back' && direction !== 'next')) return

    const delta = direction === 'next' ? 1 : -1
    const path = ['sort', 'categories', ...prioritizedGroups.map(c => 'pins:' + c.uid), ...pinReflections.map(reflection => reflection.key), 'takeaway']
    const index = path.indexOf(expectedScreen)
    if (delta === 1 && (expectedScreen === 'categories' || currentGroup) && !canContinue) return

    const pinReflection = pinReflections.find(reflection => reflection.key === expectedScreen)
    if (delta === 1 && pinReflection && !isReflectionComplete(pinReflection.draft)) return

    const target = path[index + delta]
    if (index > 0 && target) weekRecord.savedScreen = target
  })
}

export function saveWeeklyTakeaway(weekStart: string, text: string) {
  return updateWeek(weekStart, weekRecord => {
    if (getReflectionState(weekRecord).currentScreen !== 'takeaway') return false

    weekRecord.weeklyTakeaway = text
    return true
  })
}

export async function completeReflection(weekStart: string, text: string) {
  const done = await updateWeek(weekStart, weekRecord => {
    const { currentScreen, pinReflections } = getReflectionState(weekRecord)
    if (currentScreen !== 'takeaway' || !pinReflections.length || !pinReflections.every(reflection => isReflectionComplete(reflection.draft)) || !text.trim()) return false

    weekRecord.weeklyTakeaway = text
    weekRecord.completedAt = new Date().toISOString()
    return true
  })

  return done ? null : 'Review your answers and takeaway before completing this week.'
}
