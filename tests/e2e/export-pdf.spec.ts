import { chromium, expect, firefox, test, webkit, type Page } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { printHtml } from "../../src/lib/export";

const stylesheet = `
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  .resume { width: 210mm; color: #17212b; font: 16px/1.3 Arial, sans-serif; }
  .r-head { padding: 24px 32px 12px; }
  .r-body { padding: 10px 32px 18px; }
  .r-sec { margin-top: 14px; }
  .r-sec h2 { margin: 0 0 6px; font-size: 18px; }
  .r-contact, .r-clist { display: flex; gap: 5px 12px; padding: 0; list-style: none; }
  .r-entry { height: 48px; margin-bottom: 5px; border-bottom: 1px solid #ddd; }
  .r-entry span { display: block; }
`;

function resumeHtml(body: string, css = stylesheet) {
  return `<!doctype html><html><head><meta charset="utf-8"><style id="resume-styles">${css}</style></head><body><article class="resume"><header class="r-head"><h1>Chromium PDF resume check</h1><ul class="r-contact"><li>https://${"careers.example/".repeat(16)}open-role?candidate=full-name</li></ul></header><main class="r-body">${body}</main></article></body></html>`;
}

async function exportThroughChromium(page: Page, html: string, onePage = false) {
  await page.addInitScript(() => {
    Object.defineProperty(window, "print", {
      configurable: true,
      value: () => window.parent.document.dispatchEvent(new Event("resume-print-ready")),
    });
  });
  await page.goto("about:blank");
  await page.evaluate(
    ({ source, documentHtml, onePage }) =>
      new Promise<void>((resolve) => {
        document.addEventListener("resume-print-ready", () => resolve(), { once: true });
        const invokePrint = new Function(`return (${source})`)() as (
          html: string,
          options: { fitResumeToPage: boolean; onePage: boolean },
        ) => void;
        invokePrint(documentHtml, { fitResumeToPage: true, onePage });
      }),
    { source: printHtml.toString(), documentHtml: html, onePage },
  );

  const frame = page.locator("iframe");
  const zoom = await page
    .frameLocator("iframe")
    .locator(".resume")
    .evaluate((resume) => {
      const transformScale = Number(resume.style.transform.match(/scale\(([\d.]+)\)/)?.[1] ?? 1);
      return resume.style.transform === "none" ? Number(resume.style.zoom) : transformScale;
    });
  const documentHtml = await frame.evaluate(
    (element) =>
      `<!doctype html>${(element as HTMLIFrameElement).contentDocument?.documentElement.outerHTML ?? ""}`,
  );
  await page.setContent(documentHtml, { waitUntil: "load" });
  const bytes = await page.pdf({ format: "A4", preferCSSPageSize: true, printBackground: true });
  const pdf = await getDocument({ data: new Uint8Array(bytes) }).promise;
  const pageTexts: string[] = [];
  const fontSizes: number[] = [];
  const sizedText: Array<{ text: string; size: number }> = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const content = await (await pdf.getPage(pageNumber)).getTextContent();
    const pageText: string[] = [];
    for (const item of content.items) {
      if (!("str" in item)) continue;
      pageText.push(item.str);
      const size = Math.hypot(item.transform[0], item.transform[1]);
      if (size) {
        fontSizes.push(size);
        sizedText.push({ text: item.str, size });
      }
    }
    pageTexts.push(pageText.join(" "));
  }
  await pdf.destroy();
  return { pageTexts, fontSizes, sizedText, zoom };
}

