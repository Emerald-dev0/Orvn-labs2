import AuthShell from '../../src/app/AuthShell';
import ResetPassword from '../../src/views/ResetPassword';

export const metadata = {
  title: 'Choose a new password',
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === 'string' ? params.token : '';

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Choose a new password."
      lead="This link works once and expires in an hour."
    >
      <ResetPassword token={token} />
    </AuthShell>
  );
}