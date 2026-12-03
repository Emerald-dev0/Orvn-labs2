'use client';

import { useState } from 'react';
import { Icon } from '../icons';
import { PageHead, Card } from '../ui';
import { workspace as sampleWorkspace } from '../data';
import { authClient } from '../../../lib/auth-client';

function Row({ label, value, action }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '11px 0',
        borderBottom: '1px solid var(--line)',
      }}
    >
      <div>
        <div style={{ fontSize: 13.5, fontWeight: 500 }}>{label}</div>
        {value ? <div className="ws-small ws-muted">{value}</div> : null}
      </div>
      {action ?? <span className="ws-small ws-muted">—</span>}
    </div>
  );
}

/** The sample build: real layout, demo values, nothing is saved. */
function SampleSettings() {
  const ws = sampleWorkspace;
  return (
    <>
      <PageHead
        title="Settings"
        description="Account, workspace and what leaves this building."
      />
      <div className="ws-grid is-2">
        <Card>
          <div className="ws-section-head">
            <h2>Workspace</h2>
            <span className="ws-mono-note">Sample data</span>
          </div>
          <Row label="Business name" value={ws.name} />
          <Row label="Public address" value={ws.publicUrl} />
          <Row label="Plan" value={ws.plan} />
          <Row label="Owner" value={`${ws.owner.name} · ${ws.owner.email}`} />
        </Card>
        <SignInCard email={ws.owner.email} connected={false} />
        <TwoFactorCard enabled={false} required={false} />
        <PrivacyCard />
        <BillingCard />
        <SupportCard />
      </div>
    </>
  );
}

function SignInCard({ email, connected, passwordSet = true }) {
  return (
    <Card>
      <div className="ws-section-head">
        <h2>Sign-in</h2>
      </div>
      <Row label="Email" value={email} />
      <Row
        label="Method"
        value={
          passwordSet
            ? 'Password, with a sign-in link as backup'
            : 'Sign-in link — set a password to use one next time'
        }
      />
      <p className="ws-small ws-muted" style={{ marginTop: 12 }}>
        {connected
          ? 'Your password opens the workspace. A single-use sign-in link still works if you forget it; links expire after fifteen minutes.'
          : 'In a connected workspace your password opens the workspace, and a single-use sign-in link still works if you forget it.'}
      </p>
      <a href="/forgot-password" className="ws-btn is-quiet is-sm" style={{ marginTop: 10 }}>
        Reset password
      </a>
    </Card>
  );
}

/**
 * Two-factor management. Enrolment itself happens on /two-factor, outside the workspace layout,
 * where the authenticator secret and one-time backup codes are shown once.
 */
function TwoFactorCard({ enabled = false, required = false }) {
  return (
    <Card>
      <div className="ws-section-head">
        <h2>Two-factor</h2>
        <span className={enabled ? 'ws-status' : 'ws-status is-quiet'}>
          {enabled ? 'On' : required ? 'Required' : 'Off'}
        </span>
      </div>
      <p className="ws-small ws-muted" style={{ marginTop: 0 }}>
        {enabled
          ? 'Your account asks for a code from your authenticator when you sign in.'
          : required
            ? 'Your account handles sensitive records, so a second factor is required.'
            : 'Optional for your account. An authenticator app adds an extra layer.'}
      </p>
      <a href="/two-factor" className="ws-btn is-quiet is-sm" style={{ marginTop: 10 }}>
        {enabled ? 'Manage two-factor' : 'Set up two-factor'}
      </a>
    </Card>
  );
}

/**
 * Session controls. "Sign out other devices" invalidates every session except the current one —
 * what you want after leaving a browser you don't control. "Sign out everywhere" revokes all of
 * them, which ends this session too.
 */
