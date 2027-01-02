# Naming conventions

Use this guide when adding or renaming code. Check the [data dictionary](DATA-DICTIONARY.md) for existing fields and the [component reference](COMPONENTS.md) for props and callbacks. Reuse the same word when the meaning stays the same.

## Choose the project term first

| When you mean… | Use… |
| --- | --- |
| The homepage that shows one week | `WeeklyBoard` |
| The model that handles canvas interactions | `SortingBoard` |
| Sorting views | Canvas for free placement and Grid for ordered rows |
| A collection of related pins | Group. Keep category names for older records and existing compatibility fields. |
| Pin filters | Grouped (one or more groups), Unreviewed (no group and no review mark), Shared (multiple groups) |
| Arranging pins | Organize all pins (`organizeAllPins`) for the whole view, Organize group for one filmstrip group and Organize selection (`organizeSelection`) for selected pins in Canvas or Grid |
| A temporary choice on the canvas | Selected, as in `selectedPinIndexes` |
| A ranked choice for reflection | Prioritized, as in `prioritizedGroups` or `prioritizedPins` |
| Written answers about one pin | Pin reflection, as in `pinReflection`. Use `draft` for the editable answers, `observation` for what stands out and `contributingFactors` for what produces that effect. |
| Written answers comparing pins | Group reflection. Use `groupReflections` for drafts by group UID, `observation` for the relationship and `differences` for the approaches. |
| Pin and group answers shown together in Step 5 | Your reflections, displayed by `ReflectionPanel`. A reflection includes all answers. `observation` is the first answer only. |
| Writing associated with one or more reflections | A linked phrase in `linkedPhrases`. Its wording comes from the matching range in `draft.text`. |
| Whether a phrase follows a concept name | `wordingMode` is `automatic` for inserted wording and `custom` for user wording. |
| One piece of writing in the editor | A `Segment` holds text and optionally the phrase ID and reflection references. |
| A reflection ready for insertion | `ReflectionInsert` pairs a stable `reflection` reference with the proposed `wording`. |
| Choosing reflections beside the writing | `ReflectionPickerMode` distinguishes `mention` (insert), `link` (associate selected text) and `update` (change an existing association). |
| The weekly writing, linked phrases and concept names | `weeklyTakeaway` on the week, `draft` while editing and `draft.text` for the writing alone |
| Optional shorthand for one reflection | A concept has a `name` and a `reflection` identified by `pinId` or `groupUid` |
| The recap of a completed week | `ReflectionSummary` |
| Completed week views | Board for imported pins, Summary for the completed reflection |
| Summary collection views | All pins for unique reflected pins, By group for binder sections. `byGroup` selects the grouped view. |
| Trying the steps on temporary data in development | `ReflectionPractice`. Completed weeks open `ReflectionSummary`. |

## Name the value you have

A pin can belong to two groups. Its priority can differ in each one. Choose a name that tells the reader what the collection holds and whether order matters.

| Name | Contents |
| --- | --- |
| `group.pinIds` | All member IDs in group order |
| `group.prioritizedPinIds` | IDs in this group's priority order |
| `prioritizedPinIdSet` | Unique IDs across the week, used to check membership |
| `prioritizedPins` | Pin objects ready to display |

Use `pinId` for a stable identifier within a week and `pinIndex` for a position in the current array. Use `weekStart` for the Monday date and `currentWeek` for the loaded record.

## Code conventions

| Kind | Convention | Example |
| --- | --- | --- |
| Components, classes and types | PascalCase. Name the task or responsibility. | `PrioritizeGroups`, `WeeklyBoardProps` |
| Component files | Match the main component in kebab-case. Keep step numbers in the reflection sequence. | `weekly-board.tsx`, `2-prioritize-groups.tsx` |
| Variables and data props | camelCase nouns. Use plurals for collections. | `currentGroup`, `pinReflections` |
| Functions | Start with a verb and name the subject. | `getReflectionState()`, `savePinReflection()` |
| Booleans | Prefer a question using is, has, can or should. | `hasReachedLimit`, `canContinue` |
| Callback props | Use on followed by the action. | `onRenameGroup` |
| Initial values | Use initial for a prop that seeds local state. | `initialDraft` |
| State setters | Use set followed by the state name. | `text` and `setText` |
| React refs | End the variable name with Ref. | `timerRef` |
| ID arrays and sets | End ID arrays with Ids and sets with Set. | `pinIds`, `prioritizedPinIdSet` |

Short names work when their meaning is local and familiar. Keep `e` for events and `x` and `y` for coordinates. Prefer `pin` or `group` in nested callbacks where a single letter would be hard to follow.

## Component folders and styling

Keep single-file components in their feature folder. When a component owns supporting files, group them in a descriptive subfolder such as `1-sorting/workspace/`. Preserve numbered step filenames and mirror the path in tests. Group the numbered steps with their feature files in `1-sorting/workspace/`, `2-3-prioritizing/`, `4-reflecting/`, `5-takeaway/` and `6-summary/`. Keep components shared across steps, such as `mark.tsx`, directly in `app/reflection/_components/`. Shared shadcn controls live in `app/_components/ui/`.

Use literal kebab-case `data-slot` labels for meaningful UI parts. For DOM nodes created in TypeScript, assign a literal string to `element.dataset.slot`. Repeated elements share a slot. Keep identifiers and state in separate attributes. Keep Tailwind utilities visible in JSX and use data attributes for state. Prefer CSS Modules for new complex local styles. Keep shared tokens in `app/style.css`. Name tokens for their purpose, such as `--color-pin-outline`. Use standard Tailwind namespaces so `--radius-card` produces `rounded-card`. When adding a custom size, spacing, shadow or font name used with `cn()`, register its suffix in [utils.ts](../app/_lib/utils.ts) to keep overrides predictable. Changing a token value only requires editing the stylesheet.

## When a name changes

Follow a value from its source to its callers. A new name can signal a change in role. In [WeeklyTakeaway](../app/reflection/_components/5-takeaway/5-weekly-takeaway.tsx), the saved `weeklyTakeaway` arrives as `initialDraft`. The editor's `draft` can then change before autosave finishes.

- Apply these conventions to new and renamed code. Keep framework filenames such as `page.tsx` and existing external API fields intact.
- Check storage and backup compatibility before changing a saved field. For example, the database key remains `start` even though the page calls the date `weekStart`.
- Update callers, tests, file headers and relevant guides together. Add shared terms here when the project vocabulary changes.

## Tests

Mirror the source folder under `tests/`. Match the source filename when testing one module or component, including reflection step numbers such as `1-sort-pins.spec.ts`. For behavior that spans modules, use a descriptive kebab-case name such as `week-migration.test.ts`. Put browser workflows spanning several screens in `tests/e2e/`.

Use `.test.ts` for Node unit and integration tests and `.spec.ts` for Playwright browser tests. Describe the expected behavior in the test title using the same terms as the interface. Keep older field names in fixtures that exercise compatibility.
