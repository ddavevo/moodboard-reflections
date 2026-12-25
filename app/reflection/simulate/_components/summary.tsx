// Read a practice result from this tab and reuse the normal board and review screens.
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
