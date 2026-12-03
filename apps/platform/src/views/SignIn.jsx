'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Mail, ShieldCheck } from 'lucide-react';
import PageWrapper from '../components/PageWrapper';
import Logo from '../components/site/Logo';
import { authClient } from '../../lib/auth-client';

/**
 * D01 (amended 2026-12-01 by the founder): the account signs in with a password, and privileged
 * accounts add a second factor. A single-use email link stays as a recovery path, so a forgotten
 * password is never a locked door. The form never says whether an address has an account.
 */
function NotInvitedNotice() {
  return (
    <p className="signin-note" style={{ marginTop: 12 }}>
      Not on the early-access list yet?{' '}
      <Link href="/early-access">Request access</Link> and we will get back to you.
    </p>
  );
}

export default function SignIn({ next = '/dashboard', refused = false }) {
  const router = useRouter();
  const [mode, setMode] = React.useState('password'); // password | link
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [status, setStatus] = React.useState('idle');
  const [error, setError] = React.useState('');

  function switchMode(nextMode) {
    setMode(nextMode);
    setStatus('idle');
    setError('');
  }

  async function signInWithPassword(event) {
    event.preventDefault();
    setStatus('pending');
    setError('');
    try {
      const result = await authClient.signIn.email({ email, password, callbackURL: next });
      if (result?.error) throw result.error;
      // A privileged account with 2FA is redirected to /two-factor/verify by the client plugin.
      if (result?.data?.twoFactorRedirect) return;
      router.push(next);
    } catch {
      setStatus('idle');
      setError('That email and password do not match. Try again, or use a sign-in link.');
    }
  }

  async function sendLink(event) {
    event.preventDefault();
    setStatus('pending');
    setError('');
    try {
      await authClient.signIn.magicLink({ email, callbackURL: next });
    } catch {
      // Deliberately swallowed: the answer must not differ for an uninvited address.
    }
    setStatus('sent');
  }

  const linkSent = mode === 'link' && status === 'sent';

  return (
    <PageWrapper>
      <section className="signin-page">
        <div className="shell">
          <div className="signin-card">
            <div className="signin-main">
              <Logo />
              <span className="eyebrow" style={{ marginTop: 24 }}>
                Sign in
              </span>
              <h1 className="signin-title">Sign in to your ORREI workspace.</h1>
              <p className="lead">
                Only invited beta members can access ORREI. Your private workspace is not publicly
                visible.
              </p>

              {refused && !linkSent ? (
                <div className="field-error" role="alert" style={{ marginBottom: 16 }}>
                  <strong>This sign-in link can&apos;t be used.</strong>{' '}
                  Access is by invitation during early access. You can ask for a new link below, or
                  request access.
                  <NotInvitedNotice />
                </div>
              ) : null}

              {linkSent ? (
                <div className="signin-sent" role="status">
                  <Mail size={18} strokeWidth={2} />
                  <div>
                    <strong>Check your inbox</strong>
                    <p>
                      If {email || 'that address'} has beta access, a sign-in link is on its way. It
                      works once and expires in fifteen minutes.
                    </p>
                    <NotInvitedNotice />
                  </div>
                </div>
              ) : (
                <>
                  <div className="signin-tabs" role="tablist" style={{ display: 'flex', gap: 8, marginTop: 22 }}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'password'}
                      className={mode === 'password' ? 'is-active' : ''}
                      style={tabStyle(mode === 'password')}
                      onClick={() => switchMode('password')}
                    >
                      Password
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'link'}
                      className={mode === 'link' ? 'is-active' : ''}
                      style={tabStyle(mode === 'link')}
                      onClick={() => switchMode('link')}
                    >
                      Email link
                    </button>
                  </div>

                  {mode === 'password' ? (
                    <form className="signin-form" onSubmit={signInWithPassword}>
                      <div className="field">
                        <label className="field-label" htmlFor="si-email">
                          Email address
                        </label>
                        <input
                          id="si-email"
                          type="email"
                          required
                          className="input"
                          placeholder="you@business.com"
                          autoComplete="email"
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label className="field-label" htmlFor="si-password">
                          Password
                        </label>
                        <input
                          id="si-password"
                          type="password"
                          required
                          className="input"
                          placeholder="Your password"
                          autoComplete="current-password"
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn btn-primary btn-block" disabled={status === 'pending'}>
                        {status === 'pending' ? 'Signing in…' : 'Sign in'}
                        <ArrowRight strokeWidth={2.2} />
                      </button>
                      <p className="signin-note" style={{ margin: 0 }}>
                        <Link href="/forgot-password">Forgot your password?</Link>
                      </p>
                      {error ? (
                        <p className="field-error" role="alert">
                          {error}
                        </p>
                      ) : null}
                    </form>
                  ) : (
                    <form className="signin-form" onSubmit={sendLink}>
                      <div className="field">
                        <label className="field-label" htmlFor="si-email-link">
                          Email address
                        </label>
                        <input
                          id="si-email-link"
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
                        {status === 'pending' ? 'Sending…' : 'Email me a sign-in link'}
                        <ArrowRight strokeWidth={2.2} />
                      </button>
                    </form>
                  )}
                </>
              )}

              <p className="signin-note">
                Access is by invitation during early access. You can always use a sign-in link if
                you forget your password. If you are not on the list,{' '}
                <Link href="/early-access">request access</Link>.
              </p>
            </div>

            <aside className="signin-aside">
              <img
                className="signin-aside-media"
                src="/images/interior-1.jpg"
                alt=""
                aria-hidden="true"
              />
              <div className="signin-aside-body">
                <ShieldCheck size={20} strokeWidth={2} />
                <h3>What happens when you sign in</h3>
                <p>
                  Your password opens your workspace. If your account has two-factor, a code from
                  your authenticator comes next. A sign-in link works too, once, within fifteen
                  minutes.
                </p>
                <p>
                  We do not tell anyone whether an address has an account here. If a link does not
                  arrive, the address is not on the beta list yet.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}

function tabStyle(active) {
  return {
    flex: 1,
    padding: '9px 12px',
    borderRadius: 10,
    border: `1px solid ${active ? 'var(--ink)' : 'var(--line)'}`,
    background: active ? 'var(--ink)' : 'transparent',
    color: active ? 'var(--white)' : 'var(--ink)',
    fontWeight: 600,
    fontSize: 13.5,
    cursor: 'pointer',
  };
}