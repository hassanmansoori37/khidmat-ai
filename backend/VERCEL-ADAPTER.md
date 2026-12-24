# Hosted read-only API adapter

Deploy only the backend root to an eligible Vercel project (Node 24.x, Other framework, Singapore runtime, one function with 30-second maximum duration). The route adapter invokes the same guarded NestJS application. Reviewed lock includes pg 8.23.1 for the exact, opt-in Neon direct TLS proof. Build generates native Prisma on the platform, compiles, then prunes development and optional dependencies. Production environment contains the separate dedicated SELECT-only runtime URL, a fresh JWT, approved exact HTTPS origin and public demo mode only. No owner role, Gemini key or local database credential.

The hosted gate refuses public writes, real intake/tracking, staff access and model calls. Ordinary TLS PostgreSQL gate remains unchanged; the dedicated Neon exception separately verifies actual TLS socket and peer hostname, strict Prisma URL and matching user/database because Neon documents proxy-side TLS termination.

Build, 45/45 unit tests, direct real TLS PostgreSQL adapter and production prune/regression passed locally. Actual external build, provider runtime TLS/role gates, routing and end-to-end acceptance are separate deployment checks. See ../docs/NEON_VERCEL_RELEASE.md.
