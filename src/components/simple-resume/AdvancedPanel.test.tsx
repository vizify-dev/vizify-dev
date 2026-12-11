// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE } from "@/lib/resume/form";
import { parseCsv } from "@/lib/csv-parser";
import AdvancedPanel from "./AdvancedPanel";

vi.mock("@/lib/fonts", () => ({
  jetbrains: { style: { fontFamily: "monospace" } },
}));

vi.mock("@monaco-editor/react", () => ({
  default: ({
    value,
    onChange,
    options,
  }: {
    value: string;
    onChange?: (value: string) => void;
    options: { ariaLabel: string };
  }) => (
    <textarea
      aria-label={options.ariaLabel}
      value={value}
      onChange={(event) => onChange?.(event.currentTarget.value)}
    />
  ),
}));

const csv = `section,title,subtitle,date,details
Name,Alex Morgan,Engineer,,
Experience,Engineer,Acme,2022,Improved reliability by 20%.
`;

describe("Advanced panel", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("applies custom CSS and rejects unbalanced braces", () => {
    const onStyleChange = vi.fn();

    const { rerender } = render(
      <AdvancedPanel
        csv={csv}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={onStyleChange}
        onCsvChange={vi.fn()}
      />,
    );

    const advancedPanel = screen.getByRole("region", { name: "Advanced" });
    expect(advancedPanel).not.toHaveClass("overflow-y-auto");
    expect(advancedPanel).not.toHaveClass("advanced-panel-scroll");
    const editor = screen.getByRole("textbox", { name: "Custom CSS editor" });
    expect((editor as HTMLTextAreaElement).value).toContain("/* Make it your own */");
    fireEvent.change(editor, {
      target: { value: ".resume { color: green; }" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply styles" }));
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      customCss: ".resume { color: green; }",
    });

    fireEvent.change(editor, {
      target: { value: ".resume { color: green;" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply styles" }));
    expect(
      screen.getByText("Check your CSS: opening and closing braces do not match."),
    ).toBeInTheDocument();
    expect(onStyleChange).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Reset to default" }));
    expect((editor as HTMLTextAreaElement).value).toContain(".resume h2");
    expect(onStyleChange).toHaveBeenLastCalledWith({
      ...DEFAULT_RESUME_STYLE,
      customCss: expect.stringContaining(".resume h2"),
    });

    const externalStyle = { ...DEFAULT_RESUME_STYLE, customCss: ".resume { color: blue; }" };
    rerender(
      <AdvancedPanel
        csv={csv}
        style={externalStyle}
        onStyleChange={onStyleChange}
        onCsvChange={vi.fn()}
      />,
    );
    expect((editor as HTMLTextAreaElement).value).toBe(externalStyle.customCss);
  });

  it("adds a selector block to the CSS editor", () => {
    render(
      <AdvancedPanel
        csv={csv}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        onCsvChange={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: ".experience" }));
    expect(
      (screen.getByRole("textbox", { name: "Custom CSS editor" }) as HTMLTextAreaElement).value,
    ).toContain(".experience {\n  \n}");
  });

  it("maps editor CSV labels back to the resume format before applying", () => {
    const onCsvChange = vi.fn();

    const { rerender } = render(
      <AdvancedPanel
        csv={csv}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        onCsvChange={onCsvChange}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "CSV Data" }));
    const editor = screen.getByRole("textbox", { name: "Resume CSV editor" });
    expect((editor as HTMLTextAreaElement).value.split("\n")[0]).toBe(
      "section,title,organization,period,details",
    );

    fireEvent.click(screen.getByRole("button", { name: "Apply CSV" }));
    expect(onCsvChange).toHaveBeenCalledOnce();
    expect(parseCsv(onCsvChange.mock.calls[0][0])[0]).toEqual([
      "section",
      "title",
      "subtitle",
      "date",
      "details",
    ]);

    const updatedCsv = csv.replace("Alex Morgan", "Jamie Lee");
    rerender(
      <AdvancedPanel
        csv={updatedCsv}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        onCsvChange={onCsvChange}
      />,
    );
    expect((editor as HTMLTextAreaElement).value).toContain("Jamie Lee");

    fireEvent.change(editor, { target: { value: "Name,Email\nAlex,alex@example.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply CSV" }));
    expect(screen.getByRole("alert")).toHaveTextContent('needs a "section" column');
    expect(onCsvChange).toHaveBeenCalledOnce();
  });

  it("imports a valid CSV into the editor and exports the current draft", async () => {
    const importedCsv = csv.replace("Alex Morgan", "Sam Rivera");
    const file = new File([importedCsv], "resume.csv", { type: "text/csv" });
    Object.defineProperty(file, "text", {
      value: vi.fn().mockResolvedValue(importedCsv),
    });
    const createObjectURL = vi.fn((blob: Blob) => {
      expect(blob).toBeInstanceOf(Blob);
      return "blob:resume";
    });
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
    let downloadName = "";
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloadName = this.download;
    });
    const onCsvChange = vi.fn();

    render(
      <AdvancedPanel
        csv={csv}
        style={DEFAULT_RESUME_STYLE}
        onStyleChange={vi.fn()}
        onCsvChange={onCsvChange}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "CSV Data" }));
    fireEvent.change(screen.getByLabelText("Import CSV file"), {
      target: { files: [file] },
    });

    const editor = screen.getByRole("textbox", { name: "Resume CSV editor" });
    await vi.waitFor(() => expect((editor as HTMLTextAreaElement).value).toContain("Sam Rivera"));
    fireEvent.click(screen.getByRole("button", { name: "Apply CSV" }));
    expect(parseCsv(onCsvChange.mock.calls[0][0])[1]?.[1]).toBe("Sam Rivera");

    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(createObjectURL.mock.calls[0]?.[0]).toBeInstanceOf(Blob);
    await expect(createObjectURL.mock.calls[0]![0].text()).resolves.toContain(
      "section,title,organization,period,details",
    );
    expect(click).toHaveBeenCalledOnce();
    expect(downloadName).toBe("resume.csv");
  });
});
