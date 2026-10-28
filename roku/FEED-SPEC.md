# Roku content feed — spec (feed-driven SceneGraph SDK channel)

**Status of the route (researched 2026-10-26):** Roku **Direct Publisher is discontinued** — new
Direct Publisher channels were blocked from July 2023 and all remaining Direct Publisher channels
were removed from the platform in January 2024. There is NO no-code feed-publishing route for a
new channel. The only route is an **SDK channel** (SceneGraph UI + BrightScript).

The Direct Publisher **JSON feed format is still the right content model**: Roku's own
SceneGraph feed/template patterns consume a feed in this format as the channel's content source,
so `feed.json` in this folder is authored in that format and maps the estate catalog for the SDK
build. Known template limits to design around: the Roku conversion template route supports feeds
up to ~500 KB and does **not** support payments or video ads — a full custom SDK build is required
for Roku Pay, which the monetization model below needs only if purchases are ever sold on-device.

## Feed → estate catalog mapping

| Feed element | Estate source |
|---|---|
| `providerName` | "Interstitium Labs" (fixed) |
| Category "Start Free — The Undocumented Lab" | The one free-forever offer; open tier, no sign-in wall for the intro item |
| Category "Certification Prep — Job-Required" | Lead certification programs (Security+ first — posting-evidence #1) |
| Category "AI Engineering" | IL-12 AI Engineering (flagship, 1,080 modules) |
| Category "Degree Programs" | Degree-Map tracks (MS in Data Analytics first; degree copy sells the track — a study companion, confers no accredited degree) |
| Each `shortFormVideo` | A program **preview** (free) — full programs are NOT feed items; they unlock server-side by account entitlement after **on-device** sign-in |
| `content.videos[].url` | GENERATED at build time from the live catalog's real preview/lecture video files — the URLs in `feed.json` are scaffold placeholders under `/tv/streams/` and must be replaced by the generator, never hand-guessed |
| `thumbnail` | GENERATED 800×450 from the program's canonical preview art (3D-logo branding standard) — scaffold placeholders under `/tv/thumbs/` |

## Monetization model under Roku certification rules (hard constraints)

- Roku certification (current criteria, Oct 2026): apps offering subscriptions/one-time purchases
  **must implement Roku Pay**; paid apps **may not** use an alternate billing service, link to one,
  or steer customers to buy access off-platform. (developer.roku.com — monetization + certification docs)
- Sign-up/sign-in must complete **on-device**; external web sign-in, activation-code/rendezvous
  linking, and off-device promotional links in the auth flow are **prohibited**. The Request for
  Information (RFI) screen must be offered in sign-up/sign-in flows.
- Therefore the channel's v1 design is: **free previews + on-device sign-in to an existing
  Interstitium Labs account** (entitlements honored server-side), with **no purchase surface and
  no purchase links on-device**. Any future on-Roku selling = Roku Pay products created in the
  Developer Dashboard, mapped to the estate's offers ($249 / $549 / $999), and is a separate,
  explicitly-scoped build. FLAG for the certification conversation: the "existing subscriber
  signs in" pattern is the standard SVOD pattern, but Roku's current criteria text is strict —
  confirm acceptance with Roku certification before the full SDK build is finalized.

## Assets in this folder

- `poster-540x405.png` — channel poster (Streaming Store), generated from the standardized 3D sigil master.
- `splash-1920x1080.png` — splash screen, same master (compressed to ~300 KB class; final pass at packaging).
- Screenshots (1920×1080) are captured from the built channel at SDK test time — not scaffolded.
