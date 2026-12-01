import { NextRequest, NextResponse } from "next/server";
import { reviewsOrigin } from "@/lib/auth/config";
import { attemptCookie, sessionCookie } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== reviewsOrigin()?.origin) return new NextResponse(null, { status: 403 });
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(sessionCookie);
  response.cookies.delete(attemptCookie);
  return response;
}
