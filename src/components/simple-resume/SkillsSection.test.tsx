// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import SkillsSection from "./SkillsSection";

describe("Simple resume skills section", () => {
  it("uses the reference field style and adds a skill", async () => {
    const onChange = vi.fn();
    render(<SkillsSection skills={[]} onChange={onChange} />);

    const input = screen.getByRole("textbox", { name: "Add a skill" });
    expect(input).toHaveClass(
      "rounded-lg",
      "bg-[#FAF9F5]",
      "text-[13.5px]",
      "font-normal",
      "focus:border-[#152C21]",
    );

    await userEvent.type(input, "Accessibility");
    await userEvent.keyboard("{Enter}");

    expect(onChange).toHaveBeenCalledWith(["Accessibility"]);
  });

  it("removes a skill by clicking its chip", async () => {
    const onChange = vi.fn();
    render(<SkillsSection skills={["TypeScript"]} onChange={onChange} />);

    await userEvent.click(screen.getByRole("button", { name: "Remove TypeScript" }));

    expect(onChange).toHaveBeenCalledWith([]);
  });
});
