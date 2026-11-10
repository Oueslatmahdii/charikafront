/**
 * GET /api/notifications — my latest notifications (for the bell).
 *
 * A route handler (not a layout render) so the bell can refresh itself every
 * minute without re-rendering the page; the token stays on the server.
 */

import { NextResponse, type NextRequest } from "next/server";

import { apiBaseUrl } from "@/lib/api";
import { routeAuth } from "@/lib/route-auth";

export async function GET(request: NextRequest) {
  const auth = await routeAuth(request);
  if (!auth.token)
    return auth.finish(
      NextResponse.json(
        { error: { code: "not_authenticated" } },
        { status: 401 },
      ),
    );
  try {
    const backend = await fetch(
      `${apiBaseUrl()}/users/me/notifications?limit=10`,
      {
        headers: { Authorization: `Bearer ${auth.token}` },
        cache: "no-store",
      },
    );
    return auth.finish(
      new NextResponse(await backend.text(), {
        status: backend.status,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        },
      }),
    );
  } catch {
    return auth.finish(
      NextResponse.json(
        { error: { code: "backend_unavailable" } },
        { status: 503 },
      ),
    );
  }
}
