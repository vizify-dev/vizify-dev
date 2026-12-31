// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ResumeCertification, ResumeEducation, ResumeProject } from "@/lib/resume/form";
import CertificationsSection from "./CertificationsSection";
import EducationSection from "./EducationSection";
import ProjectsSection from "./ProjectsSection";

const project: ResumeProject = {
  id: "project:one",
  sourceIndex: null,
  section: "Projects",
  name: "Vizify",
  subtitle: "Resume builder",
  description: "Built a resume editor.",
  meta: "React, TypeScript",
};

const education: ResumeEducation = {
  id: "education:one",
  sourceIndex: null,
  section: "Education",
  degree: "B.S. Computer Science",
  institution: "State University",
  dates: "2020–2024",
  details: "Honors",
};

const certification: ResumeCertification = {
  id: "certification:one",
  sourceIndex: null,
  section: "Certifications",
  title: "AWS Developer",
  issuer: "Amazon",
  date: "2024",
  details: "Associate",
};

describe("resume content sections", () => {
  it("shows all reference project fields and preserves their distinct values", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ProjectsSection projects={[project]} onChange={onChange} />);
    await user.click(screen.getByText("Projects"));

    expect(screen.getByRole("textbox", { name: "Project name" })).toHaveValue("Vizify");
    expect(screen.getByRole("textbox", { name: "Short subtitle" })).toHaveValue("Resume builder");
    expect(screen.getByRole("textbox", { name: "Project description" })).toHaveValue(
      "Built a resume editor.",
    );
    expect(screen.getByRole("textbox", { name: "Stack or metrics" })).toHaveValue(
      "React, TypeScript",
    );
    expect(screen.getByRole("button", { name: "Remove project" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Add project" })).toBeVisible();
  });

  it("shows degree, institution, and years without exposing hidden education details", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<EducationSection education={[education]} onChange={onChange} />);
    await user.click(screen.getByText("Education"));

    expect(screen.getByRole("textbox", { name: "Degree" })).toHaveValue("B.S. Computer Science");
    expect(screen.getByRole("textbox", { name: "Institution" })).toHaveValue("State University");
    expect(screen.getByRole("textbox", { name: "Years" })).toHaveValue("2020–2024");
    expect(screen.queryByRole("textbox", { name: "Details" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add education" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove education" })).not.toBeInTheDocument();
  });

  it("selects education start and end months with the custom year picker", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<EducationSection education={[education]} onChange={onChange} />);
    await user.click(screen.getByText("Education"));
    await user.click(
      screen.getByRole("button", { name: "Choose dates for B.S. Computer Science" }),
    );

    await user.click(screen.getByRole("button", { name: "Start date: Jan 2020" }));
    await user.click(screen.getByRole("button", { name: "Choose year, 2020" }));
    await user.click(screen.getByRole("button", { name: "2023", exact: true }));
    await user.click(screen.getByRole("button", { name: "Aug 2023" }));

    await user.click(screen.getByRole("button", { name: "End date: Dec 2024" }));
    await user.click(screen.getByRole("button", { name: "Choose year, 2024" }));
    await user.click(screen.getByRole("button", { name: "2027", exact: true }));
    await user.click(screen.getByRole("button", { name: "May 2027" }));
    await user.click(screen.getByRole("button", { name: "Apply dates" }));

    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ dates: "Aug 2023 – May 2027" }),
    ]);
  });

  it("creates an education entry when an empty education field is first edited", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<EducationSection education={[]} onChange={onChange} />);
    await user.click(screen.getByText("Education"));
    await user.type(screen.getByRole("textbox", { name: "Degree" }), "B");

    expect(onChange).toHaveBeenLastCalledWith([
      expect.objectContaining({
        sourceIndex: null,
        section: "Education",
        degree: "B",
      }),
    ]);
  });

  it("shows certification name and year while retaining hidden issuer data", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CertificationsSection certifications={[certification]} onChange={onChange} />);
    await user.click(screen.getByText("Certifications"));

    expect(screen.getByRole("textbox", { name: "Certification name" })).toHaveValue(
      "AWS Developer",
    );
    expect(screen.getByRole("textbox", { name: "Year" })).toHaveValue("2024");
    expect(screen.queryByRole("textbox", { name: "Issuer" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove certification" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Add certification" })).toBeVisible();
  });
});
