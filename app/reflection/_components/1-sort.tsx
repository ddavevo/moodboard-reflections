import { mountBoard } from './sorting/board'
import './sorting/workspace.css'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { sorting } from '../../_lib/store'
import type { Group, Layout } from '../../_lib/history'
type Pins = ReturnType<typeof sorting>['pins']

type Props = {
  pins:Pins, groups:Group[], layout?:Layout, hidden:boolean,
  commit:(groups:Group[],layout:Layout)=>void,
  flush?:React.RefObject<(()=>void) | null>
  persist?:(groups:Group[],layout:Layout)=>void
}

export function Sort({pins,groups,layout,commit,persist,hidden,flush}:Props) {
  // Live queries return new objects after every save. Mount once per week and pin set.
  const [initial] = useState(()=>({pins,groups,layout}))
  const root = useRef<HTMLElement>(null)
  const board = useRef<ReturnType<typeof mountBoard> | null>(null)
  const [controls,setControls] = useState<Controls>()
  const save = useEffectEvent((incoming:Omit<Group,'rank'|'picks'>[],view:Layout,advance:boolean)=>{
      const order = groups.filter(g=>g.rank && incoming.some(item=>item.uid===g.uid))
        .sort((a,b)=>a.rank!-b.rank!).map(g=>g.uid)
      const next = incoming.map(g=>({
        ...g, rank:order.indexOf(g.uid)+1 || null,
        picks:groups.find(item=>item.uid===g.uid)?.picks.filter(id=>g.ids.includes(id)) ?? []
      }))
      if (advance) commit(next,view)
      else persist?.(next,view)
    })
  useEffect(()=>{
    const source = initial.pins.map(p=>({
      id:p.id,image:p.image_url,
      url:p.source_url && /^https?:\/\//i.test(p.source_url) ? p.source_url : null,
      title:p.title || (p.source_url && new URL(p.source_url).hostname) || p.type
    }))
    const instance = mountBoard(root.current!,source,
      (items:Group[],view:Layout)=>save(items,view,true),setControls,initial,
      persist ? (items:Group[],view:Layout)=>save(items,view,false) : undefined)
    board.current = instance
    if (flush) flush.current=instance.save
    return ()=>{
      if (flush) flush.current=null
      instance.destroy()
      board.current = null
    }
  },[initial])
  useEffect(()=>{
    if(!persist && !hidden && groups.length) board.current?.syncNames(new Map(groups.map(g=>[g.uid,g.name])))
  },[hidden,groups])

  return <section id="visual-sorting" aria-label="Visual sorting" hidden={hidden} ref={root}>
    <nav aria-label="Sorting controls">
      <h1 className="grow">What caught your eye?</h1>
      <div className="tabs">
        {['Canvas','Contact sheet'].map((name,index)=>
          <button key={name} className={controls?.mode===index?'on':''}
            onClick={()=>board.current?.mode(index)}>{name}</button>)}
      </div>
      <select id="filter" aria-label="Show pins">
        <option>All pins</option><option>Unreviewed</option><option>Shared</option>
      </select>
      <button onClick={()=>board.current?.help()}>Guide</button>
    </nav>
    <div className="boardFrame">
      <div id="board"/>
      <div className="boardZoom" role="group" aria-label="Zoom controls">
        <button aria-label="Zoom out" onClick={()=>board.current?.zoom(.8)}>−</button>
        <button onClick={()=>board.current?.zoom(0)}>Fit</button>
        <button aria-label="Zoom in" onClick={()=>board.current?.zoom(1.25)}>+</button>
      </div>
      {controls && <div className="boardHistory" role="group" aria-label="Board history">
        <button aria-label="Undo" disabled={!controls.canUndo} onClick={controls.undo}>↶</button>
        <button aria-label="Redo" disabled={!controls.canRedo} onClick={controls.redo}>↷</button>
      </div>}
      {controls && controls.selected>0 && <div className="boardActions" role="group" aria-label="Board actions">
        {controls.count>0 && <button popoverTarget="groupPicker" data-action="choose">Add to group</button>}
        <button className="on" onClick={controls.group}>Group selection</button>
      </div>}
    </div>
    <section id="rail"/>
    {controls && <SortingFooter controls={controls} total={pins.length}/>}
    <dialog id="dlg"/>
    <div id="toast" role="status" hidden/>
  </section>
}

type Controls = {
  mode:number, selected:number, reviewed:number, count:number, canUndo:boolean, canRedo:boolean, unreviewed:boolean
} & Record<'undo'|'redo'|'markReviewed'|'group'|'advance',()=>void>

function SortingFooter({controls:c,total}:{controls:Controls,total:number}) {
  return <footer id="bar">
    <span className="grow">{c.selected ? c.selected+' selected' : c.reviewed+' / '+total+' reviewed'}</span>
    {c.selected>0 && c.unreviewed && <button onClick={c.markReviewed}>Mark reviewed</button>}
    <button className="on" disabled={c.selected>0} onClick={c.advance}>Continue</button>
  </footer>
}
