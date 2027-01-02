/**
 * Step 1 — SortPins
 *
 * Connects React to the board where the user groups pins. The floating filter uses the shared Popover and board.filter.
 *
 * Receives:
 * - pins: Active items. groups: Their saved memberships and choices.
 * - layout: Optional positions and view settings. hidden: Whether to hide the workspace.
 * - renderLayout: Lets Reflection place the controls in the page header. Practice keeps them inline.
 * - onBack: Return to the weekly board.
 * - onSaveProgress: Optional progress callback. onContinue: Callback for continuing to the next step.
 * - flushRef: Optional parent ref that lets Exit trigger a delayed save.
 *
 * Manages:
 * - initial keeps the opening inputs. board holds the live model. refresh requests a redraw.
 * - root and canvas point to the elements that receive gestures.
 *
 * Sends out:
 * - Calls onSaveProgress or onContinue with groups and layout after reconciling group ranks and prioritized pins.
 *
 * Saves through:
 * - Reflection supplies saveBoard(). ReflectionPractice keeps practice edits local.
 *
 * Used by:
 * - Reflection and ReflectionPractice
 */
import { ChevronLeft, ChevronRight, Group as GroupIcon, LayoutGrid, SquareDashedMousePointer, ListFilter, Minus, Plus, Redo2, Scan, Undo2 } from 'lucide-react'
import { Tooltip, TooltipProvider } from '@/app/_components/ui/tooltip'
import { RadioGroup, RadioGroupItem } from '@/app/_components/ui/radio-group'
import { ToggleGroup, ToggleGroupItem } from '@/app/_components/ui/toggle-group'
import { Notification } from '@/app/_components/ui/notification'
import { Popover, PopoverContent, PopoverTrigger } from '@/app/_components/ui/popover'
import { Button } from '@/app/_components/ui/button'
import { pinFilters, SortingBoard } from '@/app/reflection/_lib/sorting/sorting-board'
import { attachGestures } from '@/app/reflection/_lib/sorting/gestures'
import { GroupFilmstrip } from '../group-filmstrip'
import { BoardDialog, GroupPicker } from '../group-actions'
import { Pins } from '../pin'
import './workspace.css'
import { useEffect, useEffectEvent, useRef, useState, useLayoutEffect, useReducer, type CSSProperties } from 'react'
import type { getReflectionState } from '@/app/_lib/store'
import type { Group, Layout } from '@/app/_lib/history'
type Pins = ReturnType<typeof getReflectionState>['pins']

type Props = {
  pins: Pins, groups: Group[], layout?: Layout, hidden: boolean,
  renderLayout?: (controls: React.ReactElement, workspace: React.ReactElement) => React.ReactNode
  onBack: () => void,
  onContinue: (groups: Group[], layout: Layout) => void,
  flushRef?: React.RefObject<(() => void) | null>
  onSaveProgress?: (groups: Group[], layout: Layout) => void
}

