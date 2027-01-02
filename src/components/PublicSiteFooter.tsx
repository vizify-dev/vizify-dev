import Link from "next/link";
import Logo from "@/components/Logo";

const links = [
  { href: "/resume-builder", label: "Resume Builder" },
  { href: "/ats-resume-check", label: "ATS Resume Check" },
  { href: "/ats-resume-tailoring", label: "AI Resume Tailoring" },
  { href: "/job-board", label: "Job Tracker Board" },
  { href: "/templates", label: "Resume Templates" },
  { href: "/help", label: "Help and Contact" },
  { href: "/report-a-bug", label: "Report a bug" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

const socialLinks = [
  { label: "YouTube", icon: "youtube", href: "https://www.youtube.com/@VizifyDev" },
  {
    label: "Instagram",
    icon: "instagram",
    href: "https://www.instagram.com/vizify_carrer_platform/",
  },
  {
    label: "Facebook",
    icon: "facebook",
    href: "https://www.facebook.com/profile.php?id=61598097478015",
  },
  {
    label: "WhatsApp",
    icon: "whatsapp",
    href: "https://whatsapp.com/channel/0029VbEEdYG6WaKoY7phup1s",
  },
  { label: "Telegram", icon: "telegram", href: "https://t.me/+UKgaur2aiAg4ZDY1" },
  { label: "GitHub", icon: "github", href: "https://github.com/vizify-dev/vizify-dev" },
  {
    label: "LinkedIn",
    icon: "linkedin",
    href: "https://www.linkedin.com/company/vizify-%E2%80%93-career-platform/",
  },
  {
    label: "Product Hunt",
    icon: "producthunt",
    href: "https://www.producthunt.com/products/vizify-2?launch=vizify-2",
  },
];

export default function PublicSiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#080E1A] py-12 text-[#94A3B8] sm:py-14">
      <div className="mx-auto max-w-[1140px] px-5 sm:px-8">
        <div className="grid gap-9 sm:grid-cols-[1fr_1.5fr] sm:items-start">
          <div>
            <Link href="/" aria-label="Vizify home" className="inline-flex">
              <Logo onDark size="sm" />
            </Link>
            <p className="mt-3 max-w-[30ch] text-sm leading-relaxed">
              Build an ATS-friendly resume, tailor it to a role, and keep applications organized.
            </p>
            <ul aria-label="Vizify social media" className="mt-5 flex flex-wrap gap-2">
              {socialLinks.map(({ label, icon, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    title={label}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-300/15 bg-sky-300/5 text-[#60A5FA] transition-colors hover:border-sky-300/30 hover:bg-sky-300/10 hover:text-[#93C5FD]"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-[18px] w-[18px] fill-current"
                    >
                      {icon === "youtube" ? (
                        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.2 3.6-6.2 3.6Z" />
                      ) : icon === "instagram" ? (
                        <>
                          <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                          />
                          <circle cx="17.6" cy="6.7" r="1.2" />
                        </>
                      ) : icon === "facebook" ? (
                        <path d="M13.8 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5H17V3.6c-.7-.1-1.5-.2-2.3-.2-2.3 0-3.9 1.4-3.9 4v2.5H8.2V13h2.6v8h3Z" />
                      ) : icon === "whatsapp" ? (
                        <>
                          <circle cx="12" cy="12" r="10" />
                          <path
                            d="m5.2 17.8-.8 3 3.1-.9a9 9 0 0 0 4.5 1.2 9.1 9.1 0 1 0-6.8-3.3Z"
                            fill="none"
                            stroke="white"
                            strokeWidth="1.2"
                          />
                          <path
                            d="M8.1 7.2c-.3-.4-.6-.4-.9-.4h-.7c-.2 0-.5.1-.8.4-.3.4-1.1 1.1-1.1 2.4s1.1 2.8 1.3 3c.2.2 2.1 3.3 5.1 4.5 2.5 1 3.1.8 3.6.7.5-.1 1.7-.7 1.9-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.6-.3l-2-.9c-.3-.1-.5-.1-.6.2-.2.3-.7 1-1 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.2-.5.1-.2 0-.4 0-.5l-.6-1.5Z"
                            fill="white"
                            transform="translate(3 2) scale(.75)"
                          />
                        </>
                      ) : icon === "telegram" ? (
                        <path d="m21.8 4.3-3.2 15c-.2 1.1-.8 1.4-1.6.9l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.8.4l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.2 13.5l-4.4-1.4c-1-.3-1-1 .2-1.5L20.2 4c.8-.3 1.8.2 1.6.3Z" />
                      ) : icon === "github" ? (
                        <path d="M12 2.5a9.7 9.7 0 0 0-3.1 18.9c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.4-1.1-1.1-1.4-1.1-1.4-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.4-1.1.6-1.3-2.2-.2-4.5-1.1-4.5-4.8 0-1.1.4-2 1-2.7-.1-.2-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.3 9.3 0 0 1 4.9 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.5.1 2.7.6.7 1 1.6 1 2.7 0 3.7-2.3 4.6-4.5 4.8.4.3.7.9.7 1.8v2.7c0 .3.2.6.7.5A9.7 9.7 0 0 0 12 2.5Z" />
                      ) : icon === "linkedin" ? (
                        <>
                          <rect x="2" y="2" width="20" height="20" rx="5" />
                          <path
                            d="M6.5 9h2.2v8H6.5zM7.6 7.9a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6ZM10.5 9h2.1v1.1h.1c.4-.7 1.3-1.3 2.6-1.3 2.7 0 3.2 1.7 3.2 3.9V17h-2.2v-3.8c0-.9 0-2.2-1.4-2.2s-1.7 1-1.7 2.1V17h-2.2z"
                            fill="white"
                          />
                        </>
                      ) : (
                        <>
                          <circle cx="12" cy="12" r="10" />
                          <path
                            d="M8 18V6h5.1a4.2 4.2 0 0 1 0 8.4h-2.3V18H8Zm2.8-6.1h2.1a1.7 1.7 0 1 0 0-3.4h-2.1v3.4Z"
                            fill="#080E1A"
                          />
                        </>
                      )}
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <nav aria-label="Footer navigation">
            <ul className="grid grid-cols-2 gap-x-5 gap-y-3 text-sm sm:grid-cols-4">
              {links.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition-colors hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <p className="mt-9 border-t border-white/10 pt-5 text-xs text-[#64748B]">
          © 2027 Vizify. Resume drafts and application tracking are yours to manage.
        </p>
      </div>
    </footer>
  );
}
