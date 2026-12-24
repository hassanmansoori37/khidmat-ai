# Khidmat AI Phase 4B — AI safeguards (fictional demonstration only)

## Local operator behavior

Vision accepts the **exact** bundled `demo/fictional-paper-form.png` by SHA-256 by default. The review hash is bound to the supplied image bytes; simply changing the filename, marking a checkbox or claiming an arbitrary image is fictional cannot authorize provider disclosure. Re-encoding the image changes its hash. Use the unchanged supplied PNG for the live demonstration.

An operator may optionally set `GEMINI_REVIEWED_FICTIONAL_IMAGE_SHA256` in the existing private backend environment to a comma-separated list of up to 20 additional SHA-256 hashes. Only add a hash after reviewing the complete corresponding image offline to ensure it contains fictional data and no real person, personal identifier, medical information, or incidental sensitive content. This is an explicit reviewed-file approval procedure, **not automated PII detection**. Unreviewed images are rejected before network access. Manual intake remains available. Do not collect real forms. Existing key and model settings are not overwritten or exposed.

Copilot is restricted to the fictional `khidmat-demo` organization. The separate judge organization cannot use the provider. Copilot maps free text to one of the original canonical operational intents; the provider receives only allowlisted numeric aggregates, known category/status/forecast labels and ordinal center labels. Missing/invalid facts remain unknown, not fabricated zeros. The existing local center-label mapping is returned only to the authorized app.

## Technical safeguards

- Exact reviewed Vision hash and MIME/base64/size checks before provider request.
- 25-second provider request limit; no redirects; key only in server-side request header; no provider raw error body in API response.
- Bounded 128 KiB streamed response, candidate and completion validation, tool/non-text payload rejection, maximum output characters. Vision normalizes only known, valid typed fields; invalid/missing values explicitly null. Staff still reviews and confirms each field before saving.
- Copilot remains read-only, with an additional limited output check for obvious email/CNIC-style identifiers. This is not a general identity leak detector or guarantee of factual correctness. UI must continue to identify output as advisory and human-verifiable. Forecast buffer remains the disclosed 10% for Copilot.
- Local quota: 8 requests/minute and 30/day per authenticated actor, 18/minute and 100/day per organization; up to two concurrent calls per organization, four globally. Failed upstream attempts count. UTC day/fixed-minute windows reset naturally; restart resets local counters. Existing IP limiter still applies. This protects the local demo but is not a distributed quota/billing solution.

## Evidence boundary

10/10 focused tests passed using the exact demo fixture and test-only provider doubles: no external service, real key or real records used. Cases cover denied organizations, fixture hash policy, malformed image, actor/org quotas and concurrency, malformed/truncated/blocked/oversized/tool responses, typed Vision output, private field projection, raw-question removal, provider error redaction and missing-key fail-closed behavior. The combined backend TypeScript no-emit check passed after integration and Prisma generation.

Real Gemini was verified on the owner's earlier accepted local release. The new wrapper's actual provider response, current model access and quota are **not independently reverified** in cloud without a provider key. Use the approved existing private key on laptop only after upgrade acceptance; verify synthetic extraction and Copilot separately, report actual results, and fall back to manual intake if unavailable. No generated mock response is displayed in the application. No schema, database, existing draft, or production deployment changed by these AI safeguards.

## Remaining commercial gates

Provider governance/contract and data protection review, real-data access disabled until approved, tenant/branch authorization and small-cell suppression, deterministic claim/reference verification for Copilot, persistent distributed quotas and circuit breakers, sensitive output validation beyond limited heuristics, monitoring/retention policies and independent multi-tenant security testing. These measures do not certify the product for real beneficiary data.
