> **Latest release:** For the independently isolated, read-only fictional hackathon hosting workflow, follow [Public demo deployment](PUBLIC_DEMO_DEPLOYMENT.md). The historical guidance below concerns earlier local candidates and is not the instructions for the final hosted demo. Never expose an existing Windows development database or server.

# Khidmat AI — protected demonstration deployment plan

Phase 3 modifies frontend presentation only; the following same-origin loopback backend architecture and security restrictions are unchanged. Serve the updated compiled frontend including its public font assets. The Phase 3 cloud candidate is not yet accepted on the owner’s Windows laptop.

**Status:** deployment preparation only. No host, account, domain, database or public deployment has been created. The frozen application is a hackathon prototype for fictional data, not a production welfare service. Deployment requires Hassan's separate approval and verification of a suitable host and access gateway.

## 1. Recommended strategy

Use a **single, owner-controlled Node.js host** (an already-approved computer or private VM) with a dedicated PostgreSQL database. Serve the built React application and NestJS API from one HTTPS origin behind an identity-gated reverse proxy. This keeps the current architecture intact and avoids a serverless rewrite, cross-origin credentials and public database access.

**Only invite approved judges/reviewers to a protected preview.** The access gateway must authenticate visitors before *any* route, including the public-style landing page, request registration, citizen tracking, JavaScript assets and API. The frontend view is otherwise publicly styled, but that is not authorization to expose it anonymously. Keep staff and database credentials private. For staff demonstrations, Hassan signs in privately and operates the portal, or screen-shares the authenticated session; do not publish credentials in README, UI, slides, repository, chat, video, logs or deployment variables visible to reviewers. Give a judge restricted, individually accountable access only after a separate identity/account-management decision.

**No paid service is assumed.** If an existing permitted host, TLS certificate/domain and identity gate are unavailable, do not purchase anything or use an unsecured free tunnel. Run the offline local demonstration instead. No specific hosting provider is endorsed here; a free plan's current terms, payment requirements, persistent database allocation, authentication and access controls must be independently verified before selecting it. A public static deployment alone is not sufficient and would not provide the existing NestJS API.

```text
Approved visitor browser — HTTPS — authenticated gateway
                                    |— / and assets: built React (SPA fallback)
                                    |— /api/v1/*: NestJS, loopback :5341
                                      — private authenticated PostgreSQL: khidmat_ai_demo
                                      — outbound HTTPS: Google Gemini (synthetic form / aggregates only)
```

Do not expose the API's listener or the PostgreSQL socket to the internet independently. Keep only the gateway reachable and enforce ingress restrictions; TLS terminates at that trusted edge. The gateway and backend should run on the same host because the current backend explicitly listens on `127.0.0.1`. If the database is on another private host, require authenticated TLS and a narrow firewall or private network; never allow every source address merely to get a connection working.

## 2. Exact build and routing compatibility

Frozen manifests: React/TypeScript/Vite frontend, NestJS 11.1.6 backend, Prisma 6.19.0, PostgreSQL. The accepted runtime is Node 24 and PostgreSQL 18-series. Backend entry is `dist/main.js`; its start script, not the tsx development launcher, preserves compiled Nest DTO metadata. The frontend calls relative `/api/v1/...` URLs (including authenticated CSV); Vite dev/preview proxy routes /api to local port 5341. A hosted static build needs its own real same-origin reverse proxy, including all /api routes before the SPA fallback.

Build each from the reviewed source and lockfile, in the independent release workspace:

```sh
# In backend/; private configuration supplied only on the approved deployment host
npm ci --no-audit --no-fund
npm run db:generate
npm run build
node --import tsx --test src/*.test.ts
# In frontend/
npm ci --no-audit --no-fund
npm run build
npm test
```

Frontend document root: only frontend/dist. Do not serve backend/, project root, .env files, QA fixtures, source maps with private data, test inboxes, generated logs, PostgreSQL data, Git metadata, or backup archives. Use a SPA fallback for non-API application paths /apply, /track, /privacy, /login and staff pages. Reverse proxy /api/v1 exactly to 127.0.0.1:5341, preserving methods, query strings, JSON request bodies and response statuses. API error responses must never be replaced with index.html. Reject unexpected hostnames and keep CORS same-origin; the existing explicit development CORS allowlist contains only http://localhost:5340 and http://127.0.0.1:5340. Do not change it to wildcard to make multi-origin requests work. Confirm hosted same-origin browser requests including POST/PATCH (and CSV) behave as expected.

