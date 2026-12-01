// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AIChatPanel from "@/components/AIChatPanel";

const resumeCsv = "name,summary\nTaylor,Experienced designer\n";
const proposal = {
  csv: "name,summary\nTaylor,User-focused designer\n",
  diff: {
    added: 1,
    removed: 1,
    lines: [
      { type: "del", line: "Taylor,Experienced designer" },
      { type: "add", line: "Taylor,User-focused designer" },
    ],
  },
};

let fetchMock: ReturnType<typeof vi.fn>;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function renderPanel() {
  return render(
    <AIChatPanel
      csv={resumeCsv}
      projectName="Taylor’s resume"
      signInHref="/sign-in"
      ensureProjectId={async () => "project-1"}
      onProposalChange={vi.fn()}
    />,
  );
}

describe("AIChatPanel", () => {
  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends a chat request, previews a proposal, and saves it as a new version", async () => {
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse({
          reply: "I tightened the summary without adding new claims.",
          changes: ["Made the summary more concise"],
          proposal,
          creditsLeft: 2,
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({ version: { id: "version-1", name: "Taylor - AI revision" } }),
      );

    renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Make my summary shorter" }));

    expect(await screen.findByText("Your revised version is ready.")).toBeInTheDocument();
    expect(screen.getByText("2 credits left")).toBeInTheDocument();
    const request = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(request.csv).toBe(resumeCsv);
    expect(request.messages).toEqual([{ role: "user", content: "Make my summary shorter" }]);

    await userEvent.click(screen.getByRole("button", { name: "Save as new version" }));
    expect(await screen.findByText(/Saved as “Taylor - AI revision”/)).toBeInTheDocument();
    expect(fetchMock.mock.calls[1][0]).toBe("/api/ai/chat/apply");
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string)).toEqual({
      projectId: "project-1",
      csv: proposal.csv,
    });
  });

  it("shows authentication errors and a sign-in link", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ error: { code: "UNAUTHENTICATED", message: "Sign in to use AI chat" } }, 401),
    );

    renderPanel();
    await userEvent.click(screen.getByRole("button", { name: "Tailor my resume to this job" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Sign in to use AI chat");
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/sign-in");
  });
});
