import test from 'node:test'
import assert from 'node:assert/strict'
import 'fake-indexeddb/auto'
import {db,emptyWeek,restore,getReflectionState,importWeek} from '../../app/_lib/store.ts'
import {savePinReflection,completeReflection} from '../../app/reflection/_lib/actions.ts'
import {blank} from '../../app/_lib/annotation.ts'

test('a shared pin has one pin reflection after restore and loses priority when removed',async()=>{
  const start='2026-12-14'
  const week=emptyWeek(start)
  week.pins=[1,2].map(id=>({id,arena_block_id:id,active:true,type:'Text',title:'Pin '+id,
    created_at:start,source_url:null,image_url:null,category_id:null,priorityRank:null}))
  week.pinGroups=['Color','Motion'].map((name,i)=>({
    uid:name,name,icon:i,pinIds:[1],prioritizedPinIds:[1],priorityRank:i+1
  }))
  week.savedScreen='annotate:1'
  await restore({version:2,weeks:[week]})
  const read = async () => {
    const saved = await db.weeks.get(start)
    assert.ok(saved)
    return saved
  }
  const reflectionState=getReflectionState(await read())
  assert.deepEqual(reflectionState.pinReflections.map(item=>item.category),['Color · Motion'])
  assert.equal(reflectionState.pinReflections[0].category,'Color · Motion')
  assert.equal(reflectionState.currentScreen,'annotate:1')
  assert.equal(await savePinReflection(start,reflectionState.currentScreen,{...blank,observation:'Rhythm'}),true)
  assert.ok(await completeReflection(start, { text: 'Incomplete', concepts: [] }))
  await restore({version:2,weeks:[await read()]})
  assert.deepEqual(getReflectionState(await read()).pinReflections[0].draft,{...blank,observation:'Rhythm'})
  await importWeek(start,[week.pins[1]])
  const next=await read()
  assert.equal(getReflectionState(next).currentScreen,'sort')
  assert.ok(next.pinGroups)
  assert.deepEqual(next.pinGroups.map(pinGroup=>pinGroup.prioritizedPinIds),[[],[]])
})
