import { parseResume, toCsv, type ResumeData } from "./form";

export type ProfessionPresetId =
  "software-engineer" | "data-analyst" | "business-analyst" | "product-manager" | "ui-ux-designer";

export type ProfessionPreset = {
  id: ProfessionPresetId;
  label: string;
  title: string;
  summary: string;
  experience: string;
  skills: string[];
  project: string;
};

const presets: ProfessionPreset[] = [
  {
    id: "software-engineer",
    label: "Software Engineer",
    title: "Software Engineer",
    summary: "Builds reliable, user-focused applications and enjoys solving complex problems.",
    experience: "Built and maintained production software with a focus on quality and performance.",
    skills: ["TypeScript", "React", "APIs", "Testing", "Problem Solving"],
    project: "Portfolio Project",
  },
  {
    id: "data-analyst",
    title: "Data Analyst",
    label: "Data Analyst",
    summary: "Turns complex information into clear findings that support better decisions.",
    experience: "Created reports and dashboards to help teams understand business trends.",
    skills: ["SQL", "Python", "Data Visualization", "Excel", "Communication"],
    project: "Analytics Project",
  },
  {
    id: "business-analyst",
    label: "Business Analyst",
    title: "Business Analyst",
    summary: "Connects business needs with practical, data-informed process improvements.",
    experience:
      "Gathered stakeholder requirements and translated them into actionable process changes.",
    skills: [
      "Requirements Analysis",
      "Process Mapping",
      "SQL",
      "Data Analysis",
      "Stakeholder Management",
    ],
    project: "Process Improvement Initiative",
  },
  {
    id: "product-manager",
    label: "Product Manager",
    title: "Product Manager",
    summary: "Understands customer needs and delivers useful, measurable improvements.",
    experience: "Worked with design and engineering teams to ship customer-focused improvements.",
    skills: ["Product Strategy", "User Research", "Roadmapping", "Analytics", "Collaboration"],
    project: "Product Initiative",
  },
  {
    id: "ui-ux-designer",
    label: "UI/UX Designer",
    title: "UI/UX Designer",
    summary: "Designs intuitive digital experiences through research, prototyping, and iteration.",
    experience:
      "Created user flows and responsive prototypes, refining designs with usability feedback.",
    skills: ["User Research", "Figma", "Wireframing", "Prototyping", "Usability Testing"],
    project: "Mobile App Redesign",
  },
];

function createCsv(preset: ProfessionPreset) {
  const data = parseResume("section,title,subtitle,date,details\n");
  const starter: ResumeData = {
    ...data,
    profile: {
      ...data.profile,
      name: "Your Name",
      title: preset.title,
      summary: preset.summary,
    },
    jobs: [
      {
        id: "job:starter",
        sourceIndex: null,
        section: "Work Experience",
        role: preset.title,
        company: "Example Company",
        dates: "2022 - Present",
        achievements: [preset.experience],
      },
    ],
    skills: preset.skills,
    projects: [
      {
        id: "project:starter",
        sourceIndex: null,
        section: "Projects",
        name: preset.project,
        description: "Describe your project, contribution, and its impact.",
      },
    ],
    education: [
      {
        id: "education:starter",
        sourceIndex: null,
        section: "Education",
        degree: "Add your degree",
        institution: "Institution",
        dates: "Year",
        details: "",
      },
    ],
  };
  return toCsv(starter);
}

export const PROFESSION_PRESETS = presets.map((preset) => ({
  ...preset,
  csv: createCsv(preset),
}));
