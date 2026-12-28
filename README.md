 <div align="center">

<a href="https://www.vizify.dev">
  <img src="public/og-image.jpg" alt="Vizify — Your career deserves more than a resume." width="100%" />
</a>

# vizify.dev

**Your career deserves more than a resume.**

Vizify is a free, browser-first resume builder. Start from a role template, edit your content and design, preview changes live, and export PDF or HTML.

Build your resume your way. Edit through the Guided Studio or take full control with CSV and CSS. Preview every change instantly and export a professional document without being locked into proprietary formats.

[**Live App**](https://www.vizify.dev) · [**Open Editor**](https://www.vizify.dev/editor) · [**GitHub Repository**](https://github.com/vizify-dev/vizify-dev) · [**Report a Bug**](https://github.com/vizify-dev/vizify-dev/issues/new?template=bug_report.yml) · [**Request a Feature**](https://github.com/vizify-dev/vizify-dev/issues/new?template=feature_request.yml)

<br />

![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Tests-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![License](https://img.shields.io/badge/License-Apache_2.0-276EF1?style=flat-square)

<br />

</div>

---

## Why Vizify?

> **Your resume is more than a document. It's your professional identity.**

Traditional resume builders often restrict customization, hide content behind rigid interfaces, or make it difficult to maintain control over your own data.

Vizify takes a different approach.

Inspired by [CSSV (Comma-Separated Styled Values)](https://github.com/rhpaiva/cssv), Vizify separates resume content from presentation, giving you the flexibility to manage your data and design independently.

- **Data-first editing** — Keep your resume content in a simple, portable CSV format.
- **Live visual editing** — Make changes and see the results instantly.
- **Complete customization** — Choose themes or customize layouts using CSS.
- **AI-powered assistance** — Get help tailoring your resume to job opportunities.
- **ATS-conscious design** — Create clean, structured resumes with ATS-friendly options.
- **Multiple export formats** — Download and manage your resume without proprietary file lock-in.

---

## Live Preview

### Resume Editor

<p align="center">
  <a href="https://www.vizify.dev/editor">
    <img src="public/images/readme-editor.png" alt="Vizify resume editor and live preview" width="100%" />
  </a>
</p>

<details>
<summary><strong>View Homepage Preview</strong></summary>

<br />

<p align="center">
  <a href="https://www.vizify.dev">
    <img src="public/images/readme-home.png" alt="Vizify homepage" width="100%" />
  </a>
</p>

</details>

---

## Features

### 1. Guided Resume Studio

Edit directly on the live resume sheet by clicking its text. Import text-based PDFs into editable
resume data, or use the optional Quick Form to make structured updates. When AI Tailor is enabled,
the bottom helper can suggest edits for review before applying them.

- Edit personal information and professional summaries.
- Manage work experience and education.
- Organize skills and resume sections.
- Customize page layouts.
- Use profession-specific presets.

### 2. CSV & CSS Playground

For users who want complete control.

- Edit resume data directly using CSV.
- Customize styles using CSS.
- Use Monaco-powered code editors.
- Preview changes in real time.
- Separate content from presentation.

### 3. Resume Themes

Choose from professionally designed themes and customize them to match your preferences.

| Theme     | Description                     |
| --------- | ------------------------------- |
| Plain     | Minimal, clean and ATS-friendly |
| Ledger    | Structured and professional     |
| Margin    | Modern editorial layout         |
| Boardroom | Refined professional design     |

### 4. AI-Powered Resume Tools

Vizify brings multiple resume-focused capabilities together.

- **AI Resume Tailoring** — Adapt your resume to a specific job posting. Requires sign-in and must be enabled in the deployment.
- **AI Resume Chat** — Get assistance with reviewing resume edits. Requires sign-in and must be enabled in the deployment.
- **ATS Checks** — Review your resume for potential formatting and content issues.
- **Resume Differentiator** — Explore ways to identify what makes your resume stand out.

ATS checks do not guarantee how an employer's applicant tracking system will evaluate a resume.

### 5. Multi-Format Export

Export your work in convenient formats:

- PDF
- Standalone HTML
- Clipboard HTML
- CSV

### 6. Local-First & Cloud Sync

- Automatic local saving.
- No account required for basic local editing.
- Optional Supabase authentication.
- Cloud project dashboard and synchronization.
- Guest-to-account project migration.
- Signed-in Job Tracker for application statuses and next steps.

---

## More Than a Resume Builder

Vizify is built around a broader idea: one data-driven playground for creating different kinds of structured documents and visual layouts.

| View         | Capabilities                                  |
| ------------ | --------------------------------------------- |
| Resume       | Professional resumes with customizable themes |
| Table        | Sortable and filterable data tables           |
| Jira Board   | Kanban-style boards generated from CSV        |
| Cards        | Responsive card layouts                       |
| ID Cards     | Printable identification cards                |
| Certificates | Customizable printable certificates           |

Additional views are controlled through feature flags and may not be enabled in every deployment.

---

## How It Works

Vizify separates your content from its visual presentation.

```text
       CSV DATA
           +
       CSS THEME
           |
           v
    LIVE PREVIEW
           |
           v
    PDF / HTML / CSV
```

### Example Resume CSV

```csv
section,title,subtitle,date,details
Name,Alex Morgan,Software Engineer,,
Contact,,,,alex.morgan@email.com
Contact,,,,"San Francisco, CA"
About Me,,,,"Software engineer focused on building scalable web applications."
Work Experience,Software Engineer,Linear,2022 - Present,"Built REST APIs and database models.|Improved application performance by 35%."
Skills,,,,TypeScript|React|Next.js|Tailwind CSS|PostgreSQL
```

Use `|` inside the details column to separate bullet points or individual skill items.

---

## Getting Started

Want to run Vizify locally or contribute to the project?

### Prerequisites

- Node.js 24 (see `.nvmrc`; Node.js >=20.9 supported)
- pnpm 10

### Installation

```bash
# Clone the repository
git clone https://github.com/vizify-dev/vizify-dev.git

# Navigate into the project
cd vizify-dev

# Install dependencies
pnpm install

# Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

The development and production build commands automatically compile the interactive iframe runtimes through the configured predev and prebuild scripts.

### Original PDF and DOCX previews

The original-layout upload flow uses the self-hosted parser in
[services/resume-parser](./services/resume-parser/README.md). Run it with Docker before uploading
a PDF or DOCX in development. It converts DOCX with LibreOffice and returns a positioned document
model; the editor displays the original PDF unchanged and overlays editing controls only on text
blocks the user changes. Double-click a block to edit it and use the selection toolbar to adjust
its basic formatting. Edits are saved with the local project. The resume is not reflowed into a
Vizify theme.

---

## Environment Variables

Vizify's core editor works locally without environment variables. Original PDF/DOCX uploads need
the parser service described above.

To enable optional features, copy the example environment file:

```bash
cp .env.example .env.local
```

Configure the required variables as needed:

```env
# Feature Flags
NEXT_PUBLIC_FEATURE_TABLE=true
NEXT_PUBLIC_FEATURE_BOARD=true
NEXT_PUBLIC_FEATURE_CARDS=true
NEXT_PUBLIC_FEATURE_IDCARD=true
NEXT_PUBLIC_FEATURE_CERTIFICATES=true
NEXT_PUBLIC_FEATURE_AI_TAILOR=true
NEXT_PUBLIC_FEATURE_ATS_OBSERVER=true

# Supabase (Optional)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

Only enable feature flags for functionality available in your deployment. Supabase credentials are required for authentication and cloud functionality.

---

## Available Scripts

| Command              | Description                      |
| -------------------- | -------------------------------- |
| `pnpm dev`           | Start the development server     |
| `pnpm build`         | Build the production application |
| `pnpm start`         | Serve the production build       |
| `pnpm lint`          | Run ESLint                       |
| `pnpm typecheck`     | Run TypeScript checks            |
| `pnpm test`          | Run tests using Vitest           |
| `pnpm test:coverage` | Generate test coverage           |
| `pnpm format`        | Format files using Prettier      |
| `pnpm format:check`  | Check formatting                 |

---

## Tech Stack

| Category        | Technologies            |
| --------------- | ----------------------- |
| Framework       | Next.js 16, React 19    |
| Language        | TypeScript 5            |
| Styling         | Tailwind CSS 4, Sass    |
| Code Editors    | Monaco Editor           |
| UI Components   | Headless UI             |
| Validation      | Zod                     |
| Data Processing | Custom CSV parser       |
| Authentication  | Supabase                |
| Testing         | Vitest, Testing Library |
| Code Quality    | ESLint, Prettier, Husky |

---

## Project Structure

```text
vizify-dev/
├── src/
│   ├── app/
│   │   ├── (Next.js application routes)
│   │   └── API routes
│   ├── components/
│   │   ├── Playground
│   │   ├── Monaco Editors
│   │   ├── Studio Controls
│   │   └── Dashboard UI
│   └── lib/
│       ├── csv-parser.ts
│       ├── resume/
│       ├── table/
│       ├── jiraboard/
│       ├── cards/
│       └── certificates/
├── public/
│   └── images/
├── scripts/
├── supabase/
├── docs/
│   └── ARCHITECTURE.md
├── .env.example
├── package.json
└── README.md
```

---

## Security Model

Vizify processes user-provided CSV and CSS within an isolated preview environment.

The preview pipeline includes several security boundaries:

- **Opaque-origin sandboxing** — Preview iframes use sandbox restrictions to isolate rendered content from application sessions and browser storage.
- **HTML escaping** — CSV values are escaped before being interpolated into templates.
- **CSS protection** — Theme processing protects against style-tag injection.
- **Media URL validation** — Resume photos accept validated HTTPS and image data URLs.

For security concerns, please refer to [SECURITY.md](SECURITY.md).

---

## Roadmap

Vizify is continuously evolving.

Planned and ongoing areas of development include:

- Expanding resume themes and profession presets.
- Improving AI-powered resume assistance.
- Enhancing ATS analysis capabilities.
- Expanding the template gallery.
- Improving the CSV editing experience.
- Releasing additional data-driven views.
- Exploring Markdown as an alternative input format.

---

## Contributing

Contributions are welcome!

Whether you want to improve existing functionality, fix bugs, or introduce new ideas, your contributions can help make Vizify better.

Some areas where contributions are especially welcome:

- Resume and table themes.
- CSV parser improvements.
- Accessibility enhancements.
- UI/UX improvements.
- Bug fixes and performance improvements.

Before contributing, please read:

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [SUPPORT.md](SUPPORT.md)

You can also [open an issue](https://github.com/vizify-dev/vizify-dev/issues) to report bugs or suggest new features.

---

## Acknowledgements

Vizify is inspired by and built with the help of several open-source projects and technologies.

- [CSSV](https://github.com/rhpaiva/cssv) by Rodrigo Paiva.
- [Next.js](https://nextjs.org/)
- [React](https://react.dev/)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Headless UI](https://headlessui.com/)

---

## License

Vizify is distributed under the [Apache License 2.0](LICENSE).

---

<div align="center">

### Your Resume. Your Rules.

**Build. Customize. Stand Out.**

[Visit Vizify](https://www.vizify.dev) · [Explore the Code](https://github.com/vizify-dev/vizify-dev)

<br />

<sub>If Vizify helped you, consider giving the repository a ⭐ on GitHub. It helps others discover the project!</sub>

</div>