export function SortPins({ pins, groups, layout, renderLayout, onBack, onContinue, onSaveProgress, hidden, flushRef }: Props) {
  // Live queries return new objects after every save. Mount once per week and pin set.
  const [initial] = useState(() => ({ pins, groups, layout }))
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const [board, setBoard] = useState<SortingBoard>()
  const [, refresh] = useReducer((n: number) => n + 1, 0)

  // Preserve rank by group uid and drop priorities for pins that left the group.
  const save = useEffectEvent((incoming: Omit<Group, 'priorityRank' | 'prioritizedPinIds'>[], view: Layout, advance: boolean) => {
    const order = groups.filter(pinGroup => pinGroup.priorityRank && incoming.some(item => item.uid === pinGroup.uid))
      .sort((a, b) => a.priorityRank! - b.priorityRank!).map(pinGroup => pinGroup.uid)
    const next = incoming.map(pinGroup => ({
      ...pinGroup, priorityRank: order.indexOf(pinGroup.uid) + 1 || null,
      prioritizedPinIds: groups.find(item => item.uid === pinGroup.uid)?.prioritizedPinIds.filter(id => pinGroup.pinIds.includes(id)) ?? []
    }))
    if (advance) onContinue(next, view)
    else onSaveProgress?.(next, view)
  })

  useLayoutEffect(() => {
    const source = initial.pins.map(p => ({
      id: p.id, image: p.image_url,
      url: p.source_url && /^https?:\/\//i.test(p.source_url) ? p.source_url : null,
      title: p.title || (p.source_url && new URL(p.source_url).hostname) || p.type
    }))
    const instance = new SortingBoard(source, initial, canvas.current!.clientWidth, refresh,
      (items, view) => save(items, view, true),
      onSaveProgress ? (items, view) => save(items, view, false) : undefined)
    const detach = attachGestures(root.current!, canvas.current!, instance)
    setBoard(instance)
    if (flushRef) flushRef.current = instance.save
    return () => {
      if (flushRef) flushRef.current = null
      detach()
      instance.destroy()
    }
  }, [initial, flushRef])

  useEffect(() => {
    if (!onSaveProgress && !hidden && groups.length) board?.syncNames(new Map(groups.map(pinGroup => [pinGroup.uid, pinGroup.name])))
  }, [hidden, groups, board, onSaveProgress])

  useLayoutEffect(() => {
    if (board && canvas.current) canvas.current.scrollTop = board.mode ? board.state.scroll : 0
  }, [board, board?.mode, board?.state])

  const filters = Object.entries(pinFilters)
  const filter = board?.filter ?? 0
  const filterLabel = filters.find(([, value]) => filter === value)?.[0] ?? 'Filter'
  const selected = board?.selected.length ?? 0
  const zoom = (factor: number) => board?.zoom(factor, canvas.current!)
  const organizeSelection = () => {
    // A group action can change the selection even when the layout already fits.
    if (board && canvas.current && !board.organizeSelection(canvas.current)) board.changed()
  }
  const style = {
    '--w': Math.round(164 * (board?.state.gridZoom ?? 1)) + 'px'
  } as CSSProperties
  const controls = (
    <nav data-slot="sorting-controls" aria-label="Sorting controls">
      <Button variant="ghost" className="rounded-full" onClick={onBack}>
        <ChevronLeft size={16} aria-hidden="true" />Back
      </Button>
      <ol className="flex" aria-label="Reflection progress">
        <li aria-current="step" className="flex items-center gap-1.5 px-4">
          <img src="/paper.png" alt="" width="24" height="16" />
          <span>1 \ Sort</span>
        </li>
        {['Narrow', 'Prioritize', 'Reflect', 'Takeaway'].map((step, index) =>
          <li key={step} className="hidden px-4 opacity-50 min-[850px]:block">{index + 2} \ {step}</li>
        )}
      </ol>
      <Button data-slot="sorting-continue" disabled={!board || selected > 0} onClick={() => board?.advance()}>
        Continue<ChevronRight size={16} aria-hidden="true" />
      </Button>
    </nav>
  )
  const workspace = <section data-slot="sorting-workspace" id="visual-sorting" aria-label="Visual sorting" hidden={hidden} ref={root}>
    {!renderLayout && controls}
    <div data-slot="board-frame" className="boardFrame">
      <div data-slot="sorting-board" id="board" ref={canvas} style={style}
        data-view={board?.mode ? 'grid' : 'canvas'} data-group-open={!!board?.active}
        onScroll={e => { if (board?.mode) { board.state.scroll = e.currentTarget.scrollTop; board.saveView() } }}>
        {board && <Pins board={board} />}
      </div>
      <div data-slot="board-filters" className="boardFilter">
        <ToggleGroup label="Sorting view" className="tabs" value={board?.mode ? 'grid' : 'canvas'}
          onValueChange={value => {
            if (!board) return
            board.mode = value === 'grid' ? 1 : 0
            board.changed()
          }}>
          <ToggleGroupItem data-slot="canvas-view" value="canvas"><SquareDashedMousePointer aria-hidden="true" />Canvas</ToggleGroupItem>
          <ToggleGroupItem data-slot="grid-view" value="grid"><LayoutGrid aria-hidden="true" />Grid</ToggleGroupItem>
        </ToggleGroup>
        <Button variant="outline" data-slot="organize-all-pins" title="Arrange all pins by group and review status"
          onClick={() => board?.organizeAllPins(canvas.current!)}>
          <GroupIcon data-icon="inline-start" aria-hidden="true" />
          Organize all pins
        </Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" id="filter" data-slot="pin-filter-trigger" data-active={!!filter}
              aria-label={filter ? 'Filter, ' + filterLabel : 'Filter'} title={filterLabel}>
              <ListFilter data-icon="inline-start" aria-hidden="true" />
              <span>{filterLabel}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent inline id="pinFilters" aria-label="Pin filters" align="end">
            <RadioGroup data-slot="pin-filter-options" aria-label="Show pins" name="pinFilter"
              value={String(filter)} onValueChange={next => {
                const match = filters.find(([, value]) => String(value) === next)
                if (match) board?.setFilter(match[1])
              }}>
              {filters.map(([name, value]) =>
                <label key={name}>
                  <RadioGroupItem value={String(value)} />
                  {name}
                </label>)}
            </RadioGroup>
            <Button data-slot="clear-filters" disabled={!filter} onClick={() => board?.setFilter(0)}>Clear filters</Button>
          </PopoverContent>
        </Popover>
      </div>
      <TooltipProvider delayDuration={400}>
        <div data-slot="zoom-controls" className="boardZoom" role="group" aria-label="Zoom controls">
          <Tooltip label="Zoom out">
            <Button data-slot="zoom-out" aria-label="Zoom out" onClick={() => zoom(.8)}><Minus data-icon="only" aria-hidden="true" /></Button>
          </Tooltip>
          <Tooltip label="Fit pins to view">
            <Button data-slot="fit-pins" aria-label="Fit" onClick={() => zoom(0)}><Scan data-icon="only" aria-hidden="true" /></Button>
          </Tooltip>
          <Tooltip label="Zoom in">
            <Button data-slot="zoom-in" aria-label="Zoom in" onClick={() => zoom(1.25)}><Plus data-icon="only" aria-hidden="true" /></Button>
          </Tooltip>
        </div>
        {board && <div data-slot="board-history" className="boardHistory" role="group" aria-label="Board history">
          <Tooltip label="Undo">
            <Button data-slot="board-undo" aria-label="Undo" disabled={!board.history.canUndo} onClick={() => board.restore('undo')}><Undo2 data-icon="only" aria-hidden="true" /></Button>
          </Tooltip>
          <Tooltip label="Redo">
            <Button data-slot="board-redo" aria-label="Redo" disabled={!board.history.canRedo} onClick={() => board.restore('redo')}><Redo2 data-icon="only" aria-hidden="true" /></Button>
          </Tooltip>
        </div>}
      </TooltipProvider>
      {board && selected > 0 && <div data-slot="board-actions" className="boardActions" role="group" aria-label="Board actions">
        <Button data-slot="group-selection" onClick={() => board.add(board.groups.length)}>
          <Plus data-icon="inline-start" aria-hidden="true" />
          Create new group
        </Button>
        {board.groups.length > 0 && <GroupPicker board={board} />}
        {selected >= 2 && <Button data-slot="organize-selection"
          title={board.mode ? 'Move selected pins to the beginning of the grid' : 'Bring selected pins together in a compact grid'}
          onClick={organizeSelection}>
          <GroupIcon data-icon="inline-start" aria-hidden="true" />
          Organize selection
        </Button>}
      </div>}
    </div>
    {board && <>
      <GroupFilmstrip board={board} onOrganize={organizeSelection} />
      <footer data-slot="sorting-footer" id="bar">
        <span className="grow">{selected ? selected + ' selected' :
          board.source.filter((_, i) => board.reviewed(i)).length + ' / ' + pins.length + ' reviewed'}</span>
        {filter === pinFilters.Unreviewed && board.selected.some(i => !board.reviewed(i)) && <Button data-slot="mark-reviewed" onClick={() => board.markReviewed()}>Mark reviewed</Button>}
      </footer>
      {board.dialog && <BoardDialog board={board} />}
      <Notification variant="toast">{board.toast}</Notification>
    </>}
  </section>
  return renderLayout ? renderLayout(controls, workspace) : workspace
}
