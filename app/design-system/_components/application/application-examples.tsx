/**
 * ApplicationExamples — independent samples for Playground's application gallery.
 * Sample labels a component with its source, slots and styles. The preview is inert.
 * No props for the gallery, local state, refs, navigation or saves.
 */
import type { ReactNode } from 'react'
import { SavedWeeks } from '@/app/_components/weekly-board/saved-weeks'
import { EmptyWeek, WeeklyPin } from '@/app/_components/weekly-board/weekly-board'
import { Pins, Identity } from '@/app/reflection/_components/1-sorting/pin'
import { FilmstripPin, GroupChip } from '@/app/reflection/_components/1-sorting/group-filmstrip'
import '@/app/reflection/_components/1-sorting/workspace/workspace.css'
import { GroupChoice } from '@/app/reflection/_components/2-3-prioritizing/2-prioritize-groups'
import { PinQuestion } from '@/app/reflection/_components/4-reflecting/4-reflect-on-pin'
import { showGroups } from '@/app/reflection/_components/5-takeaway/takeaway-editor'
import { binder, board, groups, pins, weeks } from './samples'

const editor = 'app/reflection/_components/5-takeaway/takeaway-editor.tsx'
const weekly = 'app/_components/weekly-board/weekly-board.tsx'
const sorting = 'app/reflection/_components/1-sorting/'
const workspace = sorting + 'workspace/workspace.css'
const questions = 'app/reflection/_components/4-reflecting/4-reflect-on-pin.tsx'

function Sample({ title, file, slots, styles, children }: {
  title: string, file: string, slots: string, styles: string, children: ReactNode
}) {
  return (
    <section data-slot="application-sample" className="grid min-w-0 content-start gap-3 rounded-xl border border-border bg-surface p-5">
      <h3 className="text-base font-semibold">{title}</h3>
      <div className="grid gap-1 font-mono text-xs text-muted-foreground wrap-anywhere">
        <div>Source · {file}</div>
        <div>data-slot · {slots}</div>
        <div>Styles · {styles}</div>
      </div>
      <div inert className="grid min-w-0 gap-4 border-t border-divider pt-4">{children}</div>
    </section>
  )
}

export function ApplicationExamples() {
  return (
    <section data-slot="application-examples" className="grid min-w-0 grid-cols-1 gap-5">
      <h2>Weekly board</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Sample title="Image pin" file={weekly} slots="weekly-pin · pin-preview · weekly-pin-title"
          styles="WeeklyPin · app/_components/pin-preview.tsx">
          <WeeklyPin pin={pins[0]} />
        </Sample>
        <Sample title="Text pin" file={weekly} slots="weekly-pin · pin-placeholder · weekly-pin-title"
          styles="WeeklyPin · app/_components/pin-preview.tsx">
          <WeeklyPin pin={pins[1]} />
        </Sample>
        <Sample title="Saved week picker" file="app/_components/weekly-board/saved-weeks.tsx"
          slots="saved-week-trigger" styles="app/_components/ui/select.tsx">
          <SavedWeeks weeks={weeks} />
        </Sample>
        <Sample title="Empty week" file={weekly} slots="empty-week" styles="Tailwind in EmptyWeek">
          <EmptyWeek imported />
        </Sample>
      </div>
      <h2>Sorting</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Sample title="Pin · default and selected" file={sorting + 'pin.tsx'}
          slots="moodboard-pin · sorting-pin-image · pin-membership" styles={workspace}>
          <div data-slot="sorting-sample">
            <div className="grid grid-cols-2 gap-5 p-3"><Pins board={board} /></div>
          </div>
        </Sample>
        <Sample title="Group identity" file={sorting + 'pin.tsx'} slots="group-identity" styles={workspace}>
          <div data-slot="sorting-sample"><Identity group={board.groups[0]} /></div>
        </Sample>
        <Sample title="Group chip · active and inactive" file={sorting + 'group-filmstrip.tsx'}
          slots="group-chip · group-count" styles={workspace}>
          <div data-slot="sorting-sample">
            <div className="flex flex-wrap gap-3 p-3">
              <GroupChip board={board} k={0} />
              <GroupChip board={board} k={1} />
            </div>
          </div>
        </Sample>
        <Sample title="Filmstrip thumbnail" file={sorting + 'group-filmstrip.tsx'}
          slots="filmstrip-pin · sorting-pin-image" styles={workspace}>
          <div data-slot="sorting-sample">
            <div className="flex p-3"><FilmstripPin board={board} i={0} j={0} /></div>
          </div>
        </Sample>
      </div>
      <h2>Group choices</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map(group => (
          <Sample key={group.uid} title={group.priorityRank ? 'Prioritized group' : 'Unselected group'}
            file="app/reflection/_components/2-3-prioritizing/2-prioritize-groups.tsx"
            slots="group-priority-choice" styles="GroupChoice · app/_components/ui/button.tsx">
            <GroupChoice pinGroup={group} pins={pins} />
          </Sample>
        ))}
      </div>
      <h2>Reflection questions</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Sample title="Observation · empty" file={questions} slots="pin-question · pin-answer"
          styles="PinQuestion · app/_components/ui/textarea.tsx">
          <PinQuestion field="observation" value="" />
        </Sample>
        <Sample title="Contributing factors · filled" file={questions} slots="pin-question · pin-answer"
          styles="PinQuestion · app/_components/ui/textarea.tsx">
          <PinQuestion field="contributingFactors" value="The orange circle stands out against the dark green slope." />
        </Sample>
      </div>
      <h2>Linked phrases</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Sample title="Pin phrase" file={editor} slots="editor-phrase" styles=".linked-phrase · app/style.css">
          <div className="takeaway-fields takeaway-editor text-lg" style={{ display: "block" }}>
            <mark data-slot="editor-phrase" className="linked-phrase" ref={block => {
              if (block) showGroups(block, binder, [{ kind: 'pin', pinId: pins[0].id }])
            }}>Warm contrast</mark>
          </div>
        </Sample>
        <Sample title="Group phrase" file={editor} slots="editor-phrase · phrase-group-mark" styles=".linked-phrase · app/style.css">
          <div className="takeaway-fields takeaway-editor text-lg" style={{ display: "block" }}>
            <mark data-slot="editor-phrase" className="linked-phrase" ref={block => {
              if (block) showGroups(block, binder, [{ kind: 'group', groupUid: groups[0].uid }])
            }}>Space around the light</mark>
          </div>
        </Sample>
      </div>
    </section>
  )
}
