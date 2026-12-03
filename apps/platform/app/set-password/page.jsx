import { redirect } from 'next/navigation';
import { getViewer } from '../../lib/access';
import { hasPassword } from '../../lib/account-security';
import AuthShell from '../../src/app/AuthShell';
import SetPasswordForm from '../../src/app/SetPasswordForm';

export const metadata = {
  title: 'Create a password',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/**
 * Mandatory password creation (founder decision 2026-12-01, amends D01). Reached the first time a
 * magic-link account uses the product. /set-password is outside the (app) layout, so the gate that
 * sends people here cannot send them back in a loop.
 */
export default async function SetPasswordPage({ searchParams }) {
  const viewer = await getViewer();
  if (!viewer) redirect('/sign-in?next=/set-password');

  const params = await searchParams;
  const next = typeof params?.next === 'string' && params.next.startsWith('/') ? params.next : '/dashboard';

  // Already secured: nothing to do here.
  if (await hasPassword(viewer.userId)) redirect(next);

  return (
    <AuthShell
      eyebrow="One-time setup"
      title="Create a password for your account."
      lead={`You are signed in as ${viewer.email}. Choose a password to use from now on.`}
    >
      <SetPasswordForm next={next} />
    </AuthShell>
  );
}