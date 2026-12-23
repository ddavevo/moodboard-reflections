'use client'

import { Studio, GroupChoices, type Group } from '../simulate/_components/visual'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Recap } from './recap'
import { blank, complete, type Annotation } from '../../_lib/annotation'
import { validSelection } from '../../_lib/selection'
import type { sorting } from '../../_lib/store'
import { AnnotationFields } from './annotate'
import { Narrow } from './narrow'
import { Sort } from './sort'
import { TakeawayFields } from './takeaway'
import { WeekThumbnails } from './week-thumbnails'

type State = ReturnType<typeof sorting>
type Props = Pick<State,'pins'|'categories'> & {
  board:string, dates:string, simulation?:boolean, visual?:Group[],
  initial:string, drafts:Record<number,Annotation>
}

function byRank(a:{rank:number|null},b:{rank:number|null}) {
  return (a.rank ?? 0) - (b.rank ?? 0)
}

export function Walkthrough(props:Props) {
  const {board,dates,simulation} = props
  const {pins,categories} = props
  const [visual,setVisual] = useState<Group[]>(props.visual ?? [])
  const studio = simulation || !!props.visual
  const [drafts,setDrafts] = useState(props.drafts)
  const [text,setText] = useState(props.initial)
  const router = useRouter()
  const [result,setResult] = useState<'opening'|'storage-error' | null>(null)
  const [current,go] = useState(simulation?'studio':props.visual?'categories':'sort:'+pins[0].id)
  const groups = studio ? visual.map((g,i)=>({
    id:i+1,name:g.name.trim(),rank:g.rank,is_misc:0,
    pins:g.ids.map(id=>({...pins.find(p=>p.id===id)!,category_id:i+1,rank:g.picks.indexOf(id)+1||null}))
  })) : categories.filter(c=>!c.is_misc).map(c=>({
    ...c,pins:pins.filter(p=>p.category_id===c.id)
  })).filter(c=>c.pins.length)
  const top = groups.filter(c=>c.rank).sort(byRank)
  const ranked = top.flatMap(c=>c.pins.filter(p=>p.rank).sort(byRank).map(pin=>({
    pin,category:c.name,key:'annotate:'+pin.id,draft:drafts[pin.id] ?? blank
  })))
  const notes = ranked.filter((note,i)=>ranked.findIndex(n=>n.key===note.key)===i)
    .map(note=>({...note,category:ranked.filter(n=>n.key===note.key).map(n=>n.category).join(' · ')}))
  const sections = [
    simulation ? ['studio'] : studio ? [] : pins.map(p=>'sort:'+p.id), ['categories'], top.map(c=>'pins:'+c.id),
    notes.map(n=>n.key), ['takeaway']
  ]
  const path = sections.flat()
  const index = path.indexOf(current)
  const step = sections.findIndex(keys=>keys.includes(current))
  const position = sections[0].indexOf(current)
  const groupIndex = sections[2].indexOf(current)
  const group = top[groupIndex]
  const selected = group ? group.pins.filter(p=>p.rank).sort(byRank) : top
  const maximum = Math.min(3,group ? group.pins.length : groups.length)
  const state = {pins,categories,groups,top,notes,position,group,groupIndex,selected,maximum}
  const noteIndex = sections[3].indexOf(current)
  const note = notes[noteIndex]

  const blocked = simulation && (
    step===0 ? true :
    step===1 && top.some(g=>!g.name) ? true :
    step<=2 ? !validSelection(selected.length,maximum) :
    note ? !complete(note.draft) : step===4 && !text.trim()
  )

  function finishSimulation() {
    try {
      sessionStorage.setItem('simulation:'+board,JSON.stringify({
        dates,takeaway:text,pins,categories,visual,state:{notes,top}
      }))
    } catch {
      setResult('storage-error')
      return
    }
    setResult('opening')
    router.replace(board+'&simulation=true&view=summary&result=completed')
  }

  function toggle(data:FormData) {
    toggleId(Number(data.get('pick')))
  }

  function toggleId(id:number) {
    if (!simulation) return
    const ids = selected.map(item=>item.id)
    if (ids.includes(id)) ids.splice(ids.indexOf(id),1)
    else if (ids.length < maximum) ids.push(id)
    const rank = (key:number)=>ids.indexOf(key)+1 || null
    setVisual(visual.map((g,i)=>group
      ? i+1===group.id ? {...g,picks:ids} : g
      : {...g,rank:rank(i+1),picks:ids.includes(i+1)?g.picks:[]}))
  }

  if (result) return <main className="mx-auto max-w-4xl px-6 py-8">
    <h1>{dates}</h1>
    {result==='storage-error' && <div role="alert">
      <p>This summary is only available here because browser session storage is unavailable.</p>
      <button onClick={finishSimulation}>Retry opening on board</button>
      <a className="ml-4" href={board}>Back to Board</a>
    </div>}
    <Recap state={state} takeaway={text}/>
  </main>

  return <main className={simulation && step===0 ? 'reflection flex h-dvh flex-col' :
    'reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8'}>
    <div className="flex items-center justify-between gap-4 px-4">
      <div><strong>{simulation ? 'Simulation · Nothing is saved' : 'Review reflection · Read only'}</strong><p>{dates}</p></div>
      <div className="flex flex-wrap justify-end gap-x-5 gap-y-2 py-3">
        {simulation && <a href="/reflection/simulate" className="underline underline-offset-4">Change weeks</a>}
        <a href={board}>Back to Board</a>
      </div>
    </div>
    {simulation && <Studio pins={pins} hidden={step!==0} groups={visual}
      commit={next=>{setVisual(next);go('categories')}}/>}
    {(!simulation || step!==0) && <>
    {simulation ? <div className="mt-6 h-1 bg-stone-200" role="progressbar" aria-label="Reflection progress"
      aria-valuenow={step+1} aria-valuemin={0} aria-valuemax={sections.length}>
      <div className="h-full bg-stone-800" style={{width:(step+1)/sections.length*100+'%'}}/>
    </div> : <nav aria-label="Reflection steps" className="mt-5 flex flex-wrap gap-2">
      {['Sort','Categories','Pins','Notes','Takeaway'].map((label,i)=>
        <button key={label} className={step===i ? '' : 'secondary'} aria-current={step===i ? 'step' : undefined}
          disabled={!sections[i].length} onClick={()=>go(sections[i][0])}>{label}</button>)}
    </nav>}
    {step===0 ? <Sort state={state} readOnly/> :
      studio && step===1 ? <GroupChoices groups={visual} pins={pins} select={simulation?toggleId:undefined}
        rename={(uid,name)=>setVisual(visual.map(g=>g.uid===uid?{...g,name}:g))}/> :
      step<=2 ? <Narrow state={state} readOnly={!simulation} submit={simulation ? toggle : undefined}/> :
      note ? <div className="annotation flex flex-1 flex-col">
        <AnnotationFields key={current} item={note} number={noteIndex+1} total={notes.length}
          src={note.pin.image_url} leaving={!simulation} draft={note.draft}
          edit={change=>setDrafts({...drafts,[note.pin.id]:{...note.draft,...change}})}/>
      </div> : <TakeawayFields text={text} busy={!simulation} edit={setText}>
        <WeekThumbnails state={state}/>
      </TakeawayFields>}
    <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
      <button className="secondary" disabled={!index} onClick={()=>go(path[index-1])}>Back</button>
      <p role="status">{step===1 || step===2 ? selected.length+' of '+maximum+' selected' : 'Step '+(step+1)+' of 5'}</p>
      {index<path.length-1 ? <button disabled={blocked} onClick={()=>go(path[index+1])}>
        Next
      </button> : simulation ? <button disabled={blocked} onClick={finishSimulation}>Complete week</button> :
        <a href={board}>Back to Board</a>}
    </div>
    </>}
  </main>
}
