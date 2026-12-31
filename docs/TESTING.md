# Choosing tests

Start with the behavior changed by this request. Exclude unrelated working tree edits. These rules guide manual selection by Codex and contributors. The test runners still run their full suites when invoked without filters.

1. For docs and comments, check the diff and any links. For appearance alone, inspect the affected view if useful. Check whether copy changes affect accessible names or test selectors. Treat changes to hit targets, scrolling, focus or visibility as interaction changes.
2. Look for the matching file using the [test naming conventions](NAMING-CONVENTIONS.md#tests). Read test titles and select the smallest set covering the change. Run a changed test itself.
3. For shared code, trace imports and callers until the changed behavior stops propagating. Include affected consumers. Check the workflow map for connections through saved data, navigation and UI events that imports can miss.
4. For saved fields, check old weeks and backup compatibility. Include migration tests when decoding older data changes and browser persistence when actual saving or restoring changes.
5. If coverage is missing, add a focused regression case where practical or verify the behavior directly and report the gap. Expand on evidence of wider impact. If the impact cannot be bounded, run the relevant full suite and explain why.

## Workflow map

Paths are relative to `tests/`. Each row lists candidates. Choose only the cases exercising the behavior at risk.

| Behavior | Test files |
| --- | --- |
| Week navigation across years and completed Board or Summary choice | `_components/weekly-board/weekly-board.spec.ts`, `e2e/completed-week-navigation.spec.ts` |
| Canvas gestures, group actions, Grid movement and deselection | `reflection/_components/1-sorting/workspace/1-sort-pins.spec.ts`, `reflection/_components/1-sorting/selection.spec.ts`, `reflection/_lib/sorting/selection.test.ts` |
| Priority requirements and a shared pin across two groups, including storage retry | `_lib/selection.test.ts`, `e2e/reflection-simulation.spec.ts` |
| Binder navigation, shared answers and group drafts | `e2e/reflection-binder.spec.ts`, `reflection/_lib/actions.test.ts` |
| Writing, selection, undo and linked phrases | `reflection/_lib/takeaway.test.ts`, `reflection/_components/5-takeaway/5-weekly-takeaway.spec.ts` |
| Summary collection, linked previews and keyboard review | `reflection/_lib/reflection-summary.test.ts`, `reflection/_components/6-summary/6-reflection-summary.spec.ts` |
| Saved weeks, migration, browser restart and backup restore | `_lib/store.test.ts`, `_lib/reflection-state.test.ts`, `_lib/week-migration.test.ts`, `e2e/reflection-persistence.spec.ts` |
| Sample pins with an empty library | `reflection/simulate/page.spec.ts` |

Update the map when a workflow changes, a listed test moves or a new relationship is hard to infer. Single-module tests need no separate entry.

## Targeted commands

From the repository root, run a Node file, one Node case by title pattern, or one Playwright case by path and title pattern.

```sh
node --test tests/_lib/import-pins.test.ts
node --test --test-name-pattern='automatic wording' tests/reflection/_lib/takeaway.test.ts
npm run test:browser -- tests/reflection/_components/1-sorting/workspace/1-sort-pins.spec.ts -g 'Grid selects a rectangle'
```

Check that the filter matched the intended cases. Omit the title filter to run the whole file. See [Running tests](../README.md#running-tests) for full suites and server settings.

## Design system playground

Run `npm run test:browser -- tests/design-system/page.spec.ts` for changes to the development preview, token search or theme reset. It checks phone and desktop widths and keyboard dismissal of the sample dialog.

The same file checks that all application samples appear together at both widths, including empty and filled fields and selected states. Changes to the shared weekly board and reflection elements also call for relevant cases in `tests/e2e/completed-week-navigation.spec.ts` and `tests/e2e/reflection-simulation.spec.ts`.
