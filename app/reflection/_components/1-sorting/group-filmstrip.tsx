/**
 * Sorting — Group filmstrip
 *
 * Shows a grouping hint until the first group is created.
 * Lets the user inspect, rename and rearrange groups and their members.
 *
 * Receives:
 * - board: SortPins supplies the model with the current groups and pin list.
 *
 * Manages:
 * - editingGroupUid identifies the inline field. previousViewRef restores the tray, selection and filter after a double-click.
 * - input and rail reference the name field and filmstrip. Each group owns its menu.
 * - renameRef directs focus to the name field after the action menu closes.
 * - carry remembers a dragged group or a pin and its original group.
 *
 * Sends out:
 * - Sends Canvas organization requests, names, membership edits and drop positions to the board model.
 *
 * Used by:
 * - SortPins. GroupChip and FilmstripPin also render individual samples in ApplicationExamples.
 *   They read the board and indexes, forward actions and own no state, refs or saves.
 */
import { Ellipsis, Minus, Plus, X } from 'lucide-react'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger
} from '@/app/_components/ui/dropdown-menu'
import { Input } from '@/app/_components/ui/input'
import { Button } from '@/app/_components/ui/button'
import { useLayoutEffect, useRef, useState, type MouseEvent, type DragEvent } from 'react'
import type { SortingBoard } from '../../_lib/sorting/sorting-board'
import { label } from '../../_lib/sorting/icons'
import { Mark } from '../mark'
import { Identity, PinImage, SourceLink } from './pin'

