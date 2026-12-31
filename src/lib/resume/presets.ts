import { parseCsv } from "../csv-parser";
import { toCsv as serializeRows } from "../csv-serialize";
import {
  DEFAULT_RESUME_STYLE,
  markResumeSampleCsv,
  normalizeResumeStyle,
  parseResume,
  toCsv,
  type NormalizedResumeStyleSettings,
  type ResumeData,
  type ResumeStyleSettings,
} from "./form";

export type ProfessionPresetId = "engineer" | "analyst" | "product" | "growth" | "campus";
export type ProfessionTemplateStyle = "minimal" | "editorial" | "modern";

export type ProfessionStarterData = {
  fullName: string;
  headline: string;
  location: string;
  email: string;
  github: string;
  linkedin: string;
  profile: string;
  experience: Array<{
    id: string;
    role: string;
    company: string;
    period: string;
    bullets: string[];
  }>;
  skills: string[];
  projects: Array<{
    id: string;
    name: string;
    subtitle: string;
    description: string;
    meta: string;
  }>;
  education: Array<{
    id: string;
    degree: string;
    school: string;
    period: string;
  }>;
  certifications: Array<{ id: string; name: string; year: string }>;
};

export type ProfessionPreset = {
  id: ProfessionPresetId;
  label: string;
  shortLabel: string;
  title: string;
  tagline: string;
  coachingTip: string;
  recommendedOrderNote: string;
  accentColor: string;
  defaultStyle: ProfessionTemplateStyle;
  recommendedOrder: string[];
  starterData: ProfessionStarterData;
  csv: string;
};

type ProfessionPresetDefinition = Omit<ProfessionPreset, "csv">;

export const PROFESSION_STYLE_SETTINGS = {
  minimal: {
    typography: "minimal",
    headingFont: "DM Sans",
    bodyFont: "DM Sans",
  },
  editorial: {
    typography: "editorial-pair",
    headingFont: "Fraunces",
    bodyFont: "Source Sans 3",
  },
  modern: {
    typography: "modern-sans",
    headingFont: "Plus Jakarta Sans",
    bodyFont: "Plus Jakarta Sans",
  },
} satisfies Record<
  ProfessionTemplateStyle,
  Pick<NormalizedResumeStyleSettings, "typography" | "headingFont" | "bodyFont">
>;

export function getProfessionResumeStyle(
  preset: ProfessionPreset,
  baseStyle: ResumeStyleSettings = DEFAULT_RESUME_STYLE,
): NormalizedResumeStyleSettings {
  return normalizeResumeStyle({
    ...baseStyle,
    accent: preset.accentColor,
    ...PROFESSION_STYLE_SETTINGS[preset.defaultStyle],
  });
}

