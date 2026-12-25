import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { EVENTS_LIST, SOCIETY_COPY } from "../data/societyData";
import {
  CurvedEventsCanvas,
  type CurvedCardState,
  type CurvedEventsCanvasHandle,
} from "./CurvedEventsCanvas";

gsap.registerPlugin(ScrollTrigger);

interface HeroEventsShowcaseProps {
  visible: boolean;
  onOpenEventsPage: () => void;
  onSkipToAbout: () => void;
}

const GAP_GLYPHS: Array<{ color: string; label: string; d: string; len: number }> = [
  {
    color: "#344252",
    label: "Scales",
    // Iconic diplomatic Scales of Justice (01 RNSMUN -> 02 Nexus)
    d: "M92 40 V136 M62 136 H122 M44 56 H140 M44 56 L28 98 H60 L44 56 M140 56 L124 98 H156 L140 56 M92 40 A7 7 0 1 0 92 26 A7 7 0 1 0 92 40 Z",
    len: 720,
  },
  {
    color: "#4a5d73",
    label: "Globe",
    // Clean UN azimuthal globe with latitude & longitude arcs (02 Nexus -> 03 Atlas)
    d: "M92 34 A56 56 0 1 0 92 146 A56 56 0 1 0 92 34 Z M36 90 H148 M92 34 V146 M92 34 C66 52, 66 128, 92 146 M92 34 C118 52, 118 128, 92 146 M46 64 C74 74, 110 74, 138 64 M46 116 C74 106, 110 106, 138 116",
    len: 980,
  },
  {
    color: "#51485f",
    label: "Charter",
    // Open UN Charter / World Affairs Atlas book (03 Atlas -> 04 Kadalekayi Parishe)
    d: "M92 56 C74 46, 52 46, 34 56 V126 C52 116, 74 116, 92 126 C110 116, 132 116, 150 126 V56 C132 46, 110 46, 92 56 Z M92 56 V126 M48 74 C60 69, 70 69, 80 74 M48 92 C60 87, 70 87, 80 92 M104 74 C114 69, 124 69, 136 74 M104 92 C114 87, 124 87, 136 92",
    len: 720,
  },
  {
    color: "#393145",
    label: "Olive",
    // UN olive branch sprig symbolizing peace & sustainability (04 Parishe -> View All)
    d: "M48 136 C74 114, 104 84, 134 40 M76 114 C60 112, 52 100, 62 88 C74 88, 82 100, 76 114 Z M96 92 C80 88, 76 74, 86 64 C98 66, 104 78, 96 92 Z M116 68 C104 62, 102 48, 114 40 C124 44, 126 56, 116 68 Z M86 106 C100 114, 114 110, 118 98 C106 94, 94 98, 86 106 Z M108 82 C122 86, 134 80, 136 68 C124 66, 114 72, 108 82 Z",
    len: 590,
  },
];

const TOTAL_SLIDES = EVENTS_LIST.length + 1; // 4 events + View All Events card

