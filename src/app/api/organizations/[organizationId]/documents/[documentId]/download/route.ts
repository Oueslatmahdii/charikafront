/**
 * GET /api/organizations/<id>/documents/<docId>/download
 *
 * Streams the file from FastAPI to the browser (Backend for Frontend: the
 * browser never sees the token). FastAPI decides access and sets the
 * download headers; we forward them.
 */

import { NextResponse, type NextRequest } from "next/server";

import { apiBaseUrl } from "@/lib/api";
import { SESSION_EXPIRED_PATH } from "@/lib/dal";
import { routeAuth } from "@/lib/route-auth";

const FORWARDED_HEADERS = [
  "content-type",
  "content-disposition",
  "content-length",
  "x-content-type-options",
  "cache-control",
];

export async function GET(
  request: NextRequest,
  {
    params,
  }: RouteContext<"/api/organizations/[organizationId]/documents/[documentId]/download">,
) {
  const { organizationId, documentId } = await params;
  const documentsPage = new URL(
    `/organizations/${encodeURIComponent(organizationId)}/documents`,
    request.url,
  );

  const auth = await routeAuth(request);
  if (!auth.token)
    return auth.finish(
      NextResponse.redirect(new URL(SESSION_EXPIRED_PATH, request.url)),
    );

  let backend: Response;
  try {
    backend = await fetch(
      `${apiBaseUrl()}/organizations/${encodeURIComponent(organizationId)}/documents/${encodeURIComponent(documentId)}/download`,
      { headers: { Authorization: `Bearer ${auth.token}` }, cache: "no-store" },
    );
  } catch {
    documentsPage.searchParams.set("error", "unavailable");
    return auth.finish(NextResponse.redirect(documentsPage));
  }

  if (backend.status === 401)
    return auth.finish(
      NextResponse.redirect(new URL(SESSION_EXPIRED_PATH, request.url)),
    );
  if (!backend.ok || !backend.body) {
    // Not found / not a member / file missing: back to the list with a notice.
    documentsPage.searchParams.set("error", "download");
    return auth.finish(NextResponse.redirect(documentsPage));
  }

  const headers = new Headers();
  for (const name of FORWARDED_HEADERS) {
    const value = backend.headers.get(name);
    if (value) headers.set(name, value);
  }
  return auth.finish(new NextResponse(backend.body, { status: 200, headers }));
}
