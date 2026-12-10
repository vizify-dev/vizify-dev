import type { ResumeCertification } from "@/lib/resume/form";
import SectionCard from "./SectionCard";
import { fieldClass, labelClass, textAreaClass } from "./fieldStyles";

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
          <article key={item.id} className="rounded-xl bg-sunken p-4">
            <div className="grid gap-[10px] sm:grid-cols-2">
              <label className={`${labelClass} sm:col-span-2`}>
                Certification
                <input
                  className={fieldClass}
                  value={item.title}
                  placeholder="Certification or award"
                  onChange={(event) => updateCertification(index, { title: event.target.value })}
                />
              </label>
              <label className={labelClass}>
                Issuer
                <input
                  className={fieldClass}
                  value={item.issuer}
                  placeholder="Issuing organization"
                  onChange={(event) => updateCertification(index, { issuer: event.target.value })}
                />
              </label>
              <label className={labelClass}>
                Year
                <input
                  className={fieldClass}
                  value={item.date}
                  placeholder="e.g. 2024"
                  onChange={(event) => updateCertification(index, { date: event.target.value })}
                />
              </label>
              <label className={`${labelClass} sm:col-span-2`}>
                Details
                <textarea
                  className={`${textAreaClass} min-h-[65px] resize-y`}
                  value={item.details}
                  placeholder="Optional details"
                  onChange={(event) => updateCertification(index, { details: event.target.value })}
                />
              </label>
            </div>
            <button
              type="button"
              className="mt-[8px] text-sm font-semibold text-red-700 hover:underline"
              onClick={() => onChange(certifications.filter((_, current) => current !== index))}
            >
              Remove certification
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
        + Add certification
      </button>
    </SectionCard>
  );
}
