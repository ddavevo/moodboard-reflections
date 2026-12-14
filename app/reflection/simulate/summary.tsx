'use client'

import { useEffect, useState, type ComponentProps } from 'react'
import { Board, type BoardProps } from '../../board'
import { Walkthrough } from '../walkthrough'

type Simulation = Pick<ComponentProps<typeof Walkthrough>, 'pins'|'categories'|'dates'> & {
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

export function SimulationReview({board,files}:{board:string,files:string[]}) {
  const simulation = useSimulation(board)
  if (!simulation) return null
  const {pins,categories,dates,takeaway,state} = simulation
  return <Walkthrough board={board+'&simulation=true'} files={files} dates={dates}
    pins={pins} categories={categories} initial={takeaway}
    drafts={Object.fromEntries(state.notes.map(note=>[note.pin.id,note.draft]))}/>
}
