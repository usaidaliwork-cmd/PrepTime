import { describe, expect, it } from "vitest";
import { isProtectedPath, safeNextPath } from "./paths";
import { changePasswordSchema, deleteAccountSchema, fieldErrorsOf, loginSchema, signUpSchema } from "./schemas";

describe("safeNextPath (prevents open redirects)", () => {
  it("allows our own pages", () => {
    expect(safeNextPath("/settings")).toBe("/settings");
    expect(safeNextPath("/results/abc?tab=review")).toBe("/results/abc?tab=review");
  });
  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "evil",
    "/\u0000x",
    "",
  ])("rejects %j", (bad) => {
    expect(safeNextPath(bad)).toBe("/dashboard");
  });
  it("uses the given fallback", () => {
    expect(safeNextPath(undefined, "/reset-password")).toBe("/reset-password");
  });
});

describe("isProtectedPath", () => {
  it("protects student and admin pages", () => {
    for (const p of ["/dashboard", "/settings", "/admin", "/admin/questions", "/tests/123"]) {
      expect(isProtectedPath(p)).toBe(true);
    }
  });
  it("leaves public pages open", () => {
    for (const p of ["/", "/login", "/signup", "/about", "/dashboardx"]) expect(isProtectedPath(p)).toBe(false);
  });
});

describe("signUpSchema", () => {
  const ok = { fullName: "Ali Khan", email: " Ali@Example.COM ", password: "secret123", confirmPassword: "secret123" };
  it("accepts good input and normalises the email", () => {
    expect(signUpSchema.parse(ok).email).toBe("ali@example.com");
  });
  it("explains each problem", () => {
    const r = signUpSchema.safeParse({ fullName: "A", email: "nope", password: "short", confirmPassword: "x" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrorsOf(r.error);
      expect(e.fullName).toBeTruthy();
      expect(e.email).toMatch(/valid email/);
      expect(e.password).toMatch(/8 characters/);
    }
  });
  it("needs a letter and a number, and matching passwords", () => {
    expect(signUpSchema.safeParse({ ...ok, password: "abcdefgh", confirmPassword: "abcdefgh" }).success).toBe(false);
    expect(signUpSchema.safeParse({ ...ok, password: "12345678", confirmPassword: "12345678" }).success).toBe(false);
    const r = signUpSchema.safeParse({ ...ok, confirmPassword: "different1" });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrorsOf(r.error).confirmPassword).toMatch(/don't match/);
  });
  it("rejects names with HTML", () => {
    expect(signUpSchema.safeParse({ ...ok, fullName: "<script>" }).success).toBe(false);
  });
  it("rejects passwords longer than 72 characters", () => {
    const long = "a1".repeat(40);
    expect(signUpSchema.safeParse({ ...ok, password: long, confirmPassword: long }).success).toBe(false);
  });
});

describe("other schemas", () => {
  it("login needs both fields", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
  it("delete needs the exact word DELETE", () => {
    expect(deleteAccountSchema.safeParse({ confirm: "delete" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ confirm: "DELETE" }).success).toBe(true);
  });
  it("change password checks the new password rules", () => {
    expect(changePasswordSchema.safeParse({ currentPassword: "x", password: "new", confirmPassword: "new" }).success).toBe(
      false,
    );
  });
});
