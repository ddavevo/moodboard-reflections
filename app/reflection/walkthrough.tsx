'use client'

import { useState } from 'react'
import { blank, complete, type Annotation } from '../annotation'
import { validSelection } from '../selection'
import type { sorting } from '../store'
import { AnnotationFields } from './annotate'
import { Narrow } from './narrow'
import { Sort } from './sort'
import { TakeawayFields } from './takeaway'
import { WeekThumbnails } from './week-thumbnails'

type State = ReturnType<typeof sorting>
type Props = Pick<State,'pins'|'categories'> & {
  board:string, dates:string, files:string[], simulation?:boolean,
  initial:string, drafts:Record<number,Annotation>
}

function byRank(a:{rank:number|null},b:{rank:number|null}) {
  return (a.rank ?? 0) - (b.rank ?? 0)
}

export function Walkthrough(props:Props) {
  const {board,dates,files,simulation} = props
  const [{pins,categories},setChoices] = useState({pins:props.pins,categories:props.categories})
  const [drafts,setDrafts] = useState(props.drafts)
  const [text,setText] = useState(props.initial)
  const [error,setError] = useState(false)
  const [current,go] = useState('sort:'+pins[0].id)
  const groups = categories.filter(c=>!c.is_misc).map(c=>({
    ...c,pins:pins.filter(p=>p.category_id===c.id)
  })).filter(c=>c.pins.length)
  const top = groups.filter(c=>c.rank).sort(byRank)
  const notes = top.flatMap(c=>c.pins.filter(p=>p.rank).sort(byRank).map(pin=>({
    pin,category:c.name,key:'annotate:'+pin.id,draft:drafts[pin.id] ?? blank
  })))
  const sections = [
    pins.map(p=>'sort:'+p.id), ['categories'], top.map(c=>'pins:'+c.id),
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
  const file = note && files.find(f=>f.startsWith(note.pin.arena_block_id+'.'))

  const blocked = simulation && (
    step===0 ? !pins[position].category_id :
    step<=2 ? !validSelection(selected.length,maximum) :
    note ? !complete(note.draft) : step===4 && !text.trim()
  )

  function finishSimulation() {
    try {
      sessionStorage.setItem('simulation:'+board,JSON.stringify({
        dates,takeaway:text,pins,categories,state:{notes,top}
      }))
    } catch {
      setError(true)
      return
    }
    window.location.assign(board+'&simulation=true&result=completed')
  }

  function assign(data:FormData) {
    const name = String(data.get('name') ?? '').trim()
    if (!simulation || !name) return
    const existing = categories.find(c=>c.name.toLowerCase()===name.toLowerCase())
    const category = existing ?? {name,id:Math.max(0,...categories.map(c=>c.id))+1,rank:null,is_misc:0}
    const next = pins.map((p,i)=>i===position && p.category_id!==category.id
      ? {...p,category_id:category.id,rank:null} : p)
    const previous = pins[position].category_id
    if (previous && previous!==category.id) {
      next.filter(p=>p.category_id===previous && p.rank).sort(byRank)
        .forEach((pin,i)=>{next[next.indexOf(pin)] = {...pin,rank:i+1}})
    }
    const remaining = top.filter(c=>next.some(p=>p.category_id===c.id))
    setChoices({pins:next,categories:(existing ? categories : [category,...categories]).map(c=>({
      ...c,rank:remaining.findIndex(item=>item.id===c.id)+1 || null
    }))})
  }

  function toggle(data:FormData) {
    if (!simulation) return
    const id = Number(data.get('pick'))
    const ids = selected.map(item=>item.id)
    if (ids.includes(id)) ids.splice(ids.indexOf(id),1)
    else if (ids.length < maximum) ids.push(id)
    const rank = (key:number)=>ids.indexOf(key)+1 || null
    if (group) setChoices({categories,pins:pins.map(p=>p.category_id===group.id ? {...p,rank:rank(p.id)} : p)})
    else setChoices({
      pins:pins.map(p=>p.category_id && !ids.includes(p.category_id) ? {...p,rank:null} : p),
      categories:categories.map(c=>({...c,rank:rank(c.id)}))})
  }

  return <main className="reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8">
    <div className="flex items-center justify-between gap-4">
      <div><strong>{simulation ? 'Simulation · Nothing is saved' : 'Review reflection · Read only'}</strong><p>{dates}</p></div>
      <div className="flex flex-wrap justify-end gap-x-5 gap-y-2 py-3">
        {simulation && <a href="/reflection/simulate" className="underline underline-offset-4">Change weeks</a>}
        <a href={board}>Back to Board</a>
      </div>
    </div>
    {simulation ? <div className="mt-6 h-1 bg-stone-200" role="progressbar" aria-label="Reflection progress"
      aria-valuenow={step+1} aria-valuemin={0} aria-valuemax={sections.length}>
      <div className="h-full bg-stone-800" style={{width:(step+1)/sections.length*100+'%'}}/>
    </div> : <nav aria-label="Reflection steps" className="mt-5 flex flex-wrap gap-2">
      {['Sort','Categories','Pins','Notes','Takeaway'].map((label,i)=>
        <button key={label} className={step===i ? '' : 'secondary'} aria-current={step===i ? 'step' : undefined}
          disabled={!sections[i].length} onClick={()=>go(sections[i][0])}>{label}</button>)}
    </nav>}
    {step===0 ? <Sort state={state} files={files} readOnly={!simulation} submit={simulation ? assign : undefined}/> :
      step<=2 ? <Narrow state={state} files={files} readOnly={!simulation} submit={simulation ? toggle : undefined}/> :
      note ? <div className="annotation flex flex-1 flex-col">
        <AnnotationFields key={current} item={note} number={noteIndex+1} total={notes.length}
          src={file ? '/images/'+file : note.pin.image_url} leaving={!simulation} draft={note.draft}
          edit={change=>setDrafts({...drafts,[note.pin.id]:{...note.draft,...change}})}/>
      </div> : <TakeawayFields text={text} busy={!simulation} edit={setText}>
        <WeekThumbnails state={state} files={files}/>
      </TakeawayFields>}
    {error && <p role="alert">Unable to open the summary. Allow session storage and try again.</p>}
    <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
      <button className="secondary" disabled={!index} onClick={()=>go(path[index-1])}>Back</button>
      <p role="status">{step===1 || step===2 ? selected.length+' of '+maximum+' selected' : 'Step '+(step+1)+' of 5'}</p>
      {index<path.length-1 ? <button disabled={blocked} onClick={()=>go(path[index+1])}>
        Next
      </button> : simulation ? <button disabled={blocked} onClick={finishSimulation}>Complete week</button> :
        <a href={board}>Back to Board</a>}
    </div>
  </main>
}
