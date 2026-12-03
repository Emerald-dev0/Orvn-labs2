import { and, eq } from 'drizzle-orm';
import { adminDb } from './db/admin';
import { account, twoFactor, user as authUser } from '../db/auth-schema';
import { isAdminEmail } from './admin';
import type { Role, Viewer } from './access';

/**
 * Account-security state that the app gates on.
 *
 * Two questions decide whether a signed-in person may use the product yet:
 *   - hasPassword: has this account set a credential? A magic-link account that has not is sent
 *     to /set-password. This is the "every early-access member must create a password" rule.
 *   - twoFactor required: privileged accounts (operators and workspace owners) must have a second
 *     factor. Everyone else may enrol one but is not forced to.
 *
 * Reads go over the admin connection: `account`, `user` and `two_factor` are Better Auth tables,
 * not tenant tables, and hold no workspace data.
 */

export async function hasPassword(userId: string): Promise<boolean> {
  const rows = await adminDb
    .select({ id: account.id })
    .from(account)
    .where(and(eq(account.userId, userId), eq(account.providerId, 'credential')))
    .limit(1);
  return rows.length > 0;
}

export async function isTwoFactorEnabled(userId: string): Promise<boolean> {
  const [row] = await adminDb
    .select({ enabled: authUser.twoFactorEnabled })
    .from(authUser)
    .where(eq(authUser.id, userId))
    .limit(1);
  if (row?.enabled) return true;
  // Fall back to a verified enrolment row, in case the flag and the table ever disagree.
  const [enrolment] = await adminDb
    .select({ id: twoFactor.id })
    .from(twoFactor)
    .where(and(eq(twoFactor.userId, userId), eq(twoFactor.verified, true)))
    .limit(1);
  return Boolean(enrolment);
}

/** Pure rule: who must have a second factor. Operators (ADMIN_EMAILS) and workspace owners. */
export function mustUseTwoFactor(opts: { email: string; role: Role | null }): boolean {
  return isAdminEmail(opts.email) || opts.role === 'owner';
}

export type AccountSecurityGate = {
  ok: boolean;
  reason: 'password' | 'two-factor' | null;
  /** Path to send the person to, or null when nothing is missing. */
  next: string | null;
};

/**
 * The gate the product screens run after the session and workspace are known. `next` is the path
 * to return to once the missing step is done, so a deep link survives the detour.
 */
export async function accountSecurityGate(
  viewer: Viewer,
  role: Role | null,
  next = '/dashboard',
): Promise<AccountSecurityGate> {
  if (!(await hasPassword(viewer.userId))) {
    return { ok: false, reason: 'password', next: `/set-password?next=${encodeURIComponent(next)}` };
  }
  if (mustUseTwoFactor({ email: viewer.email, role }) && !(await isTwoFactorEnabled(viewer.userId))) {
    return { ok: false, reason: 'two-factor', next: `/two-factor?next=${encodeURIComponent(next)}` };
  }
  return { ok: true, reason: null, next: null };
}