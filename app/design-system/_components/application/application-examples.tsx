/**
 * ApplicationExamples — Playground's development-only previews. No props or refs.
 * Tracks the active example, sample week, priorities and answers in memory.
 * Sorting continues to group choices. Switching reference views clears all edits.
 * Source lists files and searchable slots. No week reads, writes or navigation.
 */
import { useState } from 'react'
import { Button } from '@/app/_components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/app/_components/ui/toggle-group'
import { SavedWeeks } from '@/app/_components/weekly-board/saved-weeks'
import { EmptyWeek, PinGrid } from '@/app/_components/weekly-board/weekly-board'
import { blank, isReflectionComplete, type Annotation } from '@/app/_lib/annotation'
import { getGroupPrioritiesAndReflections } from '@/app/_lib/store'
import { SortPins } from '@/app/reflection/_components/1-sorting/workspace/1-sort-pins'
import { PrioritizeGroups } from '@/app/reflection/_components/2-3-prioritizing/2-prioritize-groups'
import { ReflectFields } from '@/app/reflection/_components/4-reflecting/4-reflect-on-pin'
import { groups, pins, weeks } from './samples'

const reflection = getGroupPrioritiesAndReflections(pins, groups).pinReflections[0]

function Source({ file, slots, styles }: { file: string, slots: string, styles: string }) {
  return (
    <div data-slot="example-source" className="grid gap-1 rounded-md bg-preview p-4 text-xs wrap-anywhere">
      <div>Source <code>{file}</code></div>
      <div>data-slot <code>{slots}</code></div>
      <div>Styles <code>{styles}</code></div>
    </div>
  )
}

export function ApplicationExamples() {
  const [example, setExample] = useState('week')
  const [week, setWeek] = useState(weeks[0].start)
  const [choices, setChoices] = useState(groups)
  const [draft, setDraft] = useState<Annotation>(blank)

  return (
    <section data-slot="application-examples" className="grid min-w-0 grid-cols-1 gap-5">
      <ToggleGroup label="Application example" value={example} onValueChange={setExample} className="flex-wrap gap-2">
        <ToggleGroupItem value="week">Weekly board</ToggleGroupItem>
        <ToggleGroupItem value="sort">Sorting</ToggleGroupItem>
        <ToggleGroupItem value="groups">Group choices</ToggleGroupItem>
        <ToggleGroupItem value="questions">Reflection</ToggleGroupItem>
      </ToggleGroup>
      <p>Sample data only. Switch to UI Components or Theme tokens to reset these examples.</p>
      {example === 'week' && <>
        <Source file="app/_components/weekly-board/saved-weeks.tsx"
          slots="saved-week-trigger" styles="app/_components/ui/select.tsx" />
        <SavedWeeks weeks={weeks} onSelectWeek={setWeek} />
        <Source file="app/_components/weekly-board/weekly-board.tsx"
          slots="weekly-pin-grid · weekly-pin · weekly-pin-title · pin-preview · pin-placeholder · empty-week"
          styles="Tailwind in PinGrid and EmptyWeek · app/_components/pin-preview.tsx" />
        {week === weeks[0].start ? <PinGrid pins={pins} /> : <EmptyWeek imported />}
      </>}
      {example === 'sort' && <>
        <Source file="app/reflection/_components/1-sorting/ → workspace/1-sort-pins.tsx · pin.tsx · group-filmstrip.tsx"
          slots="sorting-workspace · moodboard-pin · group-chip · active-group · filmstrip-pin"
          styles="app/reflection/_components/1-sorting/workspace/workspace.css" />
        <p>Open a group to see its pins. Continue sends your groups to Group choices. Reopening Sorting starts fresh.</p>
        <div className="flex h-[75dvh] min-h-[620px] flex-col">
          <SortPins pins={pins} groups={groups} hidden={false} onContinue={next => {
            setChoices(next)
            setExample('groups')
          }} />
        </div>
      </>}
      {example === 'groups' && <>
        <Source file="app/reflection/_components/2-3-prioritizing/2-prioritize-groups.tsx"
          slots="group-priority-options · group-priority-choice"
          styles="Tailwind in PrioritizeGroups · app/_components/ui/button.tsx" />
        <PrioritizeGroups groups={choices} pins={pins} onToggleGroupPriority={id => {
          const selected = choices.filter(group => group.priorityRank).sort((a, b) => a.priorityRank! - b.priorityRank!)
          const group = choices[id - 1]
          const ranked = group.priorityRank ? selected.filter(item => item !== group) : [...selected, group]
          setChoices(choices.map(item => ({ ...item, priorityRank: ranked.indexOf(item) + 1 || null })))
        }} />
      </>}
      {example === 'questions' && <>
        <Source file="app/reflection/_components/4-reflecting/4-reflect-on-pin.tsx"
          slots="pin-reference · pin-answers · pin-answer"
          styles="Tailwind in ReflectFields · reflection-binder.css · app/_components/ui/textarea.tsx" />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => setDraft(blank)}>Clear answers</Button>
          <Button variant="secondary" onClick={() => setDraft({
            observation: 'The orange circle draws my eye first.',
            contributingFactors: 'Warm color stands out against the dark green slope.',
          })}>Fill answers</Button>
          <span role="status">{isReflectionComplete(draft) ? 'Complete' : 'Incomplete'}</span>
        </div>
        <div className="binder-layout grid-cols-1!">
          <ReflectFields item={reflection} number={1} total={1} src={reflection.pin.image_url}
            draft={draft} leaving={false} onEdit={change => setDraft({ ...draft, ...change })} />
        </div>
      </>}
    </section>
  )
}
