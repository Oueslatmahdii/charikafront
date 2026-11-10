/**
 * POST /api/organizations/<id>/documents — file upload (Backend for Frontend).
 *
 * The browser sends the multipart form here (with upload progress, via
 * XMLHttpRequest); we STREAM it to FastAPI without holding the file in
 * memory, adding the access token from the httpOnly cookie. FastAPI checks
 * everything (membership, permission, type, size, content).
 */

import { NextResponse, type NextRequest } from "next/server";

import { apiBaseUrl } from "@/lib/api";
import { isSameOrigin, routeAuth } from "@/lib/route-auth";

function error(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function POST(
  request: NextRequest,
  { params }: RouteContext<"/api/organizations/[organizationId]/documents">,
) {
  if (!isSameOrigin(request))
    return error(403, "forbidden", "Cross-site request refused.");

  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("multipart/form-data"))
    return error(415, "unsupported_media_type", "Expected a file upload.");

  const auth = await routeAuth(request);
  if (!auth.token)
    return auth.finish(
      error(401, "not_authenticated", "Your session has ended."),
    );

  const { organizationId } = await params;
  let backend: Response;
  try {
    backend = await fetch(
      `${apiBaseUrl()}/organizations/${encodeURIComponent(organizationId)}/documents`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${auth.token}`,
          "Content-Type": contentType, // keeps the multipart boundary
          Accept: "application/json",
        },
        body: request.body, // streamed, never buffered here
        // Required by Node's fetch to send a streaming body.
        duplex: "half",
        cache: "no-store",
      } as RequestInit & { duplex: "half" },
    );
  } catch {
    return auth.finish(
      error(503, "backend_unavailable", "Backend unreachable."),
    );
  }

  // Pass FastAPI's answer (document JSON or standard error) through as-is.
  return auth.finish(
    new NextResponse(await backend.text(), {
      status: backend.status,
      headers: {
        "Content-Type":
          backend.headers.get("content-type") ?? "application/json",
      },
    }),
  );
}
