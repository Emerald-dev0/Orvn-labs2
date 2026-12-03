import Logo from '../components/site/Logo';

/**
 * The frame every account-security screen shares: the sign-in card, one column, the ORREI mark.
 * Presentational only, so a server page can render it around a client form island.
 */
export default function AuthShell({ eyebrow, title, lead, children }) {
  return (
    <section className="signin-page">
      <div className="shell">
        <div className="signin-card" style={{ gridTemplateColumns: '1fr', maxWidth: 560, margin: '0 auto' }}>
          <div className="signin-main">
            <Logo />
            <span className="eyebrow" style={{ marginTop: 24 }}>
              {eyebrow}
            </span>
            <h1 className="signin-title">{title}</h1>
            {lead ? <p className="lead">{lead}</p> : null}
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}