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
`;

function ResumeAboutHarness() {
  const [data, setData] = useState(() => parseResume(INITIAL_CSV));
  const csv = toCsv(data);
  return (
    <>
      <AboutSection data={data} onChange={(next) => setData(parseResume(toCsv(next)))} />
      <output aria-label="Resume CSV">{csv}</output>
    </>
  );
}

describe("Simple resume email field", () => {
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

  it("clears the phone from resume data immediately", async () => {
    const data = parseResume(`section,title,subtitle,date,details
Contact,,,,+1 555 010 2040`);
    const onChange = vi.fn();
    render(<AboutSection data={data} onChange={onChange} />);

    await userEvent.clear(screen.getByRole("textbox", { name: "Phone" }));

    expect(onChange).toHaveBeenLastCalledWith({
      ...data,
      profile: { ...data.profile, phone: "" },
    });
  });
});
