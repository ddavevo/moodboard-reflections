/**
 * WeekThumbnails — Visual reminder
 *
 * Shows chosen pins beside the weekly writing prompt.
 *
 * Receives:
 * - state: The caller supplies top, the ranked groups with their member pins.
 *
 * Sends out:
 * - Filters and orders each group's picks and passes images to Preview.
 *
 * Used by:
 * - Reflection and Walkthrough
 */
import { Preview } from '../../_components/preview'
import type { sorting } from '../../_lib/store'

export function WeekThumbnails({state}:{state:Pick<ReturnType<typeof sorting>,'top'>}) {
  return <div className="week-thumbnails" role="region" tabIndex={0} aria-label="This week’s prioritized pins by category">
    {state.top.map(category => {
      const pins = category.pins.filter(pin => pin.rank !== null).sort((a,b) => (a.rank ?? 0) - (b.rank ?? 0))
      if (!pins.length) return null
      return <figure key={category.id}>
        <div className="pin-stack">
          <div className="pin-row">
            {pins.map((pin,i) => {
              const offset = i - (pins.length-1)/2
              const title = pin.title || (pin.source_url && new URL(pin.source_url).hostname) || pin.type
              return <div key={pin.id} title={title} className="pin-thumb" style={{
                zIndex: 5 - Math.round(Math.abs(offset)*2),
                transform: `translateY(${Math.abs(offset)*5}px) rotate(${offset*6}deg)`
              }}>
                <Preview src={pin.image_url} title={title}/>
              </div>
            })}
          </div>
        </div>
        <figcaption><strong>{category.name}</strong><span>{pins.length} {pins.length===1?'pin':'pins'}</span></figcaption>
      </figure>
    })}
  </div>
}
