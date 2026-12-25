# Khidmat AI — isolated post-submission polish candidate

> **Not deployed and not part of the hackathon submission.** The live judge demonstration and public GitHub main/tag remain on the verified submitted release. Organizer authorization is required before any update after the official submission deadline.

## Scope and release protection

- Exact accepted baseline: `68d23a6e4a7c98d94b96165bbba9e790dcd91491`, public release tag `v1.0.1-hackathon-live`.
- Public website: https://khidmat-ai-pakistan.vercel.app/
- Backend health: https://khidmat-ai-pakistan-api.vercel.app/api/v1/health
- GitHub: https://github.com/hassanmansoori37/khidmat-ai
- Independent read-only audit confirmed public frontend HTTP 200, backend HTTP 200/database connected and the exact tag; browser displayed the live database-backed map and OpenStreetMap tiles. A later cloud-shell request timed out without a response; no real service outage was established.
- No production changes, database migration/seed/reset, Git commit/push, permission expansion, hosting purchase or private credential transfer. Backend source, schema and both package locks remain byte-identical. The candidate uses synthetic disposable testing databases, not the public or Windows working database.

## Implemented improvements

| Area | Implementation |
|---|---|
| Public landing and scope | Clear fictional/read-only badge and judge-first links for hosted mode. Private local intake and tracking remain available only where authorized. Honest feature descriptions. |
| Judge authentication UX | Dedicated displayed demo credentials, copy and real one-click login, show/hide password, accessible field errors and retry for unavailable demo metadata. Private staff email/password form preserved for local roles. |
| Urdu and responsive | Expanded frontend UI copy for public/login/staff map/dashboard/forecast/verify/inventory/finance, Noto Sans Arabic font with included OFL license, persistent pre-paint language/RTL, bilingual statuses, responsive drawer, table and dialog. Dynamic record content and identifiers are not translated. Coverage is improved; not an independently proven complete translation of every possible server message. |
| AI judge workflow | Read-only guide clearly shows the existing supplied fictional paper form and **manual illustrative transcription, not Gemini output**. Direct links to actual Verify, Predict and map; explains private-only Vision and Copilot. No fake AI calls, no public uploads, no privileged data or writes. |
| Verify/Predict/Command Center | Clearer matching review labels, actual charts with accessible value labels, per-center estimates/shortage summaries and transparent historical observations, uncertainty/planning buffer. Statistical forecast not presented as generative AI. |
| Karachi map | Actual database-provided center coordinates, numbered selected marker styling, keyboard-accessible real SVG markers, fit-visible-centers control, responsive Leaflet coordinate pane and Urdu label adjustments. Category/date filters, stock and shortage facts remain real. OpenStreetMap attribution retained and real-coordinate fallback disclosed. |
| Finance | Urdu dates, months and status, precise PKR formatting, Urdu/Arabic numeral to exact-decimal string normalization, server-provided monthly balance/in-kind counts, RTL tables and bounded dialogs. No ledger, monetary calculation, permission or backend mutation change. |
| Documentation | Challenge-focused workflow overview, accurate AI-assistance disclosure, judge demo limits, preserved release link, explicit future scope and production gates. |

## Actual verification

Final exact candidate (frontend entry `index-DXm_yClp.js`, SHA-256 `a6f964227a8cf578597475329c87fd482475aad2dfd420d16e3c76dc88e66275`):

| Check | Actual result |
|---|---|
| Backend build and unit tests | PASS; 45/45 |
| Frontend type checking, production build and unit tests | PASS; 12/12 |
| Real isolated PostgreSQL/NestJS API regression | 15/15 |
| Original browser workflow regression (desktop, tablet, mobile; 320–1440 px) | 82/82 |
| Real finance workflows, permissions, decimal arithmetic, reversal, CSV and responsive layout | 48/48 |
| Intelligence/map keyboard, actual marker positions, filters, fallback, Urdu localization | 14/14 distinct checks; one initial test-harness selector failure was corrected and independently rerun |
| Judge-login/guide, private route restrictions and RTL browser journeys | 25/25 |
| Separate hosted-shaped two-origin HTTPS browser test, SELECT-only fictional PostgreSQL runtime | 12/12; all 15 canonical table hashes unchanged |
| Public asset credential/private-artifact scan | 15 emitted assets, no flagged patterns |

**169/169 local real browser checks passed on the final candidate**, plus 12/12 hosted-shaped checks. A separate finance fixture UI suite passed 28 route/viewport combinations; this is not another real backend suite. Both builds passed. The local backend is unchanged; the test scope excludes physical camera permission/device checks and real Gemini calls in this environment. See `docs/evidence/POST_SUBMISSION_QA.txt` for the sanitized acceptance evidence.

### Live connectivity incident, 05:17–05:18 PKT, 25 Dec 2026

The owner reported "Failed to fetch" during live judge login. An independent fresh browser session successfully opened the submitted domain, clicked the actual one-click Judge Demo login and reached the real `/staff` dashboard, including its recorded-aid KPI. The exact login OPTIONS preflight returned HTTP 204 with the correct frontend origin, permitted Content-Type/Authorization and POST. API health returned HTTP 200 with database connected. The public frontend returned HTTP 200. Earlier shell requests had timed out and the owner's local network/browser was not independently observed. No persistent deployment/API URL/CORS fault was reproduced by these checks. Do not describe the owner's device as fixed or infer the precise cause. No production code, settings, CORS rules or database changes were necessary or performed. If it recurs, check the API health URL directly from the failing device, then retry the live login in a fresh/incognito browser or another network. Preserve the official submission until organizer permission.

## Known boundaries and deferred work

- Existing accepted Phase 5 Windows owner reports confirmed real Gemini Vision and Copilot. The cloud candidate has no Gemini key and cannot reverify those live calls. Provider-unavailable handling remains honest; the public guide is not a recorded model result.
- The candidate's isolated browser environment may block OSM tile requests; fallback displays actual center coordinates. The submitted live browser previously verified actual OSM tiles. Device QR camera remains environment-dependent.
- Public read-only remains enforced by the unchanged backend with a restricted synthetic account. Staff writes, private data collection, tokens/QR distribution, AI model calls and financial actions are private-only workflows.
- Phase 6 staff/volunteer/branch administration, validated invitations/account lifecycle and assignments; Phase 7 expanded reporting/notifications; Phase 8 organization onboarding/tenant administration and settings require scoped schemas, RBAC, migration plans and independent tests. They are deferred rather than invented or introduced unsafely. Existing overview, map/forecast/stock alerts, ledger, donor/campaign and localized reports remain functional within existing scope.
- No mandatory Prisma CLI major upgrade during the event. Full backend lock contains four high development/optional-toolchain advisory nodes; the audited pruned production-runtime and frontend locks had zero findings. The backend was unchanged.
- This is a fictional hackathon prototype and is not independently certified for commercial deployment or processing real welfare records.

## 90–120 second demonstration (use submitted live release)

Open the live landing, choose Staff login → Judge Demo Access → one-click login. Show live request/beneficiary totals and categories, Explainable Verify, center-level Predict demand and shortages, Karachi map (toggle food/ration), and donor/finance overview. If the private local demo actually works, show the supplied fictional sample in Gemini Vision for human confirmation and/or Copilot. Never expose actual staff credentials, API keys, tracking secrets or QR tokens. If Gemini or map tiles are unavailable, explain the truthful fallback rather than presenting fabricated output. End with “Right aid. Right person. Right time.” Disclose AI-assisted development, actual team contributions and fictional public mode.
