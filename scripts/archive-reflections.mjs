// Run with node scripts/archive-reflections.mjs <export.json>. Never overwrite an earlier snapshot.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { backup } from '../app/_lib/history.ts'
import { getWeekGroups } from '../app/_lib/store.ts'

const source = readFileSync(process.argv[2])
const { weeks } = backup.parse(JSON.parse(source.toString()))
const directory = join('data', 'archives', 'reflections-' + Date.now())
mkdirSync(directory, { recursive: true, mode: 0o700 })
function write(name, content) {
  writeFileSync(join(directory, name), content, { flag: 'wx', mode: 0o600 })
}
write('backup.json', source)
write('README.md', '# Reflection archive\n\nbackup.json is the original export. Each weekly Markdown file includes saved drafts and the takeaway. Image links require access to their original hosts.\n')
for (const week of weeks) {
  const groups = getWeekGroups(week)
  const lines = ['# Week of ' + week.start, week.completedAt ?? 'In progress', '## Weekly takeaway', week.weeklyTakeaway]
  for (const pin of week.pins) {
    const draft = pin.draft
    if (!draft) continue
    const names = groups.filter(group => group.pinIds.includes(pin.id)).map(group => group.name)
    lines.push('## ' + (pin.title || pin.type) + ' (' + pin.id + ')', names.join(' · '))
    if (pin.source_url) lines.push('[Source](<' + pin.source_url + '>)')
    if (pin.image_url) lines.push('[Image](<' + pin.image_url + '>)')
    if ('observation' in draft) {
      lines.push('### What stands out to you?', draft.observation,
        '### What factors contribute to that?', draft.contributingFactors)
    } else {
      lines.push('### What is the creative language or decision?', draft.creative_language,
        '### Why is it effective or not effective?', draft.why_effective,
        '### How could the idea be expanded or improved?', draft.how_to_expand,
        '### Do I want to integrate this into my own work?', draft.integrate === null ? 'Unanswered' : draft.integrate ? 'Yes' : 'No',
        draft.integrate_specifics)
    }
  }
  write(week.start + '.md', lines.join('\n\n') + '\n')
}
console.log(directory)
