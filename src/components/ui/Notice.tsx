"use client";

import { useSearchParams } from "next/navigation";

const NOTICES: Record<string, string> = {
  "account-deleted": "Your account and all your data have been deleted.",
  "password-updated": "Your password has been updated.",
};

/** Shows a one-line message chosen by ?notice=… in the URL (fixed list, never free text). */
export function Notice() {
  const key = useSearchParams().get("notice") ?? "";
  const text = NOTICES[key];
  if (!text) return null;
  return (
    <div role="status" className="border-b border-brand-200 bg-brand-50 px-4 py-2 text-center text-sm text-brand-800">
      {text}
    </div>
  );
}
