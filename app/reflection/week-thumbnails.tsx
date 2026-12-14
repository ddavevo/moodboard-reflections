import { readdirSync } from 'node:fs'
import { Preview } from '../preview'
import type { sorting } from '../store'

export function WeekThumbnails({state}:{state:ReturnType<typeof sorting>}) {
  const files = new Map(readdirSync('data/images').map(file => [file.split('.')[0],file]))
  return <div className="week-thumbnails" role="region" tabIndex={0} aria-label="This week’s pins by category">
    {state.groups.map(category => {
      const pins = category.pins
      // Balance the rows so a fifth pin doesn't sit alone below four.
      const width = Math.ceil(pins.length / Math.ceil(pins.length / 4))
      return <figure key={category.id}>
        <div className="pin-stack">
          {Array.from({length:Math.ceil(pins.length / width)}, (_,row) => {
            const items = pins.slice(row*width,(row+1)*width)
            return <div key={row} className="pin-row">
              {items.map((pin,i) => {
                const offset = i - (items.length-1)/2
                const file = files.get(String(pin.arena_block_id))
                const title = pin.title || (pin.source_url && new URL(pin.source_url).hostname) || pin.type
                return <div key={pin.id} title={title} className="pin-thumb" style={{
                  zIndex: 5 - Math.round(Math.abs(offset)*2),
                  transform: `translateY(${Math.abs(offset)*5}px) rotate(${offset*6}deg)`
                }}>
                  <Preview src={file ? '/images/'+file : pin.image_url} title={title}/>
                </div>
              })}
            </div>
          })}
        </div>
        <figcaption><strong>{category.name}</strong><span>{pins.length} {pins.length===1?'pin':'pins'}</span></figcaption>
      </figure>
    })}
  </div>
}
