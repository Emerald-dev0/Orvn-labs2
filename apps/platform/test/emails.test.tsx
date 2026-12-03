import * as React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@react-email/render';
import { invitationEmail } from '../lib/emails/invitation';
import { signInLinkEmail } from '../lib/emails/sign-in-link';
import { inquiryNotificationEmail } from '../lib/emails/inquiry-notification';
import { betaApplicationEmail } from '../lib/emails/beta-application';
import { contactMessageEmail } from '../lib/emails/contact-message';
import { earlyAccessReceivedEmail } from '../lib/emails/early-access-received';
import { welcomeEmail } from '../lib/emails/welcome';
import { Invitation } from '../emails/Invitation';
import { InquiryNotification } from '../emails/InquiryNotification';

const expires = new Date('2026-11-11T18:30:00Z');

/**
 * The emails are React now, so the checks that matter changed.
 *
 * The old string templates escaped by hand and a missed escape was one careless edit away. React
 * escapes, so what is left to prove is that (a) everything a person can type stays text, (b) the
 * plain-text half still carries the URL, and (c) every message keeps its own idempotency key.
 */

const hasTag = (html: string) => /<(script|iframe|object|embed|form)\b/i.test(html);

describe('invitation', () => {
  it('names the workspace and carries the link in both halves', async () => {
    const message = await invitationEmail({
      to: 'ada@example.com',
      workspaceName: 'Northaven Property Group',
      acceptUrl: 'https://orvnlabs.com/invite/abc',
      expiresAt: expires,
      invitationId: 'inv_1',
    });

    expect(message.subject).toBe('Your ORREI invitation to Northaven Property Group');
    expect(message.businessKey).toBe('invite:inv_1');
    expect(message.text).toContain('https://orvnlabs.com/invite/abc');
    expect(message.html).toContain('https://orvnlabs.com/invite/abc');
    expect(message.html).toContain('Northaven Property Group');
  });

  it('keeps a workspace name that looks like markup as text', async () => {
    const message = await invitationEmail({
      to: 'ada@example.com',
      workspaceName: '<script>alert(1)</script> Estates',
      acceptUrl: 'https://orvnlabs.com/invite/abc',
      expiresAt: expires,
      invitationId: 'inv_2',
    });

    expect(message.html).not.toContain('<script>alert(1)</script>');
    expect(message.html).toContain('&lt;script&gt;');
    expect(hasTag(message.html ?? '')).toBe(false);
  });

  it('works without a workspace name', async () => {
    const message = await invitationEmail({
      to: 'ada@example.com',
      acceptUrl: 'https://orvnlabs.com/invite/abc',
      expiresAt: expires,
      invitationId: 'inv_3',
    });
    expect(message.subject).toBe('Your ORREI invitation');
    expect(message.text).toContain('ORREI');
  });
});

describe('sign-in mail', () => {
  it('signs in with a single-use link and states the expiry', async () => {
    const message = await signInLinkEmail({ to: 'ada@example.com', url: 'https://orvnlabs.com/sign-in/t', expiresAt: expires });
    expect(message.subject).toBe('Sign in to ORREI');
    expect(message.text).toContain('https://orvnlabs.com/sign-in/t');
    expect(message.text).toContain('works once');
    expect(message.html).not.toContain('<script');
  });
});

describe('inquiry notification', () => {
  const base = {
    to: 'owner@example.com',
    inquirerName: 'Tunde',
    inquirerEmail: 'tunde@example.com',
    propertyTitle: 'Harbour house',
    workspaceName: 'Northaven Property Group',
    inboxUrl: 'https://orvnlabs.com/inquiries/1',
    inquiryId: 'inq_1',
  };

  it('replies to the buyer, and keys to the inquiry', async () => {
    const message = await inquiryNotificationEmail({ ...base, message: 'Is it still available?' });
    expect(message.replyTo).toBe('tunde@example.com');
    expect(message.businessKey).toBe('inquiry:inq_1');
    expect(message.subject).toBe('New inquiry: Harbour house');
  });

  it('keeps a buyer message that contains markup as text', async () => {
    const message = await inquiryNotificationEmail({
      ...base,
      message: 'Hi <img src=x onerror=alert(1)> and <b>bold</b>',
    });
    expect(message.html).not.toContain('<img src=x');
    expect(message.html).toContain('&lt;img');
    expect(message.text).toContain('onerror=alert(1)');
  });

  it('does not claim the inquiry has been read', async () => {
    const message = await inquiryNotificationEmail({ ...base, message: 'Hello' });
    expect((message.text + message.html).toLowerCase()).not.toContain('has read');
  });
});

describe('early-access notification', () => {
  it('links to the record in the queue, not just to an inbox', async () => {
    const message = await betaApplicationEmail({
      id: 'app_1',
      name: 'Ada Okonkwo',
      email: 'ada@northaven.example',
      company: 'Northaven',
      receivedAt: expires,
      adminUrl: 'https://orvnlabs.com/admin/early-access#app_1',
    });

    expect(message.html).toContain('https://orvnlabs.com/admin/early-access#app_1');
    expect(message.text).toContain('Open in the queue');
    expect(message.replyTo).toBe('ada@northaven.example');
  });

  it('still renders without a queue link, for a deployment with no base URL', async () => {
    const message = await betaApplicationEmail({
      id: 'app_2',
      name: 'Ada Okonkwo',
      email: 'ada@northaven.example',
      receivedAt: expires,
    });
    expect(message.html).not.toContain('/admin/early-access');
    expect(message.text).toContain('ada@northaven.example');
  });
});

