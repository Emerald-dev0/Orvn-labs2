import * as React from 'react';
import type { EmailMessage } from '../email';
import { renderEmail } from '../../emails/render';
import { ResetPassword } from '../../emails/ResetPassword';
import { formatWhen } from './when';

/** Password reset. The token lives inside the URL and is never repeated elsewhere. */
export async function resetPasswordEmail(opts: {
  to: string;
  url: string;
  expiresAt: Date;
}): Promise<EmailMessage> {
  const minutes = Math.max(1, Math.round((opts.expiresAt.getTime() - Date.now()) / 60_000));
  return {
    to: opts.to,
    subject: 'Reset your ORREI password',
    businessKey: `reset:${opts.to}:${Math.floor(opts.expiresAt.getTime() / 60_000)}`,
    text: [
      'Use the link below to choose a new password for ORREI.',
      '',
      opts.url,
      '',
      `It works once and expires in about ${minutes} minute${minutes === 1 ? '' : 's'} (${formatWhen(opts.expiresAt)}).`,
      'If you did not ask to reset your password, ignore this email; nothing changes.',
      '',
      'ORVN Labs · hello@orvnlabs.com',
    ].join('\n'),
    html: await renderEmail(<ResetPassword url={opts.url} expiresAt={opts.expiresAt} />),
  };
}