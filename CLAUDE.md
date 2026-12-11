# CLAUDE.md

Frontend for the budget manager: Next.js 16 (App Router, `src/`), React 19, strict TypeScript, Tailwind v4, shadcn/ui, TanStack Query, react-hook-form + Zod, Biome, Vitest. Bootstrapped from `expenses_dashboard` (sibling project, used as the reference for patterns).

## Commands

- `npm run dev` start the dev server
- `npm run check` Biome lint, format and import order (CI runs it)
- `npm run fix` same with automatic fixes
- `npm run build` production build and type-check
- `npm run test:run` unit tests once; `npm run test:cov` with coverage thresholds (CI runs it)

Before finishing a change, run `check`, `build` and `test:cov`. Node 26 (`.nvmrc`).

## Conventions

- Style is enforced by Biome: tabs, no semicolons, no trailing commas, double quotes. Markdown and `docs/` are excluded from Biome.
- Import through the `@/*` alias (maps to `src/*`).
- File names: components `PascalCase.tsx`, hooks and lib files `kebab-case.ts`, shadcn primitives lowercase `kebab-case.tsx` in `src/components/ui/` (not linted).
- Tests live next to the code as `name.test.ts(x)`. Component tests start with `// @vitest-environment jsdom`. Shared helpers are in `src/test/` (`query-wrapper.tsx` gives an isolated `QueryClient`).
- No hard-coded UI strings in components: add them to `src/constants/translations.ts`.
- One hook file per API entity in `src/hooks/`: `useX` for lists and `useCreateX`, `useUpdateX`, `useDeleteX` mutations that invalidate the entity query key. Use `usePagedList` for paginated, sortable lists.
- API calls go through `src/lib/api.ts` (JSON, typed `ApiError`, `getWithHeaders` reads `x-total-count`). The base URL is `/api/backend`, a same-origin rewrite to the API (`API_URL`, server-side only), so the session cookie stays first-party.
- Pure logic goes in `src/lib/` and is held to a higher coverage bar (90%).
- Coverage thresholds in `vitest.config.ts` only go up, never down.
- Versions of next, react, typescript and biome are pinned (no `^`). Upgrade them deliberately.

## Design

Follow `DESIGN_SYSTEM.md`. Use semantic tokens only (`bg-card`, `text-muted-foreground`, `border-input`), never raw colours or `dark:` variants. Use `Button` variants instead of recolouring. Check new screens in light and dark, on desktop and at 390px wide. Tokens live in `src/app/globals.css`; the file wins over the doc if they differ.

## Structure notes

- Pages that need the app shell live in `src/app/(app)/`; its layout renders the sidebar, bottom tab bar and top bar once.
- Navigation entries and page titles are defined in `src/lib/navigation.ts`.
- Authentication is a server-set `HttpOnly` session cookie from the API (Better Auth); see `docs/specs/frontend-authentication.md`. `src/proxy.ts` is only an optimistic cookie check. The real checks are `getServerSession()` in `src/lib/server-session.ts` (used by the `(app)` and `management` layouts, which redirect) and the API's `401`/`403`. A `401` anywhere is handled once in `QueryProvider`. Client components read the user with `useCurrentUser()`; never store or log the session token. Run the dev server on port 3001 (`npm run dev -- -p 3001`), the origin the API trusts.
- Docs go in `docs/` (`specs/`, `plans/`, `APIs/`, `ui/`).

## Git

Default branch is `development`; CI runs on pushes and PRs to it. Commits use conventional commit messages.

## Pull requests

Write every pull request description with this template (the `/pr-description` skill follows it too). Keep all five headings; write "None" under a section that doesn't apply.

```markdown
**Description:**

A description or rationale behind the changes in this pull request.

**What I did:**

- A list of changes in this pull request.

**Notes:**

Additional notes for reviewers of this pull request.

**Usage:**

If new APIs are introduced for another developer to consume, provide example use cases here.

**Checklist:**

- [ ] I have performed a self-review of my code
- [ ] I have added tests for my changes
- [ ] All new and existing tests passed
```

Tick only the checklist items that are true; leave the self-review box for the author.
