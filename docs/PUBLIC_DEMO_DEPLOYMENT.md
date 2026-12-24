# Khidmat AI — constrained hosted hackathon judge release

**Scope:** a separate, read-only, fictional-data demonstration for hackathon judging. This is not a real welfare service, commercial production deployment, public intake system or proof of independent multi-tenant security. The accepted full local Phase 5 version remains the owner-controlled live demonstration for Gemini Vision, Copilot, real request creation, allocations, QR/manual distribution and financial mutations. None of those writes/provider calls is permitted in this public mode.

The configuration deliberately requires an isolated database containing only fictional judge records, an authenticated TLS connection and a distinct non-owner runtime role with read-only table access. A public judge account is intentionally low privilege and not an Admin credential. Never migrate existing Khidmat, CampusDesk, Polarapt or any real data. Never use the owner's local Admin, PostgreSQL, JWT or Gemini credentials. Nothing in this document grants permission to purchase, enter payment details, create paid resources, expose privileged credentials or commercialize the free deployment.

## Architecture and free-provider constraints

- **Frontend:** Vercel Hobby static Vite build for the **noncommercial hackathon demonstration only**. Vercel's [Terms](https://vercel.com/legal/terms) and [Hobby plan](https://vercel.com/docs/plans/hobby) restrict Hobby eligibility; do not convert this into a commercial SaaS or customer deployment on Hobby. Public UI build contains only a public API HTTPS origin and fictional-mode flag, no database/AI/owner credentials. Vercel account authorization and actual plan eligibility must be verified on the owner's account; if it demands payment or upgrades, stop.
- **Backend recommendation:** a new Render Free Docker web service, using `backend/Dockerfile`, with manual releases and no auto-deployment. Its [free plan documentation](https://render.com/docs/free) expressly frames free instances as previews, not production; idle services spin down after 15 minutes, can take around a minute to wake, have ephemeral filesystems and share workspace usage. Its [Docker hosting information](https://render.com/hosting/docker) advertises a free option without a credit card, but some accounts may trigger individual payment/security verification. **Abort if a card/payment/paid tier is requested.** Do not reuse or stop any CampusDesk/Railway resources.
- **Database recommendation:** a new independent [Neon Free](https://neon.com/docs/introduction/plans) project and fresh database named exactly `khidmat_public_demo`. [Pricing](https://neon.com/pricing) advertises the Free plan without a card; current published caps include 100 CU-hours per project/month, 1 GB storage/project, 5 GB network transfer/project, with service restrictions when limits are reached. Verify actual account eligibility, selected free tier, limits and provider availability. Do not create a paid integration or paid plan. The free public database endpoint uses encrypted authenticated TLS, not proof of private networking. A fresh project with no real or existing database and strict role grants is mandatory.
- Vercel's [NestJS framework](https://vercel.com/docs/frameworks/backend/nestjs) recognizes conventional `src/main.ts` and turns the service into one Function. That is technical support, **not proof this exact guarded application is compatible**: this release starts a normal compiled NestJS process, includes a `require.main` bootstrap, DB privilege and TLS startup checks, two Prisma clients, and process-local rate limiting. Serverless import/boot, native Prisma engine packaging, cross-instance counters and cold starts still need an actual Vercel-specific test; [Function limits](https://vercel.com/docs/functions/limitations) also apply. Do not bypass security gates to make deployment succeed. The existing Docker lifecycle is more directly reproducible; Vercel is used for the React frontend.
- OpenStreetMap standard tiles are best-effort, with no SLA; [tile policy](https://operations.osmfoundation.org/policies/tiles/) requires attribution, normal caching and a valid Referer. The hosted build preserves origin-only cross-origin Referer behavior and the offline schematic map fallback. No tile prefetch or bulk downloading.

## 1. Build and review before any hosted step

Use the independent clean repository; no local `.env` or `.env.gemini` may be present in this release checkout. Use exact lockfiles, Node 24.24.0, and the same source revision for both builds. Run the full real API/local regression separately against disposable fictional data. No source credentials should be present in Git, build arguments, logs or generated assets.

```sh
cd backend
npm ci --no-audit --no-fund
npm run db:generate
npm run build
node --import tsx --test src/*.test.ts
node --test scripts/bootstrap-public-demo.test.cjs
cd ../frontend
npm ci --no-audit --no-fund
npm run lint
npm test
npm run build
```

The local build remains a local build. Hosted build must have `VITE_PUBLIC_DEMO=true` and an exact approved external HTTPS `VITE_API_ORIGIN`. Vercel builds without the flag fail. The private full staff interface is never the hosted target. If approved to build a container locally, run from repository root: `docker build --file backend/Dockerfile --tag khidmat-judge-demo:reviewed backend`. Docker build context is strictly allowlisted; the multi-stage image installs locked dependencies, generates Prisma, compiles, prunes development and optional dependencies and excludes all seed/migration scripts, real data and secret config from the final non-root runtime. Record the actual deployed commit SHA and image identifier; a Node patch pin plus npm lock is not a verified image digest.

## 2. Prepare a separate fresh database privately (one time only)

In the approved owner account make a **new project dedicated to this demo** with no other application databases or real records. Create an empty `khidmat_public_demo` database and obtain the direct bootstrap owner's connection configuration. Do not use the default DB from any existing Neon project. Do not use the pooled host for DDL/seed; one low-concurrency direct endpoint is sufficient for the small judge demo.

The following inputs must be supplied privately via process environment/password manager or the approved temporary administrative environment; never in Git, chat, command-line arguments or output. No actual values are stored in the repository.

| Bootstrap setting | Value/constraint |
|---|---|
| `KHIDMAT_CONFIRM_NEW_DEMO_DB` | `khidmat_public_demo:empty-fictional-only` (explicit one-time guard) |
| `KHIDMAT_BOOTSTRAP_DATABASE_URL` | Direct PostgreSQL owner URI for the new dedicated database only; authenticated; query options `schema=public`, `sslmode=require`, `sslaccept=strict`. No host/socket/options override. Do not supply an existing app's URL. |
| `KHIDMAT_DEMO_DB_HOST` | Exact approved direct DNS hostname, the same hostname as the URI. |
| `KHIDMAT_PUBLIC_ORIGIN` | Exact stable frontend HTTPS origin, no trailing slash, path, query, credentials or fragment. Reserve/confirm the Vercel project hostname before configuring the API. |
| `KHIDMAT_DEMO_RUNTIME_PASSWORD` | New random 64 hexadecimal characters, privately generated/stored for the dedicated read-only role. No reuse of any local or unrelated credentials. |
| `KHIDMAT_PG_CA_FILE` | Absolute path to the trusted provider/system CA bundle for psql hostname and certificate verification. Linux default system CA bundle is supported; on Windows supply the appropriate trusted CA bundle path. Never use a permissive TLS fallback. |
| `KHIDMAT_PSQL_PATH` | Optional explicit trusted PostgreSQL 16–18 psql executable path. Default `psql` on PATH. |

From the **clean independent** compiled backend run `node scripts/bootstrap-public-demo.cjs` once. Its exact sequence:

1. Validates dedicated database name, owner vs runtime role distinction, exact host and required TLS flags. Opens psql with `sslmode=verify-full` and trusted CA file; verifies `pg_stat_ssl`, fresh empty non-system application schema, owner/create-role permissions, no existing runtime role. Unexpected existing data/objects abort before schema writes. It never prints the connection string or provider error body.
2. Applies the approved Phase 3 baseline SQL (single transaction), Phase 4B accountability SQL and Phase 5 finance SQL. No Prisma `db push`, import, reset or destructive migration. A failure leaves the newly disposable project for review and does not retry destructively.
3. Runs **only** the compiled `dist/judge-seed.js` with `NODE_ENV=production`, `KHIDMAT_PUBLIC_DEMO=true`, and `KHIDMAT_DEMO_BOOTSTRAP=true`, using the isolated owner role and temporary strong random JWT configuration. Normal staff and provider configuration are not forwarded. Never run `seed.js` or `finance-seed.js` in the hosted database.
4. Creates a new `khidmat_judge_runtime` login without superuser/create-role/create-DB/replication/bypass-RLS flags or inherited role memberships. SQL receives a SCRAM-SHA-256 verifier, not a plaintext password. Revokes PUBLIC/new-role database/schema/table, sequence and function privileges, grants only connection, schema USAGE and SELECT on this dedicated database's public tables. No schema or table ownership, DML, trigger or administrative rights for runtime.
5. Logs into the new runtime role separately over certificate-verified TLS and checks role identity, current DB, SSL, denied create/DML/ownership permissions, and one judge-only account. Keep the bootstrap owner credential private and offline, never in the runtime environment. Backend will repeat the runtime-specific privilege and tenant data integrity gate before listening.

The Prisma v6 connector does not generally use libpq's `sslmode=verify-full` syntax. Its [official PostgreSQL TLS options](https://www.prisma.io/docs/orm/v6/overview/databases/postgresql#configuring-an-ssl-connection) document `sslmode=require` and `sslaccept=strict`; the backend enforces those and exact host/database, then checks actual TLS via SQL. psql bootstrap independently uses `verify-full`. Do not weaken these requirements. [Neon secure connections](https://neon.com/docs/connect/connect-securely) explain provider TLS; no claim of private network or independently verified production security.

## 3. Configure new public API service (no secrets in React/Vercel)

Create a **new free** Docker web service linked only to the new approved Khidmat repository/commit. In Render: root directory `backend`, Dockerfile `./Dockerfile`, context `.`, health path `/api/v1/health`, auto-deploy **off**. `render.yaml` contains the same explicit free settings and secret placeholders. Inspect every plan/resource in the confirmation screen; do not enable paid services, upgrade, add a card, create a paid domain, or adopt an existing unrelated project. Do not mount a persistent app filesystem; runtime reads data from PostgreSQL.

Only these runtime configuration values are needed (see `backend/.env.public-demo.example`; actual values in host secret manager only):

| Runtime env | Value |
|---|---|
| `NODE_ENV` | `production` |
| `KHIDMAT_PUBLIC_DEMO` | `true` |
| `KHIDMAT_DEMO_DB_HOST` | The exact approved direct hostname |
| `KHIDMAT_PUBLIC_ORIGIN` | The exact approved Vercel frontend HTTPS origin |
| `DATABASE_URL` | Dedicated runtime-role URI (username `khidmat_judge_runtime`, separately generated private password, approved host, `khidmat_public_demo`, `schema=public`, `sslmode=require`, `sslaccept=strict`, `connection_limit=2`). Never the bootstrap owner URI. |
| `JWT_SECRET` | New strong random secret wholly independent of local/private application; save only in API host settings |
| `KHIDMAT_REQUEST_LOG` | `true` (redacted request metadata only) |
| `PORT` | Assigned by host; default image is 10000 |

**Forbidden at runtime:** `KHIDMAT_DEMO_BOOTSTRAP`, `DEMO_PASSWORD`, `GEMINI_API_KEY`, any privileged credential/provider key or local DB URI. Enable no hidden staff routes. The app should fail closed on unsafe config. Docker image contains only compiled runtime and production dependencies. Verify actual build status, public HTTPS health, runtime source revision and health response before configuring frontend. No auto-restart scripts or keepalive traffic to defeat free sleeping limits.

## 4. Configure Vercel frontend only

Create a new Vercel project with root `frontend`, Framework Vite, Node.js 24, locked install `npm ci --no-audit --no-fund`, build `KHIDMAT_REQUIRE_PUBLIC_DEMO=1 npm run build`, output `dist` (defined in `frontend/vercel.json`). Use only an eligible existing Hobby personal/noncommercial account for this fictional hackathon showcase, with no paid features. Configure this **exact same** stable HTTPS frontend hostname in backend CORS; unrelated preview domains intentionally are not trusted.

Set only these public build variables (see `frontend/.env.public-demo.example`):

- `VITE_PUBLIC_DEMO=true`
- `VITE_API_ORIGIN` = exact working public API HTTPS origin, with no trailing slash. This is intentionally public endpoint information, not a secret or token.

The frontend build rejects missing/unsafe origins and injects an API-specific CSP. Static response headers prevent framing and camera/microphone access, noindex keeps the fictional demo out of search, and SPA deep links resolve to the React app. Browser API calls go directly to the explicit HTTPS endpoint, not through an insecure wildcard or fake API. CORS must grant the one expected frontend origin; credentials and tokens never go into static build variables.

## 5. Mandatory hosted acceptance (only report success when observed)

- Actual provider TLS and public health check pass. Inspect service logs for redacted startup/HTTP state; no DB URI/password, JWT, AI key, raw authorization bearer or private body.
- Test frontend direct URL plus deep links, real backend HTTP JSON under correct CORS, and explicit failure/deny under an incorrect Origin. No same-origin HTML fallback mistaken for API success. Verify no horizontal overflow; public banners and action restrictions visible.
- Sign in via the built-in restricted **fictional judge** access. Dashboard data, map/filter/forecast/inventory, selected synthetic requests/beneficiaries/duplicate evidence and approved fictional finance reads are backed by the dedicated synthetic database. Only explicitly generated fixture names and read-only views are shown; real identities, private contact details, notes, tracking secrets and privileged credentials are not permitted. No Admin/staff account can login, and restricted API routes deny requests independently of frontend visibility. Validate API auth and cross-scope rejection; verify runtime role cannot mutate DB from its own PostgreSQL session.
- Anonymous intake/track/writes, all AI/provider paths, privileged finance details and mutations, exports and staff-account changes are denied. Ensure provider key absence and honest distinction: the complete local release has real Gemini and operation flows; public showcase does not. No real records added anywhere.
- Test read-only dataset persistence after normal backend restart, no DB migration/reseed during runtime restart. Inspect actual free usage limits. Record tested commit, host URLs, free-plan scope, deployment ID, HTTP/browser results and any skips. A saved deployment or health page alone is not a complete working demo.

## Rollback and costs

If there is any security, account, payment, TLS, role, dataset, build or endpoint blocker, stop at the affected step and retain the private working local demonstration. Do not downgrade TLS, open CORS, use privileged DB credentials, deploy existing local app data or permit public writes. After judging, pause/disable only the new demo service with owner approval; the independent local applications remain untouched. No data migration or user backups are needed for this immutable synthetic dataset; it can be rebuilt from reviewed schema/seed under a fresh dedicated project if explicitly approved. The free service is not guaranteed always-on and has no commercial availability/security certification.

**Evidence from this release work:** TypeScript config validation and public-mode build logic tested locally with a fictional `example.invalid` API origin, CSP verified, accidental Vercel build without explicit demo mode blocked; bootstrap helper tests validate exact target/TLS flags, origin, SCRAM verifier and inherited secret isolation. Actual Docker engine, provider accounts, hosted ingress, generated service domain, real external DB and free deployment still require independent verification. No provider was provisioned or billed by creating these files.
