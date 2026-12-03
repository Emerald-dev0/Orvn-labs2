'use client';

import React, { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { authClient } from '../../lib/auth-client';

/**
 * The second-factor challenge at sign-in. Better Auth has already checked the password and set a
 * short-lived two-factor cookie; a live TOTP code (or a backup code) completes the sign-in.
 */
export default function TwoFactorVerify({ next = '/dashboard' }) {
  const [mode, setMode] = React.useState('totp'); // totp | backup
  const [code, setCode] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result =
        mode === 'totp'
          ? await authClient.twoFactor.verifyTotp({ code, callbackURL: next })
          : await authClient.twoFactor.verifyBackupCode({ code, callbackURL: next });
      if (result?.error) throw result.error;
      window.location.href = next;
    } catch {
      setError(mode === 'totp' ? 'That code did not work. Try again.' : 'That backup code did not work.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="signin-form" onSubmit={submit}>
      <div className="signin-sent" role="status">
        <ShieldCheck size={18} strokeWidth={2} />
        <div>
          <strong>Enter your two-factor code</strong>
          <p>Open your authenticator app for the current 6-digit code.</p>
        </div>
      </div>

      <div className="field">
        <label className="field-label" htmlFor="tfv-code">
          {mode === 'totp' ? 'Authentication code' : 'Backup code'}
        </label>
        <input
          id="tfv-code"
          inputMode={mode === 'totp' ? 'numeric' : 'text'}
          autoComplete="one-time-code"
          className="input"
          placeholder={mode === 'totp' ? '123456' : 'XXXXX-XXXXX'}
          value={code}
          onChange={(event) =>
            setCode(mode === 'totp' ? event.target.value.replace(/\D/g, '').slice(0, 6) : event.target.value.trim())
          }
        />
      </div>

      <button type="submit" className="btn btn-primary btn-block" disabled={busy || code.length < 6}>
        {busy ? 'Checking…' : 'Verify and sign in'}
        <ArrowRight strokeWidth={2.2} />
      </button>

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}

      <p className="signin-note">
        {mode === 'totp' ? (
          <>
            Lost your phone?{' '}
            <button
              type="button"
              style={linkStyle}
              onClick={() => {
                setMode('backup');
                setCode('');
                setError('');
              }}
            >
              Use a backup code
            </button>
            .
          </>
        ) : (
          <>
            Have your authenticator?{' '}
            <button
              type="button"
              style={linkStyle}
              onClick={() => {
                setMode('totp');
                setCode('');
                setError('');
              }}
            >
              Use the app code
            </button>
            .
          </>
        )}
      </p>
    </form>
  );
}

const linkStyle = {
  background: 'none',
  border: 'none',
  padding: 0,
  margin: 0,
  color: 'inherit',
  textDecoration: 'underline',
  cursor: 'pointer',
  font: 'inherit',
};