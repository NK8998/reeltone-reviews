import "server-only";
import * as oidc from "openid-client";
import { authConfig } from "./config";

export const callbackPath = "/api/reeltone/auth/callback";
const endpointKeys = ["authorization_endpoint", "token_endpoint", "userinfo_endpoint", "jwks_uri"] as const;
let provider: Promise<oidc.Configuration> | undefined;

async function discover(config: NonNullable<ReturnType<typeof authConfig>>) {
  const response = await fetch(new URL("/.well-known/openid-configuration", config.internalIssuer), {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("ReelTone Auth discovery failed");
  const metadata = { ...await response.json() as oidc.ServerMetadata };
  if (metadata.issuer !== config.issuer.origin) throw new Error("Unexpected ReelTone Auth issuer");
  for (const key of endpointKeys) {
    const endpoint = new URL(metadata[key] ?? "");
    if (![config.issuer.origin, config.internalIssuer.origin].includes(endpoint.origin) || endpoint.username || endpoint.password || endpoint.hash) {
      throw new Error("Unexpected ReelTone Auth endpoint");
    }
    const base = key === "authorization_endpoint" ? config.issuer : config.internalIssuer;
    metadata[key] = base.origin + endpoint.pathname + endpoint.search;
  }
  const result = new oidc.Configuration(metadata, config.clientId, config.clientSecret, oidc.ClientSecretBasic(config.clientSecret));
  if (config.issuer.protocol === "http:" && ["localhost", "127.0.0.1"].includes(config.issuer.hostname)) {
    oidc.allowInsecureRequests(result);
  }
  oidc.enableNonRepudiationChecks(result);
  return result;
}

export function signInProvider(config: NonNullable<ReturnType<typeof authConfig>>) {
  return provider ??= discover(config).catch((error) => {
    provider = undefined;
    throw error;
  });
}

export function safeNext(value: string | null) {
  return value && value.length <= 600 && value.startsWith("/") && !value.startsWith("//") && !/[\\\u0000-\u001f\u007f]/.test(value)
    ? value : "/me";
}
