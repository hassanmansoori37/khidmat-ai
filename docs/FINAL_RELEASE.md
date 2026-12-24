# Khidmat AI — final hackathon release evidence

## Acceptance scope

The owner confirmed Phase 5 Windows installation at 5370, 38/38 backend and 9/9 frontend tests, both production builds, real Gemini Vision/Copilot, finance reconciliation and isolated database migration. This release candidate was developed from that exact source snapshot in a separate cloud workspace. No Windows data, local secrets or unrelated project has been copied, migrated or modified.

The cloud candidate introduces a polished login with accessible password visibility, validation/loading, visible **dedicated fictional Judge Demo Access**, copy controls and real one-click authentication. Major English/Urdu labels, status information and RTL behavior are improved, not advertised as full localization.

Public hosted mode is explicitly fictional and read-only. The judge sees database-backed dashboard, forecast, map, inventory, fictional request/beneficiary/verification projections and synthetic donor, campaign and finance views. The API denies mutations, staff logins, public collection/tracking, AI and private routes; UI hides unavailable actions. Local private officer and citizen workflows remain functional. Hosted mode rejects any Gemini key; real Gemini Vision/Copilot were verified by the owner in private Phase 5 and are not claimed as public features.

## Actual cloud checks

| Verification | Result |
|---|---:|
| Backend TypeScript build and Prisma generation | PASS |
| Backend unit tests | 42/42 |
| Frontend TypeScript and production build | PASS |
| Frontend unit tests | 11/11 |
| Deployment bootstrap helper tests | 4/4 |
| Prior local workflows in a fresh actual PostgreSQL/API/browser environment | 82/82 |
| Local real finance workflow browser suite | 48/48 |
| Local private staff workflows browser suite | 17/17 |
| Local citizen request/private tracking browser suite | 6/6 |
| Local Intake, Verifier and Distribution role smoke, separate rate window | 9/9 |
| Hosted-mode browser suite on separate synthetic HTTPS origins, actual NestJS and PostgreSQL TLS | 71/71 |
| Hosted-mode grouped adversarial API checks | 11/11 |
| Fail-closed unsafe startup scenarios | 12/12 |
| Hosted runtime fixture | Sole synthetic Judge account; SELECT-only non-owner role; real TLS; all 15 table hashes unchanged throughout API/browser abuse checks |
| Frontend production static asset secret scan | No credential-shaped matches |
| Candidate source scan | Test/example matches manually distinguished; no detected private credential patterns; no private artifact files |
| Runtime dependency audit | 0 findings in tested pruned runtime; 4 high advisories remain in deferred Prisma CLI/config toolchain (not included in runtime) |
| Frontend dependency audit | 0 findings |

Local browser suites total 162 passing checks; separate hosted-mode browser suite has 71. The role suite initially encountered the intentional login rate limit after the preceding suites; a clean isolated retry passed 9/9 without changing rate limits. These are independent grouped suites and test scopes, not a production audit or unique combined coverage figure. Cloud Gemini remains unavailable without a private key. Public mode intentionally disallows live AI.

## Deployment safety

New configuration provides an explicit hosted-only mode, separate verified-TLS database, exact HTTPS origin, one-time fresh-database bootstrap, reviewed additive migrations, restrictive runtime grants and no provider/private staff secrets. The Vercel frontend build refuses missing explicit demo mode or invalid API origin and enforces API-specific CSP. A production-container equivalent prune/import check passed, but a real Docker image builder and proof on the external providers are separate requirements.

No production readiness, hosted deployment, GitHub publication, or external-provider health is implied by local/synthetic HTTPS checks. Actual provider account authorization and external hosted acceptance must be verified separately before sharing a live URL.

See [deployment guide](PUBLIC_DEMO_DEPLOYMENT.md) and [Phase 5 report](PHASE5_REPORT.md). For submission, use the approved private local Phase 5 installation as the fully functional fallback until the public demonstration is confirmed end-to-end.

## Known limitations

- Actual provider deployment, external DNS/HTTPS, external DB bootstrap using psql, registry container/image build, free-plan account limits and external browser tests require real provider verification.
- Public judge interface is intentionally read-only with no public personal-data collection, payment/inventory mutations, private staff login or live Gemini access.
- Cloud testing has no owner Gemini key. Real provider integrations were verified by the owner on the separate Phase 5 Windows candidate.
- Urdu coverage is improved but not guaranteed exhaustive; data names and some generated/errors/method strings may remain English. Device camera and external map tile availability not guaranteed. 
- No full GL, actual donations/payment processing, tax certification, real welfare service, independent tenant isolation/production security certification, real organization onboarding, distributed public quota guarantees or commercial deployment approval.

## Hosted adapter update

After the independent 233 browser checks, the separate hosted adapter and narrow Neon-specific transport proof were reviewed. Latest backend build and 45/45 tests passed; ordinary PostgreSQL live adapter regression, post-prune checks and targeted production dependency audit (zero findings) passed. Official Neon proxy documentation and actual protected diagnostic verified client encryption, authorized certificate and exact DB/owner identity. The dedicated Neon Free database baseline plus both additive migrations applied successfully. The initial seed transaction rolled back to zero rows across all 15 reviewed tables; only a guarded seed resume is permitted. External production verification remains a separate step. See [Neon/Vercel release](NEON_VERCEL_RELEASE.md).

## Live release — December 25, before 05:00 PKT

- Frontend: https://khidmat-ai-pakistan.vercel.app/ — Vercel Hobby noncommercial fictional demo.
- Backend: https://khidmat-ai-pakistan-api.vercel.app/api/v1/health — real status ok, database connected, Gemini disabled in public mode.
- Neon Free dedicated fictional database: all three migrations passed, judge-only seed passed; SELECT-only non-owner runtime role, exact TLS client/identity and fictional fixture verification passed. Neon requires plaintext password initialization over verified TLS rather than a pre-hashed verifier; targeted matching role-command query statistics cleanup passed, temporary preview owner/runtime credentials removed. Future role rotation through provider control plane is recommended.
- Live external API smoke: 22/22 passed (health, Judge real sign-in and restricted role, overview/map category filters/forecast/finance/donor/request/beneficiary reads, unauthorized finance rejection, six mutation/private/AI denies, exact origin and untrusted CORS denial).
- Actual live Chrome: homepage, judge one-click sign-in, database-backed dashboard 18 requests/18 beneficiaries, three welfare centers and six loaded OpenStreetMap tiles, Food filter 18 to 6 requests.
- Public mode remains fictional/read-only. Real Gemini and full mutation workflows remain on private accepted local release only. No commercial production certification or paid resources.
