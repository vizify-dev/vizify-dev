import Link from "next/link";
import { VizifyMark } from "@/components/VizifyMark";

interface Action {
  label: string;
  onClick?: () => void;
  href?: string;
}

interface SystemStateShellProps {
  /** Short muted label shown above the headline — e.g. "404" or "Error". */
  code: string;
  title: string;
  description: string;
  primaryAction: Action;
  secondaryAction?: Action;
  brandHref?: string;
}

function PrimaryButton({ action }: { action: Action }) {
  const cls =
    "uber-btn-primary inline-flex h-[44px] w-full items-center justify-center rounded-[8px] px-[20px] text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#276ef1]";
  if (action.href) {
    return (
      <Link href={action.href} className={cls}>
        {action.label}
      </Link>
    );
  }
  return (
    <button type="button" onClick={action.onClick} className={cls}>
      {action.label}
    </button>
  );
}

function SecondaryButton({ action }: { action: Action }) {
  const cls =
    "inline-flex h-[44px] w-full items-center justify-center rounded-[8px] px-[20px] text-[14px] font-medium text-[#545454] transition-colors hover:bg-[#f6f6f6] hover:text-[#000000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#276ef1]";
  if (action.href) {
    return (
      <Link href={action.href} className={cls}>
        {action.label}
      </Link>
    );
  }
  return (
    <button type="button" onClick={action.onClick} className={cls}>
      {action.label}
    </button>
  );
}

export function SystemStateShell({
  code,
  title,
  description,
  primaryAction,
  secondaryAction,
  brandHref = "/",
}: SystemStateShellProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#f6f6f6] px-[16px] py-[48px]">
      <div className="w-full max-w-[420px] rounded-[18px] border border-[#e2e2e2] bg-white p-[32px] text-center shadow-[0_8px_24px_-8px_rgba(0,0,0,0.10)]">
        {/* Brand mark */}
        <div className="mb-[24px] flex justify-center">
          <Link href={brandHref} aria-label="Vizify home">
            <VizifyMark size="sm" />
          </Link>
        </div>

        {/* Status label */}
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#a6a6a6]">
          {code}
        </p>

        {/* Headline */}
        <h1 className="mt-[8px] text-[22px] font-bold tracking-[-0.025em] text-[#000000]">
          {title}
        </h1>

        {/* Description */}
        <p className="mt-[10px] text-[14px] leading-[1.6] text-[#545454]">{description}</p>

        {/* Actions */}
        <div className="mt-[28px] flex flex-col gap-[10px]">
          <PrimaryButton action={primaryAction} />
          {secondaryAction && <SecondaryButton action={secondaryAction} />}
        </div>
      </div>
    </main>
  );
}
