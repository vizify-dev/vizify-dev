import type { ReactNode } from "react";
import { ChevronDownIcon } from "@/components/Icons";

export default function SectionCard({
  title,
  summary,
  status,
  children,
  defaultOpen = false,
}: {
  title: string;
  summary: string;
  status?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details
      open={defaultOpen}
      className="group min-w-0 border-b border-line bg-white last:border-0"
    >
      <summary className="flex min-h-[54px] min-w-0 cursor-pointer list-none items-center gap-3 px-4 py-[10px] [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ink">{title}</span>
          <span
            className={`group-open:hidden mt-[2px] block truncate text-xs ${summary ? "text-ink3" : "text-ink3/60"}`}
          >
            {summary || "Not added yet"}
          </span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-3 group-open:hidden">
          {status && <span className="text-[11px] text-ink3">{status}</span>}
          <ChevronDownIcon className="size-[14px] text-ink3" />
        </span>
      </summary>
      <div className="px-4 pb-4 pt-1">{children}</div>
    </details>
  );
}
