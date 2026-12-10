export const RESUME_FONT_CATEGORIES = [
  { name: "Sans-serif", fonts: ["Inter", "Roboto", "Lato", "Open Sans"] },
  { name: "Modern", fonts: ["DM Sans", "Manrope", "Outfit", "Plus Jakarta Sans"] },
  { name: "Geometric", fonts: ["Montserrat", "Poppins", "Space Grotesk"] },
  { name: "Serif", fonts: ["Fraunces", "Merriweather", "Lora", "Playfair Display"] },
  { name: "Professional", fonts: ["Source Sans 3", "IBM Plex Sans", "Nunito Sans"] },
  { name: "Traditional", fonts: ["Georgia", "Libre Baskerville", "Source Serif 4"] },
  { name: "Monospace", fonts: ["IBM Plex Mono"] },
  { name: "System", fonts: ["Arial", "Helvetica Neue"] },
] as const;

export type ResumeFontName = (typeof RESUME_FONT_CATEGORIES)[number]["fonts"][number];

export const RESUME_TYPOGRAPHY_PRESETS = [
  {
    id: "modern-sans",
    name: "Modern Sans",
    category: "Best overall",
    headingFont: "Plus Jakarta Sans",
    bodyFont: "Plus Jakarta Sans",
    description: "Clean, modern and professional",
  },
  {
    id: "classic-serif",
    name: "Classic Serif",
    category: "Corporate",
    headingFont: "Merriweather",
    bodyFont: "Open Sans",
    description: "Elegant and traditional",
  },
  {
    id: "serif-sans",
    name: "Serif + Sans",
    category: "Premium",
    headingFont: "Playfair Display",
    bodyFont: "Inter",
    description: "Sophisticated and balanced",
  },
  {
    id: "minimal",
    name: "Minimal",
    category: "Minimal",
    headingFont: "DM Sans",
    bodyFont: "DM Sans",
    description: "Simple and contemporary",
  },
  {
    id: "editorial-pair",
    name: "Editorial",
    category: "Creative",
    headingFont: "Fraunces",
    bodyFont: "Source Sans 3",
    description: "Refined and elegant",
  },
  {
    id: "tech-professional",
    name: "Tech Professional",
    category: "Tech",
    headingFont: "Space Grotesk",
    bodyFont: "Inter",
    description: "Modern technology feel",
  },
  {
    id: "corporate",
    name: "Corporate",
    category: "Business",
    headingFont: "Roboto",
    bodyFont: "Roboto",
    description: "Structured and readable",
  },
  {
    id: "academic",
    name: "Academic",
    category: "Research",
    headingFont: "Source Serif 4",
    bodyFont: "Source Sans 3",
    description: "Traditional and scholarly",
  },
  {
    id: "geometric",
    name: "Geometric",
    category: "Design",
    headingFont: "Montserrat",
    bodyFont: "Lato",
    description: "Strong and confident",
  },
  {
    id: "friendly",
    name: "Friendly",
    category: "General",
    headingFont: "Nunito Sans",
    bodyFont: "Nunito Sans",
    description: "Approachable and polished",
  },
] as const satisfies readonly {
  id: string;
  name: string;
  category: string;
  headingFont: ResumeFontName;
  bodyFont: ResumeFontName;
  description: string;
}[];

export const LEGACY_RESUME_TYPOGRAPHIES = [
  { id: "modern", headingFont: "Arial", bodyFont: "Arial" },
  { id: "classic", headingFont: "Georgia", bodyFont: "Georgia" },
  { id: "editorial", headingFont: "Georgia", bodyFont: "Helvetica Neue" },
] as const satisfies readonly {
  id: string;
  headingFont: ResumeFontName;
  bodyFont: ResumeFontName;
}[];

export type ResumeTypographyPresetId = (typeof RESUME_TYPOGRAPHY_PRESETS)[number]["id"];
export type LegacyResumeTypographyId = (typeof LEGACY_RESUME_TYPOGRAPHIES)[number]["id"];
export type ResumeTypography = ResumeTypographyPresetId | LegacyResumeTypographyId | "custom";

const SERIF_FONTS = new Set<ResumeFontName>([
  "Georgia",
  "Fraunces",
  "Libre Baskerville",
  "Merriweather",
  "Lora",
  "Playfair Display",
  "Source Serif 4",
]);
const MONOSPACE_FONTS = new Set<ResumeFontName>(["IBM Plex Mono"]);

export function isResumeFontName(value: string): value is ResumeFontName {
  return RESUME_FONT_CATEGORIES.some(({ fonts }) => fonts.some((font) => font === value));
}

export function resumeFontStack(font: ResumeFontName): string {
  if (font === "Arial") return '"Arial", "Helvetica Neue", sans-serif';
  if (font === "Helvetica Neue") return '"Helvetica Neue", Arial, sans-serif';
  if (font === "Georgia") return '"Georgia", "Times New Roman", serif';
  return `"${font}", ${MONOSPACE_FONTS.has(font) ? "monospace" : SERIF_FONTS.has(font) ? "serif" : "sans-serif"}`;
}
