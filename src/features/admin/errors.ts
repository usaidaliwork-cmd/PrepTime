/** Short error codes raised by the admin functions (migration 7), as plain messages. */
const MESSAGES: Record<string, string> = {
  not_authenticated: "Please log in again.",
  not_admin: "Only admins can do this.",
  invalid_input: "Some values are not valid. Please check the form.",
  not_found: "That item no longer exists. Reload the page.",
  duplicate_id: "A question with this ID already exists.",
  duplicate_name: "A topic with this name already exists in this subject.",
  duplicate_slug: "Another test already uses this web address (slug).",
  topic_subject_mismatch: "The topic belongs to a different subject.",
  template_invalid: "The sections are not valid: check subjects, counts, topics and the difficulty mix.",
  unknown_setting: "Unknown setting.",
  too_many: "Too many items at once. Try a smaller selection.",
};

export function adminErrorMessage(message: string | undefined | null): string {
  const code = Object.keys(MESSAGES).find((c) => message?.includes(c));
  return code ? MESSAGES[code] : "Something went wrong. Please try again.";
}
