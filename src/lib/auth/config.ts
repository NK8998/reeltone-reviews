import "server-only";

function origin(value: string) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && url.href === `${url.origin}/` ? url : null;
  } catch {
    return null;
  }
}

export const reviewsOrigin = () => origin(process.env.REVIEWS_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3101");
export const authIssuer = () => origin(process.env.REVIEWS_AUTH_ISSUER || "http://localhost:3000");

export function authConfig() {
  const site = reviewsOrigin();
  const issuer = authIssuer();
  const internalIssuer = origin(process.env.REVIEWS_AUTH_INTERNAL_URL || issuer?.href || "");
  const clientId = process.env.REVIEWS_OIDC_CLIENT_ID;
  const clientSecret = process.env.REVIEWS_OIDC_CLIENT_SECRET;
  const sessionSecret = process.env.REVIEWS_SESSION_SECRET;
  if (!site || !issuer || !internalIssuer || !clientId || !clientSecret || !sessionSecret || Buffer.byteLength(sessionSecret) < 32) {
    return null;
  }
  return { site, issuer, internalIssuer, clientId, clientSecret, sessionSecret };
}
