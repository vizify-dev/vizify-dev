import type { ResumeCertification } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass } from "./fieldStyles";

function getSummary(certifications: ResumeCertification[]) {
  const summaries = certifications
    .map((item) => item.title || item.issuer || item.date)
    .filter(Boolean);
  if (!certifications.length) return "";
  return `${certifications.length} ${
    certifications.length === 1 ? "certification" : "certifications"
  }${
    summaries.length
      ? ` · ${summaries[0]}${summaries.length > 1 ? ` · +${summaries.length - 1} more` : ""}`
      : ""
  }`;
}

export default function CertificationsSection({
  certifications,
  onChange,
}: {
  certifications: ResumeCertification[];
  onChange: (certifications: ResumeCertification[]) => void;
}) {
  function updateCertification(index: number, patch: Partial<ResumeCertification>) {
    onChange(
      certifications.map((item, current) => (current === index ? { ...item, ...patch } : item)),
    );
  }

  return (
    <SectionCard title="Certifications" summary={getSummary(certifications)}>
      <div className="space-y-[10px]">
        {certifications.map((item, index) => (
          <article key={item.id} className="flex items-end gap-3 border-b border-[#EFEFE9] pb-4">
            <input
              aria-label="Certification name"
              className={fieldClass}
              value={item.title}
              placeholder="Certification name"
              onChange={(event) => updateCertification(index, { title: event.target.value })}
            />
            <input
              aria-label="Year"
              className={`${fieldClass} w-24 shrink-0`}
              value={item.date}
              placeholder="Year"
              onChange={(event) => updateCertification(index, { date: event.target.value })}
            />
            <button
              type="button"
              aria-label="Remove certification"
              className="mb-1.5 flex h-[43px] w-9 shrink-0 items-center justify-center rounded-md text-[#66716B] transition-colors hover:bg-[#F6F5EF] hover:text-red-700"
              onClick={() => onChange(certifications.filter((_, current) => current !== index))}
            >
              <svg
                aria-hidden="true"
                className="size-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </article>
        ))}
      </div>
      <button
        type="button"
        className="mt-[12px] rounded-[7px] border border-line px-[11px] py-[7px] text-sm font-semibold text-ink hover:bg-sunken"
        onClick={() =>
          onChange([
            ...certifications,
            {
              id: `certification:new:${Date.now()}`,
              sourceIndex: null,
              section: "Certifications",
              title: "",
              issuer: "",
              date: "",
              details: "",
            },
          ])
        }
      >
        <svg
          aria-hidden="true"
          className="size-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M12 5v14M5 12h14" />
        </svg>
        Add certification
      </button>
    </SectionCard>
  );
}
