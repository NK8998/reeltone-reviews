import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import * as oidc from "openid-client";
import { authConfig } from "@/lib/auth/config";
import { authError, backendRequestId, logAuth } from "@/lib/auth/diagnostics";
import { callbackPath, signInProvider } from "@/lib/auth/oidc";
import { attemptCookie, readCookie, sessionCookie, writeCookie, type Attempt } from "@/lib/auth/session";
import type { ReviewsUser } from "@/lib/reviewsAuth";
import { getBackendUrl } from "@/lib/serverBackend";

export async function GET(request: NextRequest) {
  const requestId = randomUUID();
  const headers = { "X-Request-ID": requestId, "Cache-Control": "private, no-store" };
  const config = authConfig();
  if (!config) {
    logAuth("reviews.signin_failed", { requestId, stage: "configuration" }, true);
    return new NextResponse("Reviews sign-in is not configured.", { status: 503, headers });
  }
  const attempt = await readCookie<Attempt>(attemptCookie);
  const failure = new NextResponse("Sign-in could not finish. Start again from Reviews.", {
    status: 400, headers,
  });
  failure.cookies.delete(attemptCookie);
  let stage = "attempt_cookie";
  const fail = (details: Record<string, string | number | undefined>) => {
    logAuth("reviews.signin_failed", { requestId, stage, ...details }, true);
    return failure;
  };
  if (!attempt) return fail({ reason: request.cookies.has(attemptCookie) ? "invalid_or_expired" : "missing" });

  try {
    stage = "issuer_discovery";
    const provider = await signInProvider(config);
    stage = "token_exchange";
    const callback = new URL(callbackPath + request.nextUrl.search, config.site);
    const grant = await oidc.authorizationCodeGrant(provider, callback, {
      pkceCodeVerifier: attempt.verifier, expectedState: attempt.state, expectedNonce: attempt.nonce, idTokenExpected: true,
    });
    const claims = grant.claims();
    if (!claims || !grant.access_token) return fail({ reason: "incomplete_token_response" });

    stage = "member_enrollment";
    const member = await fetch(`${getBackendUrl()}/members/me`, {
      method: "POST", cache: "no-store", redirect: "error",
      headers: { Authorization: `Bearer ${grant.access_token}`, Origin: config.site.origin },
    });
    if (!member.ok) return fail({ reason: "backend_rejected", status: member.status, backendRequestId: backendRequestId(member) });
    const user = await member.json() as ReviewsUser;
    if (user.id !== claims.sub) return fail({ reason: "subject_mismatch", backendRequestId: backendRequestId(member) });

    stage = "session_cookie";
    const response = NextResponse.redirect(new URL(attempt.next, config.site), { status: 303, headers });
    response.cookies.delete(attemptCookie);
    await writeCookie(response, sessionCookie, {
      user, accessToken: grant.access_token, expiresAt: Date.now() + Math.min(grant.expires_in ?? 3600, 3600) * 1000,
    });
    logAuth("reviews.signin_succeeded", { requestId, backendRequestId: backendRequestId(member) });
    return response;
  } catch (error) {
    return fail(authError(error));
  }
}
