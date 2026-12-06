import "server-only";
import * as oidc from "openid-client";

const oauthErrors = new Set([
  "access_denied", "invalid_client", "invalid_grant", "invalid_request", "invalid_scope",
  "login_required", "interaction_required", "unauthorized_client", "server_error", "temporarily_unavailable",
]);
const protocolErrors = new Set([
  "OAUTH_INVALID_RESPONSE", "OAUTH_INVALID_REQUEST", "OAUTH_RESPONSE_IS_NOT_JSON", "OAUTH_RESPONSE_IS_NOT_CONFORM",
  "OAUTH_JWT_TIMESTAMP_CHECK_FAILED", "OAUTH_JWT_CLAIM_COMPARISON_FAILED", "OAUTH_KEY_SELECTION_FAILED",
]);

export function backendRequestId(response: Response) {
  const value = response.headers.get("x-request-id");
  return value && /^[a-f0-9-]{36}$/.test(value) ? value : undefined;
}

export function authError(error: unknown) {
  if (error instanceof oidc.WWWAuthenticateChallengeError) {
    const code = error.cause.find(({ parameters }) => parameters.error && oauthErrors.has(parameters.error))?.parameters.error;
    return { reason: code ?? "authentication_challenge", status: error.status, backendRequestId: backendRequestId(error.response) };
  }
  if (error instanceof oidc.ResponseBodyError || error instanceof oidc.AuthorizationResponseError) {
    return {
      reason: oauthErrors.has(error.error) ? error.error : "oauth_error",
      backendRequestId: error instanceof oidc.ResponseBodyError ? backendRequestId(error.response) : undefined,
    };
  }
  if (error instanceof oidc.ClientError && error.code && protocolErrors.has(error.code)) return { reason: error.code };
  if (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name)) return { reason: "timeout" };
  return { reason: "unexpected_error" };
}

export function logAuth(event: string, fields: Record<string, string | number | undefined>, failed = false) {
  console[failed ? "warn" : "info"](JSON.stringify({ event, ...fields }));
}
