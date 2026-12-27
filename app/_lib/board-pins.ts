/**
 * Weekly board previews
 *
 * Inputs: Active pins in board order and the IDs prioritized in any group.
 * Output: One preview per item for WeeklyBoard, keeping its first position.
 * State and saves: None. All original records remain available for reflection.
 */
import type { Pin } from './history.ts'

function getContentKey(pin: Pin) {
  // Different images can come from the same page.
  if (pin.type.toLowerCase() === 'image' && pin.image_url) return pin.image_url
  if (!pin.source_url) return pin.image_url || pin.arena_block_id

  const url = new URL(pin.source_url)
  if (/^(?:(?:www|mobile)\.)?(?:x|twitter)\.com$/.test(url.hostname)) {
    const post = url.pathname.match(/^\/(?:[^/]+|i\/web)\/status\/(\d+)(?:\/|$)/)
    if (post) return 'x-post-' + post[1]
  }
  for (const name of Array.from(url.searchParams.keys())) {
    if (/^(utm_|fbclid$|gclid$)/i.test(name)) url.searchParams.delete(name)
  }
  return url.href
}

export function getBoardPins<T extends Pin & { id: number }>(pins: T[], prioritizedPinIdSet: ReadonlySet<number>) {
  const previews = new Map<string | number, T>()
  for (const pin of pins) {
    const key = getContentKey(pin)
    const previous = previews.get(key)
    if (!previous || (prioritizedPinIdSet.has(pin.id) && !prioritizedPinIdSet.has(previous.id))) {
      previews.set(key, pin)
    }
  }
  return Array.from(previews.values())
}
