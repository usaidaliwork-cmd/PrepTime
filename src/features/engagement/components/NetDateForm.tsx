"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { buttonClasses } from "@/components/ui/Button";
import { setNetDateAction, type NetDateState } from "../actions";

/** Pick (or remove) the NET date. `min`/`max` are day keys. */
export function NetDateForm({ min, max, current, canClear = false }: { min: string; max: string; current?: string | null; canClear?: boolean }) {
  const [state, action] = useActionState<NetDateState, FormData>(setNetDateAction, {});
  return (
    <form action={action} className="mt-3">
      <label htmlFor="net-date" className="mb-1 block text-sm font-medium">
        Your NET date
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id="net-date"
          type="date"
          name="netDate"
          required
          min={min}
          max={max}
          defaultValue={current ?? undefined}
          className="h-10 rounded-control border border-field bg-surface px-3 text-base text-ink outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
        />
        <Save />
      </div>
      {canClear && (
        <button type="submit" name="clear" value="1" formNoValidate className="mt-2 text-sm text-muted underline hover:text-ink">
          Remove date
        </button>
      )}
      {state.message && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {state.message}
        </p>
      )}
    </form>
  );
}

function Save() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClasses("primary", "md", "disabled:opacity-60")}>
      {pending ? "Saving…" : "Save"}
    </button>
  );
}
