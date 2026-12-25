import { useState } from "react";
import { EVENTS_LIST, type MunEventItem } from "../data/societyData";

interface EventsPageProps {
  onBackHome: () => void;
  onReplayPreloader: () => void;
}

const CATEGORIES: Array<"All" | MunEventItem["category"]> = ["All", "MUN", "Quiz", "Impact"];

export function EventsPage({ onBackHome, onReplayPreloader }: EventsPageProps) {
  const [filter, setFilter] = useState<"All" | MunEventItem["category"]>("All");

  const filtered =
    filter === "All" ? EVENTS_LIST : EVENTS_LIST.filter((e) => e.category === filter);

  return (
    <div className="events-page">
      <header className="events-page__hero">
        <button type="button" className="events-page__back" onClick={onBackHome}>
          ← Back to home
        </button>

        <p className="section-eyebrow">RNSIT MUNSoc · Calendar</p>
        <h1 className="events-page__title">Events</h1>
        <p className="events-page__sub">
          Conferences, intra-college councils, intercollegiate quizzes, and campus sustainability drives.
        </p>

        <div className="events-page__filters" role="tablist" aria-label="Filter events">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={filter === cat}
              className={`events-filter-btn ${filter === cat ? "is-active" : ""}`}
              onClick={() => setFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      <div className="events-page__list">
        {filtered.map((ev) => (
          <a
            key={ev.id}
            href={ev.href}
            target="_blank"
            rel="noopener noreferrer"
            className="events-page__row"
          >
            <div className="events-page__thumb">
              <img src={ev.image} alt={ev.imageAlt} loading="lazy" />
              <span className="event-slide__top-badges">
                <span className="event-date-pill">{ev.dateLabel}</span>
                <span className="event-status-pill">{ev.statusLabel}</span>
              </span>
            </div>

            <div className="events-page__info">
              <span className="events-page__idx">
                {ev.indexLabel} · {ev.edition} · {ev.location}
              </span>
              <h2>{ev.title}</h2>
              <p>{ev.summary}</p>
              <span className="events-page__meta-line">{ev.highlightMeta}</span>
              <span className="events-page__link-hint">
                {ev.linkLabel} ↗
              </span>
            </div>
          </a>
        ))}
      </div>

      <footer className="events-page__footer">
        <button type="button" className="events-page__back" onClick={onBackHome}>
          ← Return to landing page
        </button>
        <button type="button" className="contact-replay" onClick={onReplayPreloader}>
          Replay preloader
        </button>
      </footer>
    </div>
  );
}
