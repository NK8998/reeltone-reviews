import { NextRequest, NextResponse } from "next/server";
import * as oidc from "openid-client";
import { authConfig, authIssuer } from "@/lib/auth/config";
import { authError, logAuth } from "@/lib/auth/diagnostics";
import { authFailure } from "@/lib/auth/failure-response";
import { callbackPath, safeNext, signInProvider } from "@/lib/auth/oidc";
import { attemptCookie, writeCookie } from "@/lib/auth/session";

export async function GET(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const headers = { "Cache-Control": "private, no-store" };
  const { action } = await params;
  if (action === "reset") {
    const issuer = authIssuer();
    return issuer ? NextResponse.redirect(new URL("/forgot-password", issuer), { status: 303, headers })
      : authFailure(503, headers, "reset");
  }
  if (action !== "sign-in" && action !== "sign-up") return new NextResponse("Not found", { status: 404 });
  const config = authConfig();
  if (!config) return authFailure(503, headers, action, safeNext(request.nextUrl.searchParams.get("next")));

  const host = request.headers.get("host") ?? request.nextUrl.host;
  if (host.toLowerCase() !== config.site.host) {
    const canonical = new URL(`/auth/${action}`, config.site);
    canonical.search = request.nextUrl.search;
    return NextResponse.redirect(canonical, { status: 303, headers });
  }

  try {
    const attempt = {
      state: oidc.randomState(), verifier: oidc.randomPKCECodeVerifier(), nonce: oidc.randomNonce(),
      next: safeNext(request.nextUrl.searchParams.get("next")), expiresAt: Date.now() + 600000,
    };
    const destination = oidc.buildAuthorizationUrl(await signInProvider(config), {
      redirect_uri: new URL(callbackPath, config.site).href,
      scope: "openid profile email",
      prompt: "login",
      code_challenge: await oidc.calculatePKCECodeChallenge(attempt.verifier), code_challenge_method: "S256",
      state: attempt.state, nonce: attempt.nonce,
      ...(action === "sign-up" ? { login_hint: "signup" } : {}),
    });
    const response = NextResponse.redirect(destination, { status: 303, headers });
    await writeCookie(response, attemptCookie, attempt);
    return response;
  } catch (error) {
    logAuth("reviews.signin_start_failed", authError(error), true);
    return authFailure(502, headers, action, safeNext(request.nextUrl.searchParams.get("next")));
  }
}
