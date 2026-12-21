import { channelBlocks } from '../app/_lib/arena.ts'

try {
  let count = 0
  for await (const {slug,block,added} of channelBlocks()) {
    console.log(JSON.stringify({
      channel:slug, connected_at:added, id:block.id, type:block.type,
      title:block.title ?? null, created_at:block.created_at,
      source_url:block.source?.url ?? block.embed?.source_url ?? block.embed?.url ?? null,
      image:block.image ?? null, thumbnail_url:block.embed?.thumbnail_url ?? null
    }, null, 2))
    count++
  }
  console.error(`Inspected ${count} connections.`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
