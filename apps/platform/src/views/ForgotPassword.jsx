'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import { authClient } from '../../lib/auth-client';

/**
 * Password recovery. The answer is the same for every address — "if that address has an account,
 * a link is on its way" — so the form cannot be used to enumerate accounts.
 */
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle');

  async function submit(event) {
    event.preventDefault();
    setStatus('pending');
    try {
      await authClient.forgetPassword({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      });
    } catch {
      // Swallowed on purpose: the response must not differ for an address without an account.
    }
    setStatus('sent');
  }

  if (status === 'sent') {
    return (
      <div className="signin-sent" role="status">
        <Mail size={18} strokeWidth={2} />
        <div>
          <strong>Check your inbox</strong>
          <p>
            If {email} has an account, a password reset link is on its way. It works once and
            expires in an hour.
          </p>
          <p className="signin-note">
            Remembered it after all? <Link href="/sign-in">Back to sign in</Link>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form className="signin-form" onSubmit={submit}>
      <div className="field">
        <label className="field-label" htmlFor="fp-email">
          Email address
        </label>
        <input
          id="fp-email"
          type="email"
          required
          className="input"
          placeholder="you@business.com"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary btn-block" disabled={status === 'pending'}>
        {status === 'pending' ? 'Sending…' : 'Email me a reset link'}
      </button>
      <p className="signin-note">
        Or <Link href="/sign-in">sign in with a link instead</Link>.
      </p>
    </form>
  );
}