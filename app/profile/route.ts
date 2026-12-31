/**
 * Profile redirect for the weekly board's Open profile link.
 * Reads the configured Are.na account on the server when clicked.
 * Redirects to its public profile or Are.na home if unavailable. No state or saves.
 */
export async function GET() {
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
        const slug = account.slug ?? account.data?.slug
        if (typeof slug === 'string' && slug.trim()) {
          return Response.redirect(home + encodeURIComponent(slug))
        }
      }
    } catch {
      // The account lookup can time out or return an invalid response.
    }
  }
  return Response.redirect(home)
}
