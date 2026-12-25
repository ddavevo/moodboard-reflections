// Return one entry per block using its latest connection within the requested week.
'use server'

import { channelBlocks } from './arena.ts'
import { localDay, monday, shift } from './week.ts'
import type { Pin } from './history.ts'

export async function arenaPins(start: string) {
  if (typeof start !== 'string' || monday(start) !== start) throw Error('Invalid week')
  
  const end = shift(start, 7)
  const pins = new Map<number, Pin>()

  for await (const {block, added} of channelBlocks()) {
    const day = localDay(new Date(added))
    if (day < start || day >= end) continue

    const previous = pins.get(block.id)
    if (previous && previous.created_at >= added) continue

    const source = block.source?.url ?? block.embed?.source_url ?? block.embed?.url
    const image = block.image?.medium?.src ?? block.image?.src ?? block.embed?.thumbnail_url

    pins.set(block.id, {
      arena_block_id: block.id,
      type: block.type,
      title: block.title ?? null,
      source_url: /^https?:\/\//i.test(source) && URL.canParse(source) ? source : null,
      image_url: /^https:\/\//i.test(image) && URL.canParse(image) ? image : null,
      created_at: added
    })
  }
  return Array.from(pins.values())
}
