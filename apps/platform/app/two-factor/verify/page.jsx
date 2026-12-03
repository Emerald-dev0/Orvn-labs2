import AuthShell from '../../../src/app/AuthShell';
import TwoFactorVerify from '../../../src/app/TwoFactorVerify';

export const metadata = {
  title: 'Two-factor code',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

/** The second-factor challenge shown after a password sign-in that requires one. */
export default async function TwoFactorVerifyPage({ searchParams }) {
  const params = await searchParams;
  const next = typeof params?.next === 'string' && params.next.startsWith('/') ? params.next : '/dashboard';

  return (
    <AuthShell eyebrow="Account security" title="Two-factor authentication.">
      <TwoFactorVerify next={next} />
    </AuthShell>
  );
}