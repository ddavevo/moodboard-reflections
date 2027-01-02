/**
 * ReflectionPractice — Development practice
 *
 * Lets a developer try the reflection steps on temporary data without changing saved weeks.
 *
 * Receives:
 * - boardUrl: Return URL. weekLabel: Display label.
 * - pins and categories: Starting items and categories.
 *
 * Manages:
 * - pinGroups, drafts and the weekly draft hold working copies. currentScreen identifies the screen.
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
 * - Simulate
 */
'use client'

import { PageLayout } from '@/app/_components/page-layout'
import { Button } from '@/app/_components/ui/button'
import type { Group, TakeawayDraft } from '../../../_lib/history'
import { SortPins } from '../1-sorting/workspace/1-sort-pins'
import { PrioritizeGroups } from '../2-3-prioritizing/2-prioritize-groups'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ReflectionSummary } from '../6-summary/6-reflection-summary'
import { type GroupReflectionDraft, type Annotation } from '../../../_lib/annotation'
import { isValidSelection } from '../../../_lib/selection'
import { getGroupPrioritiesAndReflections, type getReflectionState } from '../../../_lib/store'
import { GroupFields, ReflectionBinder } from '../4-reflecting/reflection-binder'
import { ReflectFields } from '../4-reflecting/4-reflect-on-pin'
import { PrioritizePins } from '../2-3-prioritizing/3-prioritize-pins'

import { TakeawayFields } from '../5-takeaway/5-weekly-takeaway'

type State = ReturnType<typeof getReflectionState>
type Props = Pick<State, 'pins' | 'categories'> & {
  boardUrl: string
  weekLabel: string
}

