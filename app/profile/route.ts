/**
 * Profile redirects for the weekly board’s menu image and Open profile link.
 * Reads the configured Are.na account on the server. The avatar query selects the image.
 * Falls back to the local avatar or Are.na home. No state or saves.
 */
export async function GET(request: Request) {
  const wantsAvatar = new URL(request.url).searchParams.has('avatar')
  const fallback = new URL('/avatar.png', request.url).href
  const token = process.env.ARENA_TOKEN?.trim()
  const home = 'https://www.are.na/'
  if (token) {
    try {
      const response = await fetch('https://api.are.na/v3/me', {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      if (response.ok) {
        const account = await response.json()
        if (wantsAvatar) {
          const avatar = account.avatar ?? account.data?.avatar
          const src = typeof avatar === 'string' ? avatar : avatar?.url
          if (typeof src === 'string' && src.startsWith('https://')) {
            return new Response(null, {
              status: 302,
              headers: { Location: new URL(src).href, 'Cache-Control': 'private, max-age=300' },
            })
          }
          return Response.redirect(fallback)
        }
        const slug = account.slug ?? account.data?.slug
        if (typeof slug === 'string' && slug.trim()) {
          return Response.redirect(home + encodeURIComponent(slug))
        }
      }
    } catch {
      // The account lookup can time out or return an invalid response.
    }
  }
  return Response.redirect(wantsAvatar ? fallback : home)
}
