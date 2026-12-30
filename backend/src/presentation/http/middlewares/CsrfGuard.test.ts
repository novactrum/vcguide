import type { FastifyRequest } from "fastify";
import { describe, expect, it } from "vitest";
import { ForbiddenError } from "../../../domain/errors/AppError.js";
import type { AuthCookieManager } from "../../../infrastructure/http/AuthCookieManager.js";
import { CsrfGuard } from "./CsrfGuard.js";

function createFakeCookieManager(
  session: string | null = "session-123",
  csrf: string | null = "csrf-token-abc"
): AuthCookieManager {
  return {
    readSessionCookie: () => session,
    readCsrfCookie: () => csrf,
  } as unknown as AuthCookieManager;
}

function makeRequest(
  overrides: Partial<{
    method: string;
    url: string;
    headers: Record<string, string>;
  }> = {}
): FastifyRequest {
  return {
    method: overrides.method ?? "POST",
    url: overrides.url ?? "/v1/me/preferences",
    routeOptions: { url: overrides.url ?? "/v1/me/preferences" },
    headers: {
      "x-requested-with": "VCGuide",
      "x-csrf-token": "csrf-token-abc",
      "sec-fetch-site": "same-origin",
      ...overrides.headers,
    },
  } as unknown as FastifyRequest;
}

describe("CsrfGuard", () => {
  const allowedOrigins = ["https://vcguide.com.br", "http://localhost:3400"];

  it("rejects spoofed X-Forwarded-Host when Origin is not in CORS_ORIGIN allowlist", async () => {
    const guard = new CsrfGuard({
      cookieManager: createFakeCookieManager(),
      allowedOrigins,
    });

    const req = makeRequest({
      headers: {
        origin: "https://evil.example",
        "x-forwarded-host": "evil.example",
        host: "vcguide.com.br",
        "x-requested-with": "VCGuide",
        "x-csrf-token": "csrf-token-abc",
        "sec-fetch-site": "same-origin",
      },
    });

    await expect(guard.enforce(req)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects spoofed Host header when Origin is not in CORS_ORIGIN allowlist", async () => {
    const guard = new CsrfGuard({
      cookieManager: createFakeCookieManager(),
      allowedOrigins,
    });

    const req = makeRequest({
      headers: {
        origin: "https://attacker.test",
        host: "attacker.test",
        "x-requested-with": "VCGuide",
        "x-csrf-token": "csrf-token-abc",
        "sec-fetch-site": "same-origin",
      },
    });

    await expect(guard.enforce(req)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("rejects spoofed X-Forwarded-Host via Referer when Origin is absent", async () => {
    const guard = new CsrfGuard({
      cookieManager: createFakeCookieManager(),
      allowedOrigins,
    });

    const req = makeRequest({
      headers: {
        referer: "https://evil.example/account",
        "x-forwarded-host": "evil.example",
        "x-requested-with": "VCGuide",
        "x-csrf-token": "csrf-token-abc",
        "sec-fetch-site": "same-origin",
      },
    });

    await expect(guard.enforce(req)).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("allows mutating cookie-authenticated requests from configured allowlist", async () => {
    const guard = new CsrfGuard({
      cookieManager: createFakeCookieManager(),
      allowedOrigins,
    });

    const req = makeRequest({
      headers: {
        origin: "https://vcguide.com.br",
        "x-forwarded-host": "evil.example",
        "x-requested-with": "VCGuide",
        "x-csrf-token": "csrf-token-abc",
        "sec-fetch-site": "same-origin",
      },
    });

    await expect(guard.enforce(req)).resolves.toBeUndefined();
  });
});
