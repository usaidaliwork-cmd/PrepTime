import { describe, expect, it } from "vitest";
import { parsePublicEnv, parseServerEnv, siteUrlFrom } from "./env";

const validPublic = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abcdefgh.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "x".repeat(40),
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
};

describe("parsePublicEnv", () => {
  it("accepts valid values", () => {
    expect(parsePublicEnv(validPublic).NEXT_PUBLIC_SUPABASE_URL).toBe(
      "https://abcdefgh.supabase.co",
    );
  });

  it("defaults the site URL", () => {
    const env = parsePublicEnv({ ...validPublic, NEXT_PUBLIC_SITE_URL: undefined });
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
  });

  it("rejects a missing Supabase URL with a helpful message", () => {
    expect(() => parsePublicEnv({ ...validPublic, NEXT_PUBLIC_SUPABASE_URL: undefined })).toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/,
    );
  });

  it("rejects a malformed URL", () => {
    expect(() => parsePublicEnv({ ...validPublic, NEXT_PUBLIC_SUPABASE_URL: "not a url" })).toThrow();
  });
});

describe("parseServerEnv", () => {
  it("requires the service role key", () => {
    expect(() => parseServerEnv({})).toThrow(/SUPABASE_SERVICE_ROLE_KEY/);
  });

  it("never echoes the secret value in errors", () => {
    try {
      parseServerEnv({ SUPABASE_SERVICE_ROLE_KEY: "short-secret" });
    } catch (e) {
      expect(String(e)).not.toContain("short-secret");
    }
  });
});

describe("site address", () => {
  it("uses NEXT_PUBLIC_SITE_URL when set, else the Vercel production address", () => {
    expect(siteUrlFrom({ NEXT_PUBLIC_SITE_URL: "https://example.pk", NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe("https://example.pk");
    expect(siteUrlFrom({ NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL: "net-prep.vercel.app" })).toBe("https://net-prep.vercel.app");
    expect(siteUrlFrom({})).toBeUndefined();
  });
});
