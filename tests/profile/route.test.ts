import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GET } from '../../app/profile/route.ts'

test('profile image redirects to an HTTPS avatar or the local fallback', async t => {
  const token = process.env.ARENA_TOKEN
  process.env.ARENA_TOKEN = 'test'
  t.after(() => {
    if (token === undefined) delete process.env.ARENA_TOKEN
    else process.env.ARENA_TOKEN = token
  })
  const photo = 'https://images.example.org/photo.jpg'
  const fallback = 'http://localhost/avatar.png'
  let avatar: string | null = photo
  t.mock.method(globalThis, 'fetch', async () => Response.json({ data: { avatar, slug: 'person' } }))
  const location = async (query = '?avatar') =>
    (await GET(new Request('http://localhost/profile' + query))).headers.get('location')
  assert.equal(await location(), photo)
  assert.equal(await location(''), 'https://www.are.na/person')
  avatar = null
  assert.equal(await location(), fallback)
  avatar = 'http://images.example.org/photo.jpg'
  assert.equal(await location(), fallback)
  delete process.env.ARENA_TOKEN
  assert.equal(await location(), fallback)
})
