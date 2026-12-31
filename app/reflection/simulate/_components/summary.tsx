/**
 * SimulationBoard — Practice results
 *
 * Reopens a practice result from this browser tab.
 *
 * Receives:
 * - SimulationBoard receives weekStart, weekLabel, weeks and optional result and view from Home.
 *
 * Manages:
 * - useSimulation holds the parsed result in simulation, initially null.
 *
 * Sends out:
 * - Rebuilds the binder from practice answers and passes the full takeaway to WeeklyBoard.
 * - Returns to the board URL if the session entry is missing.
 *
 * Used by:
 * - Home
 */
'use client'

import { useEffect, useState } from 'react'
import { getTakeawayDraft, type Group, type TakeawayDraft } from '../../../_lib/history'
import { getGroupPrioritiesAndReflections, type getReflectionState } from '../../../_lib/store'
import { WeeklyBoard, type WeeklyBoardProps } from '../../../_components/weekly-board/weekly-board'

type Simulation = Pick<ReturnType<typeof getReflectionState>, 'pins'> & {
  weekLabel: string
  pinGroups: Group[]
  weeklyTakeaway: TakeawayDraft
  reflectionState: Pick<ReturnType<typeof getReflectionState>, 'pinReflections' | 'groupReflections'>
}

function useSimulation(boardUrl:string) {
  const [simulation,setSimulation] = useState<Simulation | null>(null)
  useEffect(()=>{
    const data = sessionStorage.getItem('simulation:v2:'+boardUrl)
    if (data) setSimulation(JSON.parse(data))
    else window.location.replace(boardUrl)
  },[boardUrl])
  return simulation
}

export function SimulationBoard(props:WeeklyBoardProps) {
  const simulation = useSimulation('/?week='+props.weekStart)
  if (!simulation) return null
  const { pins, pinGroups, reflectionState, weeklyTakeaway } = simulation
  const drafts = new Map(reflectionState.pinReflections.map(({ pin, draft }) => [pin.id, draft]))
  const { binder } = getGroupPrioritiesAndReflections(
    pins.map(pin => ({ ...pin, draft: drafts.get(pin.id) })), pinGroups ?? [], reflectionState.groupReflections, true)
  return <WeeklyBoard {...props} pins={pins} reflectionState={{ binder, pinReflections: reflectionState.pinReflections }}
    weekLabel={simulation.weekLabel} weeklyTakeaway={getTakeawayDraft(weeklyTakeaway)} simulation/>
}
