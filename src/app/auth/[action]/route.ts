import { NextRequest, NextResponse } from "next/server";
import * as oidc from "openid-client";
import { authConfig, authIssuer } from "@/lib/auth/config";
import { callbackPath, safeNext, signInProvider } from "@/lib/auth/oidc";
import { attemptCookie, writeCookie } from "@/lib/auth/session";

export async function GET(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action === "reset") {
    const issuer = authIssuer();
    return issuer ? NextResponse.redirect(new URL("/forgot-password", issuer), 303)
      : new NextResponse("ReelTone Auth is unavailable.", { status: 503 });
  }
  if (action !== "sign-in" && action !== "sign-up") return new NextResponse("Not found", { status: 404 });
  const config = authConfig();
  if (!config) return new NextResponse("Reviews sign-in is not configured.", { status: 503 });

  try {
    const attempt = {
      state: oidc.randomState(), verifier: oidc.randomPKCECodeVerifier(), nonce: oidc.randomNonce(),
      next: safeNext(request.nextUrl.searchParams.get("next")), expiresAt: Date.now() + 600000,
    };
    const destination = oidc.buildAuthorizationUrl(await signInProvider(config), {
      redirect_uri: new URL(callbackPath, config.site).href,
      scope: "openid profile email",
      code_challenge: await oidc.calculatePKCECodeChallenge(attempt.verifier), code_challenge_method: "S256",
      state: attempt.state, nonce: attempt.nonce,
      ...(action === "sign-up" ? { login_hint: "signup" } : {}),
    });
    const response = NextResponse.redirect(destination, 303);
    await writeCookie(response, attemptCookie, attempt);
    return response;
  } catch {
    return new NextResponse("ReelTone Auth is temporarily unavailable.", { status: 502 });
  }
}
