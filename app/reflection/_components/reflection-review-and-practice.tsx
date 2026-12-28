/**
 * ReflectionReviewAndPractice — Review and practice
 *
 * Review lets someone revisit a completed week without editing it. Practice lets a developer
 * try the same steps on temporary data without changing saved weeks.
 *
 * Receives:
 * - boardUrl: Return URL. weekLabel: Display label. simulation: Optional practice mode flag.
 * - pins and categories: Starting items and categories. pinGroups: Optional board groups.
 * - initialGroupReflections: Answers by UID, copied into local groupReflections. initialTakeaway: Starting takeaway. drafts: Answers keyed by pin ID.
 *
 * Manages:
 * - pinGroups, drafts and text hold working copies. currentScreen identifies the screen.
 * - result tracks opening the summary or a storage error.
 *
 * Sends out:
 * - Passes local callbacks to the steps and opens a practice summary on completion.
 *
 * Saves through:
 * - finishSimulation() stores a practice result in this tab's sessionStorage. Saved weeks stay
 *   unchanged.
 *
 * Used by:
 * - Reflection, Simulate and SimulationReview
 */
'use client'

import type { Group } from '../../_lib/history'
import { SortPins } from './1-sort-pins'
import { PrioritizeGroups } from './2-prioritize-groups'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ReflectionSummary } from './6-reflection-summary'
import { type GroupReflectionDraft, type Annotation } from '../../_lib/annotation'
import { isValidSelection } from '../../_lib/selection'
import { getGroupPrioritiesAndReflections, type getReflectionState } from '../../_lib/store'
import { GroupFields, ReflectionBinder } from './reflection-binder'
import { ReflectFields } from './4-reflect-on-pin'
import { PrioritizePins } from './3-prioritize-pins'

import { TakeawayFields } from './5-weekly-takeaway'
import { WeekThumbnails } from './week-thumbnails'

type State = ReturnType<typeof getReflectionState>
type Props = Pick<State, 'pins' | 'categories'> & {
  boardUrl: string, weekLabel: string, simulation?: boolean, pinGroups?: Group[],
  initialGroupReflections?: Record<string, GroupReflectionDraft>
  initialTakeaway: string, drafts: Record<number, Annotation>
}

