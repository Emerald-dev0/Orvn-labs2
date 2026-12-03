import AuthShell from '../../src/app/AuthShell';
import ForgotPassword from '../../src/views/ForgotPassword';

export const metadata = {
  title: 'Reset your password',
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Forgot your password?"
      lead="Enter your email and we will send a single-use link to choose a new one."
    >
      <ForgotPassword />
    </AuthShell>
  );
}