export function HeroEventsShowcase({
  visible,
  onOpenEventsPage,
  onSkipToAbout,
}: HeroEventsShowcaseProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<CurvedEventsCanvasHandle | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const glyphPathRefs = useRef<Array<SVGPathElement | null>>([]);
  const glyphLenRefs = useRef<Array<number>>([]);
  const glyphWrapRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressLineRef = useRef<SVGPathElement | null>(null);
  const counterRef = useRef<HTMLSpanElement | null>(null);
  const cueRef = useRef<HTMLParagraphElement | null>(null);
  const sealRingRef = useRef<SVGSVGElement | null>(null);

  const [webglReady, setWebglReady] = useState(false);

  // Subtle archival postmark seal rotates gently with scroll via GSAP ScrollTrigger
  useEffect(() => {
    const section = sectionRef.current;
    const seal = sealRingRef.current;
    if (!section || !seal) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.to(seal, {
        rotate: 110,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.4,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const images = useMemo(() => EVENTS_LIST.map((e) => e.image), []);

  const handleCanvasReady = useCallback((ready: boolean) => {
    setWebglReady(ready);
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let smoothed = 0;
    let prevSmoothed = 0;
    let rafId = 0;
    let lastCounter = 1;

    const update = () => {
      const section = sectionRef.current;
      const stage = stageRef.current;
      if (!section || !stage) {
        rafId = window.requestAnimationFrame(update);
        return;
      }

      const rect = section.getBoundingClientRect();
      const stageH = stage.clientHeight || window.innerHeight;
      const stageW = stage.clientWidth || window.innerWidth;
      const scrollable = Math.max(1, section.offsetHeight - stageH);
      const rawProgress = Math.max(0, Math.min(1, -rect.top / scrollable));

      const lerpFactor = reducedMotion ? 1 : 0.14;
      prevSmoothed = smoothed;
      smoothed += (rawProgress - smoothed) * lerpFactor;
      if (Math.abs(rawProgress - smoothed) < 0.0004) {
        smoothed = rawProgress;
      }

      const velocity = reducedMotion
        ? 0
        : Math.max(-1.4, Math.min(1.4, (smoothed - prevSmoothed) * 42));
      const slideFloat = smoothed * (TOTAL_SLIDES - 1);

      const isMobile = stageW < 768;
      const isCompactH = stageH < 760;

      // Carefully proportioned so the shifted-up Hero copy + Event card + top date strip + bottom counter
      // ALL sit crisply inside the very first viewport with generous open plaster around them.
      const cardW = isMobile
        ? Math.min(stageW * 0.84, 336)
        : Math.min(stageW * 0.42, isCompactH ? 500 : 590);
      const cardH = Math.round(cardW * (isMobile ? 0.6 : 0.54));
      const baseSpacing = isMobile ? stageW * 0.96 : cardW * 1.18;
      const gapBloom = isMobile ? 42 : Math.min(stageW * 0.15, 220);

      // WebGL Y is positive UP. Shift cards cleanly into the lower hero band below the text.
      const centerShiftY = isMobile ? -42 : isCompactH ? -48 : -50;

      const states: CurvedCardState[] = [];

      for (let i = 0; i < TOTAL_SLIDES; i++) {
        const delta = i - slideFloat;
        const absD = Math.abs(delta);
        const clampedD = Math.max(-1.4, Math.min(1.4, delta));

        // Bloom outward mid-transition to reveal hand-drawn SVG calligraphic stroke
        const bloom = Math.sin(Math.min(1, absD) * Math.PI) * gapBloom * (delta >= 0 ? 1 : -1);
        const x = delta * baseSpacing + bloom;
        const scale = 1 - Math.min(absD, 1.2) * (isMobile ? 0.08 : 0.14);
        const w = cardW * scale;
        const h = cardH * scale;

        const y = centerShiftY + absD * absD * (isMobile ? 4 : 10) * (delta >= 0 ? 1 : -0.35);
        const rotDeg = reducedMotion ? 0 : -clampedD * 2.5 - velocity * 1.7;
        const rotRad = (rotDeg * Math.PI) / 180;

        // Flat & razor-sharp when settled at center; liquid cylindrical bow while gliding
        const positionArch = delta >= 0 ? Math.min(absD, 1) * 16 : -Math.min(absD, 1) * 14;
        const velArch = velocity * 26;
        const bend = reducedMotion ? 0 : (positionArch * 0.55 + velArch) * (isMobile ? 0.6 : 1);
        const skewY = reducedMotion ? 0 : clampedD * 13 + velocity * 11;

        const opacity = absD > 1.38 ? 0 : 1;

        if (i < EVENTS_LIST.length) {
          states[i] = {
            x,
            y,
            width: w,
            height: h,
            rotation: rotRad,
            bend,
            skewY,
            opacity,
          };
        }

        const domEl = cardRefs.current[i];
        if (domEl) {
          const domY = -y;
          const isViewAll = i === EVENTS_LIST.length;
          const metaH = isViewAll ? 0 : 78;
          domEl.style.width = `${w.toFixed(1)}px`;
          domEl.style.height = `${(h + metaH).toFixed(1)}px`;
          domEl.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${(domY + metaH * 0.5).toFixed(1)}px), 0) rotate(${rotDeg.toFixed(2)}deg)`;
          domEl.style.opacity = opacity > 0 ? "1" : "0";
          domEl.style.pointerEvents = absD < 0.72 ? "auto" : "none";

          const metaEl = domEl.querySelector(".event-slide__meta") as HTMLElement | null;
          if (metaEl) {
            const metaAlpha = Math.max(0.28, 1 - Math.max(0, absD - 0.14) * 1.1);
            metaEl.style.opacity = metaAlpha.toFixed(3);
          }

          const imgWrap = domEl.querySelector(".event-slide__media") as HTMLElement | null;
          if (imgWrap) {
            imgWrap.style.height = `${h.toFixed(1)}px`;
          }
        }
      }

      if (canvasRef.current) {
        canvasRef.current.render(states);
      }

      for (let g = 0; g < GAP_GLYPHS.length; g++) {
        const wrap = glyphWrapRefs.current[g];
        const path = glyphPathRefs.current[g];
        if (!wrap || !path) continue;
        const center = g + 0.5;
        const dist = slideFloat - center;
        // Visible ONLY inside the open gap between two cards (0.00 whenever a card is settled!)
        const vis = Math.max(0, 1 - Math.abs(dist) / 0.28);
        const gx = -dist * (baseSpacing * 0.12);
        wrap.style.opacity = vis.toFixed(3);
        wrap.style.transform = `translate3d(calc(-50% + ${gx.toFixed(1)}px), calc(-50% + ${(-centerShiftY).toFixed(1)}px), 0) scale(${(0.88 + vis * 0.12).toFixed(3)})`;
        // Draw smoothly across [g + 0.22, g + 0.58] using exact measured path length (no repeat!)
        const drawProgress = Math.max(0, Math.min(1, (slideFloat - (g + 0.22)) / 0.36));
        let len = glyphLenRefs.current[g];
        if (!len) {
          len = Math.ceil(path.getTotalLength()) + 4;
          glyphLenRefs.current[g] = len;
          path.style.strokeDasharray = `${len}`;
        }
        path.style.strokeDashoffset = `${(len * (1 - drawProgress)).toFixed(1)}`;
      }

      const activeIdx = Math.min(TOTAL_SLIDES, Math.max(1, Math.round(slideFloat) + 1));
      if (activeIdx !== lastCounter && counterRef.current) {
        lastCounter = activeIdx;
        counterRef.current.textContent = String(activeIdx).padStart(2, "0");
      }
      if (progressLineRef.current) {
        const totalLen = 148;
        const fill = Math.max(0.08, smoothed);
        progressLineRef.current.style.strokeDashoffset = `${(totalLen * (1 - fill)).toFixed(1)}`;
      }
      if (cueRef.current) {
        cueRef.current.style.opacity = slideFloat > TOTAL_SLIDES - 1.35 ? "0.35" : "0.92";
      }

      rafId = window.requestAnimationFrame(update);
    };

    rafId = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div id="hero" className="events-wrapper">
      <section
        ref={sectionRef}
        className="hero-events-track"
        aria-label="RNS MUN Society Hero and Events"
      >
        <div ref={stageRef} className="hero-events-stage">
          {/* Upper Hero Band — subtle archival postmark seal rotates gently on scroll */}
          <div className={`hero-top-copy ${visible ? "hero-top-copy--visible" : ""}`}>
            <svg
              ref={sealRingRef}
              className="hero-postmark-seal"
              width="124"
              height="124"
              viewBox="0 0 124 124"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <path
                  id="heroSealArc"
                  d="M62 62 m-46 0 a46 46 0 1 1 92 0 a46 46 0 1 1 -92 0"
                />
              </defs>
              <circle cx="62" cy="62" r="56" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
              <circle cx="62" cy="62" r="34" stroke="currentColor" strokeWidth="0.9" />
              <path d="M62 32v6M62 86v6M32 62h6M86 62h6" stroke="currentColor" strokeWidth="0.9" />
              <text
                fill="currentColor"
                fontFamily="IBM Plex Mono, monospace"
                fontSize="7.4"
                letterSpacing="2.2"
              >
                <textPath href="#heroSealArc" startOffset="2%">
                  RNSIT MUNSOC · BENGALURU · EST 2023 ·
                </textPath>
              </text>
            </svg>
            <p className="hero-top-copy__eyebrow">{SOCIETY_COPY.eyebrow}</p>
            <h1 className="hero-top-copy__title">
              RNS <span className="hero-title-mun">MUN</span> Society
            </h1>
            <p className="hero-top-copy__mission">
              {SOCIETY_COPY.missionLines[0]} {SOCIETY_COPY.missionLines[1]}
            </p>
          </div>

          {/* Transparent WebGL layer carrying the 4 crisp curved event plates */}
          <CurvedEventsCanvas
            ref={canvasRef}
            images={images}
            onReady={handleCanvasReady}
          />

          {/* Inter-card hand-drawn meaningful UN / MUN emblem icons */}
          <div className="events-glyphs" aria-hidden="true">
            {GAP_GLYPHS.map((glyph, idx) => (
              <div
                key={idx}
                ref={(el) => {
                  glyphWrapRefs.current[idx] = el;
                }}
                className="events-glyph"
              >
                <svg width="184" height="176" viewBox="0 0 184 176" fill="none">
                  <path
                    ref={(el) => {
                      glyphPathRefs.current[idx] = el;
                    }}
                    d={glyph.d}
                    stroke={glyph.color}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={glyph.len}
                    strokeDashoffset={glyph.len}
                  />
                </svg>
              </div>
            ))}
          </div>

          {/* 4 Event Cards (RNSMUN'26, Nexus 3.0, Atlas, Kadalekayi Parishe) + View All Card */}
          <div className="events-cards-layer">
            {EVENTS_LIST.map((ev, i) => (
              <a
                key={ev.id}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
                href={ev.href}
                target="_blank"
                rel="noopener noreferrer"
                data-event-slug={ev.id}
                className="event-slide"
                aria-label={`${ev.title} — ${ev.dateLabel} (${ev.edition})`}
              >
                <span
                  className={`event-slide__media ${webglReady ? "event-slide__media--webgl" : ""}`}
                >
                  <img src={ev.image} alt={ev.imageAlt} draggable={false} />
                  {/* Crisp date & status strip directly on the TOP edge of each event card */}
                  <span className="event-slide__top-badges">
                    <span className="event-date-pill">{ev.dateLabel}</span>
                    <span className="event-status-pill">{ev.statusLabel}</span>
                  </span>
                </span>

                <span className="event-slide__meta">
                  <span className="event-slide__copy">
                    <span className="event-slide__title">{ev.title}</span>
                    <span className="event-slide__sub">
                      {ev.edition} <span className="event-slide__sep">|</span> {ev.highlightMeta}
                    </span>
                  </span>
                  <svg
                    className="event-slide__arrow"
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M4.5 13.5L13.5 4.5M7 4.5h6.5V11"
                      stroke="currentColor"
                      strokeWidth="1.45"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </a>
            ))}

            {/* Final View All Events Card directly at the end of the horizontal showcase */}
            <button
              ref={(el) => {
                cardRefs.current[EVENTS_LIST.length] = el;
              }}
              type="button"
              className="event-slide event-slide--viewall"
              onClick={onOpenEventsPage}
            >
              <span className="viewall-card__inner">
                <span className="viewall-card__eyebrow">Event Archive</span>
                <span className="viewall-card__title">View All Events</span>
                <span className="viewall-card__sub">
                  RNSMUN&apos;26, Nexus 3.0, Atlas &amp; Plastic-Free Kadalekayi Parishe
                </span>
                <span className="viewall-card__cta">
                  Open events page
                  <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                    <path
                      d="M4.5 13.5L13.5 4.5M7 4.5h6.5V11"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </span>
            </button>
          </div>

          {/* Bottom edge bar: 01 ~~~ 05 counter | scroll cue | skip to about */}
          <div className="events-stage__bottom">
            <div className="events-counter">
              <span ref={counterRef} className="events-counter__current">
                01
              </span>
              <svg
                className="events-counter__line"
                width="148"
                height="12"
                viewBox="0 0 148 12"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M2 7 C28 5, 58 8, 86 6 C112 4.5, 130 6.8, 146 5.5"
                  stroke="rgba(20, 17, 16, 0.28)"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                />
                <path
                  ref={progressLineRef}
                  d="M2 7 C28 5, 58 8, 86 6 C112 4.5, 130 6.8, 146 5.5"
                  stroke="#51485f"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeDasharray="148"
                  strokeDashoffset="136"
                />
              </svg>
              <span className="events-counter__total">
                {String(TOTAL_SLIDES).padStart(2, "0")}
              </span>
            </div>

            <p ref={cueRef} className="events-stage__cue">
              Scroll to explore events
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path
                  d="M6 2v8M3 7l3 3 3-3"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </p>

            <div className="events-stage__skip-wrap">
              <button
                type="button"
                className="events-stage__skip"
                onClick={onSkipToAbout}
              >
                Skip to about
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path
                    d="M2.5 2.5l7 7M9.5 4v5.5H4"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
