# Roku — SDK channel (SceneGraph / BrightScript)

**Route:** Roku Developer Program (free enrollment) → SDK channel. Direct Publisher no longer
exists for new channels (sunset Jan 2024) — see `FEED-SPEC.md` for the full finding and the
feed-driven design that replaces it.

## In this folder
- `FEED-SPEC.md` — feed format, catalog mapping, and the Roku Pay / on-device-auth constraints that shape the build.
- `feed.json` — scaffold content feed (Direct Publisher JSON format) mapping the estate catalog: Undocumented Lab open tier + Lead-5 previews.
- `poster-540x405.png`, `splash-1920x1080.png` — store/splash art from the standardized 3D logo master.

## Build notes
- SceneGraph app reads `feed.json` (hosted on the estate) as its content source; video playback via the Video node.
- Remote-first: 5-way D-pad navigation, always-visible focus, overscan-safe layout, low-memory image discipline (Roku's low-end players have tight RAM ceilings — no oversized artwork in grids).
- Enrollment brief: `~/workspace/factory-gates/briefs/roku-developer-enrollment-20261026.md` (lint-clean).
  Developer enrollment is free; **Partner Payouts** enrollment (required only to monetize via Roku Pay)
  stops at the W-9 tax-form step — that step is the named owner step (see brief HANDOFF SPOT).