Gateway configuration checklist:
- Valid trusted TLS certificate, HTTP redirect to HTTPS, no public backend/DB ingress, access gate fail-closed.
- No anonymous access to static content, API or health response; restrict all paths to the approved identity group. External health monitoring, if any, uses an authenticated/private check.
- No auth tokens, request bodies, private tracking credentials, or provider errors in logs. API responses must not be cached (including public tracking and downloaded receipts).
- Request-body limit around 6 MiB (backend JSON limit), preserving the 4 MiB decoded Vision upload limit; proxy timeout above the API's 25-second Gemini timeout (e.g. 35–45 seconds). At edge, impose separate stricter abuse controls per approved identity and request path; do not trust spoofed forwarded IP headers.
- No unreviewed organization registration, unrestricted public applications, real aid records, or live distribution. Restrict outbound network to required provider/map traffic where feasible. Keep OSM attribution and the offline map fallback intact.
- Staff UI holds the short-lived JWT in sessionStorage. Gateway access is additional, not a substitute for backend RBAC. Review CSP and injection risks before any wider release; do not grant unnecessary origins or turn off backend security.

## 3. Isolated fictional database and credentials

Create a **new, separately authenticated** demo-only PostgreSQL instance/database with no connection to CampusDesk, Polarapt, local Khidmat data or other prior projects. The DB name may be khidmat_ai_demo on the approved private host. Use a dedicated schema owner for the initial one-time Prisma schema synchronization, and a distinct non-superuser runtime role restricted to the required SELECT/INSERT/UPDATE operations in that database; constrain connections and do not grant administrative privileges or other database access. Confirm role privileges and schema ownership before launch. Use password manager/host secret facilities; never embed a password in source or an example shell command.

Private configuration only on host (exact values must be chosen privately):

| Setting | Purpose |
| --- | --- |
| DATABASE_URL | Dedicated fictional database; authenticated connection. Require verified TLS for a separate networked database. Use URL-encoded secrets. |
| JWT_SECRET | New, random high-entropy secret, minimum 32 characters as enforced by backend. Never reuse development or demo keys across environments. |
| DEMO_PASSWORD | New strong local-only/preview-only random password for one-time seed. The current seed uses the same password across all five fictional staff accounts, including the isolation fixture; never distribute that shared password publicly. |
| PORT | 5341; current NestJS service binds to 127.0.0.1. |
| GEMINI_API_KEY | Optional private approved key; backend .env.gemini or host secret only. Never put a key in Vite variables or frontend assets. Restrict provider account quota/budget. |
| GEMINI_MODEL | Optional actual enabled model. Verify availability in the owner's account; current code default is gemini-3.5-flash-lite, not a guarantee of availability. |

Do not copy any local .env or .env.gemini files; create host-specific private configuration and exclude it from all release artifacts. Backend requires DB and JWT configuration; without Gemini the rest of the API remains usable. If no permitted provider key, Vision and Copilot must clearly display unavailable and fall back to manual intake/operational dashboards. A missing provider key is not proof of AI acceptance.

On the **verified empty, fictional database only**, use the locked generated client to initialize the schema with the schema-owner credential:
```sh
npm run db:push
# use the approved restricted runtime configuration after applying schema grants
node dist/seed.js
npm start
```
Before executing, privately verify DATABASE_URL target/database/role and that no existing records or other project resources are reachable. Do not use --force-reset, --accept-data-loss, drop database or overwrite a previous dataset. The seed commits a single fictional transaction, adds three demonstration centers, 30 beneficiaries, 36 requests, demand history, inventory and five fictional staff accounts (four operational roles plus isolation test); it skips an already-seeded demo organization. Do not rerun seed to rotate passwords or repair live data. Remove the seed-only password setting from the running process after the one-time seed; user passwords remain hashed. No email or SMS is sent by this prototype.

Run API as a dedicated least-privilege OS user with a restart supervisor (system service or equivalent), working directory backend/ and private environment. Monitor exit status and private readiness without putting secrets in command arguments or service logs. Do not use the Vite development server as a public production server.

## 4. Preflight acceptance before distributing any preview URL

Use only newly generated fictional names, forms and identifiers; no CNIC, address, medical diagnosis, contact data or real beneficiary record. Before sharing, confirm:

