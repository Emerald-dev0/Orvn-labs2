import * as React from 'react';
import type { EmailMessage } from '../email';
import { renderEmail } from '../../emails/render';
import { Welcome } from '../../emails/Welcome';

/**
 * The welcome email a new member receives once they are in.
 *
 * The template carries the `{{first_name}}` token; the real first name is substituted here, in
 * both halves, so the HTML and the plain text stay in step. `replyTo` is the shared inbox, so the
 * invitation to "just reply to this email" reaches a person.
 */
export async function welcomeEmail(opts: { to: string; name: string }): Promise<EmailMessage> {
  const firstName = opts.name.trim().split(' ')[0] || 'there';

  const html = (await renderEmail(<Welcome />)).split('{{first_name}}').join(firstName);

  return {
    to: opts.to,
    subject: "You're in. Welcome to ORREI.",
    businessKey: `welcome:${opts.to.toLowerCase()}`,
    replyTo: 'hello@orvnlabs.com',
    text: [
      `Hi ${firstName},`,
      '',
      'Welcome to ORREI.',
      '',
      'We started building ORREI around a simple observation: real estate is full of opportunities, but the people who could make those opportunities happen are often disconnected.',
      '',
      'A wholesaler in Jacksonville might have a deal that an investor in another market would love. An acquisitions professional might be looking for the right disposition partner. Someone building their business might simply need to meet the right people.',
      '',
      'Yet so much of this still happens through scattered messages, forwarded PDFs, spreadsheets and networks that never really extend beyond who you already know.',
      '',
      "We're building ORREI to bring more of that together.",
      '',
      'A place where you can establish your professional presence, discover other operators, create and share property opportunities, and start building relationships that lead somewhere.',
      '',
      "We're early, and we're still improving the product. Your experience matters to us.",
      '',
      "If you have a question, run into something that doesn't work, or have an idea that could make ORREI better, just reply to this email.",
      '',
      "Thanks for being part of what we're building.",
      '',
      'Welcome to ORREI.',
      '',
      'Daniel',
      'ORVN Labs',
      '',
      'ORVN Labs · hello@orvnlabs.com',
    ].join('\n'),
    html,
  };
}