const definitions: ProfessionPresetDefinition[] = [
  {
    id: "engineer",
    label: "Software Engineer",
    shortLabel: "Engineer",
    title: "Software Engineer",
    tagline: "SDE · ATS-safe",
    coachingTip: "Lead with impact. Add metrics, tech stacks, and verifiable project links.",
    recommendedOrderNote:
      "Experience → Skills → Projects is a strong starting point for technical roles. Your most relevant work comes first.",
    accentColor: "#1F4E3D",
    defaultStyle: "minimal",
    recommendedOrder: [
      "profile",
      "experience",
      "skills",
      "projects",
      "education",
      "certifications",
    ],
    starterData: {
      fullName: "Alex Morgan",
      headline: "SOFTWARE ENGINEER",
      location: "San Francisco, CA",
      email: "alex.morgan@email.com",
      github: "github.com/alexmorgan",
      linkedin: "linkedin.com/in/alexmorgan",
      profile:
        "Software engineer with 5+ years of experience building thoughtful, scalable web applications. Turns complex problems into simple, reliable experiences for people.",
      experience: [
        {
          id: "exp-1",
          role: "Software Engineer",
          company: "Linear",
          period: "2022 — Present",
          bullets: [
            "Built REST APIs and database models powering core workflows for 50,000+ teams.",
            "Improved application performance by 35% through caching and a redesigned data-fetching architecture.",
            "Collaborated with design to ship an accessible component library adopted across four product surfaces.",
          ],
        },
        {
          id: "exp-2",
          role: "Frontend Developer",
          company: "Orbit",
          period: "2020 — 2022",
          bullets: [
            "Developed responsive interfaces across 3 customer products in TypeScript and React.",
            "Reduced release time by 40% with automated end-to-end testing and CI guardrails.",
          ],
        },
      ],
      skills: [
        "TypeScript",
        "React",
        "Next.js",
        "Node.js",
        "PostgreSQL",
        "System design",
        "Accessibility",
        "Git",
        "AWS",
      ],
      projects: [
        {
          id: "proj-1",
          name: "Devflow",
          subtitle: "open-source developer workspace",
          description:
            "Built a collaborative dashboard with real-time updates and keyboard-first navigation.",
          meta: "1,200+ GitHub stars · React, Node.js, WebSockets",
        },
      ],
      education: [
        {
          id: "edu-1",
          degree: "B.S. in Computer Science",
          school: "University of California, Davis",
          period: "2016 — 2020",
        },
      ],
      certifications: [
        {
          id: "cert-1",
          name: "AWS Certified Developer — Associate",
          year: "2024",
        },
      ],
    },
  },
  {
    id: "analyst",
    label: "Data Analyst",
    shortLabel: "Analyst",
    title: "Senior Data Analyst",
    tagline: "Data · Insights",
    coachingTip: "Quantify decisions influenced. Show SQL, modeling depth, and business outcomes.",
    recommendedOrderNote:
      "Profile → Skills → Experience highlights analytical tooling immediately before business impact.",
    accentColor: "#2B5B9E",
    defaultStyle: "modern",
    recommendedOrder: [
      "profile",
      "skills",
      "experience",
      "projects",
      "education",
      "certifications",
    ],
    starterData: {
      fullName: "Priya Nair",
      headline: "SENIOR DATA ANALYST",
      location: "Seattle, WA",
      email: "priya.nair@email.com",
      github: "github.com/priyanair-data",
      linkedin: "linkedin.com/in/priyanair",
      profile:
        "Analytics specialist translating product telemetry and revenue datasets into clear executive decisions across subscription SaaS.",
      experience: [
        {
          id: "exp-a1",
          role: "Senior Data Analyst",
          company: "Stripe",
          period: "2023 — Present",
          bullets: [
            "Designed self-serve retention cohorts in dbt and BigQuery, cutting ad-hoc executive reporting time by 60%.",
            "Identified onboarding drop-off drivers that lifted 30-day merchant activation by 8.4%.",
          ],
        },
        {
          id: "exp-a2",
          role: "Business Intelligence Analyst",
          company: "Plaid",
          period: "2020 — 2023",
          bullets: [
            "Built automated SQL pipelines and Looker dashboards tracking $48M in annual recurring volume.",
            "Partnered with product leads to run 24 controlled pricing and funnel experiments.",
          ],
        },
      ],
      skills: [
        "SQL",
        "Python",
        "dbt",
        "BigQuery",
        "Looker",
        "Experimentation",
        "Tableau",
        "Forecasting",
      ],
      projects: [
        {
          id: "proj-a1",
          name: "ChurnLens",
          subtitle: "cohort retention notebook",
          description: "Open-source survival analysis toolkit for SaaS renewal forecasting.",
          meta: "Python, DuckDB, Observable",
        },
      ],
      education: [
        {
          id: "edu-a1",
          degree: "M.S. in Statistics & Data Science",
          school: "University of Washington",
          period: "2018 — 2020",
        },
      ],
      certifications: [
        {
          id: "cert-a1",
          name: "dbt Analytics Engineering Certification",
          year: "2024",
        },
      ],
    },
  },
  {
    id: "product",
    label: "Product Manager",
    shortLabel: "Product",
    title: "Senior Product Manager",
    tagline: "Strategy · Leadership",
    coachingTip:
      "Frame every bullet around customer problem, trade-off made, and measurable adoption.",
    recommendedOrderNote:
      "Profile → Experience → Projects puts cross-functional leadership and shipped outcomes front and center.",
    accentColor: "#1D2733",
    defaultStyle: "editorial",
    recommendedOrder: [
      "profile",
      "experience",
      "projects",
      "skills",
      "education",
      "certifications",
    ],
    starterData: {
      fullName: "Daniel Brooks",
      headline: "SENIOR PRODUCT MANAGER",
      location: "New York, NY",
      email: "daniel.brooks@email.com",
      github: "danielbrooks.co",
      linkedin: "linkedin.com/in/danielbrooks",
      profile:
        "Product leader focused on B2B workflow software, zero-to-one launches, and crisp customer discovery that ships on schedule.",
      experience: [
        {
          id: "exp-p1",
          role: "Senior Product Manager",
          company: "Notion",
          period: "2022 — Present",
          bullets: [
            "Led the workspace permissions overhaul from research to GA across 18,000 enterprise customers.",
            "Increased team-plan expansion revenue by 22% by streamlining seat provisioning and billing clarity.",
          ],
        },
        {
          id: "exp-p2",
          role: "Product Manager",
          company: "Figma",
          period: "2019 — 2022",
          bullets: [
            "Owned design-system analytics, growing weekly active enterprise teams from 4,200 to 11,500.",
            "Facilitated quarterly roadmap alignment across 14 engineers, 3 designers, and data science.",
          ],
        },
      ],
      skills: [
        "Product Strategy",
        "Enterprise SaaS",
        "Pricing & Packaging",
        "SQL",
        "User Research",
        "Roadmapping",
        "A/B Testing",
      ],
      projects: [
        {
          id: "proj-p1",
          name: "Onboarding Teardowns",
          subtitle: "editorial product monograph",
          description:
            "Published 30 annotated activation studies read by 40,000+ product builders.",
          meta: "Product Growth · Writing",
        },
      ],
      education: [
        {
          id: "edu-p1",
          degree: "B.A. in Economics",
          school: "Columbia University",
          period: "2015 — 2019",
        },
      ],
      certifications: [],
    },
  },
  {
    id: "growth",
    label: "Growth Marketer",
    shortLabel: "Marketer",
    title: "Head of Growth Marketing",
    tagline: "Marketing · Storytelling",
    coachingTip: "Connect narrative craft to pipeline, CAC efficiency, and conversion lift.",
    recommendedOrderNote:
      "Profile → Experience → Skills balances brand storytelling with measurable acquisition metrics.",
    accentColor: "#945134",
    defaultStyle: "editorial",
    recommendedOrder: [
      "profile",
      "experience",
      "skills",
      "projects",
      "education",
      "certifications",
    ],
    starterData: {
      fullName: "Clara Morales",
      headline: "HEAD OF GROWTH MARKETING",
      location: "Austin, TX",
      email: "clara.morales@email.com",
      github: "claramorales.studio",
      linkedin: "linkedin.com/in/claramorales",
      profile:
        "Growth strategist blending editorial positioning with disciplined lifecycle experimentation for developer and design tools.",
      experience: [
        {
          id: "exp-g1",
          role: "Growth Marketing Lead",
          company: "Vercel",
          period: "2022 — Present",
          bullets: [
            "Scaled organic product-led signups by 115% YoY through technical comparison hubs and interactive launches.",
            "Rebuilt lifecycle email onboarding, lifting free-to-pro conversion by 19% in two quarters.",
          ],
        },
        {
          id: "exp-g2",
          role: "Demand Generation Manager",
          company: "Webflow",
          period: "2020 — 2022",
          bullets: [
            "Managed $1.8M annual paid acquisition budget while reducing blended CAC by 27%.",
            "Produced flagship customer stories driving $3.4M in influenced enterprise pipeline.",
          ],
        },
      ],
      skills: [
        "Lifecycle Marketing",
        "PLG Funnels",
        "SEO Architecture",
        "Attribution",
        "Copywriting",
        "HubSpot",
        "GA4",
      ],
      projects: [
        {
          id: "proj-g1",
          name: "State of Web Craft",
          subtitle: "annual industry benchmark report",
          description:
            "Surveyed 4,500 builders; earned 180 press mentions and 12,000 net-new subscribers.",
          meta: "Editorial Campaign · Research",
        },
      ],
      education: [
        {
          id: "edu-g1",
          degree: "B.S. in Marketing & Communications",
          school: "University of Texas at Austin",
          period: "2016 — 2020",
        },
      ],
      certifications: [],
    },
  },
  {
    id: "campus",
    label: "Campus & Early Career",
    shortLabel: "Campus",
    title: "Computer Science Graduate",
    tagline: "Students · Freshers",
    coachingTip:
      "Put education, shipped projects, and internships first — recruiters scan for initiative.",
    recommendedOrderNote:
      "Education → Projects → Experience → Skills lets academic credentials and hands-on builds shine immediately.",
    accentColor: "#2F6652",
    defaultStyle: "minimal",
    recommendedOrder: [
      "education",
      "projects",
      "experience",
      "skills",
      "profile",
      "certifications",
    ],
    starterData: {
      fullName: "Rohan Kulkarni",
      headline: "COMPUTER SCIENCE GRADUATE",
      location: "Boston, MA",
      email: "rohan.k@email.com",
      github: "github.com/rohankulkarni",
      linkedin: "linkedin.com/in/rohankulkarni",
      profile:
        "Final-year CS undergraduate passionate about distributed systems, developer tooling, and clean human interfaces.",
      experience: [
        {
          id: "exp-c1",
          role: "Software Engineering Intern",
          company: "Datadog",
          period: "Summer 2025",
          bullets: [
            "Built a Go log-sampling filter that reduced ingestion latency by 18% across staging clusters.",
            "Authored unit and load test suites achieving 94% coverage prior to production rollout.",
          ],
        },
      ],
      skills: ["TypeScript", "Python", "Go", "React", "PostgreSQL", "Linux", "Git", "Algorithms"],
      projects: [
        {
          id: "proj-c1",
          name: "PulseDB",
          subtitle: "lightweight time-series store",
          description:
            "Implemented an LSM-tree storage engine in Go supporting 85k writes/sec on a single node.",
          meta: "Go, gRPC, Benchmarks",
        },
        {
          id: "proj-c2",
          name: "CourseGraph",
          subtitle: "visual degree planner",
          description:
            "Used by 2,400 students to map prerequisite chains and schedule conflict-free semesters.",
          meta: "React, TypeScript, Graph Layout",
        },
      ],
      education: [
        {
          id: "edu-c1",
          degree: "B.S. in Computer Science (GPA 3.92)",
          school: "Northeastern University",
          period: "2022 — 2026",
        },
      ],
      certifications: [
        {
          id: "cert-c1",
          name: "ACM ICPC Regional Finalist",
          year: "2025",
        },
      ],
    },
  },
];

