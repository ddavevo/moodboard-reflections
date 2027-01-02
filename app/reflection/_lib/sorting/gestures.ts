/**
 * Sorting gestures
 *
 * Connects pointer and keyboard events to canvas operations.
 *
 * Inputs:
 * - root: Workspace element. board: Canvas element. model: Live SortingBoard instance.
 *
 * Manages:
 * - topLayer increases once per canvas pin drag, preserving every other pin’s layer.
 * - outsideStart tracks clicks that clear selection even with the filmstrip closed.
 * - fingers tracks active pointers. drag records the current move, grid insertion slot or selection rectangle.
 *
 * Outputs:
 * - attachGestures forwards interactions to the model and returns a cleanup function that
 *   removes listeners, animation work and temporary drag elements.
 *
 * Used by:
 * - SortPins when the workspace mounts
 */
import type { SortingBoard } from './sorting-board'
import type { Point } from './types'
import { marquee } from './selection'

type Drag = {
  id:number, start:Point, origin:Point, initial:number[], extend:boolean, moved:boolean,
  pan:boolean, pin:HTMLElement|null, moving:HTMLElement[], box?:HTMLElement,
  pins:HTMLElement[], bounds:DOMRect[], scroll:number, slot?:number, marker?:HTMLElement, ghost?:HTMLImageElement
}
const index=(el:HTMLElement)=>Number(el.dataset.pin)
const point=(e:PointerEvent)=>({x:e.clientX,y:e.clientY})

