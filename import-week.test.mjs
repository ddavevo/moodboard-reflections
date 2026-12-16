import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

test('weekly imports isolate saves and preserve existing pin references',async t=>{
  const cwd = process.cwd()
  process.chdir(mkdtempSync(join(tmpdir(),'weekly-pins-')))
  t.after(()=>process.chdir(cwd))
  const store = await import('./app/store.ts')
  const db = new DatabaseSync('data/reflection.sqlite')
  t.after(()=>db.close())
  db.exec(`INSERT INTO weeks(id,start_date) VALUES(1,'2026-12-07');
    INSERT INTO pins(id,arena_block_id,created_at,week_id) VALUES(42,1,'2026-12-07',1),(43,5,'2026-12-08',1);
    INSERT INTO annotations VALUES(42,'a','b','c',0,'')`)
  process.env.ARENA_CHANNEL_SLUGS = 'a, b,a'
  process.env.ARENA_TOKEN = 'test'
  const pin = (id,connected_at)=>({id,type:'Image',created_at:'2019-01-01',connection:{connected_at}})
  let fail = false
  let discoveries = 0
  const calls = []
  t.mock.method(globalThis,'fetch',async url=>{
    if (url.endsWith('/me')) return Response.json({id:123})
    const {pathname,searchParams} = new URL(url)
    if (pathname==='/v3/users/123/contents') {
      assert.equal(searchParams.get('type'),'Channel')
      const first = searchParams.get('page')==='1'
      if (first) discoveries++
      const data = first ? [{slug:'a'}] : [{slug:'a'},{slug:'b'}]
      if (!first && discoveries>1) data.push({slug:'new'})
      return Response.json({data,meta:{has_more_pages:first}})
    }
    assert.equal(searchParams.get('user_id'),'123')
    const a = pathname.includes('/a/')
    if (!a && fail) return new Response(null,{status:503})
    const first = searchParams.get('page')==='1'
    calls.push(pathname)
    const data = a ? first ? [pin(1,'2026-12-07T08:00:00Z'),pin(2,'2026-12-07T07:59:59Z')] :
      [pin(3,'2026-12-14T07:59:59Z')] :
      [pin(1,'2026-12-08T08:00:00Z'),pin(3,'2026-12-14T08:00:00Z'),{type:'Channel'}]
    return Response.json({data,meta:{has_more_pages:a && first}})
  })
  const start = '2026-12-07'
  assert.equal(await store.missingPinCount(start),1)
  assert.deepEqual(store.pinsFor(start).map(pin=>pin.arena_block_id),[5,1])
  calls.length = 0
  await store.importWeek(start)
  assert.equal(calls.length,3)
  assert.equal(await store.missingPinCount(start),0)
  assert.equal(discoveries,0)
  await store.importWeek('2026-12-14')
  await store.importWeek(start)
  const pins = store.sorting(start).pins
  assert.deepEqual(pins.map(p=>p.arena_block_id),[3,1])
  assert.equal(pins[1].id,42)
  assert.equal(db.prepare('SELECT pin_id FROM annotations').get().pin_id,42)
  assert.equal(db.prepare('PRAGMA foreign_key_check').get(),undefined)
  const next = store.pinsFor('2026-12-14')
  assert.deepEqual(next.map(p=>p.arena_block_id),[3])
  assert.notEqual(next[0].id,pins[0].id)
  fail = true
  await assert.rejects(store.importWeek(start),/503/)
  assert.deepEqual(store.pinsFor(start).map(p=>p.arena_block_id),[3,1])

  fail = false
  process.env.ARENA_CHANNEL_SLUGS = ''
  calls.length = 0
  await store.importWeek(start)
  assert.equal(calls.length,3)
  assert.equal(discoveries,1)
  delete process.env.ARENA_CHANNEL_SLUGS
  delete process.env.ARENA_CHANNEL_SLUG
  await store.importWeek(start)
  assert.equal(discoveries,2)
  assert.equal(calls.at(-1),'/v3/channels/new/contents')
  db.prepare("UPDATE weeks SET completed_at='done',reflection_status='complete' WHERE start_date=?").run(start)
  await store.importWeek(start)
  assert.equal(discoveries,2)
  assert.deepEqual(store.pinsFor(start).map(p=>p.arena_block_id),[3,1])
})
