import * as React from 'react';
import { Action, Brand, FallbackUrl, Heading, Para, SmallPrint } from './components/Brand';

const WHEN = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'America/New_York',
  timeZoneName: 'short',
});

export function ResetPassword({ url, expiresAt }: { url: string; expiresAt: Date }) {
  const minutes = Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / 60_000));
  return (
    <Brand
      preview="Reset your ORREI password. This link works once."
      footnote="You are receiving this because a password reset was requested for this address. If you did not ask for it, ignore this email and nothing changes."
    >
      <Heading>Reset your password</Heading>

      <Para>Use the link below to choose a new password for your ORREI workspace.</Para>

      <Action
        href={url}
        note={`Works once, expires in about ${minutes} minute${minutes === 1 ? '' : 's'} (at ${WHEN.format(expiresAt)}).`}
      >
        Choose a new password
      </Action>

      <FallbackUrl url={url} />

      <SmallPrint>
        We will never ask you for this link, or for a code, over email or phone.
      </SmallPrint>
    </Brand>
  );
}

export default ResetPassword;