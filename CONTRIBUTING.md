# Contributing to Vizify

Thanks for helping out! By participating you agree to follow our
[Code of Conduct](CODE_OF_CONDUCT.md). Contributions are licensed under the
[Apache License 2.0](LICENSE).

## Getting set up

Requirements: Node 24 (see `.nvmrc`; 20.9+ works) and [pnpm](https://pnpm.io) 10 (`corepack enable`).

```bash
git clone https://github.com/<your-fork>/vizify-dev.git
cd vizify-dev
pnpm install
cp .env.example .env.local   # optional: enable non-default views
pnpm dev                     # http://localhost:3000
```

| Command          | What it does                                       |
| ---------------- | -------------------------------------------------- |
| `pnpm dev`       | Dev server (regenerates the runtime bundles first) |
| `pnpm build`     | Production build                                   |
| `pnpm lint`      | ESLint                                             |
| `pnpm typecheck` | Generate Next route types, then run `tsc --noEmit` |
| `pnpm test`      | Vitest                                             |

> **Heads up:** this project uses a recent Next.js with breaking changes from older
> versions. Check `node_modules/next/dist/docs/` before relying on older conventions.

### Generated files

`scripts/build-table-tools-runtime.mjs` compiles several `*.runtime.ts` files into
`*.runtime.generated.txt`. This runs automatically before `dev` and `build`. Generated files
are git-ignored; never commit them. Tests don't need them, but if you import one in new code
and see a missing-module error, run `node scripts/build-table-tools-runtime.mjs`.

### Feature flags

Only the Resume view is on by default. Other views (table, idcard, board, cards,
certificates), AI Tailor, and ATS Observer are gated by `NEXT_PUBLIC_FEATURE_*` variables,
listed in `.env.example`.

## Making a change

1. Open or comment on an issue first for anything non-trivial.
2. Branch from `main` (`feat/pop-theme`, `fix/csv-quotes`, ...).
3. Keep PRs focused, and add or update tests.
4. Before pushing, run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
5. Open a PR with a clear description and screenshots for UI changes.

### Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org): `feat(resume): add Pop theme`,
`fix(csv): handle quoted newlines`, `docs: ...`, `chore: ...`. The PR number is appended on merge.

## Recipe: adding a resume theme

Recent contributions follow this shape (see the Pop theme, #46):

1. Create `src/lib/resume/themes/<name>/resume.scss` (shared styles are in `src/lib/resume/base.scss`).
2. Register the theme in `RESUME_THEME_DEFS` in `src/lib/resume/resume.ts`, with its sample data.
3. Add it to `src/lib/resume/themes/load.test.ts` and add a small registry test, e.g. `<name>-theme.test.ts`.
4. Check `src/components/Playground.tsx` if the theme needs UI wiring.
5. Include a screenshot of the theme in the PR.

## Reporting bugs and security issues

Use GitHub issues for bugs and feature requests. For vulnerabilities, follow
[SECURITY.md](SECURITY.md) instead. For anything else: support@vizify.dev.
