# Interstitium Labs — native Linux app (Tauri v2 / Rust)

Owner orders: Oct 26 13:18 EDT — "on Linux platforms natively, on all Linux platforms, natively optimized, including Steam." The estate builds in Rust at full parity (owner doctrine), so the Linux shell is **Tauri**, not Electron: a small Rust binary driving the system WebKitGTK webview, with real native integration — system tray, native notifications, `interstitiumlabs://` deep links, single-instance focus, and a bundled offline boot page (`dist/index.html`) that hands off to the live app. Electron is the named fallback only if a future feature needs Chromium parity the system webview cannot give.

- **Identifier:** `dev.interstitiumlabs.app` (fleet-wide, same as the Capacitor builds)
- **Name:** Interstitium Labs · **Category:** Education
- **Icon:** `src-tauri/icons/icon.png` — the standardized 3D sigil master (1024×1024)
- **Window:** opens on the link spine, `https://interstitiumlabs.dev/start/`
- **Canonical facts (server-side truth, never forked into the shell):** 671 programs · 32 courses; ladder $249 single · $549 bundle · $999 Lifetime All-Access; the Undocumented Lab is the only free offer.

## Build
```bash
# deps (Debian/Ubuntu): libwebkit2gtk-4.1-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev
cargo install tauri-cli --version '^2'   # or use an existing cargo-tauri
cd src-tauri && cargo tauri build       # emits .deb, .rpm, AppImage per tauri.conf.json targets
```
Config is verified to parse (JSON + TOML checked at scaffold time); the first full compile is factory work on the Linux build host (this scaffold was written on the VM without a Tauri toolchain run — see the coordinator report for what was and was not executed).

## Distribution (all free unless named)
| Channel | Route | Cost | Notes |
|---|---|---|---|
| Direct download | Estate site hosts the `.deb` / `.rpm` / `.AppImage` from the build | $0 | The spine every other channel points back to |
| Flathub | `packaging/dev.interstitiumlabs.app.yml` + metainfo + desktop file; submission via the Flathub new-app flow on GitHub | $0 | Review tests buildability from source + metainfo quality; the native-integration set above is what separates this from a rejected "website bookmark" app |
| Snap Store | `packaging/snapcraft.yaml`; `snapcraft register interstitium-labs`, upload, release to stable | $0 | Strict confinement; store name registration is first-come — register early even before the first upload |
| AUR (Arch) | PKGBUILD packaging the released `.deb`/AppImage (or a `-bin` package) + an AUR account; maintained by hand | $0 | Notes only — the AUR is community-maintained; a `interstitium-labs-bin` PKGBUILD ships with the first release |
| Steam | The same Linux build, uploaded via SteamPipe as a **Software** title in Valve's accepted **Educational & Tutorials** non-game category | **US$100 Steam Direct Fee per app** (named fee — see the enrollment brief) | See `../../ubiquity-extension/LINUX-STEAM.md` for the full Steam assessment: fee verification, the advertising-model prohibition (our paywall model complies — purchases happen on the web, nothing ad-based), and Steam Deck notes |

## Steam Deck
The Deck is a Linux machine: this build installs and runs in Desktop Mode unchanged. Valve's Deck Verified badge program is built for games; a Software title's honest Deck surface is "native Linux build, installable on Deck" — no separate enrollment door exists for it, and the matrix records it exactly that way.
