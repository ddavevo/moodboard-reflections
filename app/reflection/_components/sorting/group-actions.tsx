/**
 * Sorting — Group controls and dialogs
 *
 * Lets the user choose a group or respond to a board prompt.
 *
 * Receives:
 * - board: SortPins supplies the model to GroupPicker and BoardDialog. Contents reads its dialog.
 * - persistent: Contents tells Guide whether edits survive a reload.
 *
 * Manages:
 * - picker points to the chooser. ref points to the native dialog.
 *
 * Sends out:
 * - Calls the board methods for the selected action or dismisses the prompt.
 *
 * Used by:
 * - SortPins
 */
import { Check, Plus } from 'lucide-react'
import { Button } from '@/app/_components/ui/button'
import { useLayoutEffect, useRef } from 'react'
import type { SortingBoard } from '../../_lib/sorting/sorting-board'
import { forms, hues, iconName, label } from '../../_lib/sorting/icons'
import { Identity, Mark, PinImage } from './pin'

export function GroupPicker({ board }: { board: SortingBoard }) {
  const picker = useRef<HTMLDivElement>(null)
  return (
    <>
      <Button popoverTarget="groupPicker"
        onClick={e => {
          const rect = e.currentTarget.getBoundingClientRect()
          const el = picker.current!
          el.style.left = Math.max(8, Math.min(rect.left, innerWidth - 228)) + 'px'
          el.style.bottom = innerHeight - rect.top + 8 + 'px'
          el.style.maxHeight = Math.max(0, rect.top - 16) + 'px'
          el.scrollTop = 0
        }}>
        Add to group
      </Button>

      <div id="groupPicker" ref={picker} popover="auto" role="group" aria-label="Choose a group">
        {board.groups.map((g, j) => {
          const included = board.selected.every(i => g.members.includes(i))
          return (
            <Button key={g.uid} disabled={included} aria-label={(included ? 'Already in ' : 'Add to ') + label(g)}
              onClick={() => board.add(j)}>
              <Identity group={g} />
              <span className="symbol" aria-hidden="true">
                {included ? <Check data-icon="inline-end" /> : <Plus data-icon="inline-end" />}
              </span>
            </Button>
          );
        })}
      </div>
    </>
  );
}

function Guide({ persistent }: { persistent: boolean }) {
  return (
    <>
      <h2>Friday Studies</h2>
      <p>Canvas and Grid share groups and review progress. {persistent ? 'Progress saves in this browser.' : 'This simulation resets on reload.'}</p>
      <p>Click pins to select them. In Grid, drag a pin or selection to reorder. Drag from empty space to select multiple pins. Hold Shift to add to your selection. Press G to group the selection. Each group gets a color and shape. Click its icon in the filmstrip to customize it. Only groups chosen for narrowing need names. Add to group shares pins between groups. Use ↗ to open a pin’s source in a new tab. Press Escape to clear the selection.</p>
      <p>Moving a pin is exploratory. Grouping a pin counts it once. To finish without grouping a pin, select it in Unreviewed and choose Mark reviewed. Open a group to rename, reorder or remove members.</p>
      <p>On Canvas, pinch to zoom around your pointer or fingertips. Drag across pins to select and Shift-drag to add. Drag a selected pin to move the selection. Pan with two-finger scrolling, middle-drag or Space + drag. Click a group below to toggle its filmstrip. Drag pins into it or use Add to group. Drag thumbnails to reorder. Click the name to edit it.</p>
    </>
  );
}

function Contents({ board }: { board: SortingBoard }) {
  const dialog = board.dialog
  if (!dialog) return null

  switch (dialog.kind) {
    case 'guide': return <Guide persistent={!!board.persist} />

    case 'continue': return (
      <>
        <h2>{dialog.count} {dialog.count === 1 ? 'pin is' : 'pins are'} still ungrouped</h2>
        <p>
          Only pins you prioritize in a group will appear in reflection.
        </p>

        <Button onClick={() => board.show(null)}>
          Keep sorting
        </Button>{' '}

        <Button className="on" onClick={() => board.finish()}>
          Continue anyway
        </Button>
      </>
    );

    case 'share': return (
      <>
        <h2>Add to another group</h2>
        <p>
          {board.title(dialog.pin)} will stay in its current groups.
        </p>

        {board.groups.map((g, j) =>
          !g.members.includes(dialog.pin) &&
          <p key={g.uid}>
            <Button onClick={() => board.add(j, [dialog.pin])}>
              <Identity group={g} />
              <span className="examples">{g.members.slice(0, 3).map(i =>
                <PinImage key={i} board={board} i={i} />)}
              </span>
            </Button>
          </p>
        )}

        <Button className="on"
          onClick={() =>
            board.add(board.groups.length, [dialog.pin])
          }>
          + New group
        </Button>
      </>
    );

    case 'remove': {
      const group = board.groups[dialog.group]
      return (
        <>
          <h2 id="removeHeading">Remove group?</h2>
          <Mark icon={group.icon} /> {label(group)} · {group.members.length} {group.members.length === 1 ? 'pin' : 'pins'}
          <p>
            All pins will stay on your board and in any other groups they belong to.
          </p>

          <div>
            <Button onClick={() => board.show(null)}>
              Cancel
            </Button>

            <Button className="danger" onClick={() => board.removeGroup(dialog.group)}>
              Remove group
            </Button>
          </div>
        </>
      );
    }

    case 'icon': {
      const { icon, group } = dialog
      const taken = board.groups.some((g, k) => k !== group && g.icon === icon)

      const row = (list: string[], value: (i: number) => number) =>
        <div className="swatches">
          {list.map((name, i) =>
            <Button key={name} aria-label={name} title={name} aria-pressed={icon === value(i)}
              onClick={() =>
                board.show({ ...dialog, icon: value(i) })
              }>
              <Mark icon={value(i)} />
            </Button>
          )}
        </div>

      return (
        <>
          <h2>Group icon</h2>
          <p>Shape</p>{row(forms, k => icon - icon % 8 + k)}
          <p>Color</p>{row(hues, k => k * 8 + icon % 8)}
          <p>{iconName(icon)}{taken ? ' · Already in use' : ''}</p>

          <Button className="on"
            onClick={() =>
            board.change(() => { board.groups[group].icon = icon })}>
              Save icon
          </Button>
        </>
      );
    }
  }
}

export function BoardDialog({ board }: { board: SortingBoard }) {
  const ref = useRef<HTMLDialogElement>(null)
  const removal = board.dialog?.kind === 'remove'

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog id="dlg" ref={ref} className={removal ? 'removal' : undefined}
      aria-labelledby={removal ? 'removeHeading' : undefined}
      onCancel={() => board.show(null)}>

      {!removal &&
      <div style={{ float: 'right' }}>
        <Button onClick={() => board.show(null)}>
          Close
        </Button>
      </div>}

      <Contents board={board} />

    </dialog>
  );
}
