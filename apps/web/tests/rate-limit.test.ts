import { describe, expect, it } from "vitest";
import { checkRateLimit } from "@/lib/security/rate-limit";

describe("Rate Limiter", () => {
  it("allows requests within window and blocks excess", () => {
    const key = `test-ip-${Date.now()}`;
    const first = checkRateLimit(key, 2, 60_000, 1000);
    const second = checkRateLimit(key, 2, 60_000, 1100);
    const third = checkRateLimit(key, 2, 60_000, 1200);

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("resets window after expiration", () => {
    const key = `test-reset-${Date.now()}`;
    checkRateLimit(key, 1, 1000, 1000);
    const blocked = checkRateLimit(key, 1, 1000, 1500);
    const reset = checkRateLimit(key, 1, 1000, 2100);

    expect(blocked.allowed).toBe(false);
    expect(reset.allowed).toBe(true);
  });
});
