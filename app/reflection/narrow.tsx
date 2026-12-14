import { readdirSync } from 'node:fs'
import type { sorting } from '../store'
import { Preview } from '../preview'
import { pick } from './actions'

export function Narrow({start,state}:{start:string,state:ReturnType<typeof sorting>}) {
  const {groups,group,groupIndex,selected,maximum,top,screen} = state
  const full = selected.length === maximum
  const count = ['zero','one','one or two','three'][maximum]
  const heading = group
    ? `Choose ${count} ${maximum === 1 ? 'pin' : 'pins'} from ${group.name}`
    : maximum === 1 ? 'Choose one category' : `Choose ${count} categories`
  const files = group ? readdirSync('data/images') : []
  return <section className="narrow my-auto py-10">
    <p>{group ? `Step 3 of 6 · Category ${groupIndex+1} of ${top.length}` : 'Step 2 of 6'}</p>
    <h1 className="my-3">{maximum ? heading : 'Sort at least one pin outside Miscellaneous'}</h1>
    {!maximum ? <p>Go back and assign a pin to a new or existing category to continue.</p> :
      <p>{group ? 'Select the pins you want to reflect on.' : 'Miscellaneous and empty categories are excluded.'} Select again to undo.</p>}
    <form action={pick.bind(null,start,screen!)} className="mt-7 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
      {group ? group.pins.map(pin => {
        const file = files.find(name=>name.startsWith(pin.arena_block_id+'.'))
        const src = file ? '/images/'+file : pin.image_url
        const title = pin.title || (pin.source_url && new URL(pin.source_url).hostname) || pin.type
        return <button key={pin.id} className="secondary" name="pick" value={pin.id}
          aria-pressed={!!pin.rank} disabled={full && !pin.rank}>
          <Preview src={src} title={title}/>
          <span className="mt-2 block truncate">{pin.rank && `✓ ${pin.rank}`}{pin.rank && src && ' · '}{src && title}</span>
        </button>
      }) : groups.map(c =>
        <button key={c.id} className="secondary" name="pick" value={c.id}
          aria-pressed={!!c.rank} disabled={full && !c.rank}>
          <span className="block text-lg">{c.rank && `✓ ${c.rank} · `}{c.name}</span>
          {c.pins.length} {c.pins.length===1?'pin':'pins'}
        </button>)}
    </form>
  </section>
}
