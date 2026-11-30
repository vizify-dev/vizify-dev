// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ExportMenuView from "@/components/ExportMenuView";

function setup() {
  const handlers = {
    onDownloadHtml: vi.fn(),
    onDownloadCss: vi.fn(),
    onDownloadCsv: vi.fn(),
    onDownloadPdf: vi.fn(),
    onCopyHtml: vi.fn(),
  };
  render(<ExportMenuView {...handlers} />);
  return handlers;
}

describe("ExportMenuView", () => {
  it("keeps the menu closed until Export is clicked", () => {
    setup();
    expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
  });

  it("lists export actions and fires the matching handler", async () => {
    const handlers = setup();
    await userEvent.click(screen.getByRole("button", { name: /export/i }));
    const items = await screen.findAllByRole("menuitem");
    expect(items.length).toBeGreaterThanOrEqual(5);

    await userEvent.click(items[0]);
    const called = Object.values(handlers).filter((h) => h.mock.calls.length > 0);
    expect(called).toHaveLength(1);
  });
});
