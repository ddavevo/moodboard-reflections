import { readdirSync } from 'node:fs'
import { Preview } from '../preview'
import type { sorting } from '../store'
import { choose } from './actions'

export function Sort({start,state}:{start:string,state:ReturnType<typeof sorting>}) {
  const {pins,position,categories} = state
  const pin = pins[position]
  const file = readdirSync('data/images').find(name=>name.startsWith(pin.arena_block_id+'.'))
  const src = file ? '/images/'+file : pin.image_url
  const domain = pin.source_url && new URL(pin.source_url).hostname.replace(/^www\./,'')
  const title = pin.title || domain || pin.type
  const select = choose.bind(null,start,pin.id)
  return <section className="sorting my-auto grid items-center gap-8 py-9 md:grid-cols-2 md:gap-12">
    <figure>
      <Preview key={pin.id} src={src} title={title}/>
      <figcaption className="mt-3 text-sm text-stone-600">
        {src && <div className="line-clamp-2">{title}</div>}
        {pin.source_url && <a className="underline underline-offset-4" href={pin.source_url} target="_blank" rel="noreferrer">{domain} ↗</a>}
      </figcaption>
    </figure>
    <div>
      <p aria-live="polite">Step 1 of 6 · Pin {position+1} of {pins.length}</p>
      <h1 className="mt-3 mb-6">Where does this belong?</h1>
      <form action={select} className="flex flex-wrap gap-2">
        {categories.map(category=>
          <button key={category.id} name="name" value={category.name}
            aria-pressed={category.id===pin.category_id}
            className={category.id===pin.category_id ? '' : 'secondary'}>
            {category.name}
          </button>)}
      </form>
      <form key={pin.id} action={select} className="mt-5 flex gap-2">
        <input required pattern=".*\S.*" name="name" aria-label="New category" placeholder="New category" className="min-w-0 flex-1 cursor-text"/>
        <button className="secondary">Create &amp; assign</button>
      </form>
    </div>
  </section>
}
