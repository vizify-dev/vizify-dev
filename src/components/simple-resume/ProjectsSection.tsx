import type { ResumeProject } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";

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
}: {
  projects: ResumeProject[];
  onChange: (projects: ResumeProject[]) => void;
}) {
  function updateProject(index: number, patch: Partial<ResumeProject>) {
    onChange(
      projects.map((project, current) => (current === index ? { ...project, ...patch } : project)),
    );
  }

  return (
    <SectionCard title="Projects" summary={getSummary(projects)}>
      <div className="space-y-[10px]">
        {projects.map((project, index) => (
          <article key={project.id} className="rounded-xl bg-sunken p-4">
            <label className={labelClass}>
              Project name
              <input
                className={fieldClass}
                value={project.name}
                placeholder="Project name"
                onChange={(event) => updateProject(index, { name: event.target.value })}
              />
            </label>
            <label className={`${labelClass} mt-[10px]`}>
              Description
              <textarea
                className={`${textAreaClass} min-h-[75px] resize-y`}
                value={project.description.split("|").join("\n")}
                placeholder="What did you build or achieve?"
                onChange={(event) =>
                  updateProject(index, { description: event.target.value.split(/\r?\n/).join("|") })
                }
              />
            </label>
            <button
              type="button"
              className="mt-[8px] text-sm font-semibold text-red-700 hover:underline"
              onClick={() => onChange(projects.filter((_, current) => current !== index))}
            >
              Remove project
            </button>
          </article>
        ))}
      </div>
      <button
        type="button"
        className="mt-[12px] rounded-[7px] border border-line px-[11px] py-[7px] text-sm font-semibold text-ink hover:bg-sunken"
        onClick={() =>
          onChange([
            ...projects,
            {
              id: `project:new:${Date.now()}`,
              sourceIndex: null,
              section: "Projects",
              name: "",
              description: "",
            },
          ])
        }
      >
        + Add project
      </button>
    </SectionCard>
  );
}
