import * as React from 'react';
import { Brand, Heading, Para } from './components/Brand';

/**
 * The welcome email: the first thing a new member receives once they are in.
 *
 * It is the product's introduction, in the founder's voice, and it asks for one thing — a reply.
 * `firstName` defaults to the `{{first_name}}` token so the source reads exactly as the copy is
 * written; the wrapper under `lib/emails` substitutes the real first name at send time.
 */
export function Welcome({ firstName = '{{first_name}}' }: { firstName?: string }) {
  return (
    <Brand
      preview="You're in. Welcome to ORREI."
      footnote="You are receiving this because you joined ORREI. Reply to this email any time — a person reads it."
    >
      <Para>Hi {firstName},</Para>

      <Heading>Welcome to ORREI.</Heading>

      <Para>
        We started building ORREI around a simple observation: real estate is full of opportunities,
        but the people who could make those opportunities happen are often disconnected.
      </Para>

      <Para>
        A wholesaler in Jacksonville might have a deal that an investor in another market would love.
        An acquisitions professional might be looking for the right disposition partner. Someone
        building their business might simply need to meet the right people.
      </Para>

      <Para>
        Yet so much of this still happens through scattered messages, forwarded PDFs, spreadsheets
        and networks that never really extend beyond who you already know.
      </Para>

      <Para>We&apos;re building ORREI to bring more of that together.</Para>

      <Para>
        A place where you can establish your professional presence, discover other operators, create
        and share property opportunities, and start building relationships that lead somewhere.
      </Para>

      <Para>We&apos;re early, and we&apos;re still improving the product. Your experience matters to us.</Para>

      <Para>
        If you have a question, run into something that doesn&apos;t work, or have an idea that could
        make ORREI better, just reply to this email.
      </Para>

      <Para>Thanks for being part of what we&apos;re building.</Para>

      <Para>Welcome to ORREI.</Para>

      <Para>
        Daniel
        <br />
        ORVN Labs
      </Para>
    </Brand>
  );
}

export default Welcome;