# Final release — local and hosted browser acceptance

**Scope:** Exact final release source in an independent cloud workspace, real NestJS/PostgreSQL disposable fictional data only. Private local preview and hosted read-only demo are distinct. No user databases, API keys, credentials, real beneficiary information, repository pushes, or external deployment were used in these tests.

## Build / environment

- Private local production build: index-CPCMk_kR.js, local Vite 5360 + API 5361 + disposable PostgreSQL.
- Hosted production candidate: separate frontend/API synthetic HTTPS origins with generated test certificate, TLS PostgreSQL and SELECT-only application role. Public signup/application/tracking disabled. No public domain, actual cloud deployment or external provider verification implied.
- Real unauthorized and permitted API acceptance, data invariance and runtime privilege tests tracked separately by security QA. Completed browser checks: **233 (162 private + 71 hosted), zero failures in completed final suites**. Supplemental role suite was rerun after login rate limiting correctly stopped it following shared traffic, with 9/9 passing on a separately recovered disposable fixture and fresh API.
- Browser screenshots are actual rendered fictional workflows. Omit diagnostic screenshots of browser error pages from user-facing acceptance evidence; never include private login passwords, tracking secrets, pass tokens or browser profiles.

## Browser suites

| Scope | Result | Evidence |
|---|---|---|
| Private local baseline public/staff and responsive prior functionality | 82 PASS, 0 FAIL | security/local-qa/baseline-browser-result.txt |
| Private local finance actual UI | 48 PASS, 0 FAIL | security/local-qa/finance-browser-result.txt |
| Private staff authentication and case/distribution/audit lifecycle | 17 PASS, 0 FAIL | security/local-qa/private-staff-browser-result.txt |
| Private citizen application and tracking | 6 PASS, 0 FAIL | security/local-qa/private-citizen-browser-result.txt |
| Private Intake/Verifier/Distribution access | 9 PASS, 0 FAIL on fresh API; initial attempt received actual 429 after earlier suites | security/local-roles-rerun/private-roles-browser-result.txt |
| Hosted Judge access and read-only UI | 71 PASS, 0 FAIL | security/hosted-qa/hosted-browser-result.txt |

Initial hosted synthetic Chromium navigation returned `net::ERR_EMPTY_RESPONSE` before any HTTP response/API call/document mount. Generated-CA curl confirmed both synthetic HTTPS origins reachable and hosted API acceptance passed. The isolated transport issue was resolved with explicit Chromium direct-proxy flags; no product code change. Subsequent synthetic HTTPS home loaded in secure browser context, exact hosted asset index-CKR5rZlA.js, real cross-origin OPTIONS 204 and GET 200. Full 71-check browser run passed. All 15 database table row hashes before/after hosted browser remained identical. This proves final hosted-mode behavior in disposable local HTTPS simulation, not a public Vercel deployment or real DNS/provider reliability.

## Test boundaries

- Native physical QR-camera permission/hardware and live external map tile reachability are not proven by headless browser tests.
- Upstream Gemini is disabled in public demo. Private isolated browser tests can verify provider-unavailable behavior, upload and UI; no secret/configured Gemini key was used for final release QA. Prior owner-confirmed local Gemini verification is separately documented.
- Clipboard success and denial fallback are tested by observing a browser Clipboard API simulation; no physical Windows clipboard or mobile browser hardware claim.
- Printed receipts remain private-local only; judge has read-only detail without print/export controls. Local print invocation and PDF rendering do not represent a fiscal receipt or external payment processing.

## What the passing browser suites verified

- Private baseline 82: existing public/citizen routes in local mode and staff routes at 1440/820/390/320, actual Admin/Distribution auth, dashboard record reconciliation, local font, reduced motion, map filters and offline center fallback, aggregate CSV, persisted forecast buffer, invalid manual QR rejection, provider-unavailable UI and no invented extraction, existing role restrictions.
- Private finance 48: fictional donor and campaign creation, exact cash/bank/in-kind postings, invalid amount and restricted purpose validation, original receipt and print rendering, unaffordable expense denial, real expense and immutable reversal, exact aggregate balance reconciliation, donor search/details/edit, real monthly chart and CSV, all seven finance tabs across desktop/tablet/mobile widths, Urdu/RTL and Distribution deep-link/API denial. No payment was executed.
- Private staff 17: responsive login, inline invalid-email validation without API mutation, password show/hide, invalid credential rejection and real Admin login, persisted decision rationale, actual allocation, QR pass reissue, reservation ledger and audit details, wrong-password session revocation denied and confirmed all-device revocation succeeded.
- Private citizen 6: working local form in mobile, real synthetic application submission, private tracking credentials issued (never exposed), wrong secret denied, correct private status/timeline/pickup center, English/Urdu mobile and actual API POST census.
- Private role smoke 9: real Intake, Verifier, Distribution sign-ins, direct finance-route and real API denial for all three, authorized request intake form, duplicate review workspace and manual/camera verification workspace. Fresh recovered fixture retained prior fictional data and reset only process rate-window state. Physical camera use remains unverified.
- Hosted judge 71: synthetic HTTPS secure context and exact asset; public application/tracking gates at all four widths; login validation/show-hide, copied fictional public demo email and clipboard-denied password selectable fallback, real one-click sign in; all 14 approved pages desktop/mobile; actual request, duplicate, forecast, finance donor detail and read-only receipt, absence of mutation/privileged export/print controls, forbidden direct routes redirected, no write requests beyond login, role-specific sidebar, Urdu across major modules with RTL mobile drawer open/close, successful logout, no uncaught browser errors. Every table hash unchanged throughout actual browser execution. Hosted static UI shown to judges is read-only and no private enrollment or AI provider is exposed.

Initial browser transport and supplemental rate-limit evidence remain available as diagnostics, not counted as successful executions; later rerun status explicitly documented.
