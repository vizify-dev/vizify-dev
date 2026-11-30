# Working on Vizify (humans and coding agents)

Start with [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md) and
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). The short version:

- **Checks:** run `pnpm lint && pnpm typecheck && pnpm test && pnpm build` before opening a PR.
  CI runs the same four steps.
- **Generated files:** never edit or commit `*.generated.txt`. Edit the matching
  `*.runtime.ts`; `predev` and `prebuild` regenerate them.
- **Templates are strings:** files under `src/lib/**/templates/` and most `styles/*.css` are
  imported as text (see `turbopack.rules` in `next.config.ts`). If you add a template path,
  update that rule as well.
- **Escape data:** every CSV value must pass through `escapeHtml` before it reaches a template.
- **Feature flags:** only Resume is on by default. Enable other views via `.env.local`
  (see `.env.example`).
- **Commits and PR titles:** use [Conventional Commits](https://www.conventionalcommits.org),
  for example `feat(resume): add Pop theme`. CI checks PR titles.
- **Scope:** keep PRs focused. Put formatting-only or refactor-only changes in their own PR.

The block below is maintained by `next dev`. Leave it in place.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
