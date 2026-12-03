'use client';

import { useActionState } from 'react';
import { submitProfileInquiry } from './actions';

/**
 * The public "Get in touch" form on a published profile. Mirrors the property inquiry form:
 * the confirmation never claims the owner has read it, and a failure says nothing was sent.
 */
export default function ProfileInquiryForm({ username, businessName, contactEmail, contactPhone, requestToken }) {
  const [state, formAction, pending] = useActionState(submitProfileInquiry, { status: 'idle' });

  const options = (
    <div className="pub-contact-options" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '4px 0 12px' }}>
      <span className="pub-contact-chip" style={chipStyle}>
        Chat here on ORREI
      </span>
      {contactEmail ? (
        <a className="pub-contact-chip" style={chipStyle} href={`mailto:${contactEmail}`}>
          Email {contactEmail}
        </a>
      ) : null}
      {contactPhone ? (
        <a className="pub-contact-chip" style={chipStyle} href={`tel:${contactPhone}`}>
          Call {contactPhone}
        </a>
      ) : null}
    </div>
  );

  if (state.status === 'sent') {
    return (
      <div className="pub-inquire" id="inquire">
        <h2 className="pub-h2">Your message is with {businessName}</h2>
        <div className="pub-message is-ok">
          Sent from {state.email}. {businessName} has not opened it yet. If they reply, it will come
          to your inbox.
        </div>
        <p>
          Nothing else was shared with them. If you need to add something, reply to the same
          address rather than sending a second form.
        </p>
        {options}
      </div>
    );
  }

  return (
    <div className="pub-inquire" id="inquire">
      <div style={{ display: 'grid', gap: 6 }}>
        <h2 className="pub-h2">Get in touch</h2>
        <p>
          Your message goes straight to {businessName}. No account needed, and no one else sees
          what you write.
        </p>
        {options}
      </div>

      <form action={formAction} className="pub-form" noValidate>
        <input type="hidden" name="username" value={username} />
        <input type="hidden" name="requestToken" value={requestToken} />
        <input type="hidden" name="source" value="profile-page" />
        <div className="pub-hp" aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="pub-field-row">
          <div className="pub-field">
            <label htmlFor="prof-name">Your name</label>
            <input id="prof-name" name="name" type="text" autoComplete="name" maxLength={120} />
          </div>
          <div className="pub-field">
            <label htmlFor="prof-email">Email</label>
            <input
              id="prof-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              maxLength={254}
            />
          </div>
        </div>

        <div className="pub-field">
          <label htmlFor="prof-phone">Phone (optional)</label>
          <input id="prof-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} />
        </div>

        <div className="pub-field">
          <label htmlFor="prof-message">Your message</label>
          <textarea
            id="prof-message"
            name="message"
            required
            minLength={10}
            maxLength={4000}
            placeholder="How can they help?"
          />
        </div>

        <label className="pub-consent" htmlFor="prof-consent">
          <input id="prof-consent" name="consent" type="checkbox" required />
          <span>
            I agree that {businessName} may use these details to reply to this message. They are
            not added to a mailing list.
          </span>
        </label>

        {state.status === 'error' ? (
          <div className="pub-message is-error" role="alert">
            {state.message}
          </div>
        ) : null}

        <div className="pub-form-foot">
          <span className="pub-note">
            We record that a page was viewed, not who viewed it. This form is the only thing that
            identifies you.
          </span>
          <button className="pub-submit" type="submit" disabled={pending}>
            {pending ? 'Sending…' : 'Send message'}
          </button>
        </div>
      </form>
    </div>
  );
}
const chipStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  padding: '6px 12px',
  borderRadius: 999,
  border: '1px solid var(--line)',
  background: 'var(--white)',
  fontSize: 13,
  color: 'var(--ink)',
  textDecoration: 'none',
};
