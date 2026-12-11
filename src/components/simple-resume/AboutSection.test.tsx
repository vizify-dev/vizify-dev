// @vitest-environment jsdom
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { parseResume, toCsv } from "@/lib/resume/form";
import AboutSection from "./AboutSection";

const INITIAL_CSV = `section,title,subtitle,date,details
Name,Jordan Lee,Product Designer,,
Contact,,,,
Contact,,,,"Portland, OR"
Contact,,,,github.com/jordan
Contact,,,,linkedin.com/in/jordan
Contact,,,,"+1 555 010 2040"
`;

function ResumeAboutHarness() {
  const [data, setData] = useState(() => parseResume(INITIAL_CSV, { preserveWhitespace: true }));
  const csv = toCsv(data);
  return (
    <>
      <AboutSection
        data={data}
        onChange={(next) => setData(parseResume(toCsv(next), { preserveWhitespace: true }))}
      />
      <output aria-label="Resume CSV">{csv}</output>
    </>
  );
}

describe("Simple resume about section", () => {
  it("keeps spaces while typing a full name", async () => {
    render(<ResumeAboutHarness />);
    const name = screen.getByRole("textbox", { name: "Full name" });

    await userEvent.clear(name);
    await userEvent.type(name, "Jordan Smith");

    expect(name).toHaveValue("Jordan Smith");
    expect(screen.getByLabelText("Resume CSV")).toHaveTextContent("Name,Jordan Smith");
  });

  it("updates drafts immediately and preserves the location", async () => {
    render(<ResumeAboutHarness />);
    const email = screen.getByRole("textbox", { name: "Email" });

    await userEvent.type(email, "jordan");
    expect(screen.getByLabelText("Resume CSV")).toHaveTextContent("Email,,,,jordan");

    await userEvent.type(email, "@example.com");
    expect(email).toHaveValue("jordan@example.com");
    expect(screen.getByLabelText("Resume CSV")).toHaveTextContent("Contact,,,,jordan@example.com");

    await userEvent.tab();

    expect(email).toHaveValue("jordan@example.com");
    expect(screen.getByRole("textbox", { name: "Location" })).toHaveValue("Portland, OR");
  });

  it("shows editable portfolio and LinkedIn fields and keeps phone data intact", async () => {
    render(<ResumeAboutHarness />);
    const website = screen.getByRole("textbox", { name: "GitHub or portfolio" });
    const linkedin = screen.getByRole("textbox", { name: "LinkedIn" });

    expect(screen.getByRole("textbox", { name: "Role headline" })).toHaveValue("Product Designer");
    expect(website).toHaveValue("github.com/jordan");
    expect(linkedin).toHaveValue("linkedin.com/in/jordan");
    expect(screen.getByRole("textbox", { name: "Profile introduction" })).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Phone" })).not.toBeInTheDocument();
    expect(screen.getByText("About you").closest("details")).toHaveAttribute("open");

    await userEvent.clear(website);
    await userEvent.type(website, "github.com/new");
    await userEvent.tab();
    await userEvent.clear(linkedin);
    await userEvent.type(linkedin, "linkedin.com/in/new");
    await userEvent.tab();

    expect(screen.getByLabelText("Resume CSV")).toHaveTextContent("Contact,,,,github.com/new");
    expect(screen.getByLabelText("Resume CSV")).toHaveTextContent("Contact,,,,linkedin.com/in/new");
    expect(screen.getByLabelText("Resume CSV")).toHaveTextContent("Contact,,,,+1 555 010 2040");
  });

  it("clears the email from resume data immediately", async () => {
    const data = parseResume(`section,title,subtitle,date,details
Contact,,,,jordan@example.com`);
    const onChange = vi.fn();
    render(<AboutSection data={data} onChange={onChange} />);

    await userEvent.clear(screen.getByRole("textbox", { name: "Email" }));

    expect(onChange).toHaveBeenLastCalledWith({
      ...data,
      profile: { ...data.profile, email: "" },
    });
  });
});
