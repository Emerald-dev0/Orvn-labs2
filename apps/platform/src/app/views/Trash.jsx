'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { Icon } from '../icons';
import { PageHead, Card, EmptyState } from '../ui';
import { restoreProperty, deletePropertyForever } from '../../../lib/actions/properties';

function RestoreButton({ id }) {
  const [state, action, pending] = useActionState(restoreProperty, { status: 'idle' });
  return (
    <form action={action}>
      <input type="hidden" name="propertyId" value={id} />
      <button type="submit" className="ws-btn is-dark is-sm" disabled={pending}>
        {pending ? 'Restoring…' : 'Restore'}
      </button>
    </form>
  );
}

function DeleteForeverButton({ id }) {
  const [state, action, pending] = useActionState(deletePropertyForever, { status: 'idle' });
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm('Delete this property permanently? This cannot be undone.')) event.preventDefault();
      }}
    >
      <input type="hidden" name="propertyId" value={id} />
      <button type="submit" className="ws-btn is-quiet is-sm" disabled={pending} style={{ color: '#b3261e' }}>
        {pending ? 'Deleting…' : 'Delete forever'}
      </button>
    </form>
  );
}

export default function Trash({ items = [], live = false }) {
  return (
    <>
      <PageHead
        title="Trash"
        description="Deleted properties stay here for 30 days, then are removed. Restoring puts one back exactly as it was."
        actions={
          <Link href="/properties" className="ws-btn is-quiet">
            <Icon name="arrowLeft" size={16} />
            Properties
          </Link>
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon="properties"
          title="Trash is empty"
          body="Properties you delete appear here for 30 days before they are removed permanently."
          action={{ href: '/properties', label: 'Back to properties' }}
        />
      ) : (
        <div className="ws-list">
          {items.map((p) => (
            <div key={p.id} className="ws-row" style={{ textDecoration: 'none' }}>
              <div style={{ minWidth: 0 }}>
                <div className="ws-row-title">{p.title}</div>
                <div className="ws-row-sub">
                  {p.place} · {p.type}
                </div>
              </div>
              <div className="ws-row-cell is-updated">
                {p.daysLeft} day{p.daysLeft === 1 ? '' : 's'} left
                <div className="ws-row-sub">until permanent removal</div>
              </div>
              {live ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <RestoreButton id={p.id} />
                  <DeleteForeverButton id={p.id} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </>
  );
}