1. TLS passes, gateway denies all anonymous paths and assets; expired/revoked invite is blocked. Private API and DB listeners cannot be reached directly from an external network.
2. Release hashes and lockfiles match reviewed source; compiled frontend+backend and tests pass. No .env, database dumps, keys, credentials, QA records, source-private paths or real data included in public static output.
3. Authenticate the approved operator privately. Verify all four operational roles, denial of anonymous API access, incorrect credential rejection, and cross-organization read/write rejection with isolation fixture. No public sign-up.
4. Test real DB-backed food/ration/medical workflows, duplicate evidence and human decisions, forecast calculations and buffer, map filter reconciliation, command center stock versus forecast alerts, non-PII CSV, private citizen timeline/receipt, allocation transaction and one-time QR redemption. Test wrong reference/key and replay denial.
5. Test synthetic Gemini form extraction and copilot against approved key, including invalid images, timeouts and quota failures. Only send fictional paper image and canonical aggregate copilot facts; never upload real forms. Distinguish real live provider response from deterministic analytics. Leave unverified if provider cannot be reached.
6. Test desktop/mobile layouts, direct deep links, downloadable CSV and delivered-only CSV receipt workflow, Leaflet map attribution and no-network fallback. Check browser network for same-origin API and no keys or raw private data in assets.
7. Restart backend and DB, then verify fictional records remain intact. Scope logs and alerts to this demo. Save a private encrypted synthetic snapshot using a dedicated backup role if host policy permits; test restoration to a separate disposable DB. Destroy only specifically identified disposable preview resources after owner approval; no local/other project resources.
8. Record the exact preview URL, approved audience, actual test outcomes, host limits and expiry. A preview is not an operational welfare service. Keep the owner as operator and shut down/disable public ingress after the event. Do not commit, push, buy, publicly deploy or provision infrastructure without explicit approval.

## 5. Honest release boundary

Good for a controlled fictional hackathon demonstration, not unrestricted production or public registration. Current implementation scopes application queries to authenticated organization but lacks independent database tenant isolation policies and composite tenant relationship constraints; public intake maps to one demo organization. All seeded staff accounts share one password; administrative account lifecycle, MFA, production invitation/recovery, user-managed password rotation, session revocation and audited privileged operations are absent. JWT is 2-hour bearer token in sessionStorage; existing rate limiting is process-local and IP-based, not a durable identity-aware abuse defense. Do not claim that separate database alone proves tenant safety.

Additional production gaps: actual consent/PII handling and retention, secure image storage and deletion policies, backup/recovery operational drill on the selected host, distributed abuse controls, incident response/monitoring, transport and log redaction, stricter input validation/CSRF assessment, accessibility/support policy, independent tenant security review, provider data governance, and responsible AI evaluation. Forecast is a transparent statistical estimate from seeded fictional observations, not a medical/eligibility decision or live field demand. Match/Verify suggestions require human review. A public request form and bearer tracking/QR pass model should undergo independent security and abuse testing before use by real citizens.

**Acceptance evidence currently available:** isolated PostgreSQL/NestJS integration 18 passed, 0 failed, one live Gemini provider check unverified; backend 15/15 unit checks and TypeScript build passed. This does not establish hosted access, DNS/TLS, persistence/restore or live provider operation. Record additional frontend/browser checks separately from the QA report, and perform new hosted verification before claiming a working preview.

## 6. Offline local fallback (recommended if connectivity, approval or cost blocks hosting)

Use Hassan's existing independent Khidmat local project and dedicated fictional PostgreSQL cluster; do not move the DB or alter other projects. Start only the approved local launchers/services (Windows Start-Khidmat.cmd if present, or compiled backend and built Vite preview with localhost API proxy); verify http://127.0.0.1:5341/api/v1/health and open http://127.0.0.1:5340/ in the visible browser. Do not open firewall ports or expose the local app to LAN/internet. Keep login and access codes private; staff demonstrations are operator-controlled.

Run the smoke flow from a clean fictional application: create, duplicate-review, forecast, approve, Match, citizen tracking, QR delivery once and receipt. Use real Gemini only when the API is available; if unavailable, clearly demonstrate editable manual form intake and existing verified synthetic evidence, not invented AI results. Map tiles may need connectivity; use the implemented schematic/offline fallback and charts. Record actual screen evidence in the local environment after passing the current release smoke test; keep a static screenshot/video walkthrough as a separately labeled backup, not a substitute for live acceptance.

No infrastructure cost, account or payment details are required for this fallback. It preserves the isolated working project and avoids exposing any staff or beneficiary credentials.
