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

## shadcn components

Before adding or updating a shared control, check `npx shadcn@latest view <component>` for the configured style and inspect any inherited variants. For existing files, preview `npx shadcn@latest add <component> --diff`. Verify exports, props, sizes and variants against the registry after merging. Preserve local styling, extensions and caller behavior.

## Naming

Before making changes, read and follow [Naming conventions](docs/NAMING-CONVENTIONS.md). Update the guide when introducing or changing shared vocabulary. Preserve compatibility with existing saved weeks and backups.

## Testing

Use [the testing guide](docs/TESTING.md) to select checks by changed behavior and affected callers. Batch related edits. Skip automated tests for documentation, comments and cosmetic or copy-only edits unless they affect behavior or test expectations. Prefer individual cases or files. Run browser tests only for affected browser behavior. Reserve full suites for broad or uncertain impact, release checks or explicit requests.

Avoid repeating passing checks unless relevant inputs changed. Keep passing output brief, preserve failure details and explain any expansion to a full suite. Report what was checked or why tests were skipped.

## Efficiency

- Keep exploration proportional to the change. Search for relevant symbols and documentation sections before reading entire files.
- Reuse context from the conversation when it is still current.
- Avoid unrelated refactoring, cleanup and dependency changes. Update only affected documentation entries.
- Limit command output to relevant information while preserving errors and diagnostic details.
- Keep final responses concise. Summarize changes, verification and outstanding concerns. Explain implementation details when requested or needed to understand a decision.
