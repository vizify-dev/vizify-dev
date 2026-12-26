// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE } from "@/lib/resume/form";
import { AiResumeHelper, AiTailorPanel, AtsObserverPanel } from "./ResumeToolsPanels";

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

  it("reviews an AI helper proposal before applying it", async () => {
    const proposedCsv = csv.replace("Name,Alex Morgan", "Name,Rohan");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        reply: "I updated the name as requested.",
        changes: ["Updated the name field."],
        proposal: {
          csv: proposedCsv,
          diff: {
            added: 1,
            removed: 1,
            lines: [
              { type: "del", line: "Name,Alex Morgan,Engineer,," },
              { type: "add", line: "Name,Rohan,Engineer,," },
            ],
          },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const onApply = vi.fn();

    render(<AiResumeHelper csv={csv} signedIn enabled onApply={onApply} />);
    await userEvent.type(
      screen.getByRole("textbox", { name: "Optional AI helper" }),
      "Change name to Rohan",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send AI request" }));
    await screen.findByText("Review suggested changes");

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/chat",
      expect.objectContaining({
        method: "POST",
        body: expect.stringContaining('"Change name to Rohan"'),
      }),
    );
    expect(onApply).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Apply to resume" }));
    expect(onApply).toHaveBeenCalledWith(proposedCsv);
  });

  it("keeps the AI helper unavailable when the feature flag is off", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<AiResumeHelper csv={csv} signedIn enabled={false} onApply={vi.fn()} />);

    expect(screen.getByRole("textbox", { name: "Optional AI helper" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Send AI request" })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("requires sign-in before sending an AI helper request", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    render(<AiResumeHelper csv={csv} signedIn={false} enabled onApply={vi.fn()} />);
    await userEvent.type(
      screen.getByRole("textbox", { name: "Optional AI helper" }),
      "Change name to Rohan",
    );
    await userEvent.click(screen.getByRole("button", { name: "Send AI request" }));

    expect(await screen.findByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in?next=%2Feditor&returnTo=%2Feditor",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("runs local ATS checks and adds a missing job keyword to resume skills", async () => {
    const onCsvChange = vi.fn();
    const onOpenAITailor = vi.fn();

    render(
      <AtsObserverPanel
        csv={csv}
        style={DEFAULT_RESUME_STYLE}
        aiEnabled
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

  it("loads a text job description file into the local keyword check", async () => {
    render(
      <AtsObserverPanel
        csv={csv}
        style={DEFAULT_RESUME_STYLE}
        aiEnabled={false}
        onCsvChange={vi.fn()}
        onOpenAITailor={vi.fn()}
      />,
    );
    const file = new File(["Docker and PostgreSQL experience"], "role.txt", {
      type: "text/plain",
    });
    Object.defineProperty(file, "text", {
      value: vi.fn().mockResolvedValue("Docker and PostgreSQL experience"),
    });

    fireEvent.change(screen.getByLabelText("Upload job description file"), {
      target: { files: [file] },
    });

    expect(await screen.findByRole("status")).toHaveTextContent("Loaded role.txt.");
    expect(screen.getByRole("textbox", { name: "Job description keyword check" })).toHaveValue(
      "Docker and PostgreSQL experience",
    );
  });
});
