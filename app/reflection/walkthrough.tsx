'use client'

import { useState } from 'react'
import { blank, type Annotation } from '../annotation'
import type { sorting } from '../store'
import { AnnotationFields } from './annotate'
import { Narrow } from './narrow'
import { Recap } from './recap'
import { Sort } from './sort'
import { TakeawayFields } from './takeaway'
import { WeekThumbnails } from './week-thumbnails'

type State = ReturnType<typeof sorting>
type Props = Pick<State,'pins'|'categories'> & {
  board:string, dates:string, files:string[], preview:boolean,
  initial:string, drafts:Record<number,Annotation>
}

function byRank(a:{rank:number|null},b:{rank:number|null}) {
  return (a.rank ?? 0) - (b.rank ?? 0)
}

// Give an unstarted or empty board enough temporary choices to explore every step.
function seed(props:Props) {
  if (!props.preview) return props
  const categories = [...props.categories]
  let sample = categories.find(c=>!c.is_misc)
  if (!sample) {
    sample = {id:-1,name:'Inspiration',rank:null,is_misc:0}
    categories.unshift(sample)
  }
  const pins:State['pins'] = props.pins.length ? props.pins.map(pin=>({...pin})) :
    ['Typography','Color','Composition'].map((title,i)=>({
      title,id:-i-1,arena_block_id:-i-1,type:'Text',created_at:'',
      source_url:null,image_url:null,category_id:null,rank:null
    }))
  if (!categories.some(c=>c.rank)) {
    for (const pin of pins) pin.category_id ??= sample.id
    const first = categories.find(c=>!c.is_misc && pins.some(p=>p.category_id===c.id)) ?? sample
    if (!pins.some(p=>p.category_id===first.id)) pins[0].category_id = first.id
    categories[categories.indexOf(first)] = {...first,rank:1}
  }
  for (const category of categories.filter(c=>c.rank)) {
    const members = pins.filter(p=>p.category_id===category.id)
    if (members.length && !members.some(p=>p.rank)) members[0].rank = 1
  }
  return {pins,categories}
}

export function Walkthrough(props:Props) {
  const {board,dates,files,preview} = props
  const [{pins,categories},setChoices] = useState(()=>seed(props))
  const [drafts,setDrafts] = useState(props.drafts)
  const [text,setText] = useState(props.initial)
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
    notes.map(n=>n.key), ['takeaway'], ['recap']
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

  function assign(data:FormData) {
    const name = String(data.get('name') ?? '').trim()
    if (!preview || !name) return
    const existing = categories.find(c=>c.name.toLowerCase()===name.toLowerCase())
    const category = existing ?? {name,id:Math.max(0,...categories.map(c=>c.id))+1,rank:null,is_misc:0}
    const next = pins.map((p,i)=>i===position && p.category_id!==category.id
      ? {...p,category_id:category.id,rank:null} : p)
    const remaining = top.filter(c=>next.some(p=>p.category_id===c.id))
    setChoices({pins:next,categories:(existing ? categories : [...categories,category]).map(c=>({
      ...c,rank:remaining.findIndex(item=>item.id===c.id)+1 || null
    }))})
  }

  function toggle(data:FormData) {
    if (!preview) return
    const id = Number(data.get('pick'))
    const ids = selected.map(item=>item.id)
    if (ids.includes(id)) ids.splice(ids.indexOf(id),1)
    else if (ids.length < maximum) ids.push(id)
    const rank = (key:number)=>ids.indexOf(key)+1 || null
    if (group) setChoices({categories,pins:pins.map(p=>p.category_id===group.id ? {...p,rank:rank(p.id)} : p)})
    else setChoices({pins,categories:categories.map(c=>({...c,rank:rank(c.id)}))})
  }

  return <main className="reflection mx-auto flex min-h-dvh max-w-5xl flex-col px-[6vw] py-8">
    <div className="flex items-center justify-between gap-4">
      <div><strong>{preview ? 'Development preview · Changes won’t be saved' : 'Review reflection · Read only'}</strong><p>{dates}</p></div>
      <a href={board} className="py-3">Back to Board</a>
    </div>
    <nav aria-label="Reflection steps" className="mt-5 flex flex-wrap gap-2">
      {['Sort','Categories','Pins','Notes','Takeaway','Recap'].map((label,i)=>
        <button key={label} className={step===i ? '' : 'secondary'} aria-current={step===i ? 'step' : undefined}
          disabled={!sections[i].length} onClick={()=>go(sections[i][0])}>{label}</button>)}
    </nav>
    {step===0 ? <Sort state={state} files={files} readOnly={!preview} submit={preview ? assign : undefined}/> :
      step<=2 ? <Narrow state={state} files={files} readOnly={!preview} submit={preview ? toggle : undefined}/> :
      note ? <div className="annotation flex flex-1 flex-col">
        <AnnotationFields key={current} item={note} number={noteIndex+1} total={notes.length}
          src={file ? '/images/'+file : note.pin.image_url} leaving={!preview} draft={note.draft}
          edit={change=>setDrafts({...drafts,[note.pin.id]:{...note.draft,...change}})}/>
      </div> : step===4 ? <TakeawayFields text={text} busy={!preview} edit={setText}>
        <WeekThumbnails state={state} files={files}/>
      </TakeawayFields> : <Recap state={state} files={files} takeaway={text} completed={!preview}/>}
    <div className="flex items-center justify-between gap-3 border-t border-stone-200 pt-6">
      <button className="secondary" disabled={!index} onClick={()=>go(path[index-1])}>Back</button>
      <p role="status">{step===1 || step===2 ? selected.length+' of '+maximum+' selected' : 'Step '+(step+1)+' of 6'}</p>
      {index<path.length-1 ? <button onClick={()=>go(path[index+1])}>Next</button> : <a href={board}>Back to Board</a>}
    </div>
  </main>
}
