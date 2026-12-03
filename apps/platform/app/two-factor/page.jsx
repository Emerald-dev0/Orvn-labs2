import { redirect } from 'next/navigation';
import { getActiveWorkspace, getViewer } from '../../lib/access';
import { hasPassword, isTwoFactorEnabled, mustUseTwoFactor } from '../../lib/account-security';
import AuthShell from '../../src/app/AuthShell';
import TwoFactorSetup from '../../src/app/TwoFactorSetup';

export const metadata = {
  title: 'Two-factor authentication',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/**
 * Second-factor enrolment (founder decision 2026-12-01). Required for privileged accounts
 * (operators and workspace owners); optional for everyone else. Outside the (app) layout, so the
 * gate that sends people here cannot loop.
 */
export default async function TwoFactorPage({ searchParams }) {
  const viewer = await getViewer();
  if (!viewer) redirect('/sign-in?next=/two-factor');

  const params = await searchParams;
  const next = typeof params?.next === 'string' && params.next.startsWith('/') ? params.next : '/dashboard';

  const workspace = await getActiveWorkspace(viewer);
  const required = mustUseTwoFactor({ email: viewer.email, role: workspace?.role ?? null });
  const enabled = await isTwoFactorEnabled(viewer.userId);
  const secured = await hasPassword(viewer.userId);

  // Privileged and already enrolled: nothing to do.
  if (required && enabled) redirect(next);

  return (
    <AuthShell
      eyebrow="Account security"
      title={required ? 'Set up two-factor authentication.' : 'Two-factor authentication'}
      lead={
        required
          ? 'Your account handles sensitive records, so a second factor is required.'
          : 'Add an authenticator app for an extra layer of protection.'
      }
    >
      <TwoFactorSetup enabled={enabled} required={required} hasPassword={secured} next={next} />
    </AuthShell>
  );
}