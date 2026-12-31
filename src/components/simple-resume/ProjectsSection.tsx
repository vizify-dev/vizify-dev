import type { ResumeProject } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, textAreaClass } from "./fieldStyles";

function getSummary(projects: ResumeProject[]) {
  const summaries = projects
    .map((project) => {
      const name = project.name.trim();
      if (name) return name;
      const description = project.description.split("|")[0].trim();
      return description.toLowerCase() === "describe your project, contribution, and its impact."
        ? ""
        : description;
    })
    .filter(Boolean);
  if (!projects.length) return "";
  return `${projects.length} ${projects.length === 1 ? "project" : "projects"}${
    summaries.length
      ? ` · ${summaries[0]}${summaries.length > 1 ? ` · +${summaries.length - 1} more` : ""}`
      : ""
  }`;
}

export default function ProjectsSection({
  projects,
  onChange,
  onClearSample,
}: {
  projects: ResumeProject[];
  onChange: (projects: ResumeProject[]) => void;
  onClearSample?: () => void;
}) {
  function updateProject(index: number, patch: Partial<ResumeProject>) {
    onChange(
      projects.map((project, current) => (current === index ? { ...project, ...patch } : project)),
    );
  }

  return (
    <SectionCard
      title="Projects"
      summary={getSummary(projects)}
      sample={projects.some((item) => Object.keys(item.sampleFields ?? {}).length > 0)}
      onClearSample={onClearSample}
    >
      <div className="space-y-[10px]">
        {projects.map((project, index) => (
          <article
            key={project.id}
            className="grid gap-x-3 gap-y-2 border-b border-[#eeeeee] pb-4 sm:grid-cols-2"
          >
            {Object.keys(project.sampleFields ?? {}).length > 0 && (
              <p className="text-xs font-semibold text-amber-900 sm:col-span-2">
                Sample data entry
              </p>
            )}
            <input
              aria-label="Project name"
              className={fieldClass}
              value={project.name}
              placeholder="Project name"
              onChange={(event) => updateProject(index, { name: event.target.value })}
            />
            <input
              aria-label="Short subtitle"
              className={fieldClass}
              value={project.subtitle}
              placeholder="Short subtitle"
              onChange={(event) => updateProject(index, { subtitle: event.target.value })}
            />
            <textarea
              aria-label="Project description"
              className={`${textAreaClass} min-h-[62px] resize-y sm:col-span-2`}
              value={project.description.split("|").join("\n")}
              placeholder="What did you build and what impact did it have?"
              onChange={(event) =>
                updateProject(index, { description: event.target.value.split(/\r?\n/).join("|") })
              }
            />
            <div className="flex items-end gap-3 sm:col-span-2">
              <input
                aria-label="Stack or metrics"
                className={fieldClass}
                value={project.meta}
                placeholder="Stack or metrics (e.g. React, Node.js)"
                onChange={(event) => updateProject(index, { meta: event.target.value })}
              />
              <button
                type="button"
                aria-label="Remove project"
                className="mb-1.5 flex h-[43px] w-9 shrink-0 items-center justify-center rounded-md text-[#757575] transition-colors hover:bg-[#F6F5EF] hover:text-red-700"
                onClick={() => onChange(projects.filter((_, current) => current !== index))}
              >
                <svg
                  aria-hidden="true"
                  className="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          </article>
        ))}
      </div>
      <button
        type="button"
        className="mt-[10px] inline-flex items-center gap-2 border-t border-[#eeeeee] pt-3 text-sm font-semibold text-ink hover:text-[#276ef1]"
        onClick={() =>
          onChange([
            ...projects,
            {
              id: `project:new:${Date.now()}`,
              sourceIndex: null,
              section: "Projects",
              name: "",
              subtitle: "",
              description: "",
              meta: "",
            },
          ])
        }
      >
        <svg
          aria-hidden="true"
          className="size-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        Add project
      </button>
    </SectionCard>
  );
}
