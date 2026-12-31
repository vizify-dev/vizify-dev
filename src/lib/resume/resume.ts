import { LEGACY_SAMPLE_UIUX, SAMPLE_EXECUTIVE } from "./resume-samples";
import { PROFESSION_PRESETS } from "./presets";
import { ATS_THEME_DEFS } from "./ats-templates";
import { hasResumeSampleMarker } from "./form";

export type ResumeTemplateCategory =
  "engineering" | "students" | "data-ai" | "product-design" | "business-finance";
/** `sample` is the demo data shown when this theme is picked and the editor still holds a sample. */
export type ThemeOption = {
  id: string;
  name: string;
  hint?: string;
  css: string;
  pro?: boolean;
  sample?: string;
  supportsPhoto?: boolean;
  category?: ResumeTemplateCategory;
  ats?: boolean;
};
export type AtsResumeStyle = "executive" | "classic" | "ruled";
export type ThemeDefinition = Omit<ThemeOption, "css"> &
  ({ directory: string; cssFile?: never } | { cssFile: string; directory?: never }) & {
    atsStyle?: AtsResumeStyle;
  };

const LEGACY_DEFAULT_BASE_CSV = `section,title,subtitle,date,details
Name,Daniel Gallego,UX Designer,,
Contact,,,,+123-456-7890
Contact,,,,hello@reallygreatsite.com
Contact,,,,"123 Anywhere St., Any City"
About Me,,,,"UX designer focused on user research, interaction design, and accessible interfaces. Turns complex workflows into clear, useful experiences."
Education,UX Industrial Basics and General Application,University of Engineering UX Cohort,Aug 2016 - Oct 2019,"Major in Automotive Technology.|Thesis on ""Technological Advancements within the current Mechatronics Industry""."
Education,Bachelor of Design in Process Engineering,Engineering University,May 2014 - May 2016,Relevant coursework in Structural Design and Project Management.
Professional Experience,"Instant Chartz App, Morcelle Program",,,"Built an automation system that improved efficiency by 15%.|Streamlined manufacturing processes, cutting costs by 10%.|Introduced preventive maintenance, reducing downtime by 20%."
Professional Experience,"System UX Engineer, XarrowAI Industries",,Feb 2021 - Dec 2022,"Redesigned a robotic control system, improving performance by 12%.|Led testing and validation to meet industry standards.|Provided technical guidance that reduced system failures by 15%."
Technical Skills,,,,Prototyping Tools|User Research|Information Architecture|Interaction Design|Visual Design|Usability Heuristics|Accessibility|Responsive Design|User Testing Tools
Languages,,,,English (Fluent)|French (Conversational)|Mandarin (Basic)
References,Estelle Darcy,Wardiere Inc. / CTO,,Phone: +124-4236-7894|Email: estelle@reallygreatsite.com
References,Harper Lin,Borcelle Studio / Director,,Phone: +123-456-7890|Email: harper@reallygreatsite.com
Additional Information,,,,"Certifications: Professional Design Engineer (PDE) License, Project Management Tech (PMT).|Awards/Activities: Most Innovative Employer of the Year (2021), Overall Best Employee Division Two (2024), Onboarding Project Lead (2023)."
`;

export const DEFAULT_RESUME_CSV = PROFESSION_PRESETS[0]!.csv;

const D = DEFAULT_RESUME_CSV;
export const LEGACY_DEFAULT_RESUME_CSV = LEGACY_DEFAULT_BASE_CSV.replace(
  'About Me,,,,"UX designer focused on user research, interaction design, and accessible interfaces. Turns complex workflows into clear, useful experiences."',
  'About Me,,,,"UX Designer dedicated to achieving meaningful outcomes, enthusiastic about embracing dynamic challenges and utilizing creativity to create intuitive user experiences. Proven expertise in project management, user-focused problem-solving, and effective collaboration across teams. Proficient in employing cutting-edge tools and methodologies to enhance processes and boost user satisfaction."',
)
  .replace(
    '"Built an automation system that improved efficiency by 15%.|Streamlined manufacturing processes, cutting costs by 10%.|Introduced preventive maintenance, reducing downtime by 20%."',
    '"Led development of an advanced automation system, achieving a 15% increase in operational efficiency.|Streamlined manufacturing processes, reducing production costs by 10%.|Implemented preventive maintenance strategies, resulting in a 20% decrease in equipment downtime."',
  )
  .replace(
    '"Redesigned a robotic control system, improving performance by 12%.|Led testing and validation to meet industry standards.|Provided technical guidance that reduced system failures by 15%."',
    '"Designed and optimised a robotic control system, realizing a 12% performance improvement.|Coordinated testing and validation, ensuring compliance with industry standards.|Provided technical expertise, contributing to a 15% reduction in system failures."',
  );

/** Dropdown order. Plain is first and is the default (see DEFAULT_RESUME_THEME_ID). */
export const RESUME_THEME_DEFS: ThemeDefinition[] = [
  { id: "resume-plain", name: "Plain", directory: "plain", sample: D, hint: "ATS-friendly" },
  { id: "resume-ledger", name: "Ledger", directory: "ledger", sample: D },
  { id: "resume-margin", name: "Margin", directory: "margin", sample: D },
  {
    id: "resume-boardroom",
    name: "Boardroom",
    directory: "boardroom",
    sample: SAMPLE_EXECUTIVE,
    hint: "ATS-friendly",
  },
  ...ATS_THEME_DEFS,
];

export const DEFAULT_RESUME_THEME_ID = "resume-plain";

export function resolveResumeThemeCss(
  themes: Pick<ThemeOption, "id" | "css">[],
  themeId: string | null,
  fallbackCss: string,
): string {
  const defaultCss = themes.find((theme) => theme.id === DEFAULT_RESUME_THEME_ID)?.css;
  if (themeId === "resume-studio" || themeId === "resume-pop" || themeId === "resume-classic") {
    return defaultCss ?? fallbackCss;
  }
  return (
    themes.find((theme) => theme.id === themeId)?.css ??
    (fallbackCss.trim() ? fallbackCss : (defaultCss ?? fallbackCss))
  );
}

/** True while the editor still holds one of our demo datasets (so swapping in another one is safe). */
export const isResumeSample = (csv: string) =>
  hasResumeSampleMarker(csv) ||
  csv === LEGACY_SAMPLE_UIUX ||
  csv === LEGACY_DEFAULT_BASE_CSV ||
  csv === LEGACY_DEFAULT_RESUME_CSV ||
  PROFESSION_PRESETS.some((preset) => preset.csv === csv) ||
  RESUME_THEME_DEFS.some((theme) => theme.sample === csv);
