// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import LaunchPage from "./LaunchPage";

describe("Launch page interactions", () => {
  it("switches career-stage content and its focused resume entry", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("tab", { name: "Data Analysts" }));

    const panel = screen.getByRole("tabpanel", { name: "Data Analysts" });
    expect(within(panel).getByText("Priya Krishnan")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: /Business Intelligence Analyst/ }));

    expect(
      within(panel).getByText(/Consolidated 14 regional spreadsheet trackers/),
    ).toBeInTheDocument();
  });

  it("opens one FAQ answer at a time", async () => {
    render(<LaunchPage />);
    const user = userEvent.setup();
    const featuresQuestion = screen.getByRole("button", {
      name: "What features are available today versus in development?",
    });
    const storageQuestion = screen.getByRole("button", {
      name: "Where is my resume data stored?",
    });

    await user.click(featuresQuestion);
    expect(featuresQuestion).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/Resume Builder, Live Preview, Curated Themes/)).toBeInTheDocument();

    await user.click(storageQuestion);
    expect(featuresQuestion).toHaveAttribute("aria-expanded", "false");
    expect(storageQuestion).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/saves directly in your browser/)).toBeInTheDocument();
  });
});
