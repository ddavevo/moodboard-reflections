<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project documentation

When changing components, props, state, refs, data structures or save behavior, update the relevant entries in docs/COMPONENTS.md, docs/DATA-DICTIONARY.md and docs/HOW-IT-WORKS.md alongside the code. Keep nearby comments accurate and explain unfamiliar names in plain English.

Keep a structured file header in each app TypeScript file. Explain its purpose, inputs or props, local state and refs, outputs or callbacks, save path and callers where applicable. Use the WeeklyTakeaway header as a component example.

## Naming

Use WeeklyBoard for the homepage and SortingBoard for the interactive model. Use selected for temporary choices and prioritized for ranked groups or pins. Keep each group's ordered prioritizedPinIds separate from the weekly prioritizedPinIdSet. Use on-prefixed callback props and descriptive names for records. The conventional event parameter e is fine. Preserve compatibility when changing stored data.
