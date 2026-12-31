import Link from "next/link";

const sectionIds: Record<string, string> = {
  "About you": "about",
  Experience: "experience",
  Skills: "skills",
  Projects: "projects",
  Education: "education",
  Certifications: "certifications",
};

function getSectionId(section: string) {
  return (
    sectionIds[section] ??
    section
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
  );
}

export default function SampleDataNotice({
  sections,
  editHref = "/editor",
}: {
  sections: string[];
  editHref?: string;
}) {
  if (!sections.length) return null;
  return (
    <aside
      role="alert"
      className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
    >
      <p className="font-semibold">Replace or clear sample data before continuing.</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {sections.map((section) => (
          <li key={section}>
            <Link
              className="font-medium underline underline-offset-2"
              href={`${editHref}#resume-sample-${getSectionId(section)}`}
            >
              {section}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
