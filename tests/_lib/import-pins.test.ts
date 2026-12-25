import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import { arenaPins } from '../../app/_lib/import-pins.ts'
import { db, emptyWeek, importWeek, missingPinCount, getActivePins, restore, getReflectionState } from '../../app/_lib/store.ts'
import { blank } from '../../app/_lib/annotation.ts'

test('weekly imports isolate saves and preserve existing pin references',async t=>{
  const start = '2026-12-07'
  const week = emptyWeek(start)
  const draft = {...blank,creative_language:'a'}
  week.pins = [5,1].map((arena_block_id,i)=>({id:43-i,arena_block_id,draft,active:true,
    type:'Image',title:null,created_at:start,category_id:null,priorityRank:null,source_url:null,image_url:null}))
  await db.weeks.add(week)
  const load = async (day: string)=>importWeek(day,await arenaPins(day))
  const read = async (day: string)=>getActivePins((await db.weeks.get(day))!)
  process.env.ARENA_CHANNEL_SLUGS = 'a, b,a'
  process.env.ARENA_TOKEN = 'test'
  const pin = (id: number, connected_at: string)=>({id,type:'Image',created_at:'2019-01-01',connection:{connected_at}})
  let fail = false
  let discoveries = 0
  const calls: string[] = []
  t.mock.method(globalThis,'fetch',async (url: string)=>{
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
  assert.equal(await missingPinCount(start,await arenaPins(start)),1)
  assert.deepEqual((await read(start)).map(pin=>pin.arena_block_id),[5,1])
  calls.length = 0
  await load(start)
  assert.equal(calls.length,3)
  assert.equal(await missingPinCount(start,await arenaPins(start)),0)
  assert.equal(discoveries,0)
  await load('2026-12-14')
  await load(start)
  const pins = getReflectionState((await db.weeks.get(start))!).pins
  assert.deepEqual(pins.map(pinRecord=>pinRecord.arena_block_id),[3,1])
  assert.equal(pins[1].id,42)
  assert.deepEqual(pins[1].draft,draft)
  const next = await read('2026-12-14')
  assert.deepEqual(next.map(pinRecord=>pinRecord.arena_block_id),[3])
  fail = true
  await assert.rejects(load(start),/503/)
  assert.deepEqual((await read(start)).map(pinRecord=>pinRecord.arena_block_id),[3,1])

  fail = false
  process.env.ARENA_CHANNEL_SLUGS = ''
  calls.length = 0
  await load(start)
  assert.equal(calls.length,3)
  assert.equal(discoveries,1)
  delete process.env.ARENA_CHANNEL_SLUGS
  delete process.env.ARENA_CHANNEL_SLUG
  await load(start)
  assert.equal(discoveries,2)
  assert.equal(calls.at(-1),'/v3/channels/new/contents')
  await db.weeks.update(start,{completedAt:new Date().toISOString()})
  await importWeek(start,[])
  assert.deepEqual((await read(start)).map(pinRecord=>pinRecord.arena_block_id),[3,1])
  const weeks = await db.weeks.toArray()
  for (const data of [{version:3,weeks},{version:2,weeks:[week,week]},
    {version:2,weeks:[{...week,pins:[{...week.pins[0],source_url:'javascript:alert(1)'}]}]}]) {
    await assert.rejects(restore(data))
    assert.deepEqual(await db.weeks.toArray(),weeks)
  }
  await restore({version:2,weeks:[]})
  assert.equal(await db.weeks.count(),0)
  await restore({version:2,weeks})
  assert.deepEqual(await db.weeks.toArray(),weeks)
})
