# Interstitium Labs — iOS app (Capacitor shell)

- **Bundle ID:** `dev.interstitiumlabs.app` · **Name:** Interstitium Labs
- **Mode:** Capacitor 7 live-URL shell over https://interstitiumlabs.dev, with a bundled offline/boot fallback in `www/`.
- **Assets:** `resources/icon.png` (canonical 3D sigil, 1024×1024 — exact App Store icon size), `resources/splash.png` / `splash-dark.png` (2732×2732, sigil centered on its own background #050e1b / black).

## Linux-verifiable (done here)
`capacitor.config.ts` parses; `npx cap add ios` generates the Xcode project; `npx cap sync ios` copies web assets + config into it. Those steps run on any OS.

## Requires a Mac (or Mac CI) — queued, see ../GOAL.md "The Mac gap"
1. `npx @capacitor/assets generate --ios` (per-size icon/splash sets) — or let Xcode's asset catalog take the 1024 icon directly.
2. Open `ios/App/App.xcworkspace` in Xcode → set Team (from the completed Apple Developer enrollment) → signing (Apple Distribution cert + App Store profile).
3. Archive → upload via Xcode Organizer / Transporter / App Store Connect API key (`xcrun altool`/fastlane deliver).
4. TestFlight run on a physical iPhone before any review submission.

No step before enrollment completion can produce a signed build: the Team ID and certificates exist only after the Apple Developer Program membership is active.

---

## Repository note

Full source of the IL OBD-II Scanner app (Android application id `dev.interstitiumlabs.obd`), recovered from the P920 workstation build tree (`E:\Hana\build\obd-app`) and uploaded 2026-10-28 under the estate GitHub charter (owner order: all projects to GitHub, private). Build outputs, `node_modules`, and Gradle caches are excluded by `.gitignore`. The `.github/workflows/ios-build.yml` file is a local-only remainder: the current GitHub token lacks the `workflow` scope, so workflow files cannot be pushed through this route.
