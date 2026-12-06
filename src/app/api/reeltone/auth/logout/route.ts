import { NextRequest, NextResponse } from "next/server";
import { reviewsOrigin } from "@/lib/auth/config";
import { attemptCookie, sessionCookie } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  const headers = { "Cache-Control": "private, no-store" };
  if (request.headers.get("origin") !== reviewsOrigin()?.origin) return new NextResponse(null, { status: 403, headers });
  const response = new NextResponse(null, { status: 204, headers });
  response.cookies.delete(sessionCookie);
  response.cookies.delete(attemptCookie);
  return response;
}
