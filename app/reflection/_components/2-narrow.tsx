/**
 * Step 2 — Narrow
 *
 * Lets the user name groups and choose which ones to explore.
 *
 * Receives:
 * - groups: Board groups in display order. pins: Active items for their previews.
 * - select: Optional choice handler. rename: Handler for editing a group name.
 *
 * Manages:
 * - full is calculated from group ranks. The parent owns the choices.
 *
 * Sends out:
 * - select receives a one-based group number. rename receives the stable uid and name.
 *
 * Saves through:
 * - Reflection uses pick() and update(). Walkthrough works on local groups.
 *
 * Used by:
 * - Reflection and Walkthrough
 */
import { Preview } from '../../_components/preview'
import type { Group } from '../../_lib/history'
import type { sorting } from '../../_lib/store'

type Pins = ReturnType<typeof sorting>['pins']

export function Narrow({ groups, pins, select, rename }: {
  groups: Group[], pins: Pins,
  select?: (id: number) => void, rename: (uid: string, name: string) => void
}) {
  const colors = ['#2464cf', '#8645c4', '#d45517', '#398142', '#c9336b', '#00837c', '#ab7507', '#494ba6']
  const full = groups.filter(g => g.rank).length >= 3
  return <section className="my-auto py-10">
    <p>Step 2 of 5</p>
    <h1 className="my-3">Choose {['', 'one group', 'one or two groups', 'three groups'][Math.min(groups.length, 3)]}</h1>
    {select && <p>Name each selected group before continuing. Select again to undo.</p>}
    <div className="mt-7 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {groups.map((g, i) => <div key={g.uid}>
        <button className="secondary w-full" aria-pressed={!!g.rank} disabled={!select || full && !g.rank}
          onClick={() => select?.(i + 1)}>
          <span style={{ color: colors[g.icon >> 3], fontSize: 20 }}>{'■▲◆●✚⬢★◐'[g.icon % 8]}</span>
          {g.rank && ' ✓ ' + g.rank} {g.name} · {g.ids.length} {g.ids.length === 1 ? 'pin' : 'pins'}
          <span className="mt-2 grid grid-cols-3 gap-1">
            {g.ids.slice(0, 3).map(id => {
              const pin = pins.find(p => p.id === id)!
              return <span className="truncate" key={id}><Preview src={pin.image_url} title={pin.title || pin.type} /></span>
            })}
          </span>
        </button>
        {select && g.rank && <label className="mt-2 block">Group name
          <input className="block w-full rounded border p-2" required defaultValue={g.name}
            onChange={e => rename(g.uid, e.target.value)} placeholder="What connects these pins?" />
        </label>}
      </div>)}
    </div>
  </section>
}
