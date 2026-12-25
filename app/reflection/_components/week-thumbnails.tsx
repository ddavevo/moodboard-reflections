/**
 * WeekThumbnails — Visual reminder
 *
 * Shows chosen pins beside the weekly writing prompt.
 *
 * Receives:
 * - reflectionState: The caller supplies prioritizedGroups, the ranked groups with their member pins.
 *
 * Sends out:
 * - Filters and orders each group's prioritized pins and passes images to PinPreview.
 *
 * Used by:
 * - Reflection and ReflectionReviewAndPractice
 */
import { PinPreview } from '../../_components/pin-preview'
import type { getReflectionState } from '../../_lib/store'

export function WeekThumbnails({reflectionState}:{reflectionState:Pick<ReturnType<typeof getReflectionState>,'prioritizedGroups'>}) {
  return <div className="week-thumbnails" role="region" tabIndex={0} aria-label="This week’s prioritized pins by category">
    {reflectionState.prioritizedGroups.map(category => {
      const pins = category.pins.filter(pin => pin.priorityRank !== null).sort((a,b) => (a.priorityRank ?? 0) - (b.priorityRank ?? 0))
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
                <PinPreview src={pin.image_url} title={title}/>
              </div>
            })}
          </div>
        </div>
        <figcaption><strong>{category.name}</strong><span>{pins.length} {pins.length===1?'pin':'pins'}</span></figcaption>
      </figure>
    })}
  </div>
}
