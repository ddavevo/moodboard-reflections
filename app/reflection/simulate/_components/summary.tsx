/**
 * SimulationBoard and SimulationReview — Practice results
 *
 * Reopens a practice result from this browser tab.
 *
 * Receives:
 * - SimulationBoard receives start, dates, weeks and optional result and view from Home.
 * - SimulationReview receives board, the return URL from Reflection.
 *
 * Manages:
 * - useSimulation holds the parsed result in simulation, initially null.
 *
 * Sends out:
 * - Passes the result to Board or rebuilds Walkthrough inputs for review.
 * - Returns to the board URL if the session entry is missing.
 *
 * Used by:
 * - Home and Reflection
 */
'use client'

import { useEffect, useState, type ComponentProps } from 'react'
import { Board, type BoardProps } from '../../../_components/board'
import { Walkthrough } from '../../_components/walkthrough'

type Simulation = Pick<ComponentProps<typeof Walkthrough>, 'pins'|'categories'|'dates'|'visual'> & {
  takeaway:string
  state:NonNullable<ComponentProps<typeof Board>['state']>
}

function useSimulation(board:string) {
  const [simulation,setSimulation] = useState<Simulation | null>(null)
  useEffect(()=>{
    const data = sessionStorage.getItem('simulation:'+board)
    if (data) setSimulation(JSON.parse(data))
    else window.location.replace(board)
  },[board])
  return simulation
}

export function SimulationBoard(props:BoardProps) {
  const simulation = useSimulation('/?week='+props.start)
  if (!simulation) return null
  return <Board {...props} {...simulation} simulation/>
}

export function SimulationReview({board}:{board:string}) {
  const simulation = useSimulation(board)
  if (!simulation) return null
  const {pins,categories,dates,takeaway,state} = simulation
  return <Walkthrough visual={simulation.visual} board={board+'&simulation=true'} dates={dates}
    pins={pins} categories={categories} initial={takeaway}
    drafts={Object.fromEntries(state.notes.map(note=>[note.pin.id,note.draft]))}/>
}
