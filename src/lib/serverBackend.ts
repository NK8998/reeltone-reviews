import { cache } from "react";
import { getSession } from "./auth/session";

export function getBackendUrl() {
  return (process.env.REVIEWS_BACKEND_URL || "http://127.0.0.1:3000/reviews").replace(/\/$/, "");
}

export async function sessionHeaders(): Promise<Record<string, string>> {
  const session = await getSession();
  return session ? { Authorization: `Bearer ${session.accessToken}` } : {};
}

export const currentUser = cache(async () => (await getSession())?.user ?? null);
