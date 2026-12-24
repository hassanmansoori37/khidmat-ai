# Phase 4B dependency remediation evidence

Only candidate package manifests/lockfiles and temporary installation trees were touched by dependency work. The verified Phase 3 source/database were not modified. Real registry downloads authenticated by npm lock integrity hashes (no manually fabricated lock entries). No force audit fix, no Git operation.

## Accepted candidate dependency updates
Backend direct:
- `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`: 11.1.6 → 11.2.15.
- `express-rate-limit`: 8.1.0 → 8.7.6.

Updated patched transitives include express 5.2.1, multer 2.5.0, path-to-regexp 8.4.2, file-type 21.3.4, ip-address 10.7.8. Fresh npm audit (production and full) 4 high, zero critical, zero moderate; original Phase 4 production audit 10 high/2 moderate. Remaining affected nodes: prisma, @prisma/config, deepmerge-ts, effect (optional development/CLI peer chain). Prisma 6.19.0 is retained rather than blindly applying a major 8.0.1 migration; no claim of a vulnerability-free backend, no assertion of practical exploitability. Prisma 8 has configuration/runtime API compatibility consequences and must be handled in a separate migration/rehearsal with user approval. Run migration/build tools only with trusted schema/config and separate credentials, do not enable public production or allow untrusted config input.

Frontend direct:
- `react-router-dom` and transitively `react-router`: 7.8.2 → 7.18.8.
- `vite`: 6.3.6 → 6.4.6 (critical network-exposed development-server advisory patched).
Initial React Router + Vite-only production audit had 0 findings. Initial full audit had one high build-only tar 7.5.24 indirectly from Tailwind oxide; accepted Tailwind upgrade below removes it.

Accepted Tailwind dependency update (final combined candidate browser QA still required): `tailwindcss` and `@tailwindcss/vite` 4.1.12 → 4.3.5, eliminates tar dependency; fresh full npm audit 0 findings. Build 2065 modules PASS, frontend 6/6 PASS; entry JS unchanged 373.54 kB, combined CSS entry 107.08 → 107.27 kB. Candidate source snapshot used during tests. Final full browser acceptance must use exact final source/lock and confirm Windows installation before claiming user device verified.

## Portability
The old and initially updated locks both include Windows-specific esbuild binaries and frontend Rollup/oxide/lightningcss platform packages. All resolved lock entries are HTTPS registry.npmjs.org with non-empty integrity. npm uses lockfileVersion 3. Node 24.24.0 and npm 11.21.3 used in cloud. Package fetch failed initially due read-only cache; retried in dedicated writable cache and verified real registry install. No compromise of download integrity or package sources.

Audit JSON files in this evidence directory report actual npm audit against the corresponding generated lockfiles. Scope includes dependency advisories and their affected package nodes, not a complete security assessment; advisory availability is time-sensitive.

## Prisma optional CLI isolation experiment (actual package install, no database writes)
- Fresh `npm ci --offline --omit=dev --ignore-scripts` against final backend lock installed 156 packages, including prisma 6.19.0, @prisma/config 6.19.0, deepmerge-ts 7.1.5 and effect 3.18.4. This confirms the default production-install command alone does not remove the flagged optional peer chain.
- Separate fresh `npm ci --offline --omit=dev --omit=optional --ignore-scripts` installed 121 packages and omitted all four flagged nodes while preserving @prisma/client 6.19.0.
- Copied only the already-generated platform-specific .prisma client into the latter isolated test tree. Imported PrismaClient, checked generated model metadata (11 models), constructed client and disconnected: PASS. Imported @nestjs/core, @nestjs/platform-express and express-rate-limit: PASS. No DB connection or integrated hosted verification attempted in this specifically pruned tree.
- Proposed production image build: locked dependencies + Prisma generate/migrate in restricted build/migration stage; separate runtime stage installs `--omit=dev --omit=optional --ignore-scripts` and receives reviewed compiled artifacts plus generated platform-specific Prisma client. Verify runtime image against disposable real PostgreSQL, migrations, production tests, restore and platform compatibility before approving deployment. Keep build tools and config unexposed. Retain all advisories transparently in repository/full audit; no claim that migration toolchain itself is fixed.
