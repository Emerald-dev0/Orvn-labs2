'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { authClient } from '../../lib/auth-client';

const MIN = 10;

/** The second half of recovery: the token from the email sets the new password. */
export default function ResetPassword({ token }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password.length < MIN) {
      setError(`Use at least ${MIN} characters.`);
      return;
    }
    if (password !== confirm) {
      setError('Those two passwords do not match.');
      return;
    }
    setStatus('pending');
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result?.error) throw result.error;
      router.push('/sign-in');
    } catch {
      setStatus('idle');
      setError('That reset link could not be used. It may have expired — ask for a new one.');
    }
  }

  if (!token) {
    return (
      <div className="field-error" role="alert">
        <strong>This reset link is not valid.</strong>{' '}
        <Link href="/forgot-password">Request a new one</Link> or{' '}
        <Link href="/sign-in">sign in</Link>.
      </div>
    );
  }

  return (
    <form className="signin-form" onSubmit={submit}>
      <div className="field">
        <label className="field-label" htmlFor="rp-password">
          New password
        </label>
        <input
          id="rp-password"
          type="password"
          required
          className="input"
          autoComplete="new-password"
          minLength={MIN}
          maxLength={128}
          placeholder={`At least ${MIN} characters`}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      <div className="field">
        <label className="field-label" htmlFor="rp-confirm">
          Confirm password
        </label>
        <input
          id="rp-confirm"
          type="password"
          required
          className="input"
          autoComplete="new-password"
          minLength={MIN}
          maxLength={128}
          placeholder="Type it again"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary btn-block" disabled={status === 'pending'}>
        {status === 'pending' ? 'Saving…' : 'Set new password'}
        <ArrowRight strokeWidth={2.2} />
      </button>
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="signin-note">
        Once this is saved, the old password stops working. Other devices stay signed in.
      </p>
    </form>
  );
}