export function GroupFilmstrip({board}:{board:SortingBoard}){
  const [editingGroupUid,setEditingGroupUid]=useState<string | null>(null)
  const previousViewRef=useRef({active: board.state.active, selected: board.selected, filter: board.filter})
  const renameRef = useRef(false)
  const input=useRef<HTMLInputElement>(null)
  const rail=useRef<HTMLElement>(null)
  const carry=useRef<{pin?:number,from:number} | null>(null)
  const active=board.active, j=board.state.active
  useLayoutEffect(()=>{
    rail.current?.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  },[active?.uid])
  function clearInsertion(){
    rail.current?.querySelector('[data-insert]')?.removeAttribute('data-insert')
  }
  function groupDestination(e:DragEvent<HTMLElement>,from:number){
    const row=(e.target as Element).closest('.chips')
    if(!row) return
    const pairs=Array.from(row.querySelectorAll<HTMLElement>('.groupPair'))
    // Dropping on a group takes its position. In a gap, account for removing the source first.
    const index=pairs.findIndex(pair=>e.clientX<=pair.getBoundingClientRect().right)
    if(index===-1) return pairs.length-1
    if(index>from && e.clientX<pairs[index].getBoundingClientRect().left) return index-1
    return index
  }
  function clear(){
    clearInsertion()
    carry.current=null
    rail.current?.querySelectorAll('[data-drag-over]').forEach(el=>el.removeAttribute('data-drag-over'))
  }
  function drop(e:DragEvent<HTMLElement>){
    e.preventDefault()
    const target=e.target as HTMLElement
    if(!carry.current) return
    const {pin,from}=carry.current
    clear()
    if(pin===undefined){
      const to=groupDestination(e,from)
      if(to!==undefined) board.moveGroup(from,to)
      return
    }
    const zone=target.closest<HTMLElement>('[data-j]')
    if(!zone) return
    const to=Number(zone.dataset.j)
    if(from!==to) return board.add(to,[pin])
    const img=target.closest('.stripPin')?.querySelector('img')
    let before=img ? Number(img.dataset.id) : undefined
    if(img && before!==undefined && e.clientX>img.getBoundingClientRect().left+img.width/2)
      before=active.members[active.members.indexOf(before)+1]
    board.movePin(to,pin,before)
  }
  function selectGroupPins(k:number){
    board.selected=board.groups[k].members.slice()
    board.filter=0
  }
  function activate(k:number){
    board.state.active=j===k?-1:k
    board.changed()
  }
  return (
    <section data-slot="group-filmstrip" id="rail" ref={rail} onDragStart={e=>{
      const img=(e.target as Element).closest<HTMLImageElement>('img[data-id]')
      const chip=(e.target as Element).closest<HTMLElement>('.chip[data-j]')
      if(chip){
        carry.current={from:Number(chip.dataset.j)}
        e.dataTransfer.setData('text/plain',chip.textContent ?? '')
        e.dataTransfer.effectAllowed='move'
        return
      }
      if(!img) return
      carry.current={pin:Number(img.dataset.id),from:Number(img.dataset.src)}
      e.dataTransfer.setData('text/plain',String(carry.current.pin))
    }} onDragEnd={clear} onDragOver={e=>{
      if(!carry.current) return
      if(carry.current.pin===undefined){
        const {from}=carry.current
        const to=groupDestination(e,from)
        clearInsertion()
        if(to===undefined) return
        e.preventDefault()
        e.dataTransfer.dropEffect='move'
        if(to!==from) rail.current?.querySelectorAll('.groupPair')[to]?.setAttribute('data-insert',to<from?'before':'after')
        return
      }
      const zone=(e.target as Element).closest('[data-j]')
      if(zone){e.preventDefault();zone.setAttribute('data-drag-over', '')}
    }} onDragLeave={e=>(e.target as Element).closest('[data-j]')?.removeAttribute('data-drag-over')} onDrop={drop}>
      {active && <div data-slot="active-group" className="tray" key={active.uid}>
        <div data-slot="group-tools" className="tools">
          <div className="groupTitle">
            <Button data-slot="edit-group-icon" className="iconEdit" aria-label="Change group icon" title="Change group icon"
              onClick={()=>board.show({kind:'icon',group:j,icon:active.icon})}><Mark icon={active.icon}/></Button>
            <Input data-slot="filmstrip-group-name" id="rename" ref={input} key={active.name} aria-label="Group name" placeholder="Name group"
              defaultValue={active.name} onBlur={e=>{
                const value=e.currentTarget.value.trim()
                if(value!==active.name) board.change(()=>{active.name=value},false)
              }} onKeyDown={e=>{
                if(e.key==='Escape') e.currentTarget.value=active.name
                if(e.key==='Escape'||e.key==='Enter') e.currentTarget.blur()
              }}/>
          </div>
          <div><Button onClick={()=>{selectGroupPins(j);board.changed()}}>Select pins</Button></div>
        </div>
        <div data-slot="group-pins" className="lane" data-j={j}>
          {active.members.map(i => <FilmstripPin key={i} board={board} i={i} j={j} />)}
          <span data-slot="group-drop-target" className="target">Drop pins here</span>
        </div>
        <Button data-slot="collapse-filmstrip" className="closeStrip" aria-label="Collapse filmstrip" onClick={()=>activate(j)}><X data-icon="only" aria-hidden="true" /></Button>
      </div>}
      <div data-slot="group-list" className="chips" onDragLeave={e=>{
        if(!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) clearInsertion()
      }}>
        {board.groups.length===0 && (
          <p data-slot="group-hint" className="py-2 text-sm text-muted-foreground">
            Select related pins and press G to group them together.
          </p>
        )}
        {board.groups.map((g,k)=><div className="groupPair" key={g.uid}>
          {editingGroupUid===g.uid ? (
            <div className="chip">
              <Mark icon={g.icon}/>
              <Input data-slot="group-chip-name" className="w-36" aria-label="Group chip name"
                placeholder="Name group" defaultValue={g.name} autoFocus onFocus={e=>e.currentTarget.select()}
                onBlur={e=>{
                  const value=e.currentTarget.value.trim()
                  setEditingGroupUid(null)
                  if(value!==g.name) board.change(()=>{g.name=value},false)
                }}
                onKeyDown={e=>{
                  if(e.key==='Escape') e.currentTarget.value=g.name
                  if(e.key==='Escape'||e.key==='Enter') e.currentTarget.blur()
                }}/>
              <span data-slot="group-count" className="total">{g.members.length}</span>
            </div>
          ) : <GroupChip board={board} k={k} onClick={e => {
            if(e.detail!==2){
              previousViewRef.current={active:j,selected:board.selected,filter:board.filter}
              selectGroupPins(k)
              return activate(k)
            }
            const previous=previousViewRef.current
            board.state.active=previous.active
            board.selected=previous.selected
            board.filter=previous.filter
            board.changed()
            setEditingGroupUid(g.uid)
          }} />}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button data-slot="group-actions-trigger" className="more" aria-label={'Actions for '+label(g)} title="Group actions">
                <Ellipsis data-icon="only" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent id="groupActions" data-slot="group-actions" side="top" align="end"
              onCloseAutoFocus={event => {
                if (board.dialog) event.preventDefault()
                if (!renameRef.current) return
                renameRef.current = false
                event.preventDefault()
                input.current?.focus()
                input.current?.select()
              }}>
              <DropdownMenuGroup>
                {!board.mode && g.members.length >= 2 && (
                  <DropdownMenuItem onSelect={() => {
                    selectGroupPins(k)
                    // Already organized groups still need to show the new selection.
                    if (!board.organizeSelection()) board.changed()
                  }}>
                    Organize group
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={()=>{
                  if(j!==k) activate(k)
                  renameRef.current = true
                }}>Rename</DropdownMenuItem>
                <DropdownMenuItem onSelect={()=>board.show({kind:'icon',group:k,icon:g.icon})}>
                  Change icon
                </DropdownMenuItem>
                <DropdownMenuItem destructive onSelect={()=>board.show({kind:'remove',group:k})}>
                  Remove group…
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>)}
      </div>
    </section>
  )
}

export function GroupChip({ board, k, onClick }: { board: SortingBoard, k: number, onClick?: (e:MouseEvent<HTMLButtonElement>) => void }) {
  const g = board.groups[k]
  const j = board.state.active
  return (
    <Button data-slot="group-chip" className="chip" draggable={!!onClick} data-j={k} aria-pressed={j===k} onClick={onClick}>
      <Identity group={g}/><span data-slot="group-count" className="total">{g.members.length}</span>
    </Button>
  )
}

export function FilmstripPin({ board, i, j }: { board: SortingBoard, i: number, j: number }) {
  const image=<PinImage board={board} i={i} group={j}/>
  return <div data-slot="filmstrip-pin" className="stripPin">
    {board.source[i].url?<SourceLink board={board} i={i}>{image}</SourceLink>:image}
    <div data-slot="filmstrip-pin-actions" className="stripActions">
      <Button aria-label={'Add '+board.title(i)+' to another group'} title="Add to another group"
        onClick={()=>board.show({kind:'share',pin:i})}><Plus data-icon="only" aria-hidden="true" /></Button>
      <Button aria-label={'Remove '+board.title(i)+' from '+label(board.groups[j])} title="Remove from this group"
        onClick={()=>board.removePin(j,i)}><Minus data-icon="only" aria-hidden="true" /></Button>
    </div>
  </div>
}
