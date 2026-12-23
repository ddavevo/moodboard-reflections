import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {db,emptyWeek,restore,sorting,importWeek} from '../app/_lib/store.ts'
import {saveDraft,finish} from '../app/reflection/_lib/actions.ts'
import {blank} from '../app/_lib/annotation.ts'

test('overlapping picks share one saved annotation and survive backup and reimport',async()=>{
  const start='2026-12-14'
  const week=emptyWeek(start)
  week.pins=[1,2].map(id=>({id,arena_block_id:id,active:true,type:'Text',title:'Pin '+id,
    created_at:start,source_url:null,image_url:null,category_id:null,rank:null}))
  week.visual=['Color','Motion'].map((name,i)=>({
    uid:name,name,icon:i,ids:[1],picks:[1],rank:i+1
  }))
  week.saved='annotate:1'
  await restore({version:1,weeks:[week]})
  const read=()=>db.weeks.get(start)
  const state=sorting(await read())
  assert.equal(state.notes.length,1)
  assert.equal(state.notes[0].category,'Color · Motion')
  assert.equal(state.screen,'annotate:1')
  assert.equal(await saveDraft(start,state.screen,{...blank,creative_language:'Rhythm'}),true)
  assert.ok(await finish(start,'Incomplete'))
  await restore({version:1,weeks:[await read()]})
  assert.equal(sorting(await read()).notes[0].draft.creative_language,'Rhythm')
  await importWeek(start,[week.pins[1]])
  const next=await read()
  assert.equal(sorting(next).screen,'sort')
  assert.deepEqual(next.visual.map(g=>g.picks),[[],[]])
})

test('completed category-based summaries retain picked pins without rewriting the week',()=>{
  const week=emptyWeek('2026-12-14')
  week.completedAt=new Date().toISOString()
  week.categories.push({id:2,name:'Color',rank:1,is_misc:0})
  week.pins.push({id:3,arena_block_id:3,active:true,type:'Text',title:'Sample',
    created_at:week.start,source_url:null,image_url:null,category_id:2,rank:1})
  const state=sorting(week)
  assert.equal(state.notes[0].category,'Color')
  assert.equal(state.notes[0].pin.id,3)
  assert.equal(week.visual,undefined)
})
