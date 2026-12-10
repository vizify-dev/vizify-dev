// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE, parseResume } from "@/lib/resume/form";
import SectionsPanel from "./SectionsPanel";

const data = parseResume(`section,title,subtitle,date,details
Name,Alex Morgan,Engineer,,
About Me,,,,Builds reliable software.
Experience,Engineer,Acme,2022,Improved reliability by 20%.
Technical Skills,,,,TypeScript|React
Certifications,AWS Developer,Amazon,2024,`);

describe("Sections panel", () => {
  it("reorders and hides sections in the resume style", () => {
    const onStyleChange = vi.fn();

    render(
      <SectionsPanel
        data={data}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        onDataChange={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Move Experience up" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      sectionOrder: [
        "experience",
        "about",
        "skills",
        "projects",
        "education",
        "awards",
        "languages",
        "references",
        "other",
      ],
    });

    fireEvent.click(screen.getByRole("switch", { name: "Toggle Experience visibility" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      hiddenSections: ["experience"],
    });
  });

  it("supports dragging sections and toggling the Profile section", () => {
    const onStyleChange = vi.fn();

    render(
      <SectionsPanel
        data={data}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        onDataChange={vi.fn()}
      />,
    );

    const transfer = {
      effectAllowed: "none",
      dropEffect: "none",
      setData: vi.fn(),
      getData: vi.fn().mockReturnValue("experience"),
    };
    const experienceHandle = screen.getByRole("img", { name: "Drag Experience to reorder" });
    const certificationsRow = screen.getByRole("img", {
      name: "Drag Certifications to reorder",
    }).parentElement;
    if (!certificationsRow) throw new Error("Certifications row was not rendered");

    fireEvent.dragStart(experienceHandle, { dataTransfer: transfer });
    fireEvent.dragOver(certificationsRow, { dataTransfer: transfer });
    fireEvent.drop(certificationsRow, { dataTransfer: transfer });

    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      sectionOrder: [
        "about",
        "skills",
        "projects",
        "education",
        "experience",
        "awards",
        "languages",
        "references",
        "other",
      ],
    });

    fireEvent.click(screen.getByRole("switch", { name: "Toggle Profile visibility" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      hiddenSections: ["about"],
    });
  });

  it("adds a custom section row to the resume", () => {
    const onDataChange = vi.fn<(updated: typeof data) => void>();

    render(
      <SectionsPanel
        data={data}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        onDataChange={onDataChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Add a section" }));
    fireEvent.change(
      screen.getByRole("textbox", {
        name: "Section title (e.g. Publications, Open Source, Speaking)",
      }),
      { target: { value: "Publications" } },
    );
    fireEvent.click(screen.getByRole("button", { name: /^Add$/ }));

    const updated = onDataChange.mock.calls[0][0];
    expect(updated.sourceRows[updated.sourceRows.length - 1]?.[updated.columns.section]).toBe(
      "Publications",
    );
  });
});
