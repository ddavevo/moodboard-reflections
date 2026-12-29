/**
 * SimulationBoard and SimulationReview — Practice results
 *
 * Reopens a practice result from this browser tab.
 *
 * Receives:
 * - SimulationBoard receives weekStart, weekLabel, weeks and optional result and view from Home.
 * - SimulationReview receives boardUrl, the return URL from Reflection.
 *
 * Manages:
 * - useSimulation holds the parsed result in simulation, initially null.
 *
 * Sends out:
 * - Passes writing to WeeklyBoard or rebuilds ReflectionReviewAndPractice inputs for review.
 * - Returns to the board URL if the session entry is missing.
 *
 * Used by:
 * - Home and Reflection
 */
'use client'

import { useEffect, useState, type ComponentProps } from 'react'
import { getTakeawayDraft, type TakeawayDraft } from '../../../_lib/history'
import { WeeklyBoard, type WeeklyBoardProps } from '../../../_components/weekly-board'
import { ReflectionReviewAndPractice } from '../../_components/reflection-review-and-practice'

type Simulation = Pick<ComponentProps<typeof ReflectionReviewAndPractice>, 'pins'|'categories'|'weekLabel'|'pinGroups'> & {
  weeklyTakeaway: TakeawayDraft
  reflectionState:NonNullable<ComponentProps<typeof WeeklyBoard>['reflectionState']>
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
  return <WeeklyBoard {...props} {...simulation} weeklyTakeaway={getTakeawayDraft(simulation.weeklyTakeaway).text} simulation/>
}

export function SimulationReview({boardUrl}:{boardUrl:string}) {
  const simulation = useSimulation(boardUrl)
  if (!simulation) return null
  const {pins,categories,weekLabel,weeklyTakeaway,reflectionState} = simulation
  return <ReflectionReviewAndPractice pinGroups={simulation.pinGroups} boardUrl={boardUrl+'&simulation=true'} weekLabel={weekLabel}
    pins={pins} categories={categories} initialDraft={getTakeawayDraft(weeklyTakeaway)} initialGroupReflections={reflectionState.groupReflections}
    drafts={Object.fromEntries(reflectionState.pinReflections.map(pinReflection=>[pinReflection.pin.id,pinReflection.draft]))}/>
}
