import "server-only";
import { createHash } from "node:crypto";
import { compactDecrypt, CompactEncrypt } from "jose";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { cache } from "react";
import type { ReviewsUser } from "@/lib/reviewsAuth";
import { authConfig } from "./config";

export const sessionCookie = "reeltone_reviews";
export const attemptCookie = "reeltone_reviews_signin";

export type Attempt = { state: string; verifier: string; nonce: string; next: string; expiresAt: number };
export type Session = { accessToken: string; user: ReviewsUser; expiresAt: number };

const key = (secret: string) => createHash("sha256").update(secret).digest();

export async function readCookie<T extends Session | Attempt>(name: string): Promise<T | null> {
  const config = authConfig();
  const value = (await cookies()).get(name)?.value;
  if (!config || !value) return null;
  try {
    const { plaintext } = await compactDecrypt(value, key(config.sessionSecret), {
      keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"],
    });
    const decoded = JSON.parse(new TextDecoder().decode(plaintext)) as { name: string; value: T };
    return decoded.name === name && decoded.value.expiresAt > Date.now() ? decoded.value : null;
  } catch {
    return null;
  }
}

export async function writeCookie(response: NextResponse, name: string, value: Session | Attempt) {
  const config = authConfig();
  if (!config) throw new Error("Reviews sign-in is not configured");
  const token = await new CompactEncrypt(new TextEncoder().encode(JSON.stringify({ name, value })))
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" }).encrypt(key(config.sessionSecret));
  response.cookies.set(name, token, {
    secure: config.site.protocol === "https:", httpOnly: true, path: "/", sameSite: "lax",
    maxAge: Math.max(1, Math.floor((value.expiresAt - Date.now()) / 1000)),
  });
}

export const getSession = cache(() => readCookie<Session>(sessionCookie));
