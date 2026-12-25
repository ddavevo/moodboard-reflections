/**
 * Step 1 — Sort
 *
 * Connects React to the board where the user groups pins.
 *
 * Receives:
 * - pins: Active items. groups: Their saved memberships and choices.
 * - layout: Optional positions and view settings. hidden: Whether to hide the workspace.
 * - persist: Optional progress callback. commit: Callback for continuing to the next step.
 * - flush: Optional parent ref that lets Exit trigger a delayed save.
 *
 * Manages:
 * - initial keeps the opening inputs. board holds the live model. refresh requests a redraw.
 * - root and canvas point to the elements that receive gestures.
 *
 * Sends out:
 * - Calls persist or commit with groups and layout after reconciling ranks and picks.
 *
 * Saves through:
 * - Reflection supplies saveBoard(). Walkthrough keeps practice edits local.
 *
 * Used by:
 * - Reflection and Walkthrough
 */
import { Board } from '../_lib/sorting/board'
import { attachGestures } from '../_lib/sorting/gestures'
import { GroupRail } from './sorting/group-rail'
import { BoardDialog, GroupPicker } from './sorting/group-actions'
import { Pins } from './sorting/pin'
import './sorting/workspace.css'
import { useEffect, useEffectEvent, useRef, useState, useLayoutEffect, useReducer, type CSSProperties } from 'react'
import type { sorting } from '../../_lib/store'
import type { Group, Layout } from '../../_lib/history'
type Pins = ReturnType<typeof sorting>['pins']

type Props = {
  pins: Pins, groups: Group[], layout?: Layout, hidden: boolean,
  commit: (groups: Group[], layout: Layout) => void,
  flush?: React.RefObject<(() => void) | null>
  persist?: (groups: Group[], layout: Layout) => void
}

export function Sort({ pins, groups, layout, commit, persist, hidden, flush }: Props) {
  // Live queries return new objects after every save. Mount once per week and pin set.
  const [initial] = useState(() => ({ pins, groups, layout }))
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const [board, setBoard] = useState<Board>()
  const [, refresh] = useReducer((n: number) => n + 1, 0)

  // Preserve rank by group uid and drop picks for pins that left the group.
  const save = useEffectEvent((incoming: Omit<Group, 'rank' | 'picks'>[], view: Layout, advance: boolean) => {
    const order = groups.filter(g => g.rank && incoming.some(item => item.uid === g.uid))
      .sort((a, b) => a.rank! - b.rank!).map(g => g.uid)
    const next = incoming.map(g => ({
      ...g, rank: order.indexOf(g.uid) + 1 || null,
      picks: groups.find(item => item.uid === g.uid)?.picks.filter(id => g.ids.includes(id)) ?? []
    }))
    if (advance) commit(next, view)
    else persist?.(next, view)
  })

  useLayoutEffect(() => {
    const source = initial.pins.map(p => ({
      id: p.id, image: p.image_url,
      url: p.source_url && /^https?:\/\//i.test(p.source_url) ? p.source_url : null,
      title: p.title || (p.source_url && new URL(p.source_url).hostname) || p.type
    }))
    const instance = new Board(source, initial, canvas.current!.clientWidth, refresh,
      (items, view) => save(items, view, true),
      persist ? (items, view) => save(items, view, false) : undefined)
    const detach = attachGestures(root.current!, canvas.current!, instance)
    setBoard(instance)
    if (flush) flush.current = instance.save
    return () => {
      if (flush) flush.current = null
      detach()
      instance.destroy()
    }
  }, [initial, flush])

  useEffect(() => {
    if (!persist && !hidden && groups.length) board?.syncNames(new Map(groups.map(g => [g.uid, g.name])))
  }, [hidden, groups, board, persist])

  useLayoutEffect(() => {
    if (board && canvas.current) canvas.current.scrollTop = board.mode ? board.state.scroll : 0
  }, [board, board?.mode, board?.state])

  const selected = board?.selected.length ?? 0
  const zoom = (factor: number) => board?.zoom(factor, canvas.current!)
  const style = {
    '--w': Math.round(164 * (board?.state.gridZoom ?? 1)) + 'px'
  } as CSSProperties
  return <section id="visual-sorting" aria-label="Visual sorting" hidden={hidden} ref={root}>
    <nav aria-label="Sorting controls">
      <h1 className="grow">What caught your eye?</h1>
      <div className="tabs">
        {['Canvas', 'Contact sheet'].map((name, index) =>
          <button key={name} className={board?.mode === index ? 'on' : ''}
            onClick={() => { if (board) { board.mode = index; board.changed() } }}>{name}</button>)}
      </div>
      <select id="filter" aria-label="Show pins" value={board?.filter ?? 0}
        onChange={e => { if (board) { board.filter = e.target.selectedIndex; board.selected = []; board.changed() } }}>
        <option value={0}>All pins</option><option value={1}>Unreviewed</option><option value={2}>Shared</option>
      </select>
      <button onClick={() => board?.show({ kind: 'guide' })}>Guide</button>
    </nav>
    <div className="boardFrame">
      <div id="board" ref={canvas} style={style}
        className={(board?.mode ? 'grid' : 'free') + (board?.active ? ' group-open' : '')}
        onScroll={e => { if (board?.mode) { board.state.scroll = e.currentTarget.scrollTop; board.saveView() } }}>
        {board && <Pins board={board} />}
      </div>
      <div className="boardZoom" role="group" aria-label="Zoom controls">
        <button aria-label="Zoom out" onClick={() => zoom(.8)}>−</button>
        <button onClick={() => zoom(0)}>Fit</button>
        <button aria-label="Zoom in" onClick={() => zoom(1.25)}>+</button>
      </div>
      {board && <div className="boardHistory" role="group" aria-label="Board history">
        <button aria-label="Undo" disabled={!board.history.canUndo} onClick={() => board.restore('undo')}>↶</button>
        <button aria-label="Redo" disabled={!board.history.canRedo} onClick={() => board.restore('redo')}>↷</button>
      </div>}
      {board && selected > 0 && <div className="boardActions" role="group" aria-label="Board actions">
        {board.groups.length > 0 && <GroupPicker board={board} />}
        <button className="on" onClick={() => board.add(board.groups.length)}>Group selection</button>
      </div>}
    </div>
    {board && <>
      <GroupRail board={board} />
      <footer id="bar">
        <span className="grow">{selected ? selected + ' selected' :
          board.source.filter((_, i) => board.reviewed(i)).length + ' / ' + pins.length + ' reviewed'}</span>
        {selected > 0 && board.filter === 1 && <button onClick={() => board.markReviewed()}>Mark reviewed</button>}
        <button className="on" disabled={selected > 0} onClick={() => board.advance()}>Continue</button>
      </footer>
      {board.dialog && <BoardDialog board={board} />}
      <div id="toast" role="status" hidden={!board.toast}>{board.toast}</div>
    </>}
  </section>
}
