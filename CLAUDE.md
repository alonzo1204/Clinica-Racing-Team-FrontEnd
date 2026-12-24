# CRT Frontend

Angular 22 standalone app for Clínica Racing Team. UI copy is Spanish; code and identifiers are English.

## Every session

1. Read `docs/handoff/CURRENT_STATUS.md` and `docs/handoff/PENDING_REVIEW.md` first.
2. Read only the docs related to the task.
3. Stay inside the scope of the current macroprompt (`docs/planning/ROADMAP.md`).
4. Before finishing, update the four files in `docs/handoff/` (keep them short).
5. Record only tests actually run, with their real result.
6. Document blockers and technical decisions (`docs/planning/DECISIONS.md`).
7. Deliver the commit message text.
8. Never commit or push on your own.

## Rules

- The backend repository is read-only. Never invent endpoints or fake integrations or auth.
- Never load `docs/contracts/openapi.json` whole; query it with a script.
- No secrets anywhere: everything in `src/environments` is public.
- Browser-only APIs must be SSR safe (`afterNextRender`, `isPlatformBrowser`).
- Aliases: `@env`, `@core`, `@api`, `@shared`, `@layouts`, `@features`.
- Create files and folders only when they have real content.
- Never edit the official logo. Never run `npm audit fix --force`.

## Commands

`npm run check` (typecheck, lint, format, unit tests, contract, build), then `npm run e2e`.
`npm run api:generate` needs Java 17+.

## References

- Architecture and rendering: `docs/architecture/ARCHITECTURE.md`
- Tokens, branding, accessibility: `docs/architecture/DESIGN_SYSTEM.md`
- Motion, sound, experience modes: `docs/architecture/MOTION_SYSTEM.md`
- Backend contract: `docs/contracts/API_COMPATIBILITY.md`
- Product scope: `docs/planning/PROJECT_SCOPE.md`
