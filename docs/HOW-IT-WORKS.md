# How a week becomes a reflection

Start with one question. **When I type a takeaway, where does the text go?** Follow the names below in your editor. Use the [component reference](COMPONENTS.md) for props and the [data dictionary](DATA-DICTIONARY.md) for saved fields.

## Follow one edit

1. [Reflection](../app/reflection/page.tsx) reads the URL. For `/reflection?week=2026-12-23`, `monday(week)` gives `2026-12-21`. That string, called `start`, identifies the record to load.
2. `useLiveQuery` watches the browser database. Once the record arrives, `current` holds the week. The page takes `takeaway` from it and passes `initial={takeaway}` to [Takeaway](../app/reflection/_components/5-takeaway.tsx).
3. `useState(initial)` gives the editor its starting `text`. Type a letter and `text` can differ from the saved takeaway. React uses `key={start}` to start a fresh editor when the week changes.
4. `TakeawayFields` calls `edit(event.target.value)`. The parent updates `text` immediately. Each edit restarts a 300 ms timer.
5. After the pause, `saveTakeaway(start, value)` checks the screen and writes `w.takeaway` through [update](../app/_lib/store.ts). A successful write updates the live query. An older save response cannot replace the latest status because the editor checks `version`.

```text
Reflection  ── initial ──► Takeaway ── text, edit ──► TakeawayFields
                              ▲                            │
                              └──── edit(new text) ────────┘
                              │
                              ▼
                      saveTakeaway → update → db.weeks
                                                 │
Reflection  ◄────────────── useLiveQuery ────────┘
```

**How to read a prop** In `initial={takeaway}`, the left side is the child's name and the braces contain the parent's expression. In `edit={edit}`, the value is a function. The child can call it later. Content between opening and closing tags becomes `children`, here the week's thumbnails.

## Follow a pin from import to summary

```text
Are.na → channelBlocks → arenaPins → importWeek → saved week
            server          │           browser       │
                            └── check only → missingPinCount

saved week → sorting → Sort → Narrow → Prioritize → Reflect → Takeaway
                         groups    picks         answers         │
                                                  Summary ◄── finish
```

- **Import.** [Home](../app/page.tsx) gives PinImport two functions. Both ask [arenaPins](../app/_lib/import-pins.ts) for connections in the week. [channelBlocks](../app/_lib/arena.ts) uses the server token. Checking counts missing pins. Importing merges them into this browser's IndexedDB using Dexie.
- **Sort.** [Sort](../app/reflection/_components/1-sort.tsx) creates a [Board model](../app/reflection/_lib/sorting/board.ts) for gestures and group edits. `persist` saves progress. `commit` also advances to group selection. The [homepage Board](../app/_components/board.tsx) is a separate React component.
- **Choose.** Clicking a group calls `select(i + 1)` in [Narrow](../app/reflection/_components/2-narrow.tsx). Reflection puts the number into a form field named `pick`. [pick](../app/reflection/_lib/actions.ts) updates group ranks. On the next step, Prioritize sends a pin ID through `submit` and the same action updates that group's `picks`.
- **Reflect.** If two groups pick the same pin, `visualState` creates one note with both names. Reflect saves its answers on that pin. `move` builds the sequence from the chosen groups and unique notes.
- **Finish.** `finish` checks the notes and takeaway, records `completedAt` and the page opens the summary. Regular edits through `update` skip completed weeks.

## Where to look when something surprises you

| Question | Follow this path |
| --- | --- |
| Why did I return to an earlier step? | Compare `saved` with `screen` in [sorting](../app/_lib/store.ts). Missing choices can override the bookmark. |
| Why did an imported pin disappear? | `importWeek` marks absent blocks inactive. `pinsFor` filters them out. |
| What happens on Exit? | Reflection flushes delayed board edits and awaits the pending write. Reflect and Takeaway handle their own form exits. |
| Does reviewing change my week? | [Walkthrough](../app/reflection/_components/walkthrough.tsx) works on copies. Development simulations can pass a result through this tab's `sessionStorage`. |
| Where is my backup? | [DataBackup](../app/_components/data-backup.tsx) downloads JSON. Restoring replaces all local weeks after validation. Clearing site data can erase local work. |

For another practice trace, search for `rename=` in Reflection. Follow the callback into the week update and find the field it changes. Then compare it with the local callback in Walkthrough.
