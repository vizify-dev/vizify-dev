import { beforeEach, describe, expect, it, vi } from "vitest";

const builders = vi.hoisted(() => ({
  resume: vi.fn(() => "resume html"),
  table: vi.fn(() => "table html"),
  withTools: vi.fn((html: string) => `interactive ${html}`),
  idCard: vi.fn(() => "id card html"),
  board: vi.fn(() => "board html"),
  cards: vi.fn(() => "cards html"),
  certificates: vi.fn(() => "certificates html"),
}));

vi.mock("@/lib/resume", () => ({ buildResumeDocument: builders.resume }));
vi.mock("@/lib/table/preview", () => ({ buildDocument: builders.table }));
vi.mock("@/lib/table/tools", () => ({ withTools: builders.withTools }));
vi.mock("@/lib/cards", () => ({ buildIdCardDocument: builders.idCard }));
vi.mock("@/lib/cards/render", () => ({ buildCardsDocument: builders.cards }));
vi.mock("@/lib/jiraboard/render", () => ({ buildBoardDocument: builders.board }));
vi.mock("@/lib/certificates/render", () => ({
  buildCertificatesDocument: builders.certificates,
}));

import { buildProjectExportDocument, getProjectExportFilename } from "./project-export";

describe("project exports", () => {
  beforeEach(() => vi.clearAllMocks());

  it("uses the resume owner's joined name in the exported filename", () => {
    expect(
      getProjectExportFilename({
        name: "Software Engineer — Master",
        view: "resume",
        csv: `section,title,subtitle,date,details
Name,Priya Nair,Data Analyst,,`,
      }),
    ).toBe("priyanair-vizify.html");
  });

  it("builds a resume export with the saved CSS and photo", () => {
    expect(
      buildProjectExportDocument(
        {
          view: "resume",
          csv: `section,title,subtitle,date,details
Name,Unique Candidate 3947,Product Designer 3947,,`,
          css: "saved css",
          photo: "photo",
        },
        "default css",
      ),
    ).toBe("resume html");
    expect(builders.resume).toHaveBeenCalledWith(
      `section,title,subtitle,date,details
Name,Unique Candidate 3947,Product Designer 3947,,`,
      "saved css",
      "photo",
    );
  });

  it("builds exports for every supported non-resume view", () => {
    const project = { csv: "saved csv", css: "saved css", themeId: "saved-theme" };

    expect(buildProjectExportDocument({ ...project, view: "table" }, "")).toBe(
      "interactive table html",
    );
    expect(buildProjectExportDocument({ ...project, view: "idcard" }, "")).toBe("id card html");
    expect(buildProjectExportDocument({ ...project, view: "board" }, "")).toBe("board html");
    expect(buildProjectExportDocument({ ...project, view: "cards" }, "")).toBe("cards html");
    expect(buildProjectExportDocument({ ...project, view: "certificates" }, "")).toBe(
      "certificates html",
    );
  });
});
