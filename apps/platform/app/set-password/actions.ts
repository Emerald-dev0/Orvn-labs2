'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';
import { auth } from '../../lib/auth';
import { requireUser } from '../../lib/access';
import type { ActionState } from '../../lib/actions/types';

const schema = z.object({
  newPassword: z.string().min(10).max(128),
});

/**
 * First-password creation for a magic-link account.
 *
 * Better Auth's `setPassword` endpoint is server-only (no public `/api/auth/set-password`
 * route), so the browser cannot call it directly — that is the 404. The session is read from
 * the request here, and `auth.api.setPassword` links a `credential` account to the signed-in
 * user. The magic link stays as the recovery path (D01).
 */
export async function setPasswordAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const viewer = await requireUser();

  const parsed = schema.safeParse({ newPassword: String(formData.get('newPassword') ?? '') });
  if (!parsed.success) {
    return { status: 'error', message: 'Use at least 10 characters.' };
  }

  try {
    await auth.api.setPassword({
      body: { newPassword: parsed.data.newPassword },
      headers: await headers(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    // Better Auth signals "already set" with this code; treat it as success so a retry is safe.
    if (/PASSWORD_ALREADY_SET|already set/i.test(message)) {
      revalidatePath('/set-password');
      return { status: 'ok', message: 'Password saved.' };
    }
    console.error('[set-password] failed', { userId: viewer.userId, message });
    return { status: 'error', message: 'We could not set that password. Try again.' };
  }

  revalidatePath('/set-password');
  return { status: 'ok', message: 'Password saved.' };
}