export const FIRST_RESUME_PDF_PROMPT_KEY = "vizify:resume-pdf:first-export-prompt";
export const RESUME_PDF_FEEDBACK_KEY = "vizify:resume-pdf:feedback";
const MAX_PROMPT_DISMISSALS = 2;

type GuestPromptState = { dismissals: number; completed: boolean };

function readGuestPromptState(storage: Pick<Storage, "getItem">): GuestPromptState {
  const raw = storage.getItem(FIRST_RESUME_PDF_PROMPT_KEY);
  if (raw === "shown") return { dismissals: 1, completed: false };
  if (!raw) return { dismissals: 0, completed: false };
  try {
    const parsed = JSON.parse(raw) as Partial<GuestPromptState>;
    return {
      dismissals:
        typeof parsed.dismissals === "number" && Number.isFinite(parsed.dismissals)
          ? Math.max(0, Math.min(MAX_PROMPT_DISMISSALS, Math.floor(parsed.dismissals)))
          : 0,
      completed: parsed.completed === true,
    };
  } catch {
    return { dismissals: 1, completed: false };
  }
}

function writeGuestPromptState(
  storage: Pick<Storage, "setItem">,
  state: GuestPromptState,
): boolean {
  try {
    storage.setItem(FIRST_RESUME_PDF_PROMPT_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export type ResumePdfPromptJobState = "no_job" | "not_on_board" | "on_board";

export function getResumePdfPromptJobState(
  hasLinkedJob: boolean,
  isAlreadyOnBoard: boolean,
): ResumePdfPromptJobState {
  if (!hasLinkedJob) return "no_job";
  return isAlreadyOnBoard ? "on_board" : "not_on_board";
}

export function claimGuestResumePdfPrompt(storage: Pick<Storage, "getItem" | "setItem">): boolean {
  try {
    const state = readGuestPromptState(storage);
    return !state.completed && state.dismissals < MAX_PROMPT_DISMISSALS;
  } catch {
    return false;
  }
}

export function dismissGuestResumePdfPrompt(
  storage: Pick<Storage, "getItem" | "setItem">,
): boolean {
  try {
    const state = readGuestPromptState(storage);
    if (state.completed) return true;
    return writeGuestPromptState(storage, {
      ...state,
      dismissals: Math.min(MAX_PROMPT_DISMISSALS, state.dismissals + 1),
    });
  } catch {
    return false;
  }
}

export function completeGuestResumePdfPrompt(
  storage: Pick<Storage, "getItem" | "setItem">,
): boolean {
  try {
    return writeGuestPromptState(storage, { ...readGuestPromptState(storage), completed: true });
  } catch {
    return false;
  }
}

export type ResumePdfFeedback = {
  rating: "up" | "down";
  note: string;
  theme: string;
  browser: string;
  submittedAt: string;
};

export function saveGuestResumePdfFeedback(
  storage: Pick<Storage, "getItem" | "setItem">,
  feedback: ResumePdfFeedback,
): boolean {
  try {
    storage.setItem(RESUME_PDF_FEEDBACK_KEY, JSON.stringify(feedback));
    return completeGuestResumePdfPrompt(storage);
  } catch {
    return false;
  }
}
