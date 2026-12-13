import { z } from "@/lib/zod";

/** Form validation, used on the server for every auth form (and shown to the user). */

export const emailSchema = z
  .string({ message: "Enter your email address." })
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long.")
  .pipe(z.email({ message: "Enter a valid email address." }));

export const passwordSchema = z
  .string({ message: "Enter a password." })
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .refine((p) => /[A-Za-z]/.test(p) && /\d/.test(p), "Use at least one letter and one number.");

export const fullNameSchema = z
  .string({ message: "Enter your name." })
  .trim()
  .min(2, "Enter your name.")
  .max(100, "That name is too long.")
  .refine((n) => !/[<>]/.test(n), "Names can't contain < or >.");

export const signUpSchema = z
  .object({
    fullName: fullNameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "The passwords don't match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(72),
});

export const emailOnlySchema = z.object({ email: emailSchema });

export const newPasswordSchema = z
  .object({ password: passwordSchema, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    message: "The passwords don't match.",
    path: ["confirmPassword"],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().max(72).optional(),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "The passwords don't match.",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({ fullName: fullNameSchema });

export const deleteAccountSchema = z.object({
  confirm: z.literal("DELETE", { message: 'Type DELETE (in capitals) to confirm.' }),
});

/** Shape returned by every auth server action to its form. */
export type FormState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  /** values to put back into the form after an error (never passwords) */
  values?: Record<string, string>;
};

/** Turn a FormData into a plain object of strings for Zod. */
export function formToObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}

/** First error message per field, for showing under each input. */
export function fieldErrorsOf(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
