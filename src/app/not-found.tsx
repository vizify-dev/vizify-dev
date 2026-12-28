import { SystemStateShell } from "@/components/ui/SystemStateShell";

export default function NotFound() {
  return (
    <SystemStateShell
      code="404"
      title="Page not found"
      description="The page you're looking for doesn't exist or may have moved."
      primaryAction={{ label: "Open Resume Editor", href: "/editor" }}
      secondaryAction={{ label: "Go to My Resumes", href: "/dashboard" }}
      brandHref="/editor"
    />
  );
}
