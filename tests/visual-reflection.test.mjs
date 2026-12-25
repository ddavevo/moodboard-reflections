import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {db,emptyWeek,restore,getReflectionState,importWeek} from '../app/_lib/store.ts'
import {savePinReflection,completeReflection} from '../app/reflection/_lib/actions.ts'
import {blank} from '../app/_lib/annotation.ts'

test('overlapping picks share one saved annotation and survive backup and reimport',async()=>{
  const start='2026-12-14'
  const week=emptyWeek(start)
  week.pins=[1,2].map(id=>({id,arena_block_id:id,active:true,type:'Text',title:'Pin '+id,
    created_at:start,source_url:null,image_url:null,category_id:null,priorityRank:null}))
  week.pinGroups=['Color','Motion'].map((name,i)=>({
    uid:name,name,icon:i,pinIds:[1],prioritizedPinIds:[1],priorityRank:i+1
  }))
  week.savedScreen='annotate:1'
  await restore({version:2,weeks:[week]})
  const read=()=>db.weeks.get(start)
  const reflectionState=getReflectionState(await read())
  assert.equal(reflectionState.pinReflections.length,1)
  assert.equal(reflectionState.pinReflections[0].category,'Color · Motion')
  assert.equal(reflectionState.currentScreen,'annotate:1')
  assert.equal(await savePinReflection(start,reflectionState.currentScreen,{...blank,creative_language:'Rhythm'}),true)
  assert.ok(await completeReflection(start,'Incomplete'))
  await restore({version:2,weeks:[await read()]})
  assert.equal(getReflectionState(await read()).pinReflections[0].draft.creative_language,'Rhythm')
  await importWeek(start,[week.pins[1]])
  const next=await read()
  assert.equal(getReflectionState(next).currentScreen,'sort')
  assert.deepEqual(next.pinGroups.map(pinGroup=>pinGroup.prioritizedPinIds),[[],[]])
})

test('completed category-based summaries retain picked pins without rewriting the week',()=>{
  const week=emptyWeek('2026-12-14')
  week.completedAt=new Date().toISOString()
  week.categories.push({id:2,name:'Color',priorityRank:1,is_misc:0})
  week.pins.push({id:3,arena_block_id:3,active:true,type:'Text',title:'Sample',
    created_at:week.start,source_url:null,image_url:null,category_id:2,priorityRank:1})
  const reflectionState=getReflectionState(week)
  assert.equal(reflectionState.pinReflections[0].category,'Color')
  assert.equal(reflectionState.pinReflections[0].pin.id,3)
  assert.equal(week.pinGroups,undefined)
})
