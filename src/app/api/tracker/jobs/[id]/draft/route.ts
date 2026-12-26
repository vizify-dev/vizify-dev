import { createClient } from "@/lib/supabase/server";
import { currentUser } from "@/lib/session";
import { readProjectForUser } from "@/lib/project-server";
import { parseResume } from "@/lib/resume/form";

type DraftMode = "email" | "linkedin" | "thank-you";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in to prepare a follow-up." }, { status: 401 });
  const { id } = await params;
  const mode = new URL(request.url).searchParams.get("mode") as DraftMode | null;
  if (mode !== "email" && mode !== "linkedin" && mode !== "thank-you") {
    return Response.json({ error: "Choose a follow-up type." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: job, error } = await supabase
    .from("tracked_jobs")
    .select("role,company,contact_name,status,resume_project_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !job)
    return Response.json({ error: "Could not find this tracker card." }, { status: 404 });

  let skills: string[] = [];
  let proof = "";
  if (job.resume_project_id) {
    const project = await readProjectForUser(user.id, job.resume_project_id).catch(() => null);
    if (project?.view === "resume") {
      try {
        const resume = parseResume(project.csv ?? "");
        skills = resume.skills.slice(0, 3);
        proof =
          resume.jobs.flatMap((item) => item.achievements).find(Boolean) ??
          resume.projects.map((item) => item.description).find(Boolean) ??
          "";
      } catch {
        /* Drafts remain useful without resume details when a saved file is malformed. */
      }
    }
  }

  const role = job.role;
  const company = job.company ? ` at ${job.company}` : "";
  const greeting = job.contact_name ? `Hello ${job.contact_name},` : "Hello,";
  const evidence = [
    skills.length ? `My resume lists ${skills.join(", ")}.` : "",
    proof ? `One example from my resume is: “${proof}”` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const interview = mode === "thank-you";
  const subject =
    mode === "thank-you"
      ? `Thank you for discussing the ${role} role${company}`
      : `Following up on my ${role} application${company}`;

  let body: string;
  if (mode === "linkedin") {
    body =
      `Hello${job.contact_name ? ` ${job.contact_name}` : ""} — I’m following up on my application for ${role}${company}. ${evidence} I’d be glad to discuss the role further.`
        .replace(/\s+/g, " ")
        .trim();
  } else if (interview) {
    body =
      `${greeting}\n\nThank you for taking the time to speak with me about the ${role} role${company}. I appreciated learning more about the position. ${evidence}\n\nPlease let me know if I can provide any other information.\n\nBest,\n[Your name]`.replace(
        /\n\n /g,
        "\n\n",
      );
  } else {
    body = `${greeting}\n\nI’m following up on my application for the ${role} role${company}. ${evidence}\n\nI remain interested in the opportunity and would be glad to provide any additional information.\n\nBest,\n[Your name]`;
  }
  return Response.json({ subject, body });
}