export function ReflectionReviewAndPractice(props: Props) {
  const { boardUrl, weekLabel, simulation } = props
  const { pins, categories } = props
  const [pinGroups, setPinGroups] = useState<Group[]>(props.pinGroups ?? [])

  const [groupReflections, setGroupReflections] = useState(props.initialGroupReflections ?? {})
  const [drafts, setDrafts] = useState(props.drafts)
  const [text, setText] = useState(props.initialTakeaway)
  const router = useRouter()
  const [result, setResult] = useState<'opening' | 'storage-error' | null>(null)
  const [currentScreen, go] = useState(simulation ? 'studio' : 'categories')
  const { groups, prioritizedGroups, pinReflections, binder, destinations } = getGroupPrioritiesAndReflections(
    pins.map(pin => ({ ...pin, draft: drafts[pin.id] })), pinGroups, groupReflections, !simulation)
  const sections = [
    simulation ? ['studio'] : [], ['categories'], prioritizedGroups.map(c => 'pins:' + c.id),
    destinations.filter(item => !item.repeated || currentScreen === item.key).map(item => item.key), ['takeaway']
  ]
  const path = sections.flat()
  const index = path.indexOf(currentScreen)
  const step = sections.findIndex(keys => keys.includes(currentScreen))
  const currentGroupIndex = sections[2].indexOf(currentScreen)
  const currentGroup = prioritizedGroups[currentGroupIndex]
  const prioritizedItems = currentGroup ? currentGroup.pins.filter(pinRecord => pinRecord.priorityRank).sort((a, b) => a.priorityRank! - b.priorityRank!) : prioritizedGroups
  const prioritizationLimit = Math.min(3, currentGroup ? currentGroup.pins.length : groups.length)
  const reflectionState = { pins, categories, groups, prioritizedGroups, pinReflections, groupReflections, currentGroup, currentGroupIndex, prioritizedItems, prioritizationLimit }
  const entry = destinations.find(item => item.key === currentScreen)
  const noteIndex = entry?.kind === 'pin' ? pinReflections.findIndex(note => note.pin.id === entry.pin.id) : -1
  const next = path[index + 1]
  const nextScreen = simulation && next === 'takeaway' ? destinations.find(item => !item.complete)?.key ?? next : next

  const blocked = simulation && (
    step === 0 ? true :
      step === 1 && prioritizedGroups.some(pinGroup => !pinGroup.name) ? true :
        step <= 2 ? !isValidSelection(prioritizedItems.length, prioritizationLimit) :
          entry ? !entry.complete : step === 4 && !text.trim()
  )

  function finishSimulation() {
    try {
      sessionStorage.setItem('simulation:v2:' + boardUrl, JSON.stringify({
        weekLabel, weeklyTakeaway: text, pins, categories, pinGroups, reflectionState: { pinReflections, prioritizedGroups, groupReflections }
      }))
    } catch {
      setResult('storage-error')
      return
    }
    setResult('opening')
    router.replace(boardUrl + '&simulation=true&view=summary&result=completed')
  }

  function toggle(data: FormData) {
    toggleId(Number(data.get('pick')))
  }

  function toggleId(id: number) {
    if (!simulation) return
    const priorityIds = prioritizedItems.map(item => item.id)
    if (priorityIds.includes(id)) priorityIds.splice(priorityIds.indexOf(id), 1)
    else if (priorityIds.length < prioritizationLimit) priorityIds.push(id)
    const priorityRank = (key: number) => priorityIds.indexOf(key) + 1 || null
    setPinGroups(pinGroups.map((pinGroup, i) => currentGroup
      ? i + 1 === currentGroup.id ? { ...pinGroup, prioritizedPinIds: priorityIds } : pinGroup
      : { ...pinGroup, priorityRank: priorityRank(i + 1), prioritizedPinIds: priorityIds.includes(i + 1) ? pinGroup.prioritizedPinIds : [] }))
  }

  if (result) return <main className="mx-auto max-w-4xl px-6 py-8">
    <h1>{weekLabel}</h1>
    {result === 'storage-error' && <div role="alert">
      <p>This summary is only available here because browser session storage is unavailable.</p>
      <button onClick={finishSimulation}>Retry opening on board</button>
      <a className="ml-4" href={boardUrl}>Back to Board</a>
    </div>}
    <ReflectionSummary reflectionState={reflectionState} weeklyTakeaway={text} />
  </main>

  return <main className={simulation && step === 0 ? 'reflection flex h-dvh flex-col' :
    entry ? 'reflection mx-auto min-h-dvh max-w-[1600px] px-[3vw] py-8' : 'reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8'}>
    <div className="flex items-center justify-between gap-4 px-4">
      <div><strong>{simulation ? 'Simulation · Nothing is saved' : 'Review reflection · Read only'}</strong><p>{weekLabel}</p></div>
      <div className="flex flex-wrap justify-end gap-x-5 gap-y-2 py-3">
        {simulation && <a href="/reflection/simulate" className="underline underline-offset-4">Change weeks</a>}
        <a href={boardUrl}>Back to Board</a>
      </div>
    </div>
    {simulation && <SortPins pins={pins} hidden={step !== 0} groups={pinGroups}
      onContinue={next => { setPinGroups(next); go('categories') }} />}
    {(!simulation || step !== 0) && <>
      {simulation ? <div className="mt-6 h-1 bg-stone-200" role="progressbar" aria-label="Reflection progress"
        aria-valuenow={step + 1} aria-valuemin={0} aria-valuemax={sections.length}>
        <div className="h-full bg-stone-800" style={{ width: (step + 1) / sections.length * 100 + '%' }} />
      </div> : <nav aria-label="Reflection steps" className="mt-5 flex flex-wrap gap-2">
        {['Sort', 'Groups', 'Pins', 'Notes', 'Takeaway'].map((label, i) => i > 0 &&
          <button key={label} className={step === i ? '' : 'secondary'} aria-current={step === i ? 'step' : undefined}
            disabled={!sections[i].length} onClick={() => go(sections[i][0])}>{label}</button>)}
      </nav>}
      {step === 1 ? <PrioritizeGroups groups={pinGroups} pins={pins} onToggleGroupPriority={simulation ? toggleId : undefined}
        onRenameGroup={(uid, name) => setPinGroups(pinGroups.map(pinGroup => pinGroup.uid === uid ? { ...pinGroup, name } : pinGroup))} /> :
        step <= 2 ? <PrioritizePins reflectionState={reflectionState} readOnly={!simulation} onTogglePinPriority={simulation ? toggle : undefined} /> :
          entry ? <div className="annotation binder-layout mt-6">
            <ReflectionBinder binder={binder} active={currentScreen} disabled={false} onJump={go}/>
            {entry.kind === 'group'
              ? <GroupFields key={entry.key} item={entry} draft={entry.draft} disabled={!simulation}
                  onEdit={draft => setGroupReflections({...groupReflections, [entry.uid]:draft})}/>
              : <ReflectFields key={currentScreen} item={entry} number={noteIndex + 1} total={pinReflections.length}
                  src={entry.pin.image_url} leaving={!simulation} draft={entry.draft}
                  onEdit={change => setDrafts({ ...drafts, [entry.pin.id]: { ...entry.draft, ...change } })} />}
          </div> : <TakeawayFields text={text} busy={!simulation} onEdit={setText}>
            <WeekThumbnails reflectionState={reflectionState} />
          </TakeawayFields>}
      <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
        <button className="secondary" disabled={!index} onClick={() => go(path[index - 1])}>Back</button>
        <p role="status">{step === 1 || step === 2 ? prioritizedItems.length + ' of ' + prioritizationLimit + ' prioritized' : 'Step ' + (step + 1) + ' of 5'}</p>
        {index < path.length - 1 ? <button disabled={blocked} onClick={() => go(nextScreen)}>
          Next
        </button> : simulation ? <button disabled={blocked} onClick={finishSimulation}>Complete week</button> :
          <a href={boardUrl}>Back to Board</a>}
      </div>
    </>}
  </main>
}
