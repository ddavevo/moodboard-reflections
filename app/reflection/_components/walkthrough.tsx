/**
 * Walkthrough — Review and practice
 *
 * Reuses the reflection screens on a copy of the data.
 *
 * Receives:
 * - board: Return URL. dates: Display label. simulation: Optional practice mode flag.
 * - pins and categories: Starting items and categories. visual: Optional board groups.
 * - initial: Starting takeaway. drafts: Answers keyed by pin ID.
 *
 * Manages:
 * - visual, drafts and text hold working copies. current identifies the screen.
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
import { Sort } from './1-sort'
import { Narrow } from './2-narrow'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Summary } from './6-summary'
import { blank, complete, type Annotation } from '../../_lib/annotation'
import { validSelection } from '../../_lib/selection'
import { visualState, type sorting } from '../../_lib/store'
import { ReflectFields } from './4-reflect'
import { Prioritize } from './3-prioritize'

import { TakeawayFields } from './5-takeaway'
import { WeekThumbnails } from './week-thumbnails'

type State = ReturnType<typeof sorting>
type Props = Pick<State, 'pins' | 'categories'> & {
  board: string, dates: string, simulation?: boolean, visual?: Group[],
  initial: string, drafts: Record<number, Annotation>
}

export function Walkthrough(props: Props) {
  const { board, dates, simulation } = props
  const { pins, categories } = props
  const [visual, setVisual] = useState<Group[]>(props.visual ?? [])

  const [drafts, setDrafts] = useState(props.drafts)
  const [text, setText] = useState(props.initial)
  const router = useRouter()
  const [result, setResult] = useState<'opening' | 'storage-error' | null>(null)
  const [current, go] = useState(simulation ? 'studio' : 'categories')
  const { groups, top, notes } = visualState(pins.map(p => ({ ...p, draft: drafts[p.id] ?? blank })), visual)
  const sections = [
    simulation ? ['studio'] : [], ['categories'], top.map(c => 'pins:' + c.id),
    notes.map(n => n.key), ['takeaway']
  ]
  const path = sections.flat()
  const index = path.indexOf(current)
  const step = sections.findIndex(keys => keys.includes(current))
  const groupIndex = sections[2].indexOf(current)
  const group = top[groupIndex]
  const selected = group ? group.pins.filter(p => p.rank).sort((a, b) => a.rank! - b.rank!) : top
  const maximum = Math.min(3, group ? group.pins.length : groups.length)
  const state = { pins, categories, groups, top, notes, group, groupIndex, selected, maximum }
  const noteIndex = sections[3].indexOf(current)
  const note = notes[noteIndex]

  const blocked = simulation && (
    step === 0 ? true :
      step === 1 && top.some(g => !g.name) ? true :
        step <= 2 ? !validSelection(selected.length, maximum) :
          note ? !complete(note.draft) : step === 4 && !text.trim()
  )

  function finishSimulation() {
    try {
      sessionStorage.setItem('simulation:' + board, JSON.stringify({
        dates, takeaway: text, pins, categories, visual, state: { notes, top }
      }))
    } catch {
      setResult('storage-error')
      return
    }
    setResult('opening')
    router.replace(board + '&simulation=true&view=summary&result=completed')
  }

  function toggle(data: FormData) {
    toggleId(Number(data.get('pick')))
  }

  function toggleId(id: number) {
    if (!simulation) return
    const ids = selected.map(item => item.id)
    if (ids.includes(id)) ids.splice(ids.indexOf(id), 1)
    else if (ids.length < maximum) ids.push(id)
    const rank = (key: number) => ids.indexOf(key) + 1 || null
    setVisual(visual.map((g, i) => group
      ? i + 1 === group.id ? { ...g, picks: ids } : g
      : { ...g, rank: rank(i + 1), picks: ids.includes(i + 1) ? g.picks : [] }))
  }

  if (result) return <main className="mx-auto max-w-4xl px-6 py-8">
    <h1>{dates}</h1>
    {result === 'storage-error' && <div role="alert">
      <p>This summary is only available here because browser session storage is unavailable.</p>
      <button onClick={finishSimulation}>Retry opening on board</button>
      <a className="ml-4" href={board}>Back to Board</a>
    </div>}
    <Summary state={state} takeaway={text} />
  </main>

  return <main className={simulation && step === 0 ? 'reflection flex h-dvh flex-col' :
    'reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8'}>
    <div className="flex items-center justify-between gap-4 px-4">
      <div><strong>{simulation ? 'Simulation · Nothing is saved' : 'Review reflection · Read only'}</strong><p>{dates}</p></div>
      <div className="flex flex-wrap justify-end gap-x-5 gap-y-2 py-3">
        {simulation && <a href="/reflection/simulate" className="underline underline-offset-4">Change weeks</a>}
        <a href={board}>Back to Board</a>
      </div>
    </div>
    {simulation && <Sort pins={pins} hidden={step !== 0} groups={visual}
      commit={next => { setVisual(next); go('categories') }} />}
    {(!simulation || step !== 0) && <>
      {simulation ? <div className="mt-6 h-1 bg-stone-200" role="progressbar" aria-label="Reflection progress"
        aria-valuenow={step + 1} aria-valuemin={0} aria-valuemax={sections.length}>
        <div className="h-full bg-stone-800" style={{ width: (step + 1) / sections.length * 100 + '%' }} />
      </div> : <nav aria-label="Reflection steps" className="mt-5 flex flex-wrap gap-2">
        {['Sort', 'Groups', 'Pins', 'Notes', 'Takeaway'].map((label, i) => i > 0 &&
          <button key={label} className={step === i ? '' : 'secondary'} aria-current={step === i ? 'step' : undefined}
            disabled={!sections[i].length} onClick={() => go(sections[i][0])}>{label}</button>)}
      </nav>}
      {step === 1 ? <Narrow groups={visual} pins={pins} select={simulation ? toggleId : undefined}
        rename={(uid, name) => setVisual(visual.map(g => g.uid === uid ? { ...g, name } : g))} /> :
        step <= 2 ? <Prioritize state={state} readOnly={!simulation} submit={simulation ? toggle : undefined} /> :
          note ? <div className="annotation flex flex-1 flex-col">
            <ReflectFields key={current} item={note} number={noteIndex + 1} total={notes.length}
              src={note.pin.image_url} leaving={!simulation} draft={note.draft}
              edit={change => setDrafts({ ...drafts, [note.pin.id]: { ...note.draft, ...change } })} />
          </div> : <TakeawayFields text={text} busy={!simulation} edit={setText}>
            <WeekThumbnails state={state} />
          </TakeawayFields>}
      <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
        <button className="secondary" disabled={!index} onClick={() => go(path[index - 1])}>Back</button>
        <p role="status">{step === 1 || step === 2 ? selected.length + ' of ' + maximum + ' selected' : 'Step ' + (step + 1) + ' of 5'}</p>
        {index < path.length - 1 ? <button disabled={blocked} onClick={() => go(path[index + 1])}>
          Next
        </button> : simulation ? <button disabled={blocked} onClick={finishSimulation}>Complete week</button> :
          <a href={board}>Back to Board</a>}
      </div>
    </>}
  </main>
}
