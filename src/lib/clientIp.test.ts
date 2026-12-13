import { describe, expect, it } from "vitest";
import { clientIpFrom, isLocalHost, isLoopback } from "./clientIp";

const h = (values: Record<string, string>) => ({ get: (k: string) => values[k] ?? null });

describe("client address", () => {
  it("takes the first forwarded address", () => {
    expect(clientIpFrom(h({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientIpFrom(h({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIpFrom(h({}))).toBe("unknown");
  });
  it("recognises this computer", () => {
    expect(isLoopback("::1")).toBe(true);
    expect(isLoopback("127.0.0.1")).toBe(true);
    expect(isLoopback("203.0.113.7")).toBe(false);
    expect(isLoopback("unknown")).toBe(false);
  });
  it("only treats requests to localhost as local", () => {
    expect(isLocalHost("localhost:3100")).toBe(true);
    expect(isLocalHost("[::1]:3000")).toBe(true);
    expect(isLocalHost("netprep.example.com")).toBe(false);
    expect(isLocalHost(null)).toBe(false);
  });
});
