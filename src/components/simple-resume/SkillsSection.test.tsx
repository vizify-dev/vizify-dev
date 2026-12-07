// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SkillsSection from "./SkillsSection";

describe("Simple resume skills section", () => {
  it("uses the boxed focus style and adds a skill", async () => {
    const onChange = vi.fn();
    render(<SkillsSection skills={[]} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "+ Add skill" }));
    const input = screen.getByRole("textbox", { name: "Add a skill" });
    expect(input).toHaveClass("border", "border-line", "focus:ring-2");

    await userEvent.type(input, "Accessibility");
    await userEvent.keyboard("{Enter}");

    expect(onChange).toHaveBeenCalledWith(["Accessibility"]);
  });
});
