# CRT Frontend

Angular 22 standalone app for Clínica Racing Team. UI copy is Spanish; code and identifiers are English.

## Every session

1. Read `docs/handoff/CURRENT_STATUS.md` and `docs/handoff/PENDING_REVIEW.md` first.
2. Read only the docs related to the task.
3. Stay inside the scope of the current macroprompt (`docs/planning/ROADMAP.md`).
4. Before finishing, update the four files in `docs/handoff/` (keep them short).
5. Record only tests actually run, with their real result.
6. Document blockers and technical decisions (`docs/planning/DECISIONS.md`).
7. Deliver through Git automatically (see Git delivery).

## Git delivery

Standing owner authorization (2026-12-24): finish every FE-MP by committing and pushing.

1. Complete the work, run the validations, update the four handoff files.
2. Check `git status`, `git diff`, the active branch and the remote.
3. Make sure there are no secrets or stray files; stage only this macroprompt's changes.
4. Commit with the message the macroprompt gives, push to the matching remote branch.
5. Verify the remote has the commit; check GitHub Actions once if available (no polling).

- Never push with blocking build, test or security errors.
- Never force push, delete branches or overwrite the owner's changes.
- Respect branch protection. If `main` is protected, push a feature branch and open a pull request when access allows.
- If GitHub authentication fails, report it; never ask for or store credentials.
- Never modify the backend or disable security controls.

Final report: macroprompt, validations, branch, commit SHA, message, commit URL, push status, CI status (passed, failed, running, unavailable), blockers and pending items.

## Rules

- The backend repository is read-only. Never invent endpoints or fake integrations or auth.
- Never load `docs/contracts/openapi.json` whole; query it with a script.
- No secrets anywhere: everything in `src/environments` is public.
- Browser-only APIs must be SSR safe (`afterNextRender`, `isPlatformBrowser`).
- Access tokens stay in memory. Components use sessions or `@api` adapters, never `DefaultService`.
- Aliases: `@env`, `@core`, `@api`, `@shared`, `@layouts`, `@features`.
- Create files and folders only when they have real content.
- Never edit the official logo. Never run `npm audit fix --force`.

## Cloud backend (Railway)

- Reference backend: `https://clinica-racing-team-backend-production.up.railway.app` (API base `/api/v1`).
- Treat it as production: read only requests. No seeds, migrations, writes, test accounts or purchases, load tests or `e2e:integration` against it.
- Configure with `CRT_API_ORIGIN` (dev proxy and SSR); without it, development uses `127.0.0.1:3000`. Never forge `Origin`.
- Verify with `npm run cloud:check` and record the status codes. A stopped local backend is not a reason to skip integration.

## Commands

`npm run check` (typecheck, lint, format, unit tests, contract, build), then `npm run e2e`.
`npm run api:generate` needs Java 17+. The output in `src/app/api/generated` is versioned: never edit it; to consume a new endpoint add its path to a domain in `scripts/openapi/generate.mjs` (core, content, catalog, motorcycles or search) and regenerate.
`npm run e2e` uses a stub API; `npm run e2e:integration` needs the real backend and test credentials.

## References

- Architecture and rendering: `docs/architecture/ARCHITECTURE.md`
- Tokens, branding, accessibility: `docs/architecture/DESIGN_SYSTEM.md`
- Motion, sound, experience modes: `docs/architecture/MOTION_SYSTEM.md`
- Backend contract: `docs/contracts/API_COMPATIBILITY.md`
- Product scope: `docs/planning/PROJECT_SCOPE.md`
- Deployment, operations, GO/NO-GO: `docs/release/`
- The roadmap ends at FE-MP-17 (`docs/handoff/FINAL_PROJECT_REPORT.md`): new work needs a new owner request.

## Server

`src/server.ts` sets security headers and a per response CSP nonce: keep `ngCspNonce` in `index.html`, load nothing from other origins and log no bodies, queries or credentials.
