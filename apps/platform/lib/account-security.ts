import { and, eq } from 'drizzle-orm';
import { adminDb } from './db/admin';
import { account } from '../db/auth-schema';
import type { Viewer } from './access';

/**
 * Account-security state that the app gates on.
 *
 * One question decides whether a signed-in person may use the product yet:
 *   - hasPassword: has this account set a credential? A magic-link account that has not is sent
 *     to /set-password. This is the "every early-access member must create a password" rule.
 *
 * Two-factor is withdrawn for now (founder instruction, 2026-12-04). The plugin, the enrolment and
 * challenge screens and the gate that required it are gone. The `two_factor` table and
 * `user.two_factor_enabled` stay in the database so it can come back without a destructive
 * migration; nothing reads them.
 *
 * Reads go over the admin connection: `account` is a Better Auth table, not a tenant table, and
 * holds no workspace data.
 */

export async function hasPassword(userId: string): Promise<boolean> {
  const rows = await adminDb
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, 'credential')))
    .limit(1);
  return rows.length > 0;
}

export type AccountSecurityGate = {
  ok: boolean;
  reason: 'password' | null;
  /** Path to send the person to, or null when nothing is missing. */
  next: string | null;
};

/**
 * The gate the product screens run after the session and workspace are known. `next` is the path
 * to return to once the missing step is done, so a deep link survives the detour.
 */
export async function accountSecurityGate(
  viewer: Viewer,
  next = '/dashboard',
): Promise<AccountSecurityGate> {
  if (!(await hasPassword(viewer.userId))) {
    return { ok: false, reason: 'password', next: `/set-password?next=${encodeURIComponent(next)}` };
  }
  return { ok: true, reason: null, next: null };
}
