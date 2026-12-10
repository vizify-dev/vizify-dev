// @vitest-environment jsdom
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { ResumeJob } from "@/lib/resume/form";
import ExperienceSection from "./ExperienceSection";

const initialJobs: ResumeJob[] = [
  {
    id: "job:linear",
    sourceIndex: null,
    section: "Experience",
    role: "Software Engineer",
    company: "Linear",
    dates: "2022 — Present",
    achievements: ["Built REST APIs for core workflows."],
  },
  {
    id: "job:orbit",
    sourceIndex: null,
    section: "Experience",
    role: "Frontend Developer",
    company: "Orbit",
    dates: "2020 — 2022",
    achievements: ["Improved release speed by 40%."],
  },
];

function ExperienceHarness() {
  const [jobs, setJobs] = useState(initialJobs);
  return <ExperienceSection jobs={jobs} onChange={setJobs} />;
}

describe("experience section editor", () => {
  it("navigates between roles and adds achievements to the selected role", async () => {
    const user = userEvent.setup();
    render(<ExperienceHarness />);

    expect(screen.getByRole("textbox", { name: "Job title" })).toHaveValue("Software Engineer");
    expect(screen.getByRole("textbox", { name: "Company" })).toHaveValue("Linear");
    expect(screen.getByText("1 of 2 roles")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next role: Orbit" }));
    expect(screen.getByRole("textbox", { name: "Job title" })).toHaveValue("Frontend Developer");
    expect(screen.getByRole("textbox", { name: "Company" })).toHaveValue("Orbit");

    await user.click(screen.getByRole("button", { name: "Add bullet" }));
    const achievement = screen.getByRole("textbox", { name: "Achievement 2" });
    await user.type(achievement, "Shipped accessible navigation.");

    expect(achievement).toHaveValue("Shipped accessible navigation.");
    expect(screen.getByText("2 of 2 roles")).toBeInTheDocument();
  });

  it("adds a new role and selects it for editing", async () => {
    const user = userEvent.setup();
    render(<ExperienceHarness />);

    await user.click(screen.getByRole("button", { name: "Add role" }));

    expect(screen.getByText("3 of 3 roles")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Job title" })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: "Company" })).toHaveValue("");
  });
});
