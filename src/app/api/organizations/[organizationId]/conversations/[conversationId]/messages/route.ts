/**
 * POST /api/organizations/<id>/conversations/<cid>/messages
 *
 * Forwards the question to FastAPI and STREAMS its Server-Sent Events back to
 * the browser as they arrive (Backend for Frontend: the token stays on the
 * server). If the browser aborts (Stop button / closed tab), the upstream
 * request is aborted too, and the backend saves the partial answer as
 * "interrupted".
 */

import { NextResponse, type NextRequest } from "next/server";

import { apiBaseUrl } from "@/lib/api";
import { isSameOrigin, routeAuth } from "@/lib/route-auth";

function error(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(
  request: NextRequest,
  {
    params,
  }: RouteContext<"/api/organizations/[organizationId]/conversations/[conversationId]/messages">,
) {
  if (!isSameOrigin(request))
    return error(403, "forbidden", "Cross-site request refused.");

  const auth = await routeAuth(request);
  if (!auth.token)
    return auth.finish(
      error(401, "not_authenticated", "Your session has ended."),
    );

  let content: unknown;
  try {
    content = ((await request.json()) as { content?: unknown }).content;
  } catch {
    return auth.finish(error(422, "validation_error", "Invalid request."));
  }
  if (typeof content !== "string" || !content.trim() || content.length > 2000)
    return auth.finish(
      error(422, "validation_error", "Ask a question of 1–2000 characters."),
    );

  const { organizationId, conversationId } = await params;
  let backend: Response;
  try {
    backend = await fetch(
      `${apiBaseUrl()}/organizations/${encodeURIComponent(organizationId)}/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.token}`,
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ content }),
        cache: "no-store",
        signal: request.signal, // browser aborts → backend request aborts
      },
    );
  } catch {
    return auth.finish(
      error(503, "backend_unavailable", "Backend unreachable."),
    );
  }

  if (!backend.ok || !backend.body)
    return auth.finish(
      new NextResponse(await backend.text(), {
        status: backend.status,
        headers: { "Content-Type": "application/json" },
      }),
    );

  return auth.finish(
    new NextResponse(backend.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    }),
  );
}
