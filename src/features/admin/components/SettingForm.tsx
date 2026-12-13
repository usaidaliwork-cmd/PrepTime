"use client";

import { useActionState } from "react";
import { setSettingAction, type FormState } from "../actions";
import { InlineMessage, SmallSubmit, fieldClass } from "./bits";

export function SettingForm({ settingKey, value }: { settingKey: string; value: unknown }) {
  const [state, action] = useActionState<FormState, FormData>(setSettingAction, {});
  const editable = typeof value === "boolean" || typeof value === "number" || typeof value === "string";
  if (!editable) return <code className="text-xs">{JSON.stringify(value)}</code>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="key" value={settingKey} />
      {typeof value === "boolean" ? (
        <select name="value" defaultValue={String(value)} aria-label={settingKey} className={`${fieldClass} w-auto`}>
          <option value="true">On</option>
          <option value="false">Off</option>
        </select>
      ) : (
        <input
          name="value"
          type={typeof value === "number" ? "number" : "text"}
          min={typeof value === "number" ? 0 : undefined}
          defaultValue={String(value)}
          aria-label={settingKey}
          className={`${fieldClass} w-32`}
        />
      )}
      <SmallSubmit>Save</SmallSubmit>
      <InlineMessage state={state} />
    </form>
  );
}
