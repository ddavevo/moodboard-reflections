/**
 * Are.na channel reader
 *
 * Reads connections on the server so the access token stays there.
 *
 * Inputs:
 * - ARENA_TOKEN authenticates requests. ARENA_CHANNEL_SLUGS optionally limits discovery.
 * - ARENA_CHANNEL_SLUG is the fallback setting for a single channel.
 *
 * Outputs:
 * - channelBlocks yields each block with the date it was added for weekly filtering.
 *
 * Used by:
 * - arenaPins in import-pins.ts
 */
export async function* channelBlocks() {
  const token = process.env.ARENA_TOKEN?.trim()
  const raw = process.env.ARENA_CHANNEL_SLUGS ?? process.env.ARENA_CHANNEL_SLUG ?? ''
  const channels = new Set(raw.split(',').map(s => s.trim()).filter(Boolean))
  
  if (!token) throw Error('Set ARENA_TOKEN in .env.local.')

  async function read(path: string) {
    const response = await fetch('https://api.are.na/v3/'+path, {
      headers:{Authorization:'Bearer '+token}, cache:'no-store', signal:AbortSignal.timeout(30000)
    })
    if (!response.ok) throw Error('Are.na HTTP '+response.status)
    return response.json()
  }

  const me = await read('me')
  const user = me.id ?? me.data?.id
  if (!Number.isSafeInteger(user)) throw Error('Missing Are.na user ID')

  async function* contents(path:string, filters:Record<string,string>) {
    for (let page = 1; ; page++) {
      const query = new URLSearchParams({page: String(page), per:'100', sort:'created_at_desc', ...filters})
      const {data, meta} = await read(path+'/contents?'+query)
      if (!Array.isArray(data) || typeof meta?.has_more_pages !== 'boolean') throw Error('Unexpected Are.na response')
      yield* data
      if (!meta.has_more_pages) break
    }
  }

  if (!channels.size) {
    for await (const channel of contents('users/'+user,{type: 'Channel'})) {
      if (typeof channel.slug !== 'string' || !channel.slug.trim()) throw Error('Missing Are.na channel slug')
      channels.add(channel.slug)
    }
  }
  for (const slug of channels) {
    for await (const block of contents('channels/'+encodeURIComponent(slug),{user_id:String(user)})) {
      if (block.base_type === 'Channel' || block.type === 'Channel') continue
      const added = block.connection?.connected_at
      if (typeof added !== 'string' || !Number.isFinite(Date.parse(added))) throw Error('Missing Are.na connection date')
      yield {slug, block, added: new Date(added).toISOString()}
    }
  }
}
