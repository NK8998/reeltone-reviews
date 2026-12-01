import { NextRequest, NextResponse } from "next/server";
import * as oidc from "openid-client";
import { authConfig } from "@/lib/auth/config";
import { callbackPath, signInProvider } from "@/lib/auth/oidc";
import { attemptCookie, readCookie, sessionCookie, writeCookie, type Attempt } from "@/lib/auth/session";
import type { ReviewsUser } from "@/lib/reviewsAuth";
import { getBackendUrl } from "@/lib/serverBackend";

export async function GET(request: NextRequest) {
  const config = authConfig();
  if (!config) return new NextResponse("Reviews sign-in is not configured.", { status: 503 });
  const attempt = await readCookie<Attempt>(attemptCookie);
  const failure = new NextResponse("Sign-in could not finish. Start again from Reviews.", { status: 400 });
  failure.cookies.delete(attemptCookie);
  if (!attempt) return failure;

  try {
    const callback = new URL(callbackPath + request.nextUrl.search, config.site);
    const grant = await oidc.authorizationCodeGrant(await signInProvider(config), callback, {
      pkceCodeVerifier: attempt.verifier, expectedState: attempt.state, expectedNonce: attempt.nonce, idTokenExpected: true,
    });
    const claims = grant.claims();
    if (!claims || !grant.access_token) return failure;
    const member = await fetch(`${getBackendUrl()}/members/me`, {
      method: "POST", cache: "no-store", redirect: "error",
      headers: { Authorization: `Bearer ${grant.access_token}`, Origin: config.site.origin },
    });
    if (!member.ok) return failure;
    const user = await member.json() as ReviewsUser;
    if (user.id !== claims.sub) return failure;

    const response = NextResponse.redirect(new URL(attempt.next, config.site), 303);
    response.cookies.delete(attemptCookie);
    await writeCookie(response, sessionCookie, {
      user, accessToken: grant.access_token, expiresAt: Date.now() + Math.min(grant.expires_in ?? 3600, 3600) * 1000,
    });
    return response;
  } catch {
    return failure;
  }
}
