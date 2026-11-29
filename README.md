# Vizify

Turn plain data into polished, exportable visuals in your browser. Edit content on the
left, see a live preview on the right, then export.

> **Status:** early development. Resume is the primary view; other views are behind feature flags.

## Views

| View                                                                                         | Status                                   |
| -------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Resume (Classic, Editorial, Graphic, Boardroom, Ledger, Midnight, Pop, Margin, Plain themes) | Enabled by default                       |
| Table, ID card, Jira board, Cards, Certificates                                              | Opt-in via `NEXT_PUBLIC_FEATURE_*` flags |

![Resume sample](public/images/resume-sample.jpeg)

## Quick start

Requires Node 24 (`.nvmrc`) and pnpm 10.

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

To try the other views, copy `.env.example` to `.env.local` and set the flags you want to `true`.

## Scripts

| Command                     | Description                            |
| --------------------------- | -------------------------------------- |
| `pnpm dev`                  | Start the dev server                   |
| `pnpm build` / `pnpm start` | Production build / serve               |
| `pnpm lint`                 | Run ESLint                             |
| `pnpm typecheck`            | Type-check (runs `next typegen` first) |
| `pnpm test`                 | Run Vitest                             |

## Project layout

```
src/app/          Next.js app router entry
src/components/   UI (Playground, editors, export menu, ...)
src/lib/resume/   Resume model, samples and SCSS themes
src/lib/table|cards|certificates|jiraboard/   Other views
scripts/          Build-time runtime generator
```

Built with Next.js, React, Tailwind CSS, Sass and Monaco Editor.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and our
[Code of Conduct](CODE_OF_CONDUCT.md). Report security issues per [SECURITY.md](SECURITY.md).

## License

[Apache License 2.0](LICENSE)
