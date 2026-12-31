"use client";

import { useEffect, useRef, useState } from "react";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthToken =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const monthValuePattern = /^(\d{4})-(\d{2})$/;

type DateRange = { start: string; end: string; present: boolean };
type PickerSide = "start" | "end";

function parseMonthToken(token: string | undefined, defaultMonth: string) {
  if (!token) return "";
  const year = token.match(/(?:19|20|21)\d{2}/)?.[0];
  if (!year) return "";

  const explicitMonth = token.match(/-(0[1-9]|1[0-2])$/)?.[1];
  const namedMonth = token
    .match(/^([a-z]+)\s/i)?.[1]
    ?.slice(0, 3)
    .toLowerCase();
  const monthIndex = months.findIndex((month) => month.toLowerCase() === namedMonth);
  const month =
    explicitMonth ?? (monthIndex >= 0 ? String(monthIndex + 1).padStart(2, "0") : defaultMonth);
  return `${year}-${month}`;
}

function parseDateRange(value: string): DateRange {
  const tokens =
    value.match(
      new RegExp(
        `${monthToken}\\s+(?:19|20|21)\\d{2}|(?:19|20|21)\\d{2}(?:-(?:0[1-9]|1[0-2]))?`,
        "gi",
      ),
    ) ?? [];
  return {
    start: parseMonthToken(tokens[0], "01"),
    end: parseMonthToken(tokens[1], "12"),
    present: /\bpresent\b/i.test(value),
  };
}

function monthIndex(value: string) {
  const match = value.match(monthValuePattern);
  return match ? Number(match[1]) * 12 + Number(match[2]) - 1 : null;
}

function formatMonth(value: string) {
  const match = value.match(monthValuePattern);
  if (!match) return "";
  return `${months[Number(match[2]) - 1]} ${match[1]}`;
}

function formatRange(range: DateRange) {
  if (!range.start) return "";
  return `${formatMonth(range.start)} \u2013 ${range.present ? "Present" : formatMonth(range.end)}`;
}

function getYearBounds(...values: string[]) {
  const years = values.map((value) => Number(value.slice(0, 4))).filter((year) => year > 0);
  const currentYear = new Date().getFullYear();
  return {
    min: Math.min(1950, ...years),
    max: Math.max(currentYear + 10, ...years),
  };
}

