import { SOCIETY_COPY } from "../data/societyData";

interface TeamPageProps {
  onBackHome: () => void;
  onReplayPreloader: () => void;
}

export function TeamPage({ onBackHome, onReplayPreloader }: TeamPageProps) {
  return (
    <div className="subpage-shell">
      <header className="subpage-shell__hero">
        <button type="button" className="events-page__back" onClick={onBackHome}>
          ← Back to home
        </button>

        <p className="section-eyebrow">RNSIT MUNSoc · Secretariat</p>
        <h1 className="events-page__title">Team</h1>
        <p className="events-page__sub">
          Full Secretariat and core member profiles are being updated shortly. Below are the six wings that run RNSIT MUN Society.
        </p>
      </header>

      <div className="wing-ledger">
        {SOCIETY_COPY.committeeWings.map((wing) => (
          <div key={wing.index} className="wing-ledger__row">
            <span className="wing-ledger__idx">{wing.index}</span>
            <div className="wing-ledger__copy">
              <h2>{wing.name}</h2>
              <p>{wing.summary}</p>
            </div>
          </div>
        ))}
      </div>

      <footer className="events-page__footer">
        <a
          href={SOCIETY_COPY.recruitmentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="subpage-cta-link"
        >
          Apply for recruitments ↗
        </a>
        <button type="button" className="contact-replay" onClick={onReplayPreloader}>
          Replay preloader
        </button>
      </footer>
    </div>
  );
}