export function attachGestures(root:HTMLElement,board:HTMLElement,model:SortingBoard){
  const events=new AbortController()
  let topLayer=0
  const options={signal:events.signal}
  const capture={...options,capture:true}
  const fingers=new Map<number,Point>()
  let drag:Drag|undefined, space=false, frame=0, safariScale=0
  const hand=(on:boolean)=>{space=on;board.toggleAttribute('data-pan-ready',on)}
  const dropTarget=(e:PointerEvent)=>document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>('#rail [data-j]')
  const clearDrops=()=>root.querySelectorAll('#rail [data-drag-over]').forEach(el=>el.removeAttribute('data-drag-over'))

  // Pointer capture can retarget a pin's click to the board.
  let outsideStart:(Point & {hadSelection:boolean})|undefined
  document.addEventListener('pointerdown',e=>{
    outsideStart=undefined
    if(root.hidden||(!model.active&&!model.selected.length)||e.button!==0||!e.isPrimary||!(e.target instanceof Element)) return
    if(e.target.closest('.tray,.groupPair,#groupActions,[data-pin],#membershipTip,.boardFilter,.boardActions,#dlg')) return
    // The canvas may clear selection on pointerup, before click fires.
    outsideStart={...point(e),hadSelection:model.selected.length>0}
  },capture)
  document.addEventListener('click',e=>{
    const start=outsideStart
    outsideStart=undefined
    if(!start||!e.detail||root.hidden||(!start.hadSelection&&!model.active)||Math.hypot(e.clientX-start.x,e.clientY-start.y)>=4) return
    if(start.hadSelection){
      if(model.selected.length){
        model.selected=[]
        model.refresh()
      }
      return
    }
    model.state.active=-1
    model.changed()
  },capture)

  function panTo(x:number,y:number){
    Object.assign(model.state,{x,y})
    model.saveView()
    if(!frame) frame=requestAnimationFrame(()=>{frame=0;model.refresh()})
  }
  function zoomAt(factor:number,x:number,y:number,oldX=x,oldY=y){
    if(!Number.isFinite(factor)||factor<=0) return
    const rect=board.getBoundingClientRect(), d=model.state, old=d.z
    d.z=Math.max(.05,Math.min(4,old*factor))
    panTo(x-rect.left-(oldX-rect.left-d.x)*d.z/old,y-rect.top-(oldY-rect.top-d.y)*d.z/old)
  }
  function pair(){
    const [a,b]=fingers.values()
    return [(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)]
  }
  board.addEventListener('pointerdown',e=>{
    if(model.mode||e.pointerType!=='touch') return
    fingers.set(e.pointerId,point(e))
    if(fingers.size<2) return
    finish()
    for(const id of fingers.keys()) board.setPointerCapture(id)
    e.stopImmediatePropagation()
  },capture)
  window.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId)) return
    const prev=fingers.size===2?pair():null
    fingers.set(e.pointerId,point(e))
    if(model.mode||!prev) return
    const [x,y,len]=pair()
    if(prev[2]>1&&len>1) zoomAt(len/prev[2],x,y,prev[0],prev[1])
  },capture)
  for(const type of ['pointerup','pointercancel'] as const)
    window.addEventListener(type,e=>fingers.delete(e.pointerId),capture)

  // Safari reports cumulative scale, unlike a sequence of wheel deltas.
  for(const type of ['gesturestart','gesturechange','gestureend']){
    board.addEventListener(type,event=>{
      if(model.mode) return
      event.preventDefault()
      if(type==='gestureend'){safariScale=0;return}
      if(fingers.size||drag) return
      const e=event as MouseEvent & {scale:number}
      if(type==='gesturestart'){safariScale=e.scale||1;return}
      if(!safariScale) return
      const rect=board.getBoundingClientRect()
      const inside=e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom
      zoomAt(e.scale/safariScale,inside?e.clientX:rect.left+rect.width/2,inside?e.clientY:rect.top+rect.height/2)
      safariScale=e.scale||1
    },{...options,passive:false})
  }
  board.addEventListener('wheel',e=>{
    if(model.mode||e.metaKey&&!e.ctrlKey) return
    e.preventDefault()
    if(drag||safariScale||fingers.size>1) return
    const unit=e.deltaMode===1?16:e.deltaMode===2?board.clientHeight:1
    if(e.ctrlKey) return zoomAt(Math.exp(-e.deltaY*unit*.01),e.clientX,e.clientY)
    const sideways=e.shiftKey&&!e.deltaX
    panTo(model.state.x-unit*(sideways?e.deltaY:e.deltaX),model.state.y-unit*(sideways?0:e.deltaY))
  },{...options,passive:false})

  board.addEventListener('pointerdown',e=>{
    if(drag||e.button>1||!(e.target instanceof Element)||e.target.closest('button,a,#membershipTip')) return
    const pin=e.target.closest<HTMLElement>('[data-pin]')
    if(model.mode&&(e.button||e.pointerType==='touch'||e.clientX>=board.getBoundingClientRect().left+board.clientWidth)) return
    const pan=!model.mode&&(space||e.button===1||(!pin&&e.pointerType==='touch'))
    e.preventDefault()
    if(document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const pins=[...board.querySelectorAll<HTMLElement>('[data-pin]')]
    const {x,y}=model.state
    drag={id:e.pointerId,pan,pin,pins,start:point(e),origin:{x,y},initial:model.selected,
      scroll:board.scrollTop,extend:e.shiftKey,moved:false,moving:[],bounds:[]}
    if(pan) board.setAttribute('data-panning', '')
    else if(pin) drag.moving=model.selected.includes(index(pin))?pins.filter(el=>model.selected.includes(index(el))):[pin]
    else{
      drag.box=document.createElement('div')
      drag.box.dataset.slot = 'selection-marquee'
      board.append(drag.box)
    }
    if(!pin||model.mode) drag.bounds=pins.map(el=>el.getBoundingClientRect())
    board.setPointerCapture(e.pointerId)
  },options)

  function showInsertion(d:Drag,e:PointerEvent){
    d.marker?.removeAttribute('data-insert')
    d.slot=undefined
    if(!board.contains(document.elementFromPoint(e.clientX,e.clientY))) return
    const y=e.clientY+board.scrollTop-d.scroll
    let nearest=0,distance=Infinity
    d.bounds.forEach((r,i)=>{
      const gap=Math.hypot(Math.max(r.left-e.clientX,0,e.clientX-r.right),Math.max(r.top-y,0,y-r.bottom))
      if(gap<distance){nearest=i;distance=gap}
    })
    const r=d.bounds[nearest]
    const after=e.clientX>r.left+r.width/2
    d.slot=nearest+Number(after)
    d.marker=d.pins[nearest]
    d.marker.dataset.insert = after ? 'after' : 'before'
  }

  function move(e:PointerEvent){
    if(!drag||drag.id!==e.pointerId) return
    const {start,origin,pin,moving,box}=drag
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    if(!drag.moved&&Math.hypot(dx,dy)<(e.pointerType==='touch'?10:4)) return
    if(!drag.moved && pin && !drag.pan && !model.mode) pin.style.setProperty('--pin-layer',String(++topLayer))
    drag.moved=true
    outsideStart=undefined
    if(drag.pan) return panTo(origin.x+dx,origin.y+dy)
    if(pin){
      clearDrops()
      const target=dropTarget(e)
      target?.setAttribute('data-drag-over', '')
      if(model.mode||target){
        if(!drag.ghost){
          drag.ghost=document.createElement('img')
          drag.ghost.src=pin.querySelector('img')!.src
          drag.ghost.dataset.slot = 'pin-drag-preview'
          root.append(drag.ghost)
        }
        drag.ghost.style.transform=`translate(${e.clientX+8}px,${e.clientY-42}px)`
        if(model.mode) return showInsertion(drag,e)
      }else{drag.ghost?.remove();drag.ghost=undefined}
      for(const el of moving) el.style.transform=`translate(${dx}px,${dy}px)`
    }else if(box){
      const rect=board.getBoundingClientRect()
      const y=e.clientY+board.scrollTop-drag.scroll
      const area=new DOMRect(Math.min(start.x,e.clientX),Math.min(start.y,y),Math.abs(dx),Math.abs(y-start.y))
      Object.assign(box.style,{left:area.left-rect.left+'px',top:area.top-rect.top+drag.scroll+'px',width:area.width+'px',height:area.height+'px'})
      model.selected=marquee(drag.extend?drag.initial:[],drag.pins,drag.bounds,area)
      model.refresh()
    }
  }
  function finish(e?:PointerEvent){
    if(!drag||e&&drag.id!==e.pointerId) return
    if(e) move(e)
    const {id,pan,initial,moving,pin,moved,start,extend,box,ghost,marker,slot,pins}=drag
    marker?.removeAttribute('data-insert')
    drag=undefined
    ghost?.remove()
    box?.remove()
    clearDrops()
    for(const el of moving) el.style.transform=''
    board.removeAttribute('data-panning')
    if(board.hasPointerCapture(id)) board.releasePointerCapture(id)
    if(pan){
      if(e?.pointerType==='touch'&&!moved&&!pin){model.selected=[];model.refresh()}
      return
    }
    if(!e) model.selected=initial
    else if(pin&&!moved) return model.pick(index(pin))
    else if(pin){
      const target=dropTarget(e)
      if(target) return model.add(Number(target.dataset.j),moving.map(index))
      if(model.mode){
        if(slot!==undefined) model.reorderGrid(pins.map(index),moving.map(index),slot)
        return
      }
      model.change(()=>{
        for(const el of moving){
          const pos=model.state.positions[index(el)]
          pos.x+=(e.clientX-start.x)/model.state.z
          pos.y+=(e.clientY-start.y)/model.state.z
        }
      },false)
      return
    }else if(!moved&&!extend) model.selected=[]
    model.refresh()
  }
  board.addEventListener('pointermove',move,options)
  board.addEventListener('pointerup',finish,options)
  for(const type of ['pointercancel','lostpointercapture'] as const)
    board.addEventListener(type,e=>{if(drag?.id===e.pointerId) finish()},options)
  window.addEventListener('blur',()=>{fingers.clear();safariScale=0;hand(false);finish()},options)
  window.addEventListener('keyup',e=>{if(e.code==='Space') hand(false)},options)
  window.addEventListener('keydown',e=>{
    const target=e.target
    if(root.hidden||!(target instanceof HTMLElement)||(target!==document.body&&!root.contains(target))) return
    if(model.dialog||root.querySelector('[data-slot="popover-content"]')||target.closest('input,select,textarea,button,a')) return
    if(drag){if(e.key==='Escape') finish();return}
    if(e.metaKey||e.ctrlKey){
      if(e.key.toLowerCase()==='z'){e.preventDefault();model.restore(e.shiftKey?'redo':'undo')}
      return
    }
    if(!model.mode&&e.code==='Space'){e.preventDefault();hand(true);return}
    if(e.key==='Escape'){model.selected=[];model.refresh()}
    if(e.key==='Enter'&&target.dataset.pin) model.pick(index(target))
    if(e.key==='g') model.add(model.groups.length)
  },options)
  window.addEventListener('pagehide',model.flushPending,options)
  return ()=>{
    events.abort()
    cancelAnimationFrame(frame)
    drag?.ghost?.remove()
    drag?.box?.remove()
  }
}
