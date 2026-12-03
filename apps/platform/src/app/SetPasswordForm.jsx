'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { setPasswordAction } from '../../app/set-password/actions';

const MIN = 10;

/**
 * Mandatory first-sign-in step: a magic-link account has proved its address but has no password.
 * Setting one here is what the account uses from then on. The magic link remains as a recovery
 * path, so a forgotten password is never a locked door.
 */
export default function SetPasswordForm({ next = '/dashboard' }) {
  const router = useRouter();
  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [status, setStatus] = React.useState('idle');
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    setStatus('idle');
    setError('');
  }, [password, confirm]);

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
    const formData = new FormData();
    formData.set('newPassword', password);
    const result = await setPasswordAction({ status: 'idle' }, formData);
    if (result.status === 'error') {
      setStatus('idle');
      setError(result.message);
      return;
    }
    router.push(next);
  }

  return (
    <form className="signin-form" onSubmit={submit}>
      <div className="field">
        <label className="field-label" htmlFor="sp-password">
          New password
        </label>
        <input
          id="sp-password"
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
        <label className="field-label" htmlFor="sp-confirm">
          Confirm password
        </label>
        <input
          id="sp-confirm"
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
        {status === 'pending' ? 'Saving…' : 'Save password and continue'}
        <ArrowRight strokeWidth={2.2} />
      </button>
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="signin-note" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <ShieldCheck size={16} strokeWidth={2} style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          You only set this once. Next time you sign in with your email and this password. A
          sign-in link still works if you ever forget it.
        </span>
      </p>
    </form>
  );
}