function groupForSection(section: string): string {
  const value = section.trim().toLowerCase();
  if (["name", "contact", "about me", "professional summary"].includes(value)) return "profile";
  if (value.includes("experience")) return "experience";
  if (value.includes("skill")) return "skills";
  if (value === "projects" || value === "project") return "projects";
  if (value === "education") return "education";
  if (value.includes("certification")) return "certifications";
  return "other";
}

function createCsv(preset: ProfessionPresetDefinition): string {
  const empty = parseResume("section,title,subtitle,date,details\n");
  const data: ResumeData = {
    ...empty,
    profile: {
      ...empty.profile,
      name: preset.starterData.fullName,
      title: preset.starterData.headline,
      email: preset.starterData.email,
      location: preset.starterData.location,
      summary: preset.starterData.profile,
    },
    jobs: preset.starterData.experience.map((item) => ({
      id: item.id,
      sourceIndex: null,
      section: "Work Experience",
      role: item.role,
      company: item.company,
      dates: item.period,
      achievements: item.bullets,
    })),
    skills: [...preset.starterData.skills],
    projects: preset.starterData.projects.map((item) => ({
      id: item.id,
      sourceIndex: null,
      section: "Projects",
      name: item.name,
      subtitle: item.subtitle,
      description: item.description,
      meta: item.meta,
    })),
    education: preset.starterData.education.map((item) => ({
      id: item.id,
      sourceIndex: null,
      section: "Education",
      degree: item.degree,
      institution: item.school,
      dates: item.period,
      details: "",
    })),
  };

  const generated = parseCsv(toCsv(data));
  const header = generated[0] ?? ["section", "title", "subtitle", "date", "details"];
  const rows = generated.slice(1);
  const order = new Map(preset.recommendedOrder.map((section, index) => [section, index]));
  const rankedRows = rows
    .map((row, index) => ({ row, index, section: groupForSection(row[0] ?? "") }))
    .sort((left, right) => {
      if (left.section === "profile" && right.section !== "profile") return -1;
      if (right.section === "profile" && left.section !== "profile") return 1;
      return (
        (order.get(left.section) ?? Number.MAX_SAFE_INTEGER) -
          (order.get(right.section) ?? Number.MAX_SAFE_INTEGER) || left.index - right.index
      );
    })
    .map(({ row }) => row);

  const additionalRows = [
    ...(preset.starterData.github ? [["Contact", "", "", "", preset.starterData.github]] : []),
    ...(preset.starterData.linkedin ? [["Contact", "", "", "", preset.starterData.linkedin]] : []),
    ...preset.starterData.certifications.map((certification) => [
      "Certifications",
      certification.name,
      "",
      certification.year,
      "",
    ]),
  ];

  return `${serializeRows([header, ...rankedRows, ...additionalRows])}\n`;
}

export const PROFESSION_PRESETS: ProfessionPreset[] = definitions.map((preset) => ({
  ...preset,
  csv: markResumeSampleCsv(createCsv(preset)),
}));