function SessionsCard() {
  const [status, setStatus] = useState('idle');

  async function revokeOthers() {
    setStatus('pending-others');
    try {
      await authClient.revokeOtherSessions();
      setStatus('others');
    } catch (error) {
      console.error('[settings] revoke other sessions failed', { message: error?.message });
      setStatus('error');
    }
  }

  async function revokeAll() {
    setStatus('pending-all');
    try {
      await authClient.revokeSessions();
      window.location.href = '/sign-in';
    } catch (error) {
      console.error('[settings] revoke all sessions failed', { message: error?.message });
      setStatus('error');
    }
  }

  return (
    <Card>
      <div className="ws-section-head">
        <h2>Sessions</h2>
        <span className="ws-mono-note">This device and others</span>
      </div>
      <p className="ws-small ws-muted" style={{ marginTop: 0 }}>
        A magic link opens a 15-minute window; each signs you in to one device. If you used a
        shared or kiosk computer, revoke its session here.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button type="button" className="ws-btn is-quiet" disabled={status === 'pending-others'} onClick={revokeOthers}>
          {status === 'pending-others' ? 'Signing out…' : 'Sign out other devices'}
        </button>
        <button type="button" className="ws-btn is-quiet" disabled={status === 'pending-all'} onClick={revokeAll}>
          {status === 'pending-all' ? 'Signing out…' : 'Sign out everywhere'}
        </button>
      </div>
      {status === 'others' ? (
        <p className="ws-small ws-muted" role="status" style={{ marginTop: 10 }}>
          Every other session is signed out. This one stays active.
        </p>
      ) : null}
      {status === 'error' ? (
        <p className="ws-small" role="alert" style={{ marginTop: 10 }}>
          That did not work. Try again — if it keeps failing, contact hello@orvnlabs.com.
        </p>
      ) : null}
    </Card>
  );
}

function NotificationsCard() {
  return (
    <Card>
      <div className="ws-section-head">
        <h2>Email and notifications</h2>
        <span className="ws-mono-note">Calder</span>
      </div>
      <Row label="Inquiry notifications" value="One email per inquiry, no digest yet" />
      <Row label="Sender" value="hello@orvnlabs.com" />
      <Row label="Delivery provider" value="Calder · transactional stream" />
      <p className="ws-small ws-muted" style={{ marginTop: 12 }}>
        Invitation and sign-in mail go out through Calder. A verified sending domain is required
        before live mail leaves the account.
      </p>
    </Card>
  );
}

function PrivacyCard() {
  return (
    <Card>
      <div className="ws-section-head">
        <h2>Data and privacy</h2>
      </div>
      <Row label="Analytics" value="Page opens and inquiry counts. No IP stored." />
      <Row label="Anonymous visitors" value="Never identified" />
      <Row label="Your content" value="Yours. Export or delete on request." />
    </Card>
  );
}

function BillingCard() {
  return (
    <Card>
      <div className="ws-section-head">
        <h2>Billing</h2>
        <span className="ws-status is-quiet">Not live</span>
      </div>
      <p className="ws-small ws-muted">
        Pricing has not been announced, so there is nothing to bill. Beta accounts are not moved
        onto a paid plan without agreeing to it.
      </p>
    </Card>
  );
}

function SupportCard() {
  return (
    <Card>
      <div className="ws-section-head">
        <h2>Support</h2>
      </div>
      <p className="ws-small ws-muted">
        During the beta you talk to the people building the product. No ticket queue, no chatbot
        pretending to be a person.
      </p>
      <a href="mailto:hello@orvnlabs.com" className="ws-btn is-quiet is-sm" style={{ marginTop: 12 }}>
        <Icon name="mail" size={15} />
        hello@orvnlabs.com
      </a>
    </Card>
  );
}

export default function Settings({ data = null, showNotifications = false }) {
  if (!data) {
    return <SampleSettings />;
  }

  const { workspace, owner, memberCount, security } = data;

  return (
    <>
      <PageHead
        title="Settings"
        description="Account, workspace and what leaves this building."
      />

      <div className="ws-grid is-2">
        <Card>
          <div className="ws-section-head">
            <h2>Workspace</h2>
          </div>
          <Row label="Business name" value={workspace.name} />
          <Row label="Public address" value={`/w/${workspace.username}`} />
          <Row label="Plan" value="Early access" />
          <Row label="Owner" value={`${owner.name} · ${owner.email}`} />
          <Row label="Members" value={`${memberCount} ${memberCount === 1 ? 'member' : 'members'}`} />
        </Card>

        <SignInCard email={owner.email} connected passwordSet={security?.passwordSet ?? true} />
        <TwoFactorCard
          enabled={security?.twoFactorEnabled ?? false}
          required={security?.twoFactorRequired ?? false}
        />
        <SessionsCard />
        {showNotifications ? <NotificationsCard /> : null}
        <PrivacyCard />
        <BillingCard />
        <SupportCard />
      </div>
    </>
  );
}
