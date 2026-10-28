# LG webOS TV — web app scaffold

**Route:** webOS HTML5 web app → packaged `.ipk` (ares CLI) → LG Seller Lounge → LG QA testing →
approval → LG Content Store ("LG Apps"). The estate web app ports directly; this package is a thin
loader (`index.html` boots `https://interstitiumlabs.dev/?client=webos-tv`, where the shared
codebase serves the 10-foot interface). Navigation must satisfy both input models: Magic Remote
pointer **and** 5-way D-pad focus — LG tests focus management on every screen.

## In this folder
- `appinfo.json` — webOS app manifest per the official reference (webostv.developer.lge.com):
  `id` = `dev.interstitiumlabs.app` (fleet bundle id; reverse-DNS, lowercase — immutable after
  publication), icons 80×80 / 130×130 in-package, `resolution` 1920x1080, brand canvas #050E1B.
- `index.html` — boot/loader.
- `icon-80.png`, `icon-130.png` — in-package icons (used for testing), from the 3D sigil master.
- `icon-400.png` — the store icon uploaded separately in Seller Lounge (auto-resized by LG).
- `splash-1920x1080.png` — splash/background art, same master.

## Submission checklist (Seller Lounge)
1. Accounts: LG account → LG Developer (free, webostv.developer.lge.com) → Seller Lounge
   registration at seller.lgappstv.com with email verification
   (brief: `~/workspace/factory-gates/briefs/lg-webos-seller-enrollment-20261026.md`, lint-clean).
2. Package: `ares-package` this folder → `.ipk`. Test on a real TV in Developer Mode
   (`ares-install`) across webOS versions before submitting — LG's checklist is run against
   multiple webOS generations.
3. Submit: app info + binary + **UX scenario document + self-checklist** (both required by LG's
   approval process) + screenshots (1280×720 class) + content rating.
4. LG QA testing → defects returned as a fix list → resubmit → approval → LG Apps launch.
   No submission fee; third-party guidance puts a clean review cycle at ~5–10 business days
   (LG publishes no fixed SLA; repeated cycles are normal).
5. Payments posture: purchases happen on the estate's own site (account entitlement), the TV app
   signs in. LG offers webOS Pay / its IAP APIs for on-TV purchases — if an on-TV purchase
   surface is ever added, it goes through LG's payment route and is a separate scoped build;
   confirm LG's current paid-function policy at submission (see routes memo risk note).
