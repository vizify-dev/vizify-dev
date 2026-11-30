import { parseResume, toCsv, type ResumeData } from "./form";

export type ProfessionPresetId = "engineer" | "analyst" | "product" | "marketer" | "fresher";

export type ProfessionPreset = {
  id: ProfessionPresetId;
  label: string;
  title: string;
  summary: string;
  experience: string;
  skills: string[];
  project: string;
  themeId: string;
};

const presets: ProfessionPreset[] = [
  {
    id: "engineer",
    label: "Engineer",
    title: "Software Engineer",
    summary: "Builds reliable, user-focused applications and enjoys solving complex problems.",
    experience: "Built and maintained production software with a focus on quality and performance.",
    skills: ["TypeScript", "React", "APIs", "Testing", "Problem Solving"],
    project: "Portfolio Project",
    themeId: "resume-classic",
  },
  {
    id: "analyst",
    label: "Analyst",
    title: "Data Analyst",
    summary: "Turns complex information into clear findings that support better decisions.",
    experience: "Created reports and dashboards to help teams understand business trends.",
    skills: ["SQL", "Python", "Data Visualization", "Excel", "Communication"],
    project: "Analytics Project",
    themeId: "resume-editorial",
  },
  {
    id: "product",
    label: "Product",
    title: "Product Manager",
    summary: "Understands customer needs and delivers useful, measurable improvements.",
    experience: "Worked with design and engineering teams to ship customer-focused improvements.",
    skills: ["Product Strategy", "User Research", "Roadmapping", "Analytics", "Collaboration"],
    project: "Product Initiative",
    themeId: "resume-studio",
  },
  {
    id: "marketer",
    label: "Marketer",
    title: "Marketing Specialist",
    summary:
      "Creates clear campaigns, learns from performance data, and builds audience connections.",
    experience:
      "Planned campaigns across digital channels, tracking results and improving performance.",
    skills: ["Content Strategy", "Campaigns", "Analytics", "Social Media", "Copywriting"],
    project: "Campaign",
    themeId: "resume-editorial",
  },
  {
    id: "fresher",
    label: "Fresher",
    title: "Recent Graduate",
    summary: "Eager to contribute, learn quickly, and apply academic and project experience.",
    experience: "Describe a responsibility, contribution, or result from your first role.",
    skills: ["Communication", "Research", "Teamwork", "Problem Solving"],
    project: "Capstone Project",
    themeId: "resume-studio",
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
