const token = process.env.ARENA_TOKEN?.trim()
const slug = process.env.ARENA_CHANNEL_SLUG?.trim()

async function inspect() {
  if (!token || !slug) {
    throw new Error('Set ARENA_TOKEN and ARENA_CHANNEL_SLUG in .env.local.')
  }
  const url = new URL(`https://api.are.na/v3/channels/${encodeURIComponent(slug)}/contents`)
  let page = 1
  let count = 0
  while (true) {
    url.search = new URLSearchParams({ page, per: 100, sort: 'created_at_desc' })
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(30000)
    })
    if (!response.ok) throw new Error(`Are.na returned HTTP ${response.status} on page ${page}.`)
    const { data, meta } = await response.json()
    if (!Array.isArray(data) || typeof meta?.has_more_pages !== 'boolean') {
      throw new Error('Unexpected Are.na response. Check data and meta.')
    }
    for (const block of data) {
      // Channels can be nested alongside blocks.
      if (block.base_type === 'Channel' || block.type === 'Channel') continue
      console.log(JSON.stringify({
        id: block.id,
        type: block.type,
        title: block.title ?? null,
        created_at: block.created_at,
        source_url: block.source?.url ?? block.embed?.source_url ?? block.embed?.url ?? null,
        image: block.image ?? null,
        thumbnail_url: block.embed?.thumbnail_url ?? null
      }, null, 2))
      count++
    }
    if (!meta.has_more_pages) break
    page++
  }
  console.error(`Inspected ${count} blocks across ${page} page(s).`)
}

inspect().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
