// Run with node scripts/archive-reflections.mjs <export.json>. Never overwrite an earlier snapshot.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { backup, getTakeawayDraft } from '../app/_lib/history.ts'
import { getWeekGroups } from '../app/_lib/store.ts'

const source = readFileSync(process.argv[2])
const { weeks } = backup.parse(JSON.parse(source.toString()))
const directory = join('data', 'archives', 'reflections-' + Date.now())
mkdirSync(directory, { recursive: true, mode: 0o700 })
function write(name, content) {
  writeFileSync(join(directory, name), content, { flag: 'wx', mode: 0o600 })
}
write('backup.json', source)

// Keep punctuation and paragraph breaks inside one Markdown table cell.
function cell(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/[\\|`*_~[\]]/g, c => '&#' + c.charCodeAt(0) + ';')
    .replace(/\r\n?|\n/g, '<br>') || '—'
}

const index = [
  '# Reflection archive', '',
  '[Original JSON export](backup.json) · Image links open on their original hosts.', '',
  '| Week starting | Status | Pin drafts |',
  '| --- | --- | ---: |'
]
for (const week of weeks) {
  const groups = getWeekGroups(week)
  const count = week.pins.filter(pin => pin.draft).length
  const status = week.completedAt ? 'Completed ' + week.completedAt.slice(0, 10) + ' UTC' : 'In progress'
  index.push(`| [${week.start}](${week.start}.md) | ${status} | ${count} |`)
  const lines = ['[All weeks](README.md)', '', '# Week of ' + week.start, '', status, '',
    '## Weekly takeaway', '', cell(getTakeawayDraft(week.weeklyTakeaway).text), '']
  if (!count) lines.push('No pin reflections saved yet.', '')
  for (const [uid, draft] of Object.entries(week.groupReflections ?? {})) {
    const name = groups.find(group => group.uid === uid)?.name || uid
    lines.push('## Group · ' + cell(name), '', '| Question | Answer |', '| --- | --- |',
      '| What do you notice when looking at these together? | ' + cell(draft.observation) + ' |',
      '| How do these references approach it differently? | ' + cell(draft.differences) + ' |', '')
  }
  for (const pin of week.pins) {
    const draft = pin.draft
    if (!draft) continue
    const names = groups.filter(group => group.pinIds.includes(pin.id)).map(group => cell(group.name))
    const details = ['Pin ' + pin.id, names.join(' · ') || 'Ungrouped']
    if (pin.source_url) details.push('[Source](<' + pin.source_url.replaceAll('>', '%3E') + '>)')
    if (pin.image_url) details.push('[Image](<' + pin.image_url.replaceAll('>', '%3E') + '>)')
    lines.push('## ' + cell(pin.title || pin.type), '', details.join(' · '), '',
      '| Question | Answer |', '| --- | --- |')
    function answer(question, text) {
      lines.push(`| ${question} | ${cell(text)} |`)
    }
    if ('observation' in draft) {
      answer('What stands out to you?', draft.observation)
      answer('What factors contribute to that?', draft.contributingFactors)
    } else {
      answer('What is the creative language or decision?', draft.creative_language)
      answer('Why is it effective or not effective?', draft.why_effective)
      answer('How could the idea be expanded or improved?', draft.how_to_expand)
      answer('Do I want to integrate this into my own work?', draft.integrate === null ? 'Unanswered' : draft.integrate ? 'Yes' : 'No')
      if (draft.integrate === 1 || draft.integrate_specifics) answer('What specifically?', draft.integrate_specifics)
    }
    lines.push('')
  }
  write(week.start + '.md', lines.join('\n'))
}
write('README.md', index.join('\n') + '\n')
console.log(directory)
