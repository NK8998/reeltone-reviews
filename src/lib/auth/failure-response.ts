import "server-only";
import { NextResponse } from "next/server";

export function authFailure(
  status: 400 | 502 | 503,
  headers: HeadersInit,
  action: "sign-in" | "sign-up" | "reset" = "sign-in",
  next?: string,
) {
  const unavailable = status !== 400;
  const title = unavailable ? "ReelTone Auth is unavailable" : "Sign-in could not finish";
  const description = unavailable ? "Try again in a moment or return to Reviews."
    : "Start again from Reviews to sign in to your ReelTone account.";
  const query = next ? `?${new URLSearchParams({ next })}` : "";
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Content-Type", "text/html; charset=utf-8");
  responseHeaders.set("Referrer-Policy", "no-referrer");

  return new NextResponse(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${title} · ReelTone Reviews</title>
  <link rel="icon" href="/images/favicon.ico">
  <link rel="stylesheet" href="/auth-status.css">
</head>
<body>
  <main>
    <a class="brand" href="/" aria-label="ReelTone Reviews home">
      <img src="/images/reel_favicon.png" width="36" height="36" alt="">
      <img src="/images/reel_logo_white.png" width="116" height="18" alt="">
      <span>Reviews</span>
    </a>
    <section aria-labelledby="title">
      <h1 id="title">${title}</h1>
      <p>${description}</p>
      <div class="actions">
        <a class="primary" href="/auth/${action}${query}">Try again</a>
        <a class="secondary" href="/">Back to Reviews</a>
      </div>
    </section>
  </main>
</body>
</html>`, { status, headers: responseHeaders });
}
