<div align="center">

# vizify.dev

**Turn a CSV into a polished, ATS-friendly resume. More views coming soon.**

Edit your data, pick a theme, export. No design tools, no code.

[**Live app**](https://www.vizify.dev) · [Report a bug](https://github.com/vizify-dev/vizify-dev/issues) · [Request a view](https://github.com/vizify-dev/vizify-dev/issues)

![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-black?logo=nextdotjs)
![Tailwind](https://img.shields.io/badge/Tailwind-38bdf8?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/license-Apache--2.0-blue)

<img src="public/images/hero.gif" alt="Vizify turning a CSV into a resume" width="800">

</div>

---

## What is Vizify?

Vizify renders plain data as polished, exportable documents in your browser. Edit content on the left, see a live preview on the right, then export a single self-contained file.

> Your resume is just a CSV.

Inspired by [CSSV (Comma-Separated Styled Values)](https://github.com/rhpaiva/cssv): data and presentation kept in plain text, no proprietary format.

> **Status:** early development. Resume is the primary view; other views are behind feature flags.

## Views

| View                                                                                      | Status      |
| ----------------------------------------------------------------------------------------- | ----------- |
| **Resume** (Classic, Editorial, Graphic, Boardroom, Ledger, Midnight, Pop, Margin, Plain) | Live        |
| **Table**                                                                                 | Coming soon |
| **Jira Board**                                                                            | Coming soon |
| **ID Cards**                                                                              | Coming soon |
| **Certificates**                                                                          | Coming soon |

## Features

- **Live preview** with a Monaco CSV editor and CSS editor, both collapsible and resizable
- **9 resume themes**, or edit the CSS directly
- **Guided resume studio** for content, design, page layout, section ordering, and custom CSS/CSV
- **Local ATS checks** and optional AI-assisted tailoring with review before applying changes
- **Photo upload** for the resume
- **Export** to PDF, HTML or CSV, or copy the HTML
- **Autosave** in your browser
- **Safe by design:** the preview runs in a sandboxed iframe and all cell values are HTML-escaped

## Quick start

Requires Node 24 (see `.nvmrc`) and pnpm 10.

```bash
git clone https://github.com/vizify-dev/vizify-dev.git
cd vizify-dev
pnpm install
pnpm dev        # http://localhost:3000
```

To try the upcoming views, copy `.env.example` to `.env.local` and set the flags you want to `true`:

```bash
NEXT_PUBLIC_FEATURE_TABLE=true
NEXT_PUBLIC_FEATURE_BOARD=true
NEXT_PUBLIC_FEATURE_IDCARD=true
NEXT_PUBLIC_FEATURE_CARDS=true
NEXT_PUBLIC_FEATURE_CERTIFICATES=true
```

Supabase keys are only needed for sign-in and cloud sync.

## Scripts

| Command                     | Description              |
| --------------------------- | ------------------------ |
| `pnpm dev`                  | Start the dev server     |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm lint`                 | Run ESLint               |
| `pnpm typecheck`            | Type-check               |
| `pnpm test`                 | Run Vitest               |

## Project layout

```
src/app/          Next.js app router entry
src/components/   UI (Playground, editors, export menu, ...)
src/lib/resume/   Resume model, samples and SCSS themes
src/lib/table|cards|certificates|jiraboard/   Other views
scripts/          Build-time runtime generator
docs/             Architecture notes
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the playground and renderers fit together.

## Roadmap

- [x] Resume view with multiple themes and PDF export
- [ ] Table view
- [ ] Jira Board view
- [ ] ID Cards and Certificates
- [ ] AI resume tailoring from a job link
- [ ] Markdown as a data format

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues per [SECURITY.md](SECURITY.md).

## Acknowledgements

- [CSSV](https://github.com/rhpaiva/cssv) by Rodrigo Paiva
- [Monaco Editor](https://github.com/microsoft/monaco-editor), [Headless UI](https://headlessui.com), [Tailwind CSS](https://tailwindcss.com)

## License

[Apache License 2.0](LICENSE)

---

<div align="center">

If Vizify saved you time, a ⭐ on the repo helps a lot.

</div>
