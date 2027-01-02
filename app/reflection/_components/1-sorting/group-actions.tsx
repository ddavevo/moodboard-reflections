/**
 * Sorting — Group controls and dialogs
 *
 * Lets the user choose a group or respond to a board prompt.
 *
 * Receives:
 * - board: SortPins supplies the model to GroupPicker and BoardDialog. Contents reads its dialog.
 *
 * Manages:
 * - Popover positions the group chooser. ref points to the native dialog.
 *
 * Sends out:
 * - Calls the board methods for the selected action or dismisses the prompt.
 *
 * Used by:
 * - SortPins
 */
import { Check, Plus } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/app/_components/ui/popover'
import { Button } from '@/app/_components/ui/button'
import { useLayoutEffect, useRef } from 'react'
import type { SortingBoard } from '../../_lib/sorting/sorting-board'
import { forms, hues, iconName, label } from '../../_lib/sorting/icons'
import { Mark } from '../mark'
import { Identity, PinImage } from './pin'

export function GroupPicker({ board }: { board: SortingBoard }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button data-slot="add-to-group">Add to group</Button>
      </PopoverTrigger>
      <PopoverContent inline id="groupPicker" side="top" align="start" role="group" aria-label="Choose a group">
        {board.groups.map((g, j) => {
          const included = board.selected.every(i => g.members.includes(i))
          return (
            <Button data-slot="group-option" key={g.uid} disabled={included} aria-label={(included ? 'Already in ' : 'Add to ') + label(g)}
              onClick={() => board.add(j)}>
              <Identity group={g} />
              <span className="symbol" aria-hidden="true">
                {included ? <Check data-icon="inline-end" /> : <Plus data-icon="inline-end" />}
              </span>
            </Button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

function Contents({ board }: { board: SortingBoard }) {
  const dialog = board.dialog
  if (!dialog) return null

  switch (dialog.kind) {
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

            <Button data-slot="remove-group" className="danger" onClick={() => board.removeGroup(dialog.group)}>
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
        <div data-slot="group-icon-options" className="swatches">
          {list.map((name, i) =>
            <Button data-slot="group-icon-option" key={name} aria-label={name} title={name} aria-pressed={icon === value(i)}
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
    <dialog id="dlg" ref={ref} data-slot="sorting-dialog" data-kind={board.dialog?.kind}
      aria-labelledby={removal ? 'removeHeading' : undefined}
      onCancel={() => board.show(null)}>

      {!removal &&
      <div className="float-right">
        <Button onClick={() => board.show(null)}>
          Close
        </Button>
      </div>}

      <Contents board={board} />

    </dialog>
  );
}
