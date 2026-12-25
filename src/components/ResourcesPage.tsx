import { SOCIETY_COPY } from "../data/societyData";

interface ResourcesPageProps {
  onBackHome: () => void;
  onReplayPreloader: () => void;
}

export function ResourcesPage({ onBackHome, onReplayPreloader }: ResourcesPageProps) {
  return (
    <div className="subpage-shell">
      <header className="subpage-shell__hero">
        <button type="button" className="events-page__back" onClick={onBackHome}>
          ← Back to home
        </button>

        <p className="section-eyebrow">RNSIT MUNSoc · Archive</p>
        <h1 className="events-page__title">Resources</h1>
        <p className="events-page__sub">
          Delegate handbooks, background guides, and Rules of Procedure sheets will be published here soon.
        </p>
      </header>

      <div className="wing-ledger">
        <a
          href="https://mun-gold.vercel.app/assets/brochure/RNS%20MUN%202026-%20ConferenceBrochure.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="wing-ledger__row wing-ledger__row--link"
        >
          <span className="wing-ledger__idx">01</span>
          <div className="wing-ledger__copy">
            <h2>RNSMUN&apos;26 Conference Brochure</h2>
            <p>Official conference schedule, committees, and award structure.</p>
          </div>
          <span className="wing-ledger__arrow" aria-hidden="true">↗</span>
        </a>

        <a
          href={SOCIETY_COPY.recruitmentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="wing-ledger__row wing-ledger__row--link"
        >
          <span className="wing-ledger__idx">02</span>
          <div className="wing-ledger__copy">
            <h2>Recruitment Registration Form</h2>
            <p>Submit committee preferences to join RNSIT MUN Society.</p>
          </div>
          <span className="wing-ledger__arrow" aria-hidden="true">↗</span>
        </a>

        <div className="wing-ledger__row">
          <span className="wing-ledger__idx">03</span>
          <div className="wing-ledger__copy">
            <h2>Rules of Procedure &amp; Guides</h2>
            <p>Coming soon — study materials and resolution templates are being compiled.</p>
          </div>
        </div>
      </div>

      <footer className="events-page__footer">
        <button type="button" className="events-page__back" onClick={onBackHome}>
          ← Return to home
        </button>
        <button type="button" className="contact-replay" onClick={onReplayPreloader}>
          Replay preloader
        </button>
      </footer>
    </div>
  );
}