describe('shared shell', () => {
  it('renders the wordmark, the company and the address in every message', async () => {
    const message = await signInLinkEmail({ to: 'a@b.co', url: 'https://x/1', expiresAt: expires });
    expect(message.html).toContain('ORREI');
    expect(message.html).toContain('by ORVN Labs');
    expect(message.html).toContain('hello@orvnlabs.com');
  });

  it('never mentions the retired product name', async () => {
    const messages = await Promise.all([
      invitationEmail({ to: 'a@b.co', acceptUrl: 'https://x/1', expiresAt: expires, invitationId: 'i' }),
      signInLinkEmail({ to: 'a@b.co', url: 'https://x/1', expiresAt: expires }),
    ]);
    for (const message of messages) {
      expect(message.html?.toLowerCase()).not.toContain('larei');
      expect(message.text.toLowerCase()).not.toContain('larei');
    }
  });

  it('is a complete document, not a fragment', async () => {
    const html = await render(
      <Invitation workspaceName="Northaven" acceptUrl="https://x/1" expiresAt={expires} />,
    );
    expect(html.startsWith('<!DOCTYPE')).toBe(true);
    expect(html).toContain('viewport');
  });
});


describe('contact message', () => {
  const base = {
    to: 'hello@orvnlabs.com',
    id: 'msg_1',
    name: 'Ada Okonkwo',
    email: 'ada@example.com',
    message: 'We list 20 units a month and the deck is rebuilt by hand each time.',
    receivedAt: new Date('2026-11-08T09:15:00Z'),
  };

  it('replies to the sender and carries their words in both halves', async () => {
    const message = await contactMessageEmail({ ...base, topic: 'Teams and agencies' });

    expect(message.to).toBe('hello@orvnlabs.com');
    expect(message.replyTo).toBe('ada@example.com');
    expect(message.businessKey).toBe('contact:msg_1');
    expect(message.text).toContain(base.message);
    expect(message.html).toContain(base.message);
    expect(message.html).toContain('ada@example.com');
  });

  it('keeps a hostile message as text', async () => {
    const message = await contactMessageEmail({
      ...base,
      name: '<script>alert(1)</script>',
      message: '<img src=x onerror=alert(1)> and a real sentence to pass the minimum.',
    });

    // The words survive as escaped text; what must not survive is anything a browser executes.
    expect(hasTag(message.html)).toBe(false);
    expect(/<img[^>]*onerror/i.test(message.html)).toBe(false);
    expect(message.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('says nothing about a topic that was not chosen', async () => {
    const message = await contactMessageEmail({ ...base, topic: null });
    expect(message.subject).toBe('Contact: Ada Okonkwo');
  });
});


describe('welcome', () => {
  const base = { to: 'ada@example.com', name: 'Ada Okonkwo' };

  it('substitutes the first name in both halves and carries the subject', async () => {
    const message = await welcomeEmail(base);

    expect(message.subject).toBe("You're in. Welcome to ORREI.");
    expect(message.replyTo).toBe('hello@orvnlabs.com');
    expect(message.text).toContain('Hi Ada,');
    expect(message.html).toContain('Ada');
    expect(message.text).not.toContain('{{first_name}}');
    expect(message.html).not.toContain('{{first_name}}');
  });

  it('keeps the product name and the reply invitation, with no executable markup', async () => {
    const message = await welcomeEmail(base);

    expect(message.text).toContain('Welcome to ORREI.');
    expect(message.text).toContain('just reply to this email');
    expect(message.html).toContain('ORREI');
    expect(hasTag(message.html ?? '')).toBe(false);
  });
});

describe('early-access confirmation', () => {
  const base = {
    to: 'ada@example.com',
    name: 'Ada Okonkwo',
    company: 'Northaven',
    role: 'Agent or broker',
    markets: 'Lagos mainland',
    volume: '3–10',
    frustration: 'Rebuilding the deck for every viewing.',
    receivedAt: new Date('2026-11-08T09:15:00Z'),
    productUrl: 'https://orvnlabs.com/product',
  };

  it('goes to the applicant, not the inbox, and replies to a person', async () => {
    const message = await earlyAccessReceivedEmail(base);

    expect(message.to).toBe('ada@example.com');
    expect(message.replyTo).toBe('hello@orvnlabs.com');
    expect(message.subject).toBe('We have your ORREI early-access request');
  });

  it('says we will write back, without inventing a date', async () => {
    const message = await earlyAccessReceivedEmail(base);

    expect(message.text).toContain('we will write back');
    expect(message.text).not.toMatch(/within \d+ (hours?|days?|weeks?)/i);
    expect(message.text).not.toMatch(/guarantee|promise you/i);
    expect(message.text).not.toContain('PDF');
  });

  it('carries the mark and the answers they gave, in both halves', async () => {
    const message = await earlyAccessReceivedEmail(base);

    expect(message.html).toContain('https://orvnlabs.com/email/mark.png');
    expect(message.html).toContain('Northaven');
    expect(message.text).toContain('Agent or broker');
    expect(message.html).toContain('https://orvnlabs.com/product');
  });

  it('keys one confirmation per request per day, so a double click sends one', async () => {
    const first = await earlyAccessReceivedEmail(base);
    const second = await earlyAccessReceivedEmail({ ...base, name: 'Ada O.' });
    expect(first.businessKey).toBe(second.businessKey);
  });
});
