# Final hackathon source publication

Use the clean final release source, not the active Windows project, database, backup, or local Git history. The owner authorized this Khidmat AI release to be committed and pushed to its dedicated GitHub main branch and tagged for rollback. This does not authorize modifying unrelated repositories or exposing their history.

1. Verify the authenticated account and exact dedicated repository. If the repository does not exist, create a separate private repository; public source visibility is a separate decision. Never force-push or overwrite unrelated work.
2. Stage an explicit reviewed allowlist of application sources, lockfiles, blank environment templates, fictional sample, additive migrations, selected docs, tests and deployment configuration. Exclude all real .env files, keys, tokens, private logs, archives, backups, PostgreSQL data, generated dependencies, dist and browser state.
3. Scan source and any reachable existing repository history for credential signatures. Existing Windows history is not accessible from the separate cloud snapshot; never import it blindly. Previously exposed private credentials must be rotated by their owner before deployment; intentional synthetic judge credentials are not staff secrets.
4. Verify exact staged paths, run regression suites and build, commit, push to main without forcing, create a tag, and verify the remote commit matches. Do not link automatic hosting to a different repository.
5. Publish only the tested isolated read-only fictional demo when the hosted security and free-tier plan gates pass. Verify the actual URLs; record pending account/configuration failures honestly.

For judges: show the public read-only demo and the accepted private local operational showcase. Keep admin login, private API keys, tracking secrets and QR/pass tokens out of recordings and screenshots. Share no authentic beneficiary information.
