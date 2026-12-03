'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Copy, Check, ShieldCheck, ShieldAlert } from 'lucide-react';
import { authClient } from '../../lib/auth-client';
import { twoFactorEnableFailure } from '../../lib/two-factor-messages';

/**
 * Second-factor enrolment (TOTP) and recovery codes.
 *
 * `enable` returns an otpauth:// URI and a set of one-time backup codes; the secret is stored but
 * not yet trusted. `verify` with a live 6-digit code is what turns it on. The codes are shown
 * once — the only moment they can be saved.
 */
export default function TwoFactorSetup({ enabled = false, required = false, hasPassword = false, next = '/dashboard' }) {
  const router = useRouter();
  const [isEnabled, setIsEnabled] = useState(enabled);
  const [stage, setStage] = useState(enabled ? 'done' : 'idle'); // idle | enrolling | done
  const [uri, setUri] = useState('');
  const [secret, setSecret] = useState('');
  const [codes, setCodes] = useState([]);
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  function secretFromUri(value) {
    try {
      return new URL(value).searchParams.get('secret') || '';
    } catch {
      return '';
    }
  }

  async function beginEnrolment() {
    setError('');
    if (hasPassword && !password) {
      setError('Enter your current password to set up two-factor.');
      return;
    }
    setBusy(true);
    try {
      // Better Auth requires the current password to enable 2FA once a credential exists; a
      // magic-link account with no password yet is allowed through with allowPasswordless.
      // Send whatever was typed, not only when this render thought a password existed: the page
      // can be older than the account (the password may have been set in another tab).
      const result = await authClient.twoFactor.enable({
        method: 'totp',
        ...(password ? { password } : {}),
      });
      if (result?.error) {
        const failure = twoFactorEnableFailure(result.error, { hasPassword });
        setError(failure.message);
        if (failure.refresh) router.refresh();
        return;
      }
      const totpURI = result?.totpURI || '';
      setUri(totpURI);
      setSecret(secretFromUri(totpURI));
      setCodes(result?.backupCodes || []);
      setStage('enrolling');
    } catch {
      setError('We could not start two-factor setup. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function verify(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await authClient.twoFactor.verifyTotp({ code });
      if (result?.error) throw result.error;
      setIsEnabled(true);
      setStage('done');
    } catch {
      setError('That code did not work. Check your authenticator and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setError('');
    setBusy(true);
    try {
      const result = await authClient.twoFactor.disable(password ? { password } : undefined);
      if (result?.error) throw result.error;
      setIsEnabled(false);
      setStage('idle');
      setPassword('');
    } catch {
      setError('We could not turn two-factor off. Check your password and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: the value stays visible to copy by hand */
    }
  }

  return (
    <div className="signin-form">
      {stage === 'enrolling' ? (
        <>
          <div className="field">
            <span className="field-label">1. Add ORREI to your authenticator</span>
            <p className="ws-small ws-muted" style={{ margin: '4px 0 8px' }}>
              Open your authenticator app, choose “add account”, and either scan a QR code for the
              address below or enter the key by hand.
            </p>
            {uri ? (
              <div className="ws-mono-note" style={{ wordBreak: 'break-all', padding: '8px 10px', border: '1px solid var(--line)', borderRadius: 8 }}>
                {uri}
                <button type="button" className="ws-btn is-quiet is-sm" style={{ marginLeft: 8 }} onClick={() => copy(uri)}>
                  {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            ) : null}
            {secret ? (
              <p className="ws-small ws-muted" style={{ marginTop: 8 }}>
                Manual key: <code>{secret}</code>
              </p>
            ) : null}
          </div>

          <form onSubmit={verify} className="field">
            <label className="field-label" htmlFor="tf-code">
              2. Enter the 6-digit code
            </label>
            <input
              id="tf-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              className="input"
              placeholder="123456"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
            />
            <button type="submit" className="btn btn-primary btn-block" disabled={busy || code.length !== 6}>
              {busy ? 'Checking…' : 'Verify and turn on'}
              <ArrowRight strokeWidth={2.2} />
            </button>
          </form>

          {codes.length ? (
            <div className="field">
              <span className="field-label">3. Save these backup codes</span>
              <p className="ws-small ws-muted" style={{ margin: '4px 0 8px' }}>
                Each works once if you lose your phone. They are shown only now.
              </p>
              <div
                className="ws-mono-note"
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px 16px', padding: '12px 14px', border: '1px solid var(--line)', borderRadius: 8 }}
              >
                {codes.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {stage === 'done' && isEnabled ? (
        <div className="signin-sent" role="status">
          <ShieldCheck size={18} strokeWidth={2} />
          <div>
            <strong>Two-factor is on.</strong>
            <p>Your account now asks for a code from your authenticator when you sign in.</p>
            <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 12 }} onClick={() => router.push(next)}>
              Continue
              <ArrowRight strokeWidth={2.2} />
            </button>
          </div>
        </div>
      ) : null}

      {stage === 'idle' && !isEnabled ? (
        <>
          <p className="ws-small ws-muted" style={{ marginTop: 0 }}>
            {required
              ? 'Two-factor is required for your account. Set it up once with an authenticator app.'
              : 'Two-factor is optional for your account. Set it up with an authenticator app for an extra layer.'}
          </p>
          {hasPassword ? (
            <div className="field">
              <label className="field-label" htmlFor="tf-enable-password">
                Current password
              </label>
              <input
                id="tf-enable-password"
                type="password"
                className="input"
                autoComplete="current-password"
                placeholder="Confirm it is you"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </div>
          ) : null}
          <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={beginEnrolment}>
            {busy ? 'Starting…' : 'Set up two-factor'}
            <ShieldCheck strokeWidth={2.2} />
          </button>
          {!required ? (
            <button type="button" className="btn btn-quiet btn-block" onClick={() => router.push(next)}>
              Skip for now
            </button>
          ) : null}
        </>
      ) : null}

      {stage === 'idle' && isEnabled ? (
        <>
          <div className="signin-sent" role="status">
            <ShieldCheck size={18} strokeWidth={2} />
            <div>
              <strong>Two-factor is on.</strong>
              <p>Your account asks for a code from your authenticator when you sign in.</p>
            </div>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="tf-disable">
              Turn it off (needs your password)
            </label>
            <input
              id="tf-disable"
              type="password"
              className="input"
              autoComplete="current-password"
              placeholder="Current password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button type="button" className="btn btn-quiet btn-block" disabled={busy} onClick={disable}>
              {busy ? 'Working…' : 'Turn off two-factor'}
            </button>
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={() => router.push(next)}>
            Continue
            <ArrowRight strokeWidth={2.2} />
          </button>
        </>
      ) : null}

      {error ? (
        <p className="field-error" role="alert">
          <ShieldAlert size={16} strokeWidth={2} style={{ verticalAlign: '-3px', marginRight: 6 }} />
          {error}
        </p>
      ) : null}
    </div>
  );
}