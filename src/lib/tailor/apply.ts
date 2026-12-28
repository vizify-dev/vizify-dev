import { parseResume, toCsv } from "@/lib/resume/form";

export type AcceptedRewrite = {
  experienceId: string;
  bulletIndex: number;
  original: string;
  suggested: string;
  postingQuote: string;
  sourceNote: string;
  proof: string;
  edited: boolean;
};
export type AcceptedBulletOrder = { experienceId: string; bulletIndices: number[] };

export class TailorMergeError extends Error {}

const normalize = (value: string) => value.toLocaleLowerCase().replace(/\s+/g, " ").trim();
const contains = (text: string, phrase: string) => normalize(text).includes(normalize(phrase));

function verifyQuote(jobText: string, quote: string) {
  const words = quote.trim().split(/\s+/).filter(Boolean).length;
  return words >= 6 && words <= 16 && contains(jobText, quote);
}

export function applyVerifiedTailorChanges(input: {
  baseCsv: string;
  jobText: string;
  rewrites: AcceptedRewrite[];
  bulletOrder: AcceptedBulletOrder[];
  skillOrder: string[] | null;
}): string {
  const resume = parseResume(input.baseCsv);
  const jobs = new Map(resume.jobs.map((job) => [job.id, job]));
  const seenBullets = new Set<string>();

  for (const rewrite of input.rewrites) {
    const job = jobs.get(rewrite.experienceId);
    const original = job?.achievements[rewrite.bulletIndex];
    if (!original || normalize(original) !== normalize(rewrite.original)) {
      throw new TailorMergeError("A selected change no longer matches its original resume bullet.");
    }
    if (!rewrite.suggested.trim()) throw new TailorMergeError("A selected change is empty.");
    if (!verifyQuote(input.jobText, rewrite.postingQuote)) {
      throw new TailorMergeError("A selected change has an unverifiable job quote.");
    }
    const sourceVerified = Boolean(rewrite.sourceNote && contains(original, rewrite.sourceNote));
    if ((rewrite.edited || !sourceVerified) && rewrite.proof.trim().length < 5) {
      throw new TailorMergeError("A selected change needs a source note or proof.");
    }
    const key = `${rewrite.experienceId}:${rewrite.bulletIndex}`;
    if (seenBullets.has(key))
      throw new TailorMergeError("A resume bullet was selected more than once.");
    seenBullets.add(key);
    job.achievements[rewrite.bulletIndex] = rewrite.suggested.trim();
  }

  for (const order of input.bulletOrder) {
    const job = jobs.get(order.experienceId);
    const expected = job?.achievements.length ?? -1;
    if (
      !job ||
      order.bulletIndices.length !== expected ||
      new Set(order.bulletIndices).size !== expected ||
      !order.bulletIndices.every((index) => index >= 0 && index < expected)
    ) {
      throw new TailorMergeError("A selected bullet priority contains invalid resume references.");
    }
    const current = [...job.achievements];
    job.achievements = order.bulletIndices.map((index) => current[index]!);
  }

  if (input.skillOrder) {
    const sameSkills =
      input.skillOrder.length === resume.skills.length &&
      new Set(input.skillOrder.map(normalize)).size === resume.skills.length &&
      resume.skills.every((skill) =>
        input.skillOrder!.some((candidate) => normalize(candidate) === normalize(skill)),
      );
    if (!sameSkills)
      throw new TailorMergeError("Skill priority must preserve the existing resume skills.");
    resume.skills = [...input.skillOrder];
  }

  return toCsv(resume);
}