export function ReflectionPractice({ boardUrl, weekLabel, pins, categories }: Props) {
  const [pinGroups, setPinGroups] = useState<Group[]>([])
  const [groupReflections, setGroupReflections] = useState<Record<string, GroupReflectionDraft>>({})
  const [drafts, setDrafts] = useState<Record<number, Annotation>>({})
  const [draft, setDraft] = useState<TakeawayDraft>({ text: '', concepts: [] })
  const router = useRouter()
  const [result, setResult] = useState<'opening' | 'storage-error' | null>(null)
  const [currentScreen, go] = useState('studio')
  const { groups, prioritizedGroups, pinReflections, binder, destinations } = getGroupPrioritiesAndReflections(
    pins.map(pin => ({ ...pin, draft: drafts[pin.id] })), pinGroups, groupReflections)
  const sections = [
    ['studio'], ['categories'], prioritizedGroups.map(c => 'pins:' + c.id),
    destinations.map(item => item.key), ['takeaway']
  ]
  const path = sections.flat()
  const index = path.indexOf(currentScreen)
  const step = sections.findIndex(keys => keys.includes(currentScreen))
  const currentGroupIndex = sections[2].indexOf(currentScreen)
  const currentGroup = prioritizedGroups[currentGroupIndex]
  const prioritizedItems = currentGroup ? currentGroup.pins.filter(pinRecord => pinRecord.priorityRank).sort((a, b) => a.priorityRank! - b.priorityRank!) : prioritizedGroups
  const prioritizationLimit = Math.min(3, currentGroup ? currentGroup.pins.length : groups.length)
  const reflectionState = { binder, pins, categories, groups, prioritizedGroups, pinReflections, groupReflections, currentGroup, currentGroupIndex, prioritizedItems, prioritizationLimit }
  const entry = destinations.find(item => item.key === currentScreen)
  const pinVisits = destinations.filter(item => item.kind === 'pin')
  const noteIndex = pinVisits.findIndex(item => item.key === currentScreen)
  const next = path[index + 1]
  const nextScreen = next === 'takeaway' ? destinations.find(item => !item.complete)?.key ?? next : next

  const blocked = (
    step === 0 ? true :
        step <= 2 ? !isValidSelection(prioritizedItems.length, prioritizationLimit) :
          entry ? !entry.complete : step === 4 && !draft.text.trim()
  )

  function finishSimulation() {
    try {
      sessionStorage.setItem('simulation:v2:' + boardUrl, JSON.stringify({
        weekLabel, weeklyTakeaway: draft, pins, categories, pinGroups, reflectionState: { pinReflections, prioritizedGroups, groupReflections }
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
    const priorityIds = prioritizedItems.map(item => item.id)
    if (priorityIds.includes(id)) priorityIds.splice(priorityIds.indexOf(id), 1)
    else if (priorityIds.length < prioritizationLimit) priorityIds.push(id)
    const priorityRank = (key: number) => priorityIds.indexOf(key) + 1 || null
    setPinGroups(pinGroups.map((pinGroup, i) => currentGroup
      ? i + 1 === currentGroup.id ? { ...pinGroup, prioritizedPinIds: priorityIds } : pinGroup
      : { ...pinGroup, priorityRank: priorityRank(i + 1), prioritizedPinIds: priorityIds.includes(i + 1) ? pinGroup.prioritizedPinIds : [] }))
  }

  if (result) return <PageLayout data-slot="practice-summary" className="mx-auto max-w-[1600px] px-[5vw] py-8"
    contentClassName="block"
    header={
      <h1>{weekLabel}</h1>
    }>
    {result === 'storage-error' && <div role="alert">
      <p>This summary is only available here because browser session storage is unavailable.</p>
      <Button onClick={finishSimulation}>Retry opening on board</Button>
      <a className="ml-4" href={boardUrl}>Back to Board</a>
    </div>}
    <ReflectionSummary reflectionState={reflectionState} weeklyTakeaway={draft} />
  </PageLayout>

  const layout = step === 0 ? 'sorting' : entry || currentScreen === 'takeaway' ? 'wide' : 'standard'
  return <PageLayout data-slot="reflection-practice" data-layout={layout}
    className="reflection mx-auto min-h-dvh
      data-[layout=sorting]:mx-0 data-[layout=sorting]:h-dvh
      data-[layout=wide]:block data-[layout=wide]:max-w-[1600px] data-[layout=wide]:px-[3vw] data-[layout=wide]:py-8
      data-[layout=standard]:max-w-5xl data-[layout=standard]:px-[6vw] data-[layout=standard]:py-8"
    headerClassName="flex items-center justify-between gap-4 px-4"
    contentClassName={layout === 'wide' ? 'block' : layout === 'sorting' ? 'min-h-0' : undefined}
    header={
      <>
        <div><strong>Simulation · Nothing is saved</strong><p>{weekLabel}</p></div>
        <div className="flex flex-wrap justify-end gap-x-5 gap-y-2 py-3">
          <a href="/reflection/simulate" className="underline underline-offset-4">Change weeks</a>
          <a href={boardUrl}>Back to Board</a>
        </div>
      </>
    }>
    <SortPins onBack={() => router.push(boardUrl)} pins={pins} hidden={step !== 0} groups={pinGroups}
      onContinue={next => { setPinGroups(next); go('categories') }} />
    {step !== 0 && <>
      <div data-slot="practice-progress" className="mt-6 h-1 bg-step-divider" role="progressbar" aria-label="Reflection progress"
        aria-valuenow={step + 1} aria-valuemin={0} aria-valuemax={sections.length}>
        <div className="h-full bg-progress" style={{ width: (step + 1) / sections.length * 100 + '%' }} />
      </div>
      {step === 1 ? <PrioritizeGroups groups={pinGroups} pins={pins} onToggleGroupPriority={toggleId} /> :
        step <= 2 ? <PrioritizePins reflectionState={reflectionState} onTogglePinPriority={toggle} /> :
          entry ? <div data-slot="practice-answers" className="annotation binder-layout mt-6">
            <ReflectionBinder binder={binder} active={currentScreen} disabled={false} onJump={go}
              onRenameGroup={(uid, name) => setPinGroups(groups => groups.map(group => group.uid === uid ? { ...group, name } : group))}/>
            {entry.kind === 'group'
              ? <GroupFields key={entry.key} item={entry} draft={entry.draft} disabled={false}
                  onEdit={draft => setGroupReflections({...groupReflections, [entry.uid]:draft})}/>
              : <ReflectFields key={currentScreen} item={entry} number={noteIndex + 1} total={pinVisits.length}
                  src={entry.pin.image_url} leaving={false} draft={entry.draft}
                  onEdit={change => setDrafts({ ...drafts, [entry.pin.id]: { ...entry.draft, ...change } })} />}
          </div> : <TakeawayFields draft={draft} binder={binder} onEdit={setDraft} />}
      <div className="flex items-center justify-between gap-3 border-t border-step-divider pt-6">
        <Button data-slot="practice-back" size="lg" variant="secondary" disabled={!index} onClick={() => go(path[index - 1])}>Back</Button>
        <p role="status">{step === 1 || step === 2 ? prioritizedItems.length + ' of ' + prioritizationLimit + ' prioritized' : 'Step ' + (step + 1) + ' of 5'}</p>
        {index < path.length - 1 ? <Button data-slot="practice-next" size="lg" disabled={blocked} onClick={() => go(nextScreen)}>
          Next
        </Button> : <Button data-slot="practice-complete" size="lg" disabled={blocked} onClick={finishSimulation}>Complete week</Button>}
      </div>
    </>}
  </PageLayout>
}
