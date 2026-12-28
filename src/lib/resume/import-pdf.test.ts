import { describe, expect, it } from "vitest";
import { parseCsv } from "../csv-parser";
import { pdfTextToResumeCsv, ResumePdfImportError } from "./import-pdf";

describe("pdfTextToResumeCsv", () => {
  it("maps common resume sections to editable resume rows", () => {
    const csv = pdfTextToResumeCsv(
      [
        "ANJALI MISHRA",
        "Software Engineer",
        "+91 9876543210 | Pune, India | anjali@example.com | linkedin.com/in/anjali",
        "SUMMARY",
        "Built reliable backend services for growing teams.",
        "EXPERIENCE",
        "Software Engineer | Northwind Labs | Nov 2024 - Present",
        "\u2022 Improved deployment reliability and cut release time",
        "for the team.",
        "Backend Engineer | Brightpath Media | Jun 2024 - Sep 2024",
        "• Built internal publishing tools.",
        "EDUCATION",
        "B.Tech Computer Science | VIT | 2020 - 2024",
        "SKILLS",
        "TypeScript, React, SQL",
      ].join("\n"),
    );
    const rows = parseCsv(csv);

    expect(rows.find((row) => row[0] === "Name")).toEqual([
      "Name",
      "ANJALI MISHRA",
      "Software Engineer",
      "",
      "",
    ]);
    expect(rows.find((row) => row[0] === "Contact")?.[4]).toContain("anjali@example.com");
    expect(rows.find((row) => row[0] === "Contact")?.[4]).toContain("+91 9876543210");
    expect(rows.find((row) => row[0] === "Contact")?.[4]).toContain("Pune, India");
    expect(rows.find((row) => row[0] === "Contact")?.[4]).toContain("linkedin.com/in/anjali");
    expect(rows.some((row) => row[0] === "Phone" || row[0] === "Email")).toBe(false);
    expect(rows.find((row) => row[0] === "SUMMARY")?.[4]).toContain(
      "Built reliable backend services",
    );
    expect(rows.filter((row) => row[0] === "EXPERIENCE")).toHaveLength(2);
    expect(rows.find((row) => row[0] === "EXPERIENCE")?.[4]).toContain(
      "Improved deployment reliability and cut release time for the team.",
    );
    expect(rows.find((row) => row[0] === "EDUCATION")).toEqual([
      "EDUCATION",
      "B.Tech Computer Science",
      "VIT",
      "2020 - 2024",
      "",
    ]);
    expect(rows.find((row) => row[0] === "SKILLS")?.[4]).toBe("TypeScript|React|SQL");
    expect(rows.findIndex((row) => row[0] === "EXPERIENCE")).toBeLessThan(
      rows.findIndex((row) => row[0] === "EDUCATION"),
    );
  });

  it("keeps certifications out of education and rejects an email host as a website", () => {
    const csv = pdfTextToResumeCsv(
      [
        "NADIA PATEL",
        "Data Analyst",
        "nadia@gmail.com",
        "SUMMARY",
        "Builds reporting systems.",
        "EDUCATION",
        "BSc Statistics | State University | 2018 - 2022",
        "CERTIFICATIONS & ACHIEVEMENTS",
        "\u2022 Tableau Certified",
        "Data Analyst certification.",
      ].join("\n"),
    );
    const rows = parseCsv(csv);

    expect(rows.some((row) => row[0] === "Website")).toBe(false);
    expect(rows.find((row) => row[0] === "EDUCATION")?.[4]).toBe("");
    expect(rows.find((row) => row[0] === "CERTIFICATIONS & ACHIEVEMENTS")?.[1]).toBe(
      "Tableau Certified Data Analyst certification.",
    );
  });

  it("preserves source section names, order, and grouped skills", () => {
    const rows = parseCsv(
      pdfTextToResumeCsv(
        [
          "BHAVYA JAIN",
          "Forward Deployed AI Engineer | Full-Stack Developer",
          "bhavya@example.com | +91 7649088147",
          "PROFESSIONAL SUMMARY",
          "Builds production AI products.",
          "TECHNICAL SKILLS",
          "AI & Machine Learning: Generative AI, AI-Powered",
          "Applications, LLM Integration",
          "Languages: Python, TypeScript",
          "FEATURED PRODUCT",
          "Vizify | Open-Source Career Platform | 2024",
          "• Built a live resume platform.",
          "PROFESSIONAL EXPERIENCE",
          "Software Engineer | Northstar | 2022 - Present",
          "• Built reliable services.",
          "AI PROJECTS",
          "Wallora | AI Wall Paint Visualizer | 2024",
          "• Built an AI visualization product.",
          "EDUCATION",
          "B.Tech | MITS | 2022 - 2026",
          "CERTIFICATIONS & ACHIEVEMENTS",
          "• NPTEL Edge Computing",
        ].join("\n"),
      ),
    );
    const sectionNames = rows.slice(2).map((row) => row[0]);

    expect(rows.find((row) => row[0] === "Name")?.[2]).toBe(
      "Forward Deployed AI Engineer | Full-Stack Developer",
    );
    expect(sectionNames).toEqual([
      "Contact",
      "PROFESSIONAL SUMMARY",
      "TECHNICAL SKILLS",
      "FEATURED PRODUCT",
      "PROFESSIONAL EXPERIENCE",
      "AI PROJECTS",
      "EDUCATION",
      "CERTIFICATIONS & ACHIEVEMENTS",
    ]);
    expect(rows.find((row) => row[0] === "TECHNICAL SKILLS")?.[4]).toContain(
      "AI & Machine Learning:|Generative AI|AI-Powered Applications|LLM Integration",
    );
    expect(rows.find((row) => row[0] === "TECHNICAL SKILLS")?.[4]).toContain(
      "Languages:|Python|TypeScript",
    );
  });

  it("reports scanned PDFs that contain no selectable text", () => {
    expect(() => pdfTextToResumeCsv(" \n ")).toThrow(ResumePdfImportError);
    expect(() => pdfTextToResumeCsv("image-only resume")).toThrow("Could not find resume sections");
  });

  it("preserves a summary that appears before the first section heading", () => {
    const csv = pdfTextToResumeCsv(
      [
        "NADIA PATEL",
        "Data Analyst",
        "Analyst experienced in building reliable reporting systems.",
        "EXPERIENCE",
        "Data Analyst | Northstar | 2022 - Present",
        "EDUCATION",
        "BSc Statistics | State University | 2018 - 2022",
      ].join("\n"),
    );

    expect(parseCsv(csv).find((row) => row[0] === "About Me")?.[4]).toContain(
      "building reliable reporting systems",
    );
  });
});
