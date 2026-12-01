# Checkpoints

Honest log of the autonomous build. Each entry: what exists, how I checked it, what is weak.
Newest first. Branch: `build-now-tracker`. Plan: `../plans/build-phases-shelton.md`.

## CP0: Scaffold
**Built:** Next.js 16 (App Router) + React 19 + TypeScript project in `build-now-tracker/`. Layout
shell (top bar, left nav with the nine phases, town switcher), global styles ported from the
prototype, shared types (`src/lib/types.ts`), town list.

**Checked:** `npm run build`, `npm run lint`, `tsc --noEmit` all pass.

**Weak / not done:** Only a placeholder home page. Nothing reads real data yet. Nav links point
to routes that do not exist yet (they 404 until B1 to B5). Have not looked at it in a browser yet.

**Next:** B1, the scoreboard with real numbers from Erin's spreadsheet.
