export type ResumeEditorMode = "simple" | "advanced";

export type ResumeStyleSettings = {
  accent: string;
  typography: "modern" | "classic" | "editorial";
  textSize: number;
  textSizeUnit?: "pt";
};

export type ResumeColumn = "section" | "title" | "subtitle" | "date" | "details";

export type ResumeProfile = {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  summary: string;
};

/** Fields shared by every repeatable item in a resume. */
type ResumeEntry = {
  id: string;
  /** Row the entry was read from, or `null` if it was added in the editor. */
  sourceIndex: number | null;
  section: string;
};

export type ResumeJob = ResumeEntry & {
  role: string;
  company: string;
  dates: string;
  achievements: string[];
};

export type ResumeProject = ResumeEntry & {
  name: string;
  subtitle: string;
  description: string;
  meta: string;
};

export type ResumeEducation = ResumeEntry & {
  degree: string;
  institution: string;
  dates: string;
  details: string;
};

export type ResumeData = {
  profile: ResumeProfile;
  jobs: ResumeJob[];
  skills: string[];
  projects: ResumeProject[];
  education: ResumeEducation[];
  /** The parsed CSV, header first. Kept so rows the editor does not manage survive a save. */
  sourceRows: string[][];
  columns: Record<ResumeColumn, number>;
  profileRows: Partial<
    Record<"name" | "email" | "phone" | "location" | "website" | "linkedin" | "summary", number>
  >;
  jobRows: number[];
  skillRows: number[];
  projectRows: number[];
  educationRows: number[];
};
