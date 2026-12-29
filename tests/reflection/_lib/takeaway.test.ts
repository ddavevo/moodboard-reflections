import assert from 'node:assert/strict'
import test from 'node:test'
import { backup } from '../../../app/_lib/history.ts'
import { emptyWeek } from '../../../app/_lib/store.ts'
import { getSegments, getWriting, renameConcept } from '../../../app/reflection/_lib/takeaway.ts'

const reflections = [{ kind: 'pin' as const, pinId: 1 }, { kind: 'group' as const, groupUid: 'g' }]
const draft = {
  text: '🎨 Redblue\n\n  end\n', concepts: [],
  linkedPhrases: [
    { id: 'a', start: 3, end: 6, reflections },
    { id: 'b', start: 6, end: 10, reflections }
  ]
}

test('adjacent phrases, Unicode and blank lines round trip and offsets follow edits', () => {
  const segments = getSegments(draft)
  assert.deepEqual(segments.map(s => s.text), ['🎨 ', 'Red', 'blue', '\n\n  end\n'])
  assert.deepEqual(getWriting(segments), { text: draft.text, linkedPhrases: draft.linkedPhrases })
  segments[0].text = 'Try '
  segments[1].text = ''
  assert.deepEqual(getWriting(segments).linkedPhrases, [{ id: 'b', start: 4, end: 8, reflections }])
  assert.equal(getWriting([]).text, '')
})

test('backup rejects invalid phrase ranges, duplicate references and overlapping links', () => {
  const valid = (linkedPhrases: unknown[]) => backup.safeParse({ version: 2, weeks: [
    { ...emptyWeek('2026-12-14'), weeklyTakeaway: { ...draft, linkedPhrases } }
  ] }).success
  const [a, b] = draft.linkedPhrases
  assert.ok(valid([a, b]))
  for (const change of [{start: 1}, {start: 6}, {end: 7}, {id: 'b'}, {reflections: []},
    {reflections: [...reflections, reflections[0]]}]) {
    assert.equal(valid([{ ...a, ...change }, b]), false)
  }
  assert.equal(valid([{ ...b, end: 999 }]), false)
})

test('only automatic wording follows its original reflection and shifts later ranges', () => {
  const writing = {text:'Red + Red + Red',concepts:[],linkedPhrases:[
    {id:'a', start:0, end:3, reflections, wordingMode:'automatic' as const},
    {id:'b', start:6, end:9, reflections, wordingMode:'custom' as const},
    {id:'c', start:12, end:15, reflections}
  ]}
  const secondary = renameConcept(writing, reflections[1], 'Secondary', 'Group')
  assert.equal(secondary.text, writing.text)
  const named = renameConcept(secondary, reflections[0], '🎨 Color', 'Red')
  assert.equal(named.text, '🎨 Color + Red + Red')
  assert.deepEqual(named.linkedPhrases?.map(({start,end}) => [start,end]), [[0,8],[11,14],[17,20]])
  const saved = backup.parse({version:2,weeks:[{...emptyWeek('2026-12-14'),weeklyTakeaway:named}]})
  assert.deepEqual(saved.weeks[0].weeklyTakeaway,named)
  assert.deepEqual(renameConcept(named, reflections[0], '', 'Red'),secondary)
})
