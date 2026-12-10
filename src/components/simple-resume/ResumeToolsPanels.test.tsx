// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE } from "@/lib/resume/form";
import { AiTailorPanel, AtsObserverPanel } from "./ResumeToolsPanels";

const csv = `section,title,subtitle,date,details
Name,Alex Morgan,Engineer,,
Contact,,,,alex@example.com
Experience,Engineer,Acme,2022,Improved reliability by 20%.
Technical Skills,,,,TypeScript|React
Education,BS Computer Science,State,2020,`;

describe("resume AI and ATS tools", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requires sign-in and applies an AI proposal only after approval", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        reply: "The updated summary highlights relevant API experience.",
        changes: ['Posting: "REST APIs" — resume: "API development".'],
        proposal: {
          csv,
          diff: {
            added: 1,
            removed: 1,
            lines: [
              { type: "del", line: "About Me,,,,Software engineer" },
              { type: "add", line: "About Me,,,,API-focused engineer" },
            ],
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const onApply = vi.fn();

    render(<AiTailorPanel csv={csv} signedIn onApply={onApply} />);
    await userEvent.click(screen.getByRole("button", { name: "Tailor resume with receipts" }));
    await screen.findByText("Review the changed rows");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/chat",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"jobText"'),
      }),
    );
    expect(onApply).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Approve and apply rewrite" }));
    expect(onApply).toHaveBeenCalledWith(csv);
  });

  it("runs local ATS checks and adds a missing job keyword to resume skills", async () => {
    const onCsvChange = vi.fn();
    const onOpenAITailor = vi.fn();

    render(
      <AtsObserverPanel
        csv={csv}
        style={DEFAULT_RESUME_STYLE}
        onCsvChange={onCsvChange}
        onOpenAITailor={onOpenAITailor}
      />,
    );

    expect(screen.getByText("Structural parser checks")).toBeInTheDocument();
    expect(screen.getByText("Selectable header & contact fields")).toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Job description keyword check" }), {
      target: { value: "Docker Docker Docker" },
    });
    await waitFor(() => expect(screen.getByText("Docker")).toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(onCsvChange).toHaveBeenCalledWith(expect.stringContaining("Docker"));

    await userEvent.click(screen.getByRole("button", { name: "Open AI Tailor" }));
    expect(onOpenAITailor).toHaveBeenCalledOnce();
  });
});
