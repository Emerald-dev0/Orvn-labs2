import { toNextJsHandler } from 'better-auth/next-js';
import { NextResponse } from 'next/server';
import { assertAuthConfigured, auth } from '@/lib/auth';
import { MAGIC_LINK_VERIFY_PATH, refusalRedirect } from '@/lib/magic-link-refusal';
import { adminDb } from '@/lib/db/admin';
import { verification } from '@/db/auth-schema';
import { and, eq, gt } from 'drizzle-orm';

const handler = toNextJsHandler(auth);

// Links come from BETTER_AUTH_URL in production; the request origin is only a fallback for local runs.
function originFor(request: Request): string {
  return process.env.BETTER_AUTH_URL?.trim() || new URL(request.url).origin;
}

/**
 * Better Auth 1.7.17 stores `expiresAt` on verification rows but does not compare it on
 * the magic-link verify step, so an expired token still signs the person in. We check expiry
 * here, before handing the request to the handler, and redirect an expired or missing token
 * to the same refusal page a bad token gets. The token is never logged.
 */
async function magicLinkExpired(token: string): Promise<boolean> {
  const rows = await adminDb
    .select({ id: verification.id })
    .from(verification)
    .where(
      and(
        eq(verification.identifier, `magic-link:${token}`),
        gt(verification.expiresAt, new Date()),
      ),
    )
    .limit(1);
  return rows.length === 0;
}

export async function GET(request: Request) {
  assertAuthConfigured();
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === MAGIC_LINK_VERIFY_PATH) {
    const token = url.searchParams.get('token');
    if (!token || (await magicLinkExpired(token))) {
      console.warn('[auth] magic-link verify refused', { reason: 'expired_or_missing' });
      return NextResponse.redirect(refusalRedirect(path, 403, originFor(request))!);
    }
  }

  let response: Response;
  try {
    response = await handler.GET(request);
  } catch (error) {
    // A thrown refusal on the verify step gets the same friendly redirect as a returned one.
    if (path === MAGIC_LINK_VERIFY_PATH) {
      // Never log the error object here. The verify step handles the one-time token in the query
      // string, so the error's message (and the request URL) can carry it. Log the failure with
      // only its type and the token-free pathname; the token must not reach logs or analytics.
      console.error('[auth] magic-link verify failed', {
        name: error instanceof Error ? error.name : 'Error',
        path,
      });
      return NextResponse.redirect(refusalRedirect(path, 403, originFor(request))!);
    }
    throw error;
  }
  const target = refusalRedirect(path, response.status, originFor(request));
  return target ? NextResponse.redirect(target) : response;
}

export async function POST(request: Request) {
  assertAuthConfigured();
  const path = new URL(request.url).pathname;
  const response = await handler.POST(request);

  // Better Auth answers a refusal with a JSON error body and a 4xx status; it does not throw, so a
  // try/catch around the handler never sees one. Read the code from the response instead — the
  // body itself is not logged, because a refusal can carry a password or a one-time token.
  if (response.status >= 400 && response.status < 500) {
    const body = await response.clone().json().catch(() => null);
    console.warn('[auth] request refused', {
      path,
      status: response.status,
      code: body?.code ?? null,
    });
  }

  return response;
}
