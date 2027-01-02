# Component reference

[How it works](HOW-IT-WORKS.md) · [Data dictionary](DATA-DICTIONARY.md)

Search for the name after `<` in the JSX. Each row lists incoming props, then what the component remembers or sends out. `?` means optional. `ReactNode` means displayable content. A callback is a function the parent gives the child to call.

`useState` returns a value and a setter, such as `text` and `setText`. Changing state asks React to render again. A ref holds a value in `.current` without triggering a render. A live query follows changes in stored data.

## Locating rendered parts

Use the [slot lookup table](HOW-IT-WORKS.md#find-a-style) for the weekly board and numbered steps. A feature can supply a descriptive `data-slot` to a shared control. For example, `zoom-in` identifies a Button in SortPins. Repeated pins share `moodboard-pin` and have different `data-pin` indexes.

The [theme guide](HOW-IT-WORKS.md#change-the-theme) lists the tokens used by shared controls and feature CSS. [cn](../app/_lib/utils.ts) merges caller utilities with component defaults, including named sizes, spacing and shadows.

## Pages and shared controls

[PageLayout](../app/_components/page-layout.tsx) accepts standard main attributes, a `header` and page content as `children`. Use `headerClassName` and `contentClassName` for independent styling. Optional `headerSlot` and `contentSlot` preserve page-specific selectors.

Icon-only buttons render Lucide icons directly. Button centers and sizes children marked `data-icon="only"`. The caller supplies the accessible name with `aria-label`.

Next.js provides `searchParams` as a promise. The pages use `use(searchParams)` to read the URL fields below. Each field is an optional string unless noted.

| Component | Props and source | What happens here |
| --- | --- | --- |
| [Button](../app/_components/ui/button.tsx) | One child with `asChild`, native button props or anchor props with `href`, optional `variant`, `size`, `className` and `data-slot` | Forwards refs, events and form attributes. Use `xs` or `sm` for compact labels, `icon-xs` through `icon-lg` for square controls with an accessible name, `size="lg"` for roomy step controls and `variant="choice"` for pressable priority choices. No local state or saves. |
| [Input](../app/_components/ui/input.tsx) | Native input props and ref | Renders the date picker, group names, concept names and reflection searches. Callers keep their own values and event handlers. |
| [Textarea](../app/_components/ui/textarea.tsx) | Native textarea props and ref | Renders pin and group answers. Callers set row counts, required fields and edit callbacks. |
| [Tooltip](../app/_components/ui/tooltip.tsx) | `label` and a focusable child, or TooltipTrigger and TooltipContent | Radix shows the hint on hover or keyboard focus. TooltipProvider sets the hover delay. |
| [Dialog](../app/_components/ui/dialog.tsx) | Trigger, portal, overlay, header, title, description and close control. Content and footer accept `showCloseButton` | Radix renders the backup panel in a portal and restores focus on dismissal. |
| [Checkbox](../app/_components/ui/checkbox.tsx) | `checked`, `onCheckedChange`, form name and value | WeekPicker submits one date for every selected week. |
| [RadioGroup](../app/_components/ui/radio-group.tsx) | `value`, `onValueChange` and RadioGroupItem children | SortPins maps the selected string to a numeric pin filter. |
| [DropdownMenu](../app/_components/ui/dropdown-menu.tsx) | Trigger, portal, content, labels, separators, shortcuts, submenus, checkbox and radio items. Items accept `onSelect`, `inset` and `variant`. The `destructive` flag remains supported | Positions profile and group actions and handles keyboard navigation. |
| [AlertDialog](../app/_components/ui/alert-dialog.tsx) | Trigger, portal, overlay, header, media, footer, title, description and controlled open props. Content supports `sm`. Action and Cancel accept Button sizes and variants | Focuses Cancel when DataBackup asks to replace or clear weeks. |
| [Select](../app/_components/ui/select.tsx) | Trigger with `default` or `sm` size, labels, separators, scroll buttons, grouped dates and `onValueChange` | SavedWeeks navigates to the chosen Monday. |
| [Popover](../app/_components/ui/popover.tsx) | Anchor, trigger, header, title, description, content, alignment and optional `inline` | Radix positions and dismisses the panel. Sorting uses inline panels so gestures can identify their controls. Browse weeks uses a portal. |
| [ToggleGroup](../app/_components/ui/toggle-group.tsx) | View props (`label`, `value`, `onValueChange`) or Radix `type` with single or multiple selection. Supports orientation, spacing, default or outline variants and sm, default or lg sizes | Maintains one pressed view in SortPins and ReflectionSummary. Selecting the active view keeps it pressed. |
| [Notification](../app/_components/ui/notification.tsx) | `variant`, optional `dismissible` and message children | WeeklyBoard shows success and error results. SortingBoard controls the duration of the sorting toast. |
| [Mark](../app/reflection/_components/mark.tsx) | `icon` (number) | Displays the same group shape, color and accessible label in sorting, the binder, the takeaway and the summary. |
| [Layout](../app/layout.tsx) | `children` (ReactNode) from Next.js | Wraps the active page. |
| [ErrorPage](../app/error.tsx) | `reset` (function) from Next.js | Try again calls `reset()`. |
| [Home](../app/page.tsx) | `searchParams` with `week`, `result`, `view`, `simulation` | Live `data` contains weeks newest first. Picks `currentWeek`, binds `weekStart` to check, save and startReflection, and passes shared `props` to WeeklyBoard or SimulationBoard. |
| [Reflection](../app/reflection/page.tsx) | `searchParams` with `week`, `review`, `simulation` | Live `currentWeek` feeds `getReflectionState`. `status` displays save feedback. Refs hold `flushRef` (start delayed save), `pending` (latest write promise) and `retry` (repeat operation). Renders the active step or redirects completed weeks to Summary. A review link for an incomplete week returns to Board. |

### [WeeklyBoard](../app/_components/weekly-board/weekly-board.tsx)

Inside `<main>`, the full-width `weekly-header` and the `weekly-content` container each set their own horizontal padding.

Home or SimulationBoard supplies these props. `WeeklyBoardProps` covers the first five. `{...props}` passes each field by name.

| Prop | Type | Purpose |
| --- | --- | --- |
| `weekStart` | string | Monday used in navigation links |
| `weekLabel` | string | Display label for the week or simulation |
| `weeks` | array of objects with string fields `start` and `label` | Saved week options |
| `result?` | string | Feedback from a previous action |
| `view?` | string | Completed weeks default to Summary. An explicit board or summary choice follows week navigation. |
| `pins` | array from `getActivePins` | Active pin previews |
| `reflectionState` | summary data or null | Supplies `binder` and `pinReflections` for completed work |
| `weeklyTakeaway` | TakeawayDraft | Writing, concepts and linked phrases for ReflectionSummary |
| `simulation?` | boolean | Keeps navigation in practice mode |
| `pinImport?` | ReactNode | Import controls supplied by Home |
| `children?` | ReactNode | Start or resume form supplied by Home |

WeeklyBoard derives `completed` from the presence of `reflectionState`. [Header](../app/_components/weekly-board/header.tsx) receives `weekStart`, `weekLabel`, `weeks`, `query` and `simulation`. It renders the logo, week links and calendar trigger, and hides the profile menu during simulation. Header and the sorting page share WeekNavigation. Its optional `onCalendarOpenChange` limits saved week queries to the open calendar in Reflection. Its optional `onClick` lets Reflection wait for saves before following a link. The date opens WeekCalendar. DataBackup shows the Are.na avatar or the local fallback in the profile menu trigger. Open profile links to [/profile](../app/profile/route.ts) in a new tab. Manage data opens DataBackup’s dialog and returns focus to the avatar on close. Completed weeks show Board and Summary below the header. EmptyWeek receives imported and optional pinImport controls. It calls `getBoardPins` before counting previews. A prioritized copy takes precedence at the first matching position. It splits the resulting `pins` into `prioritizedPins` and `otherPins` using `prioritizedPinIdSet`, a set of unique pin IDs from all the reflections. Its **PinGrid** takes `pins` (a subset of that array) and renders one WeeklyPin per entry.

| Component | Props and source | State, refs and actions |
| --- | --- | --- |
| [PinPreview](../app/_components/pin-preview.tsx) | `src` (URL or null), `title` (string) and optional `onEnlarge` from the calling view | `failed` switches to fallback content on image error. Only available images with a callback get an enlarge button. |
| [WeekCalendar](../app/_components/weekly-board/week-calendar.tsx) | `weekStart`, `current`, `weeks`, `query` | Shows up to two recent saved weeks excluding the displayed week. Month arrows update the calendar. Date links open the corresponding Monday. |
| [SavedWeeks](../app/_components/weekly-board/saved-weeks.tsx) | `weeks` (design system sample dates), `view?` (board or summary) | `ready` enables selection after mount. Navigates to the selected date and preserves the explicit week view. |
| [PinImport](../app/_components/weekly-board/pin-import.tsx) | Home supplies `weekStart`, `empty`, `check(weekStart)` returning a promised count and `save()` for imports | Checks on mount for populated unfinished weeks. A positive count shows Update. Empty weeks show Import week. ImportButton reads the form’s pending status via `useFormStatus`. |
| [DataBackup](../app/_components/weekly-board/data-backup.tsx) | None | `message` reports results and `busy` guards operations. The `file` ref opens the import field. `pendingAction` holds the validated backup or a clear request until the user confirms or cancels. Dialog manages focus and visibility. Live `last` tracks export metadata and `usage` counts weeks and estimates KB. Downloads, restores or clears data. |

## Reflection steps

Reflection supplies the live versions. ReflectionPractice reuses controls with local values and callbacks. See [the dictionary](DATA-DICTIONARY.md) for the fields inside `Group`, `Layout` and `Annotation`.

### 1. [SortPins](../app/reflection/_components/1-sorting/workspace/1-sort-pins.tsx)

| Prop | Meaning |
| --- | --- |
| `pins`, `groups`, `layout?` | Active stored pins, Group array and optional saved Layout |
| `hidden` | Boolean controlling workspace visibility |
| `renderLayout?` | Receives the sorting controls and workspace so Reflection can put the controls in the page header. Practice renders both together. |
| `onBack` | Returns to the weekly board through the page’s exit handler or leaves practice. |
| `onSaveProgress?` | Callback receiving groups and layout for an intermediate save |
| `onContinue` | Callback receiving groups and layout when continuing |
| `flushRef?` | Parent ref where SortPins installs the board's save function for Exit |

Pressing a canvas pin raises it immediately. Other selected pins move with it and retain their layers. `initial` keeps the mounting inputs stable across live updates. `board` holds the interactive model. `root` and `canvas` reference DOM elements for [gestures](../app/reflection/_lib/sorting/gestures.ts). `refresh` increments a reducer counter to redraw after model changes. `save` reconciles membership with existing group ranks and prioritized pins before calling the parent.

### 2. [PrioritizeGroups](../app/reflection/_components/2-3-prioritizing/2-prioritize-groups.tsx)

`groups` (Group array) supplies membership and `pins` (active pins) supplies previews. `onToggleGroupPriority?` receives a one-based group number. `hasReachedLimit` means three groups are ranked. Unnamed groups show their symbol and pin count without a placeholder name. Selected groups show a checkmark. The parent owns the choices.

### 3. [PrioritizePins](../app/reflection/_components/2-3-prioritizing/3-prioritize-pins.tsx)

`reflectionState` supplies `groups`, `currentGroup`, `currentGroupIndex`, `prioritizedItems`, `prioritizationLimit` and `prioritizedGroups`. `onTogglePinPriority?` reports a choice as FormData. `readOnly?` is a boolean defaulting to false. `hasReachedLimit` compares the selection count with the limit. Selected pins show a checkmark.

### 4. [ReflectOnPin and ReflectFields](../app/reflection/_components/4-reflecting/4-reflect-on-pin.tsx)

- **ReflectOnPin** receives `weekStart` (Monday string), `item` (pin or group destination), `binder` (ordered sections), `number` and `total` (pin visits including repeats). `draft` holds editable answers, `status` reports saves and `leaving` guards navigation. Refs `timerRef` and `revisionRef` delay writes and identify the latest edit. `persist` calls `savePinReflection` or `saveGroupReflection`. Navigation saves before exiting or calling `moveReflection`.
- [ReflectionBinder](../app/reflection/_components/4-reflecting/reflection-binder.tsx) takes `binder`, `active`, `disabled`, `onJump` and `onRenameGroup`. Empty headings prompt “Name this group”. Editable headings send the group UID and optional name. Ungrouped stays read-only. Live and practice sections show only groups with prioritized pins and only those pins. Each group heading uses the sorting board’s Mark icon. Its navigation ref scrolls the active row into view. Each thumbnail remembers load failure and falls back to a link or document icon.
- **GroupFields** receives the collective `item`, `draft`, `disabled` and `onEdit`. It keeps the expanded reference ID locally while the parent owns the two answers. The preview doubles as a resize button with an accessible label and no visible caption. The editor stays mounted during inspection. Pin and group screens share the same heading, reference column and answer layout.
- **ReflectFields** receives `item`, `number`, `total` and `src` (preview URL or null), plus `draft` (Annotation), `leaving` (boolean) and `onEdit` (callback receiving just the changed fields). ReflectOnPin or ReflectionPractice merges those changes. New drafts use two multiline fields with native cursor movement. Existing four-question drafts keep their original controls. ReflectionSummary shows integration decisions only for those older drafts.

### 5. [WeeklyTakeaway, TakeawayFields and TakeawayExit](../app/reflection/_components/5-takeaway/5-weekly-takeaway.tsx)

- **WeeklyTakeaway** receives `weekStart` (Monday string), `initialDraft` (saved writing and concepts) and `binder` (Step 4 sections with group symbols). `draft` is the working copy, `status` the save message and `busy` the interaction lock. Refs `timerRef` and `versionRef` delay saves and reject stale feedback. Navigation calls `saveWeeklyTakeaway`, `navigateReflection` or `completeReflection` depending on the button.
- **TakeawayFields** receives `draft`, `binder`, optional `busy` and `readOnly` flags and `onEdit` (callback receiving the entire draft). The caller decides how to save. The fields keep the inspected phrase element in `activeBlock` in state and call the editor through `editorRef` for inserts, drags and unlinking. The `picker` state tracks whether the user is inserting a mention, linking new wording or updating an existing phrase.
- [TakeawayEditor](../app/reflection/_components/5-takeaway/takeaway-editor.tsx) receives the draft, binder, flags and callback from TakeawayFields. The editor, drag preview and summary share the `.linked-phrase` class in [app/style.css](../app/style.css). The + button uses the nearest word boundary when the caret is inside a word. The editor tracks selection changes to draw a typing caret after a final linked phrase. The editor disables browser spellcheck on linked phrases and their inline wording fields. CSS also hides spelling and grammar underlines within those phrases. Pin-only phrases use binder tints without icons. Phrases with group references show those groups’ icons on white. The symbols are empty elements so they add no characters to the writing. It initializes the writing surface through `editorRef` from `initialRef` once per mount. The browser owns the caret and undo history. The editor reports the full draft on input and displays a word count. Its `caretRef` remembers where to insert, `draggedRef` holds the current drag, `dropCaretRef` previews the same word boundary used for phrase moves outside the editable surface and `phrasesRef` resolves block IDs to reflection references. `onInspect` tells the fields which phrase was selected. The toolbar calls `onPick` to open the reflection picker. While `picking` is true, `selectionRef` keeps the writing range and `mentionRef` identifies a typed @. The editor exposes `link` and `restoreSelection` through its ref.
- **TakeawayExit** has no props. `ready` enables the header button once mounted. Its HTML `form` attribute connects it to the takeaway form.

[ReflectionPanel](../app/reflection/_components/5-takeaway/reflection-panel.tsx) receives `binder` in active and practice modes. The sidebar lists groups first and pins second, preserving binder order within each type. Cards and picker results use the same group symbols as Step 4. It skips repeated pin visits, displays PinPreview thumbnails and keeps the search `query` locally. Each collapsed card shows at most one line of the first answer, with an ellipsis for overflow. On unnamed cards, the + Name concept button expands the card and focuses the name input. Each card expands to show the answers and an optional name from `concepts`. The `editingKey` keeps the card visible during a rename. The panel sends the reference, name and abbreviated first answer through `onRenameConcept`. TakeawayFields calls `renameConcept` to update the writing and offsets together. TakeawayEditor updates automatic blocks in place. The `busy` flag disables edits and `readOnly` hides naming controls. ReflectionPanel uses the editor’s `showGroups` helper to style a temporary drag preview with the proposed wording. Each card offers drag and button insertion through `onDrag` and `onInsert`. When `activePhrase` is set the panel keeps the sidebar visible and uses `popupRef` to position supporting reflections beside the phrase with `onClose` and, when editable, `onUnlink`.

**ReflectionPicker** uses the panel’s choices, picker mode and busy flag. It tracks search and selected references locally. `onApply` confirms a set of references, `onInsert` inserts a mention, and `onCancel` discards pending choices. Existing references that have become unavailable can be removed individually.

[ReflectionSummary](../app/reflection/_components/6-summary/6-reflection-summary.tsx) reads `reflectionState.binder` and `weeklyTakeaway` (TakeawayDraft). It displays the writing in a keyboard-focusable, scrollable region beside the collection on desktop and above it on small screens. Local `byGroup` switches between All pins and By group. Local `selection` holds a pin reference, group reference or linked phrase while its answers are open. `getSegments` preserves the saved wording and `showGroups` applies the Step 5 styling. `hoveredPhrase` and `focusedPhrase` preview the matching pin IDs. `answersRef` brings selected answers into view. Closing returns to the chosen view. `enlargedPin` replaces the visible rows with a closeup while keeping them mounted. `rowRef` preserves the exact button and scroll position. `collectionRef` remembers the original control key, view and scroll position. `backRef` and `closeRef` focus the return controls. WeeklyBoard uses `weekStart` as the React key to reset both values when changing weeks. SimulationBoard reconstructs the binder from session data. The practice fallback passes its binder directly.

[ReflectionRows](../app/reflection/_components/6-summary/reflection-rows.tsx) receives selected `sections`, unique `pinReflections`, the full `binder` for membership icons, `concepts`, `byGroup` and the optional `selectedGroupUid`. A directly opened group keeps its heading even when it has no collective reflection. Selecting an image sends the pin and its button through `onEnlarge`. The component reads these props without local state or writes.

## Sorting controls

Here `board` means the [SortingBoard class instance](../app/reflection/_lib/sorting/sorting-board.ts) owned by SortPins. `i` is a zero-based pin index. Controls call methods on the same model. Both views place history at bottom left, zoom at bottom right and the view switch, Organize all pins and Filter together at top right. The bottom toolbar leads with Create new group and shows Add to group when groups exist. With two or more pins selected in Canvas or Grid, Organize selection calls `organizeSelection` and keeps the selection active. Organize all pins calls `organizeAllPins` for the current view, including hidden pins. It fills rows left to right, preserving order within each group’s exclusive and shared pins separately. The filter opens a right-aligned shared Popover. Radio buttons allow one active filter. Changing or clearing filters clears the pin selection and saves the view. Grid gestures call `reorderGrid` with visible pin indexes, moving indexes and the insertion slot. Clicking outside the canvas clears selection even when the filmstrip is closed. Group and filter controls remain usable. Dragging from empty space updates the temporary selection.

| Component | Props | Local behavior |
| --- | --- | --- |
| [GroupFilmstrip](../app/reflection/_components/1-sorting/group-filmstrip.tsx) | `board`, `onOrganize` | The empty row shows a grouping hint. Each group owns a dropdown for renaming, changing icons and removal. Clicking a chip or choosing Organize group selects its pins and clears the filter. Organize group uses `onOrganize` to call `organizeSelection` with the board dimensions. Canvas fits and centers the organized pins. Grid uses `reorderGrid` to move members to the beginning and resets the scroll position. `previousViewRef` restores the tray, selection and filter on double-click. Refs `input` and `rail` point to the name field and filmstrip. `renameRef` requests name selection when the menu closes. `carry` tracks a dragged group or pin and its source group. GroupChip forwards click details. `editingGroupUid` replaces the double-clicked chip with an inline field. |
| [GroupPicker](../app/reflection/_components/1-sorting/group-actions.tsx) | `board` | An inline Popover lists groups and applies the selection to a group. |
| BoardDialog | `board` | `ref` points to the native dialog. Renders Contents for the model's prompt. |
| Contents | `board` | Chooses controls based on `board.dialog` and sends decisions back. |
| [Pins](../app/reflection/_components/1-sorting/pin.tsx) | `board` | `tip` identifies a pin and badge. `timer` holds a delayed tooltip action. |
| MembershipTip | `board`, `i`, `badge` (element), `close`, `hold`, `leave` (callbacks) | `ref` positions the tooltip beside the badge. Callbacks dismiss it, keep it open or schedule closing. |
| PinImage | `board`, `i`, `group?` (numeric drag origin) | `failed` selects a generated fallback image. |
| SourceLink | `board`, `i`, `children` (ReactNode) | Looks up the pin's source URL for the nested content. |
| Identity | `group` (BoardGroup) | Displays the group's mark and name. |

## Review and development simulation

Completed weeks use ReflectionSummary. The former `review=true` links open the same read-only summary, including development simulation results.

[ReflectionPractice](../app/reflection/_components/practice/reflection-practice.tsx) receives `boardUrl` (return URL), `weekLabel` (label), `pins` and `categories` (arrays) from Simulate. It starts with empty groups, answers and writing. Its summary lives in the current tab.

Its local `pinGroups`, `groupReflections`, `drafts` and `draft` hold working copies. `currentScreen` is the screen key and `go` changes it. `sections` groups steps, `path` flattens them and `blocked` checks progress. `result` tracks opening a simulation summary or a storage failure.

| Component | Props and behavior |
| --- | --- |
| [Simulate](../app/reflection/simulate/page.tsx) | `searchParams` accepts optional `week` as a string or list. Live `data` supplies saved weeks. Combines selected pins by block ID or supplies samples. |
| [WeekPicker](../app/reflection/simulate/_components/week-picker.tsx) | `weeks` contains start and label strings. `selected` holds checked dates, submitted as repeated URL parameters. |
| [SimulationBoard](../app/reflection/simulate/_components/summary.tsx) | Receives WeeklyBoardProps (`weekStart`, `weekLabel`, `weeks`, `result?`, `view?`) from Home and merges the session result into WeeklyBoard. |

SimulationBoard calls `useSimulation(boardUrl)`. Its `simulation` state starts at null, then holds the parsed session data. A missing entry sends the user back to the board.

## Design system playground

In development, `app/design-system/page.tsx` reads theme declarations and passes them to `_components/playground.tsx`. Playground owns search, view selection and preview edits. Its sibling `examples.tsx` shows the shared controls with their filenames and handles sample actions locally. Edit the controls in `app/_components/ui/`.

[ApplicationExamples](../app/design-system/_components/application/application-examples.tsx) renders static samples together. Each Sample lists a file, slots and style locations above an inert preview. WeeklyPin takes one pin and EmptyWeek takes an imported flag. GroupChip takes the board, group index and optional click handler. FilmstripPin takes the board and pin and group indexes. GroupChoice takes a group, pins, optional disabled flag and click handler. PinQuestion takes the prompt field, value and optional change handler. Without a handler the answer is read-only. Separate pin and group phrase samples use showGroups from TakeawayEditor to apply the highlight and group symbol.
