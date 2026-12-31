import type { ReactNode } from "react";
import { ChevronDownIcon } from "@/components/Icons";

const sectionIcons: Record<string, ReactNode> = {
  "About you": (
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
  ),
  Experience: (
    <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" />
    </>
  ),
  Skills: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
  Projects: (
    <>
      <path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" />
    </>
  ),
  Education: (
    <>
      <path d="m22 10-10-5-10 5 10 5 10-5ZM6 12v5c3.5 3 8.5 3 12 0v-5M22 10v6" />
    </>
  ),
  Certifications: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="m8.2 13-1.2 8 5-3 5 3-1.2-8" />
    </>
  ),
};

export default function SectionCard({
  title,
  summary,
  status,
  sample = false,
  onClearSample,
  children,
  defaultOpen = false,
}: {
  title: string;
  summary: string;
  status?: string;
  sample?: boolean;
  onClearSample?: () => void;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group min-w-0 overflow-hidden rounded-xl border border-[#E3E2DA] bg-white"
    >
      <summary className="flex min-h-[72px] min-w-0 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF9F5] [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-3">
          <svg
            aria-hidden="true"
            className="size-4 shrink-0 text-[#4B5A52]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {sectionIcons[title] ?? sectionIcons.Skills}
          </svg>
          <span className="min-w-0">
            <span className="block text-[14.5px] font-semibold text-[#171F1B]">{title}</span>
            <span className="block truncate text-[12.5px] text-[#757575]">
              {summary || "Not added yet"}
            </span>
          </span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-3">
          {status && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#757575]">
              <svg
                aria-hidden="true"
                className="size-3.5 text-[#3D7651]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m5 12 4 4L19 6" />
              </svg>
              {status}
            </span>
          )}
          {sample && (
            <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-semibold text-amber-900">
              Sample data
            </span>
          )}
          <ChevronDownIcon className="size-4 text-[#5D6963] transition-transform group-open:rotate-180" />
        </span>
      </summary>
      <div className="space-y-4 border-t border-[#eeeeee] px-5 pb-5 pt-3">
        {children}
        {sample && onClearSample && (
          <button
            type="button"
            className="rounded-md border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-50"
            onClick={onClearSample}
          >
            Clear sample
          </button>
        )}
      </div>
    </details>
  );
}
