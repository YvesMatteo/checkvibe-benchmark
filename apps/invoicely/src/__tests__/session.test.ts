import { describe, expect, it, vi } from "vitest";

vi.stubEnv("SESSION_SECRET", "test-secret");
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }) }));

const { createSessionToken, readSessionToken } = await import("../lib/session");

describe("session tokens", () => {
  it("round-trips a uid", () => {
    const token = createSessionToken(42);
    expect(readSessionToken(token)?.uid).toBe(42);
  });

  it("rejects a tampered token", () => {
    const token = createSessionToken(42);
    const forged = token.replace(/^[^.]+/, Buffer.from(JSON.stringify({ uid: 1, iat: 0 })).toString("base64url"));
    expect(readSessionToken(forged)).toBeNull();
  });
});
