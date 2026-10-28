# Android TV / Google TV (Sony BRAVIA, TCL, Philips, Hisense Google TV, Shield…) — coordination note

**Owner of this build:** the Amazon coordinator's Google Play sibling track — the SAME Play APK
serves phones/tablets **and** Android TV. This folder holds only the TV-specific assets and
requirements so the Play build ships TV-ready in one pass; the Play Console enrollment brief is
NOT duplicated here.

## TV requirements the Play build must carry (Google, developer.android.com TV quality docs)
- Main TV activity declared with `CATEGORY_LEANBACK_LAUNCHER`; app must NOT require a touchscreen
  (`android.hardware.touchscreen` `required="false"`); landscape throughout.
- Home-screen banner 320×180 px (xhdpi, includes the app name) — `banner-320x180.png` in this
  folder, generated from the standardized 3D sigil master (+ a ≥160×160 launcher icon).
- Full 5-way D-pad navigation with an always-obvious focus state; overscan-safe layout
  (nothing clipped at screen edges); no dependence on a remote Menu button.
- In Play Console: opt in to Android TV distribution + TV screenshots in the listing; Google then
  runs a **separate TV App Quality review** — TV approval is independent of phone approval.
- Digital goods: Google Play's billing system is the default requirement for in-app digital
  purchases, with region-dependent alternative-billing programs; external purchase linking inside
  the app is restricted by Play policy. The estate pattern (buy on the web, sign in on TV) must be
  confirmed against current Play policy at submission — the Play-track coordinator carries that
  assessment; this note flags it so the TV opt-in never ships a purchase surface by accident.

## Coverage note
Sony BRAVIA runs Android TV/Google TV → covered by this build. Philips and newer Hisense/TCL
Google TV models likewise. Hisense VIDAA models and TCL Roku TV models are covered by the VIDAA
(partner) and Roku rows of the ubiquity matrix respectively — one fleet, no orphan screens.
