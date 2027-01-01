# Khidmat AI — Pakistan's Intelligent Welfare Network

**Right Aid. Right Person. Right Time.**

CodeStorm Hack Day Karachi · Task 6 — Food and Welfare (Khidmat)

**Submitted release:** [v1.0.1-hackathon-live](https://github.com/hassanmansoori37/khidmat-ai/tree/v1.0.1-hackathon-live), commit `68d23a6`. The original submitted release is preserved. The current main branch is the non-commercial personal portfolio demonstration.

**Live fictional portfolio demo:** [Khidmat AI](https://khidmat-ai-pakistan.vercel.app/) · [Demo sign-in](https://khidmat-ai-pakistan.vercel.app/login) · [API health](https://khidmat-ai-pakistan-api.vercel.app/api/v1/health). The demo card provides dedicated public read-only credentials.

Khidmat AI connects assistance applications, human verification, center-level meal planning, resource matching, accountable delivery, donor relations and a PKR financial subledger. It is an integrated humanitarian technology prototype with a React citizen experience and an operations Command Center backed by NestJS and PostgreSQL.

> **Fictional personal portfolio demonstration, not a live welfare service.** No official government/NGO partnership, measured real-world impact, production certification, commercial accounting compliance or transfer of real money is claimed. Never enter real beneficiary, donor or staff details.

## Challenge-focused workflows

1. Register food, ration or medical assistance requests and follow their status in the private operational demo.
2. Identify possible duplicate beneficiary records using explainable, rule-based evidence; never deny assistance automatically.
3. Estimate tomorrow’s meal demand for each center, compare against stock and explain potential shortages using recorded demand rather than an AI-generated guess.
4. Bonus: Gemini Vision extracts fields from a fictional paper form in the private operational demo for human confirmation.

The public Demo Account demonstrates database-backed read-only versions of supported workflows. Explore the Command Center, map center locator, forecasting, requests, beneficiary verification, inventory and finance; download a strictly aggregate fictional dashboard summary CSV. Do not enter real data.

## Explore the product

| Workspace | Implemented workflows |
|---|---|
| Public & citizen | Responsive landing, local food/ration/medical intake, private reference + tracking-secret timeline, pickup center, QR aid pass and receipt. |
| Command Center | Database-driven KPIs and alerts, assistance queue, beneficiary records, explainable duplicate review, meal forecasting, demand and stock map, matching, allocation, distribution, audit history. |
| Donors & finance | Individual/corporate profiles, cash/bank/in-kind recording, funds and campaigns, exact PKR posting, restricted purposes, expenses, immutable reversals, fund balances, monthly chart, CSV and printable receipt. |
| Security | Organization-scoped authorization and relationships, transaction-backed stock/finance integrity, session revocation, expiring single-use QR passes, redacted logging and a restricted synthetic demo organization. |

### Khidmat Intelligence Engine

- **Vision:** real Gemini multimodal extraction of the bundled or explicitly reviewed fictional paper-form image; editable fields require human confirmation. A model failure is shown as an error, not fabricated output.
- **Verify:** normalized and explainable fuzzy duplicate signals. Staff decide; a similarity score never automatically rejects aid.
- **Predict:** statistical recent demand and weekday patterns with a configurable planning buffer, transparent shortage arithmetic and insufficient-data state.
- **Match:** rule-based stock/quantity/category/location recommendation; staff confirmation and transactional stock movement.
- **Copilot:** real read-only Gemini aggregate operations guidance in the private local release. No raw beneficiary identifiers, contacts, notes or pass tokens sent to Gemini.

### Public Demo Account versus private local operations

The public Demo Account belongs to a separate synthetic organization and is **read-only**, not a public administrator. Hosted demo mode denies collection of real intake data, private tracking, staff/administrator access, all financial and welfare mutations, and direct AI calls. It uses a new isolated fictional PostgreSQL database, a SELECT-only runtime role, verified TLS and an allowlisted HTTPS frontend. No existing Windows data or private API key is migrated. The dedicated Demo Account credentials are intentionally provided by the demo backend above the sign-in form. Use the owner's accepted private local candidate for authorized complete operational, AI and QR demonstrations.

The English and Urdu interface supports RTL and responsive layouts; some operational labels/messages or dataset values may remain English. Live OpenStreetMap data depends on connectivity; the offline fallback shows actual fictional center coordinates without invented streets. Physical camera verification is device-dependent.

## Architecture

```text
React / TypeScript / Vite  ->  NestJS REST API /api/v1
                                | Authentication + role and organization guards
                                | Prisma ORM + explicit SQL integrity constraints
                                + PostgreSQL (separate isolated fictional database)
                                + Gemini server-side (private local mode only)
```

React Router, Tailwind tooling, Lucide, Recharts, Leaflet/OpenStreetMap, Framer Motion; NestJS, Prisma, JWT, DTO validation, rate limiting. Maps and charts are lazy loaded. Full tenant lifecycle, operational disaster recovery, independent isolation assessment and accounting/production certification remain outside this release.

## Personal portfolio and private development

The public site is deliberately constrained to fictional, read-only demonstration workflows. Expanded enterprise modules and local operational workflows are maintained separately and are not deployed to this public repository. No production-grade or commercial readiness claim is made; live payments, real personal data, unrestricted administration and live Gemini are disabled in the hosted demo.

## Reproduce locally (new disposable fictional database only)

- Install a supported Node.js version (the existing Windows release uses Node 24), npm and PostgreSQL.
- Make a **new isolated authenticated PostgreSQL database**; do not use another application's DB. Configure private environment variables as explained in `backend/.env.example`. Strong randomized JWT secret and fictional officer credentials are supplied privately. Optional Gemini key belongs in ignored server-side configuration only.
- Install the locked dependencies in each directory using `npm ci`; generate Prisma client with `npm run db:generate` in backend.
- Apply the reviewed initial SQL and ordered additive Phase 4B/5 migrations to **only the new database**. Use the documented fresh-install procedure in [deployment guide](docs/DEPLOYMENT.md), not a destructive Prisma reset. Run fictional seeds only on that approved isolated database.
- Backend: `npm run build`, `npm start`. Frontend: `npm run build`, `npm run dev` for loopback development. For a hosted release use the production build and the deploy instructions, never expose Vite or local PostgreSQL.

## Verification and demo

In backend: `npm test`, `npm run build`. In frontend: `npm test`, `npm run lint`, `npm run build`. Test scripts under `demo/` can alter fictional records; never run them against a real or accepted demo database. The [Phase 5 report](docs/PHASE5_REPORT.md) records tested decimal reconciliation, isolation, ledger constraints, browser workflows and known limitations. [Final release evidence](docs/FINAL_RELEASE.md) reports actual latest results and publication state. Historical reports under `docs/` are evidence from earlier release candidates, not claims about the final public build. 

**Three-minute demo:** start with the public landing → show command-center live aggregate counts → private local Vision extraction of `demo/fictional-paper-form.png` and human review → Verify, Predict and a center shortage → resource matching and one-time QR verification → finance campaign, restricted fund and exact ledger balances → private local aggregate Copilot. For a public demo, use the displayed restricted Demo Account to explore read-only synthetic modules, not to enter real details or execute mutations. See [judge demo guide](docs/JUDGE_DEMO.md).

## AI use and project attribution

AI coding assistance was used for architecture exploration, implementation, UI and testing support. Google Gemini is integrated server-side in the private operational prototype for fictional paper-form extraction and aggregate Copilot guidance. The application also combines conventional statistical forecasts, explicit fuzzy-matching rules and database integrity safeguards; those are not misrepresented as Gemini output. The owner confirmed real private Gemini calls in the accepted local release; hosted public calls are intentionally disabled. The project owner should identify actual team members and their real contributions in the event submission.

## Deployment and repository hygiene

See [deployment guide](docs/DEPLOYMENT.md) and [source submission checklist](docs/GITHUB_SUBMISSION.md). Use dedicated free-tier resources and fictional data only. All secrets, local configurations, database dumps, logs, dependencies, build artifacts, browser profiles and private runtime backups stay out of Git. No unrelated repositories, databases, deployment integrations or services are modified. No payment processing is implemented.

The financial area is an accountable PKR operational subledger, not a general ledger, tax document, regulated payment product or complete finance ERP. In-kind donations do not automatically mutate inventory; no actual cash transfer occurs. Long-term NGO adoption requires independent security, privacy, operational, accounting and pilot review.
