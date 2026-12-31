/**
 * Sorting — Pins and membership badges
 *
 * Renders the workspace pins and the thumbnails shared by group controls.
 *
 * Receives:
 * - board: The live model. i: A pin's index in board.source.
 * - PinImage takes an optional group index for dragging. SourceLink wraps children.
 * - Identity takes a group. Mark takes its numeric icon.
 * - MembershipTip receives board, i, the badge element and close, hold and leave callbacks.
 *
 * Manages:
 * - failed switches PinImage to a fallback. tip and timer control the membership popup.
 * - ref points to the popup so it can be positioned beside the badge.
 *
 * Sends out:
 * - SourceLink opens the original item. MembershipTip calls the parent to control dismissal.
 *
 * Used by:
 * - SortPins, GroupFilmstrip, the group controls and ReflectionBinder
 */
import { Minus, Plus } from 'lucide-react'
import { Button } from '@/app/_components/ui/button'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { SortingBoard } from '../../_lib/sorting/sorting-board'
import type { BoardGroup } from '../../_lib/sorting/types'
import { colors, iconName, label } from '../../_lib/sorting/icons'

export function Mark({icon}:{icon:number}){
  return <i className={'mark f'+icon%8} role="img" aria-label={iconName(icon)}
    style={{'--tone':colors[icon>>3]} as CSSProperties}/>
}

export function Identity({group}:{group:BoardGroup}){
  return <span className="identity"><Mark icon={group.icon}/>{group.name && <span>{group.name}</span>}</span>
}

type PinProps={board:SortingBoard,i:number}

export function SourceLink({board,i,children}:{children:ReactNode} & PinProps){
  const url=board.source[i].url
  return url ? <a href={url} target="_blank" rel="noreferrer" draggable={false}
    title="Open source in a new tab" aria-label={'Open source for '+board.title(i)}>{children}</a> : null
}

function fallback(title:string){
  const lines=(title.match(/.{1,17}/gu) ?? []).slice(0,6)
  const text=lines.map((line,k)=>{
    const escaped=line.replaceAll('&','&amp;').replaceAll('<','&lt;')
    return `<text x="16" y="${42+k*23}">${escaped}</text>`
  }).join('')
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="210"><rect width="100%" height="100%" fill="#e6e5dc"/><g font-family="Arial" fill="#252620">${text}</g></svg>`)
}

export function PinImage({board,i,group}:PinProps & {group?:number}){
  const [failed,setFailed]=useState(false)
  const {image,title}=board.source[i]
  const src=!failed && image?.startsWith('https://') ? image : fallback(title)
  return <img draggable={group!==undefined} src={src} alt={group===undefined?'':board.title(i)}
    data-id={group===undefined?undefined:i} data-src={group} onError={()=>setFailed(true)}/>
}

function MembershipTip({board,i,badge,close,hold,leave}:PinProps & {
  badge:HTMLElement,close:()=>void,hold:()=>void,leave:()=>void
}){
  const ref=useRef<HTMLDivElement>(null)
  const groups=board.memberships(i)
  useLayoutEffect(()=>{
    if(!badge.isConnected || !groups.length){close();return}
    const tip=ref.current!
    const rect=badge.getBoundingClientRect()
    const above=rect.top-16,below=innerHeight-rect.bottom-16
    tip.style.maxHeight=Math.max(above,below)+'px'
    tip.style.left=Math.max(8,Math.min(rect.left,innerWidth-tip.offsetWidth-8))+'px'
    tip.style.top=(above>=tip.offsetHeight||above>=below?rect.top-tip.offsetHeight-5:rect.bottom+5)+'px'
  })
  return <div ref={ref} id="membershipTip" role="group" aria-label={'Groups for '+board.title(i)}
    onPointerEnter={hold} onPointerLeave={e=>{if(e.pointerType!=='touch')leave()}} onFocus={hold}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))leave()}}>
    {groups.map(group=><div key={group.uid}>
      <Identity group={group}/>
      <Button className="minus" aria-label={'Remove from '+label(group)}
        onClick={()=>board.removePin(board.groups.indexOf(group),i)}><Minus data-icon="only" aria-hidden="true" /></Button>
    </div>)}
    <div><span>Add to group</span><Button className="plus" aria-label="Add to group"
      onClick={()=>{close();board.show({kind:'share',pin:i})}}><Plus data-icon="only" aria-hidden="true" /></Button></div>
  </div>
}

export function Pins({board}:{board:SortingBoard}){
  const [tip,setTip]=useState<{i:number,badge:HTMLElement}>()
  const timer=useRef<ReturnType<typeof setTimeout>>(undefined)
  const hold=()=>clearTimeout(timer.current)
  const close=()=>{hold();setTip(undefined)}
  const leave=()=>{hold();timer.current=setTimeout(close,230)}
  const show=(i:number,badge:HTMLElement)=>{hold();setTip({i,badge})}
  useEffect(()=>{
    if(!tip) return
    const events=new AbortController()
    const options={signal:events.signal,capture:true}
    for(const type of ['resize','blur','scroll','wheel','dragstart','pointerdown']){
      window.addEventListener(type,e=>{
        if(!(e.target instanceof Element && e.target.closest('#membershipTip')))close()
      },options)
    }
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape'){close();e.stopImmediatePropagation()}
    },options)
    return ()=>{events.abort();hold()}
  },[tip])
  const {positions,x,y,z}=board.state
  const order=board.mode?board.state.gridPinIndexes:board.source.map((_,i)=>i)
  const visible=order.filter(i=>board.matchesFilter(i))
  return <>
    {visible.map(i=>{
      const groups=board.memberships(i)
      const classes=['pin',!board.mode&&z<.55&&'tiny',board.active?.members.includes(i)&&'member',
        board.selected.includes(i)&&'sel'].filter(Boolean).join(' ')
      return <div data-slot="moodboard-pin" key={i} tabIndex={0} role="button" aria-label={board.title(i)} title={board.title(i)}
        draggable={false} data-pin={i} className={classes}
        style={board.mode?undefined:{left:x+positions[i].x*z,top:y+positions[i].y*z,width:160*z}}
        onFocus={e=>{
          const badge=e.currentTarget.querySelector<HTMLElement>('.membership')
          if(badge && e.currentTarget.matches(':focus-visible')) show(i,badge)
        }}
        onBlur={e=>{if(!e.relatedTarget?.closest('#membershipTip'))close()}}
        onClick={e=>{
          if(e.target instanceof Element && e.target.closest('a,button')) return
          // Mouse drags capture the pointer on the board. Native taps reach the pin.
          if(board.mode) board.pick(i)
        }}>
        <PinImage board={board} i={i}/>
        {groups.length>0 && <Button type="button" className="membership" aria-label="Show groups" aria-expanded={tip?.i===i}
          onClick={e=>show(i,e.currentTarget)} aria-controls={tip?.i===i?'membershipTip':undefined}
          onPointerEnter={e=>{if(e.pointerType!=='touch'&&!e.buttons)show(i,e.currentTarget)}} onPointerLeave={e=>{if(e.pointerType!=='touch')leave()}}>
          {groups.slice(0,3).map(g=><Mark key={g.uid} icon={g.icon}/>)}
          {groups.length>3 && '+'+(groups.length-3)}
        </Button>}
        <SourceLink board={board} i={i}>↗</SourceLink>
      </div>
    })}
    {!visible.length && <p style={{padding:24}}>No pins in this view. Clear the filters to show every pin.</p>}
    {tip && <MembershipTip board={board} {...tip} close={close} hold={hold} leave={leave}/>}
  </>
}
