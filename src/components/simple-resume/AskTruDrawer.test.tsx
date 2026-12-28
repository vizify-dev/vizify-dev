// @vitest-environment jsdom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import AskTruDrawer from "./AskTruDrawer";

afterEach(() => vi.restoreAllMocks());

describe("AskTruDrawer", () => {
  it("asks one gap question and keeps a verified proposal pending until accepted", async () => {
    const user = userEvent.setup();
    const onAccept = vi.fn();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        reply: "I drafted this from the experience you described.",
        creditsLeft: 2,
        evidenceVerified: true,
        evidence: [
          {
            change: "Drafted bullet",
            postingQuote: "GraphQL experience preferred",
            resumeEvidence: "Built internal API tools",
            verified: true,
          },
        ],
        proposal: {
          csv: "section,title,subtitle,date,details\nSkills,GraphQL,,,,\n",
          diff: { lines: [{ type: "add", line: "Skills,GraphQL,,,," }] },
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const onClose = vi.fn();
    render(
      <AskTruDrawer
        open
        onClose={onClose}
        csv="section,title,subtitle,date,details\nSkills,APIs,,,,\n"
        role="Backend Engineer"
        jobText="GraphQL experience preferred for this backend role."
        requirements={[{ skill: "GraphQL", status: "missing", evidence: "" }]}
        pinnedLine="Built internal API tools"
        onAccept={onAccept}
      />,
    );

    expect(screen.getByText("Pinned resume line")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "GraphQL" }));
    await user.click(screen.getByRole("button", { name: "A little" }));
    await user.type(
      screen.getByLabelText("What did you do? Add a concrete example."),
      "Queried a GraphQL endpoint in a prototype",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(screen.getByText("Pending resume edit")).toBeVisible());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/ai/chat",
      expect.objectContaining({ method: "POST" }),
    );
    expect(onAccept).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Accept" }));
    expect(onAccept).toHaveBeenCalledWith(
      "section,title,subtitle,date,details\nSkills,GraphQL,,,,\n",
    );
    expect(screen.getByText("Change accepted")).toBeVisible();
  });
});
