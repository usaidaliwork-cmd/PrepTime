/**
 * The database raises short error codes (see migration 5). This turns them
 * into messages a student understands. Unknown errors get a generic message;
 * raw technical text is never shown.
 */
const MESSAGES: Record<string, string> = {
  not_authenticated: "Please log in again.",
  email_not_verified: "Please verify your email before taking tests.",
  template_not_available: "This test is not available.",
  template_invalid: "This test is set up incorrectly. Please try another one.",
  no_questions: "There are no questions available for this choice yet.",
  too_many_open_attempts:
    "You have too many unfinished tests. Finish or wait for some of them to end, then try again.",
  invalid_input: "Something in your choices was not valid. Please check and try again.",
  attempt_not_found: "Test not found.",
};

export function engineErrorCode(message: string | undefined | null): string {
  if (!message) return "unknown";
  return Object.keys(MESSAGES).find((code) => message.includes(code)) ?? "unknown";
}

export function engineErrorMessage(message: string | undefined | null): string {
  return MESSAGES[engineErrorCode(message)] ?? "Something went wrong. Please try again.";
}