function dateForMonth(year: number, month: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

export default function EducationDateRangePicker({
  dates,
  degree,
  id,
  onApply,
  onClose,
}: {
  dates: string;
  degree: string;
  id: string;
  onApply: (dates: string) => void;
  onClose: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const yearGridRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(() => parseDateRange(dates));
  const [activeSide, setActiveSide] = useState<PickerSide>("start");
  const [showCalendar, setShowCalendar] = useState(false);
  const [showYears, setShowYears] = useState(false);
  const [clearRequested, setClearRequested] = useState(false);
  const [calendarYear, setCalendarYear] = useState(
    () => Number(parseDateRange(dates).start.slice(0, 4)) || new Date().getFullYear(),
  );
  const { min, max } = getYearBounds(draft.start, draft.end);
  const startIndex = monthIndex(draft.start);
  const endIndex = monthIndex(draft.end);
  const selectionIsValid = Boolean(
    clearRequested ||
    (draft.start &&
      (draft.present ||
        (draft.end && startIndex !== null && endIndex !== null && endIndex >= startIndex))),
  );

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        document.getElementById(`${id}-trigger`)?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [id, onClose]);

  useEffect(() => {
    if (!showYears || !yearGridRef.current) return;
    const selectedYear = yearGridRef.current.querySelector<HTMLElement>("[aria-pressed='true']");
    selectedYear?.scrollIntoView?.({ block: "center" });
  }, [showYears]);

  function openSide(side: PickerSide) {
    setActiveSide(side);
    setCalendarYear(Number(draft[side].slice(0, 4)) || new Date().getFullYear());
    setShowCalendar(true);
    setShowYears(false);
  }

  function chooseMonth(month: number) {
    const nextValue = dateForMonth(calendarYear, month);
    const nextIndex = monthIndex(nextValue);
    if (
      activeSide === "end" &&
      startIndex !== null &&
      nextIndex !== null &&
      nextIndex < startIndex
    ) {
      return;
    }
    setDraft((current) => {
      if (activeSide === "start") {
        const end =
          current.end && nextIndex !== null && (monthIndex(current.end) ?? -1) < nextIndex
            ? ""
            : current.end;
        return { ...current, start: nextValue, end };
      }
      return { ...current, end: nextValue, present: false };
    });
    setClearRequested(false);
    if (activeSide === "start" && !draft.present && !draft.end) setActiveSide("end");
  }

  function changeYear(year: number) {
    setCalendarYear(year);
    setShowYears(false);
  }

  function clearDraft() {
    setDraft({ start: "", end: "", present: false });
    setClearRequested(true);
    setShowCalendar(false);
    setShowYears(false);
  }

  function applyDraft() {
    if (!selectionIsValid) return;
    onApply(clearRequested ? "" : formatRange(draft));
    onClose();
    document.getElementById(`${id}-trigger`)?.focus();
  }

  const yearValues = Array.from({ length: max - min + 1 }, (_, index) => max - index);
  const fieldClass =
    "flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-[#e2e2e2] bg-white px-3 text-left text-[13px] text-[#111827] transition-colors hover:border-[#aeb8c7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#276ef1]";

  return (
    <div ref={rootRef} className="relative z-20 mt-2 w-full max-w-[320px]">
      <div
        id={id}
        role="dialog"
        aria-label={`Education date range for ${degree || "degree"}`}
        className="w-full rounded-[12px] border border-[#e2e2e2] bg-white p-4 shadow-[0_4px_16px_rgba(16,24,40,0.12)]"
      >
        <div className="space-y-3">
          <div>
            <div className="mb-1.5 text-[12px] font-medium text-[#545454]">Start date</div>
            <button
              type="button"
              aria-label={`Start date: ${draft.start ? formatMonth(draft.start) : "Select month"}`}
              aria-expanded={showCalendar && activeSide === "start"}
              aria-controls={`${id}-calendar`}
              className={fieldClass}
              onClick={() => openSide("start")}
            >
              <span className={draft.start ? "truncate" : "text-[#757575]"}>
                {draft.start ? formatMonth(draft.start) : "Select month"}
              </span>
              <CalendarIcon />
            </button>
          </div>

          <div>
            <div className="mb-1.5 text-[12px] font-medium text-[#545454]">End date</div>
            <button
              type="button"
              aria-label={`End date: ${draft.present ? "Present" : draft.end ? formatMonth(draft.end) : "Select month"}`}
              aria-expanded={showCalendar && activeSide === "end"}
              aria-controls={`${id}-calendar`}
              disabled={draft.present}
              className={`${fieldClass} disabled:cursor-not-allowed disabled:bg-[#f6f6f6] disabled:text-[#8a8a8a] disabled:hover:border-[#e2e2e2]`}
              onClick={() => openSide("end")}
            >
              <span className={draft.end || draft.present ? "truncate" : "text-[#757575]"}>
                {draft.present ? "Present" : draft.end ? formatMonth(draft.end) : "Select month"}
              </span>
              <CalendarIcon />
            </button>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-[12px] text-[#4b5563]">
              <input
                type="checkbox"
                checked={draft.present}
                onChange={(event) => {
                  const present = event.target.checked;
                  setDraft((range) => ({ ...range, present, end: present ? "" : range.end }));
                  setClearRequested(false);
                  if (present) setShowCalendar(false);
                }}
                className="size-4 rounded border-[#cbd5e1] accent-[#0B1220] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#276ef1]"
              />
              Present
            </label>
          </div>
        </div>

        {showCalendar && (
          <div
            id={`${id}-calendar`}
            className="mt-3 rounded-[10px] border border-[#e5e7eb] bg-white p-3"
            role="group"
            aria-label={`${activeSide === "start" ? "Start" : "End"} date calendar`}
          >
            {showYears ? (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#111827]">Choose year</span>
                  <button
                    type="button"
                    aria-label="Back to month selection"
                    className="rounded-md px-2 py-1 text-[12px] font-medium text-[#526077] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#276ef1]"
                    onClick={() => setShowYears(false)}
                  >
                    Back
                  </button>
                </div>
                <div
                  ref={yearGridRef}
                  role="group"
                  aria-label="Years"
                  className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto p-1"
                >
                  {yearValues.map((year) => {
                    return (
                      <button
                        key={year}
                        type="button"
                        aria-pressed={year === calendarYear}
                        className={`h-9 rounded-md text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#276ef1] disabled:cursor-not-allowed disabled:text-[#c2c6ce] ${
                          year === calendarYear
                            ? "bg-[#0B1220] text-white"
                            : "text-[#253044] hover:bg-[#f3f4f6]"
                        }`}
                        onClick={() => changeYear(year)}
                      >
                        {year}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label="Previous year"
                    disabled={calendarYear <= min}
                    className="grid size-8 place-items-center rounded-md text-[20px] leading-none text-[#526077] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#276ef1] disabled:cursor-not-allowed disabled:text-[#c2c6ce]"
                    onClick={() => changeYear(calendarYear - 1)}
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label={`Choose year, ${calendarYear}`}
                    aria-expanded={showYears}
                    className="rounded-md px-3 py-1 text-[14px] font-semibold text-[#111827] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#276ef1]"
                    onClick={() => setShowYears(true)}
                  >
                    {calendarYear}
                  </button>
                  <button
                    type="button"
                    aria-label="Next year"
                    disabled={calendarYear >= max}
                    className="grid size-8 place-items-center rounded-md text-[20px] leading-none text-[#526077] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#276ef1] disabled:cursor-not-allowed disabled:text-[#c2c6ce]"
                    onClick={() => changeYear(calendarYear + 1)}
                  >
                    ›
                  </button>
                </div>
                <div
                  role="group"
                  aria-label={`Months in ${calendarYear}`}
                  className="grid grid-cols-4 gap-3"
                >
                  {months.map((month, index) => {
                    const value = dateForMonth(calendarYear, index);
                    const currentValue = draft[activeSide];
                    const isSelected = currentValue === value;
                    const candidateIndex = monthIndex(value);
                    const disabled =
                      activeSide === "end" &&
                      startIndex !== null &&
                      candidateIndex !== null &&
                      candidateIndex < startIndex;
                    return (
                      <button
                        key={month}
                        type="button"
                        aria-label={`${month} ${calendarYear}`}
                        aria-pressed={isSelected}
                        disabled={disabled}
                        className={`h-9 rounded-md text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#276ef1] disabled:cursor-not-allowed disabled:text-[#c2c6ce] ${
                          isSelected
                            ? "bg-[#0B1220] text-white"
                            : "text-[#253044] hover:bg-[#f3f4f6]"
                        }`}
                        onClick={() => chooseMonth(index)}
                      >
                        {month}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#eef0f3] pt-3">
          <button
            type="button"
            className="rounded-md px-2 py-1.5 text-[13px] font-medium text-[#526077] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#276ef1]"
            onClick={clearDraft}
          >
            Clear
          </button>
          <button
            type="button"
            disabled={!selectionIsValid}
            className="rounded-md bg-[#0B1220] px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#276ef1] disabled:cursor-not-allowed disabled:bg-[#9ca3af] disabled:text-white"
            onClick={applyDraft}
          >
            Apply dates
          </button>
        </div>
      </div>
    </div>
  );
}
