import Link from "next/link";

export default function LegalFooter() {
  return (
    <footer className="flex shrink-0 items-center justify-end gap-[12px] border-t border-line bg-surface px-[16px] py-[6px] text-[12px] text-ink3">
      <Link href="/privacy" className="hover:text-ink">
        Privacy
      </Link>
      <Link href="/terms" className="hover:text-ink">
        Terms
      </Link>
    </footer>
  );
}
