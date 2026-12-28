# Architecture

Vizify is a single-page Next.js app. You edit CSV (data) and CSS (style) on the left,
and a sandboxed iframe on the right renders the result. Everything runs in the browser.
There is no server-side data store in the default build.

```
┌──────────────── Playground (client component) ────────────────┐
│  ViewSwitch · theme Select · Upload · Export                   │
│                                                                │
│  EditorPane (Monaco: CSV / CSS)     <iframe srcDoc={doc}>      │
│  TableEditor (grid editing)    ──▶  full HTML document built   │
│                                     by the view's renderer     │
└────────────────────────────────────────────────────────────────┘
          │ persist()/restore()                  ▲
          ▼                                      │
     localStorage (src/lib/storage.ts)    build*Document(csv, css, …)
```

## Request flow

1. `src/app/page.tsx` is a server component. At build time (`"use cache"`) it compiles every
   table and resume theme from SCSS with `sass`, via `src/lib/table/themes/load.ts` and
   `src/lib/resume/themes/load.ts`, and passes the CSS strings to `Playground` as props.
   In `next dev` it skips the cache so theme edits show up on reload.
2. `src/components/Playground.tsx` owns all state: the active view, the CSV and CSS per view,
   the sidebar width and the resume photo. It restores this state from `localStorage` on load and
   saves it on every edit (`src/lib/storage.ts`).
3. On each change, Playground calls the active view's renderer to build a complete,
   self-contained HTML document. It sets that document as the preview iframe's `srcDoc`.
4. Export (`src/components/ExportMenu*.tsx`, `src/lib/export.ts`) reuses the same document for
   HTML download, copy and print-to-PDF. Wide tables are split for print.

## Original resume documents

PDF and DOCX uploads are parsed by the self-hosted service in `services/resume-parser`. PyMuPDF
returns a versioned model of positioned text, images, shapes, and links; DOCX is converted to PDF
with LibreOffice first. PDF.js supplies exact extracted text and paragraph positions. The browser
renders the original PDF on a canvas unchanged; selection and editing controls overlay the
positioned text blocks, and only changed blocks are redrawn over the original. The resume is not
reflowed into a Vizify theme. The uploaded source, preview, and updated model are kept in IndexedDB.
Scanned PDFs are reported as unsupported until OCR is added.

## Views

Each view lives under `src/lib/<view>/` and exposes a `build*Document(csv, css, …)` function.
`src/lib/features.ts` decides which views are enabled; only Resume is on by default.

| View         | Renderer                                                                        | Themes                                                                                                       |
| ------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Resume       | `resume/index.ts` → `buildResumeDocument`                                       | SCSS per theme in `resume/themes/<name>/resume.scss`, registered in `RESUME_THEME_DEFS` (`resume/resume.ts`) |
| Table        | `table/preview.ts` → `buildDocument`, wrapped by `table/tools.ts` → `withTools` | SCSS per theme in `table/themes/<id>/`, registered in `THEME_DEFS` (`table/themes/index.ts`)                 |
| Jira board   | `jiraboard/render.ts` → `buildBoardDocument`                                    | Plain CSS in `jiraboard/styles/themes/`, listed in `jiraboard/board-themes.ts`                               |
| Cards        | `cards/render.ts` → `buildCardsDocument`                                        | Plain CSS in `cards/styles/themes/`, listed in `cards/themes.ts`                                             |
| ID card      | `cards/index.ts` → `buildIdCardDocument`                                        | `ID_CARD_THEMES` in `cards/index.ts`                                                                         |
| Certificates | `certificates/render.ts` → `buildCertificatesDocument`                          | Plain CSS in `certificates/styles/themes/`, listed in `certificates/themes.ts`                               |

All views share `src/lib/csv-parser.ts`. It handles quoted fields, embedded newlines, BOMs and
delimiter auto-detection. All user values pass through `escapeHtml` (`src/lib/html.ts`) or the
resume view's local equivalent before they reach a template. The table view also neutralises
`</style` in theme CSS.

## Templates and generated runtimes

Renderers don't build markup in TypeScript. They fill small HTML templates
(`templates/*.html`) and inline CSS files (`styles/*.css`). These files are imported as
**strings**: the `turbopack.rules` in `next.config.ts` mark matching paths as `type: "text"`,
and `src/lib/table/tools/assets.d.ts` types the imports.

Interactive previews (sorting, filtering, board drag and drop and so on) run a small script
**inside the iframe**. That script is written in TypeScript (`*.runtime.ts`) but must ship as plain
text:

- `scripts/build-table-tools-runtime.mjs` transpiles each `*.runtime.ts` into
  `*.runtime.generated.txt`. It runs automatically as `predev` and `prebuild`, and exits non-zero
  on a syntax error, so `pnpm build` (and therefore CI) fails if a runtime stops parsing. Type
  errors in runtimes are caught by `pnpm typecheck`, because `tsconfig.json` includes every `.ts` file.
- The renderer imports the `.generated.txt` and splices it into a `*.script.html` wrapper.
- Generated files are git-ignored. If an import of one fails locally, run
  `node scripts/build-table-tools-runtime.mjs`.

`scripts/ts-to-text-loader.cjs` covers the same need for two table runtimes imported with
`?raw`.

## Security model

The preview is an iframe whose content comes from the user's own CSV and CSS, so the main
risk is self-XSS through data. Three rules keep it contained:

- The iframe uses `sandbox="allow-scripts"` **without** `allow-same-origin`. Scripts in the
  preview run in an opaque origin and cannot reach the app, its cookies or its `localStorage`.
  Keep it that way.
- Escape every data value before it enters a template.
- Resume photos accept only `https:` URLs and `data:image/` URLs (`safeSrc` in `resume/index.ts`).

Report suspected issues privately, as described in [SECURITY.md](../SECURITY.md).

## Where to start

- **New resume or table theme:** see the theme recipe in [CONTRIBUTING.md](../CONTRIBUTING.md).
- **CSV parsing bug:** `src/lib/csv-parser.ts` and its test file.
- **Export or print issue:** `src/lib/export.ts` (`export.test.ts` has the tests).
- **Preview interactivity:** the view's `runtime/*.runtime.ts`, then restart `pnpm dev`.
