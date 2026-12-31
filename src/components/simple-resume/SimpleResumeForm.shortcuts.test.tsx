// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_RESUME_STYLE, parseResume } from "@/lib/resume/form";
import SimpleResumeForm from "../SimpleResumeForm";

const DATA = parseResume(`section,title,subtitle,date,details
Name,Jordan Lee,Product Designer,,
Work Experience,Senior Designer,Acme,2021 - Present,Improved onboarding`);

function renderForm() {
  const onChange = vi.fn();
  const onProfessionChange = vi.fn(() => true);
  const onManageSections = vi.fn();
  render(
    <SimpleResumeForm
      data={DATA}
      onChange={onChange}
      onProfessionChange={onProfessionChange}
      onManageSections={onManageSections}
      style={DEFAULT_RESUME_STYLE}
      onStyleChange={vi.fn()}
      onThemeChange={vi.fn()}
      onResetStyle={vi.fn()}
      customCss={false}
      themes={[]}
    />,
  );
  return { onChange, onManageSections, onProfessionChange };
}

describe("Simple resume keyboard shortcuts", () => {
  it("notifies the parent when a profession template is selected", async () => {
    const user = userEvent.setup();
    const { onChange, onProfessionChange } = renderForm();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Switch profession template" }),
      "analyst",
    );

    expect(onProfessionChange).toHaveBeenCalledWith("analyst");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("opens Find and Replace with Ctrl+H and replaces text across resume fields", async () => {
    const user = userEvent.setup();
    const { onChange } = renderForm();
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Full name" }), {
      key: "h",
      ctrlKey: true,
    });

    await user.type(screen.getByRole("textbox", { name: "Find text" }), "designer");
    await user.type(screen.getByRole("textbox", { name: "Replace with" }), "strategist");
    await user.click(screen.getByRole("button", { name: "Replace all" }));

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        profile: expect.objectContaining({ title: "Product strategist" }),
        jobs: [expect.objectContaining({ role: "Senior strategist" })],
      }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Replaced 2 matches.");
  });

  it("opens Find with Ctrl+F and locates a matching field", async () => {
    const user = userEvent.setup();
    renderForm();
    const name = screen.getByRole("textbox", { name: "Full name" });
    name.focus();
    fireEvent.keyDown(name, { key: "f", ctrlKey: true });

    await user.type(screen.getByRole("textbox", { name: "Find text" }), "Jordan");
    await user.keyboard("{Enter}");

    await waitFor(() => expect(name).toHaveFocus());
    expect(name).toHaveValue("Jordan Lee");
    expect((name as HTMLInputElement).selectionStart).toBe(0);
    expect((name as HTMLInputElement).selectionEnd).toBe(6);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens section management from the content panel", async () => {
    const user = userEvent.setup();
    const { onManageSections } = renderForm();

    await user.click(screen.getByRole("button", { name: "Manage sections" }));

    expect(onManageSections).toHaveBeenCalledOnce();
  });
});
