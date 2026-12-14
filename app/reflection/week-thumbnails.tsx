import { Preview } from '../preview'
import type { sorting } from '../store'

export function WeekThumbnails({state,files}:{files:string[],state:Pick<ReturnType<typeof sorting>,'top'>}) {
  const images = new Map(files.map(file => [file.split('.')[0],file]))
  return <div className="week-thumbnails" role="region" tabIndex={0} aria-label="This week’s prioritized pins by category">
    {state.top.map(category => {
      const pins = category.pins.filter(pin => pin.rank !== null).sort((a,b) => (a.rank ?? 0) - (b.rank ?? 0))
      if (!pins.length) return null
      return <figure key={category.id}>
        <div className="pin-stack">
          <div className="pin-row">
            {pins.map((pin,i) => {
              const offset = i - (pins.length-1)/2
              const file = images.get(String(pin.arena_block_id))
              const title = pin.title || (pin.source_url && new URL(pin.source_url).hostname) || pin.type
              return <div key={pin.id} title={title} className="pin-thumb" style={{
                zIndex: 5 - Math.round(Math.abs(offset)*2),
                transform: `translateY(${Math.abs(offset)*5}px) rotate(${offset*6}deg)`
              }}>
                <Preview src={file ? '/images/'+file : pin.image_url} title={title}/>
              </div>
            })}
          </div>
        </div>
        <figcaption><strong>{category.name}</strong><span>{pins.length} {pins.length===1?'pin':'pins'}</span></figcaption>
      </figure>
    })}
  </div>
}
