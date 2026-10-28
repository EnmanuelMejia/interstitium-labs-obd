# Samsung Tizen TV — web app scaffold

**Route:** Tizen HTML5 web app → signed `.wgt` → Samsung Apps TV Seller Office → certification →
Samsung Apps (Smart Hub). The estate web app ports directly; this package is a thin hosted shell
(`index.html` boots `https://interstitiumlabs.dev/?client=tizen-tv`, where the shared codebase
serves the 10-foot, remote-navigable interface — focus-visible D-pad navigation is a certification
requirement under Samsung's UX/Launch checklists).

## In this folder
- `config.xml` — Tizen widget configuration (W3C widget + `tizen:` namespace; TV profile).
  SCAFFOLD VALUES: `package="ILTV000001"` and the application id are finalized at Seller Office
  registration and bound to the Samsung certificate used to sign the `.wgt`. Update both here and
  re-sign in the same change — a mismatched id is the classic update-blocker.
- `index.html` — boot/loader (brand canvas #050E1B, canonical counts line).
- `icon-512x423.png` — in-package TV app icon (Seller Office spec), from the standardized 3D sigil master.
- `logo-1920x1080.png` — Seller Office logo asset (1920×1080). At ~305 KB it sits at Samsung's
  ~300 KB asset cap: run one more compression pass at packaging time before upload.
- `icon-1024.png` — square master crop used by the boot screen.

## Submission checklist (Seller Office)
1. Accounts: Samsung account → Samsung Developer registration → TV Seller Office sign-up
   (brief: `~/workspace/factory-gates/briefs/samsung-tv-seller-enrollment-20261026.md`, lint-clean).
2. Partnership: a **partner group** distributes in all countries incl. the US; a non-partner
   (public) group is region-limited. Request partnership in Seller Office (prior agreement with a
   Samsung Content Manager is Samsung's stated path — see the routes memo). The US is the estate's
   home region, so a public group can start US-only while the partnership request proceeds.
3. Billing declaration (Applications → Billing Info): select **3rd Party Billing**
   (subscription-based) — the estate's own checkout. Do NOT select Samsung Checkout (that route
   requires DPI product registration + sandbox IAP testing before submission).
4. Register app → upload signed `.wgt` → run the Auto Pre-Test (Launch Checklist cases) → submit
   for certification → resolve defects via the 1:1 Q&A board → publish. Plan ~2–3 weeks
   end-to-end (integrator guidance; Samsung publishes no fixed SLA).
5. Store assets still owed at packaging: 4 screenshots (1920×1080 or 1280×720, captured from the
   TV UI on a real set/emulator), the submission document Seller Office requests, and English
   store description (canonical copy — 671 programs · 32 courses; $249/$549/$999; Undocumented
   Lab free forever).