function atsResumeHtml(body: string, css: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><style id="resume-styles">${css}</style></head><body><article class="resume resume--ats"><header><h1>BHAVYA JAIN</h1><p>Forward Deployed AI Solutions Engineer | Full-Stack Developer</p><p class="ats-contact">bhavya@example.com · +91 7649088147 · linkedin.com/in/bhavyajain-dev · github.com/jain680 · portfolio.example · vizify.dev</p></header><main class="r-body">${body}</main></article></body></html>`;
}

test.describe("Chromium resume PDF export", () => {
  test("waits for afterprint and removes the iframe after printing returns in desktop and mobile engines", async () => {
    const browserScenarios = [
      { name: "Chrome", launch: () => chromium.launch({ channel: "chrome" }) },
      { name: "Edge", launch: () => chromium.launch({ channel: "msedge" }) },
      { name: "Firefox", launch: () => firefox.launch() },
      { name: "Mobile Safari engine", launch: () => webkit.launch(), mobile: true },
    ];

    for (const scenario of browserScenarios) {
      const browser = await scenario.launch();
      try {
        const context = await browser.newContext(
          scenario.mobile
            ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }
            : undefined,
        );
        const page = await context.newPage();
        await page.addInitScript(() => {
          Object.defineProperty(window, "print", {
            configurable: true,
            value: () => window.parent.document.dispatchEvent(new Event("resume-print-started")),
          });
        });
        await page.goto("about:blank");
        await page.evaluate(
          ({ source, documentHtml }) =>
            new Promise<void>((resolve) => {
              document.addEventListener("resume-print-started", () => resolve(), { once: true });
              const invokePrint = new Function(`return (${source})`)() as (
                html: string,
                options: { fitResumeToPage: boolean; onAfterPrint: () => void },
              ) => void;
              invokePrint(documentHtml, {
                fitResumeToPage: true,
                onAfterPrint: () => {
                  document.documentElement.dataset.afterprintFired = "true";
                },
              });
            }),
          { source: printHtml.toString(), documentHtml: resumeHtml("<p>PRINT-RETURN-CHECK</p>") },
        );

        expect(await page.locator("iframe").count(), scenario.name).toBe(1);
        expect(
          await page.locator("html").getAttribute("data-afterprint-fired"),
          scenario.name,
        ).toBeNull();
        await page.locator("iframe").evaluate((frame) => {
          (frame as HTMLIFrameElement).contentWindow?.dispatchEvent(new Event("afterprint"));
        });
        expect(await page.locator("iframe").count(), scenario.name).toBe(0);
        await expect(page.locator("html"), scenario.name).toHaveAttribute(
          "data-afterprint-fired",
          "true",
        );
        await context.close();
      } finally {
        await browser.close();
      }
    }
  });

  test("keeps overflow-prone resume text readable on one page when it fits at 0.8 zoom", async ({
    page,
  }) => {
    const longWord = `unbroken-${"candidate".repeat(24)}-end`;
    const wideSkills = `Wide skills: ${Array.from({ length: 32 }, (_, index) => `Skill${index + 1}`).join(" | ")}`;
    const entries = Array.from(
      { length: 7 },
      (_, index) =>
        `<article class="r-entry"><span>ONEPAGE-ENTRY-${index + 1}</span><span>Resume achievement ${index + 1}</span></article>`,
    ).join("");
    const result = await exportThroughChromium(
      page,
      resumeHtml(
        `<section class="r-sec"><h2>Skills and experience</h2><ul class="r-clist"><li>${wideSkills}</li></ul><ul class="r-bullets"><li class="r-text">${longWord}</li></ul><p class="r-text">The contact link is in the header.</p>${entries}</section>`,
      ),
    );
    const normalizedText = result.pageTexts[0]?.replace(/\s+/g, "") ?? "";

    expect(result.zoom).toBeGreaterThanOrEqual(0.8);
    expect(result.pageTexts).toHaveLength(1);
    expect(normalizedText).toContain(longWord.replace(/\s+/g, ""));
    expect(normalizedText).toContain(
      `https://${"careers.example/".repeat(16)}open-role?candidate=full-name`,
    );
    expect(result.pageTexts[0]).toContain("Skill32");
    expect(result.pageTexts[0]).toContain("ONEPAGE-ENTRY-7");
    expect(Math.min(...result.fontSizes)).toBeGreaterThanOrEqual(9);
  });

  test("flows long resumes onto two pages and keeps each experience entry together", async ({
    page,
  }) => {
    const entries = Array.from(
      { length: 36 },
      (_, index) =>
        `<article class="r-entry"><span>TWOPAGE-ENTRY-${index + 1}-START</span><span>TWOPAGE-ENTRY-${index + 1}-END</span></article>`,
    ).join("");
    const result = await exportThroughChromium(
      page,
      resumeHtml(`<section class="r-sec"><h2>Professional experience</h2>${entries}</section>`),
    );

    expect(result.zoom).toBe(0.8);
    expect(result.pageTexts).toHaveLength(2);
    for (let index = 1; index <= 36; index += 1) {
      const startPage = result.pageTexts.findIndex((text) =>
        text.includes(`TWOPAGE-ENTRY-${index}-START`),
      );
      const endPage = result.pageTexts.findIndex((text) =>
        text.includes(`TWOPAGE-ENTRY-${index}-END`),
      );
      expect(startPage, `entry ${index} start should be present`).toBeGreaterThanOrEqual(0);
      expect(endPage, `entry ${index} end should be present`).toBe(startPage);
    }
    expect(Math.min(...result.fontSizes)).toBeGreaterThanOrEqual(9 - 0.001);
  });

  test("fits the editor one-page option to one A4 page", async ({ page }) => {
    const entries = Array.from(
      { length: 30 },
      (_, index) =>
        `<article class="r-entry"><span>EDITOR-ENTRY-${index + 1}-START</span><span>EDITOR-ENTRY-${index + 1}-END</span></article>`,
    ).join("");
    const result = await exportThroughChromium(
      page,
      resumeHtml(`<section class="r-sec"><h2>Professional experience</h2>${entries}</section>`),
      true,
    );

    expect(result.zoom).toBeLessThan(0.8);
    expect(result.pageTexts).toHaveLength(1);
    expect(result.pageTexts[0]).toContain("EDITOR-ENTRY-30-END");
  });

  test("keeps an empty-theme resume styled and removes contact list bullets", async ({ page }) => {
    const result = await exportThroughChromium(
      page,
      resumeHtml(
        '<section class="r-sec"><h2>Contact</h2><ul class="r-contact"><li>candidate@example.com</li><li>linkedin.com/in/candidate</li></ul><p>Resume body text.</p></section>',
        "",
      ),
      true,
    );

    expect(result.pageTexts).toHaveLength(1);
    expect(result.pageTexts[0]).toContain("candidate@example.com");
    expect(result.pageTexts[0]).not.toContain("•");
    expect(Math.min(...result.fontSizes)).toBeGreaterThan(6);
  });

  test("keeps a detailed multi-section resume on one page without clipping", async ({ page }) => {
    const realisticStyles = `${stylesheet}
      .resume { font: 13px/1.45 Arial, sans-serif; }
      .r-head { padding: 36px 50px 16px; }
      .r-head h1 { font-size: 28px; }
      .r-body { padding: 4px 50px 38px; }
      .r-sec { margin-top: 22px; }
      .resume .r-sec, .resume .r-entry { break-inside: avoid-page; }
      .resume .r-sec:not([data-s="contact"]) ~ .r-sec { margin-top: 22px; padding-top: 22px; border-top: 1px solid #ddd; }
      .r-sec h2 { margin: 0 0 8px; font-size: 12px; }
      .r-entry { height: auto; margin-bottom: 12px; }
      .r-title { font-size: 12px; font-weight: 700; }
      .r-date { font-size: 11px; }
      .r-bullets { margin: 4px 0 0; padding-left: 18px; }
      .r-bullets li { margin: 2px 0; }
    `;
    const bullet = (label: string, text: string) => `<li>${label}: ${text}</li>`;
    const entry = (label: string, details: string[]) =>
      `<article class="r-entry"><div class="r-title">${label}</div><ul class="r-bullets">${details.map((detail, index) => bullet(`${label}-BULLET-${index + 1}`, detail)).join("")}</ul></article>`;
    const content = [
      `<section class="r-sec"><h2>Summary</h2><p class="r-text">Full-stack developer building production web applications and AI-powered products. Strong experience turning customer needs into responsive, accessible interfaces, dependable APIs, and maintainable software from design through deployment.</p></section>`,
      `<section class="r-sec"><h2>Technical skills</h2><ul class="r-clist"><li>Languages: TypeScript, JavaScript, Python, C++, SQL</li><li>Backend: Node.js, NestJS, Express, Django, REST APIs</li><li>Frontend: React, Next.js, HTML, CSS, Tailwind</li><li>Database: PostgreSQL, MySQL, Supabase, Prisma</li><li>Tools: Git, GitHub, Linux, CI/CD, Testing, Agile</li></ul></section>`,
      `<section class="r-sec"><h2>Professional experience</h2>${entry("EXPERIENCE-1", ["Delivered production-ready platform features from requirements through testing and deployment.", "Built and integrated REST APIs with React, Node.js, TypeScript and a relational database.", "Worked with product teams to improve system reliability and user workflows."])}${entry("EXPERIENCE-2", ["Developed real-time services and third-party integrations for customer-facing applications.", "Designed, built and tested reusable modules with senior developers."])}</section>`,
      `<section class="r-sec"><h2>Projects</h2>${entry("PROJECT-1", ["Created a browser-based computer vision workflow with live previews and export.", "Improved usability by making the editing steps clear and responsive."])}${entry("PROJECT-2", ["Built an AI-assisted book workflow that identifies dialogue and routes uncertain cases for review."])}${entry("PROJECT-3", ["Created a travel recommendation experience by combining third-party APIs and AI services."])}${entry("PROJECT-4", ["Developed a quiz platform with authentication and scoring for concurrent users."])}</section>`,
      `<section class="r-sec"><h2>Education</h2>${entry("EDUCATION-1", ["Bachelor of Technology, 2022–2026. GPA 8.6/10."])}</section>`,
      `<section class="r-sec"><h2>Certifications and achievements</h2><p>Data analytics job simulation; edge computing certification; selected for a national young scientist competition.</p></section>`,
    ].join("");
    const result = await exportThroughChromium(page, resumeHtml(content, realisticStyles));
    const text = result.pageTexts[0] ?? "";

    expect(result.zoom).toBeGreaterThanOrEqual(0.8);
    expect(result.pageTexts).toHaveLength(1);
    for (const marker of [
      "EXPERIENCE-1",
      "PROJECT-4",
      "EDUCATION-1",
      "Certifications and achievements",
    ])
      expect(text).toContain(marker);
    expect(Math.min(...result.fontSizes)).toBeGreaterThanOrEqual(9 - 0.001);
  });

  test("compacts an ATS resume to one page while keeping its content readable", async ({
    page,
  }) => {
    const atsStyles = `${stylesheet}
      .resume--ats { padding: 14mm 15mm; font: 12pt/1.4 Georgia, serif; }
      .resume--ats > header { padding: 5pt 0 10pt; border-bottom: 1px solid #a9bfd3; text-align: center; }
      .resume--ats > header h1 { margin: 0; font: 500 25pt Georgia, serif; }
      .resume--ats > header > p:first-of-type { margin: 5pt 0 0; font: 9.5pt Arial, sans-serif; }
      .resume--ats > header .ats-contact { margin-top: 7pt; font: 8.5pt Arial, sans-serif; }
      .resume--ats section { margin-top: 12pt; }
      .resume--ats section h2 { margin: 0 0 8pt; padding-bottom: 5pt; border-bottom: 1px solid #b5c9db; font: 600 11pt Arial, sans-serif; }
      .resume--ats .ats-entry { margin-bottom: 8pt; }
      .resume--ats .ats-entry h3 { margin: 0; font: 600 10pt Arial, sans-serif; }
      .resume--ats .ats-entry ul { margin: 4pt 0 0; padding-left: 18pt; }
      .resume--ats .ats-entry li { margin: 2pt 0; }
    `;
    const entry = (label: string, bullets: number) =>
      `<article class="ats-entry"><h3>${label}</h3><ul>${Array.from(
        { length: bullets },
        (_, index) =>
          `<li>${label}-BULLET-${index + 1}: Delivered a complete production feature from requirements through release.</li>`,
      ).join("")}</ul></article>`;
    const content = [
      `<section class="r-sec"><h2>Summary</h2><p>Full-stack developer building production web applications and AI-powered products, turning user requirements into reliable software from design through deployment.</p></section>`,
      `<section class="r-sec"><h2>Technical Skills</h2>${entry("SKILLS", 2)}</section>`,
      `<section class="r-sec"><h2>Featured Product</h2>${entry("VIZIFY", 4)}</section>`,
      `<section class="r-sec"><h2>Professional Experience</h2>${entry("EXPERIENCE-1", 4)}${entry("EXPERIENCE-2", 3)}</section>`,
      `<section class="r-sec"><h2>AI Projects</h2>${entry("PROJECT-1", 2)}${entry("PROJECT-2", 2)}${entry("PROJECT-3", 1)}${entry("PROJECT-4", 1)}</section>`,
      `<section class="r-sec"><h2>Education</h2>${entry("EDUCATION-1", 1)}</section>`,
      `<section class="r-sec"><h2>Certifications &amp; Achievements</h2><p>Data analytics simulation; edge computing certification; selected for a national young scientist competition.</p></section>`,
    ].join("");
    const result = await exportThroughChromium(page, atsResumeHtml(content, atsStyles));
    const text = result.pageTexts[0] ?? "";
    const lastBullet = result.sizedText.find(({ text: itemText }) =>
      itemText.includes("PROJECT-4-BULLET-1"),
    );

    expect(result.zoom).toBeGreaterThanOrEqual(0.8);
    expect(result.pageTexts).toHaveLength(1);
    expect(text).toContain("PROJECT-4-BULLET-1");
    expect(text).toContain("EDUCATION-1");
    expect(text).toContain("Certifications");
    expect(lastBullet?.size).toBeGreaterThanOrEqual(9 - 0.001);
  });
});
