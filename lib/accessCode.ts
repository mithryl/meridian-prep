import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Gate in front of briefing generation. Every /api/research request must carry
 * the shared code (first time) or the signed cookie a correct code earns.
 *
 * Env: MERIDIAN_ACCESS_CODE (the code) and MERIDIAN_ACCESS_SECRET (HMAC key).
 * Both are required in production; the route refuses when the code is unset.
 */
export const ACCESS_COOKIE = "meridian-access";
export const ACCESS_COOKIE_MAX_AGE_S = 30 * 24 * 60 * 60;

export type AccessStatus =
  | { status: "unconfigured" }
  | { status: "allowed"; cookie: string | null }
  | { status: "denied" };

function getSigningSecret(): string {
  const secret = process.env.MERIDIAN_ACCESS_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error("MERIDIAN_ACCESS_SECRET must be configured");
  }
  return secret;
}

function expectedCode(): string | null {
  const value = process.env.MERIDIAN_ACCESS_CODE;
  return value && value.trim() ? value.trim() : null;
}

function signCode(code: string, secret: string): string {
  return createHmac("sha256", secret).update(`access:${code}`).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/** Parse the access cookie out of a raw Cookie header. */
export function readAccessCookie(cookieHeader: string | null): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === ACCESS_COOKIE) return rest.join("=");
  }
  return undefined;
}

export function createAccessCookie(value: string): string {
  return [
    `${ACCESS_COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    `Max-Age=${ACCESS_COOKIE_MAX_AGE_S}`,
  ].join("; ");
}

/**
 * Decide whether a request may generate. "unconfigured" means the server has
 * no access code set and must refuse rather than fail open.
 */
export function checkAccess({
  code,
  cookieValue,
}: {
  code?: unknown;
  cookieValue?: string;
}): AccessStatus {
  const required = expectedCode();
  if (!required) return { status: "unconfigured" };

  const secret = getSigningSecret();
  const expectedCookie = signCode(required, secret);

  if (cookieValue && safeEqual(cookieValue, expectedCookie)) {
    return { status: "allowed", cookie: null };
  }

  if (typeof code === "string" && safeEqual(code.trim(), required)) {
    return { status: "allowed", cookie: expectedCookie };
  }

  return { status: "denied" };
}
