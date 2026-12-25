import { useEffect, useRef, useState } from "react";
import { UnEngravedEyes } from "./UnEngravedEyes";

interface StampConfig {
  variant: number;
  leftPct: number;
  rotateDeg: number;
  pStart: number;
  pEnd: number;
  scale: number;
  ink: string;
  /** True = passes IN FRONT of quote text (depth layering like Tuccio Studio!) */
  over?: boolean;
}

/**
 * 16 densely layered scroll-linked upward stamps inside the SAME 250svh scroll length:
 * - 10 stamps drift BELOW the quote text (z-index: 1, multiply)
 * - 6 stamps drift cleanly OVER the quote text (z-index: 3, subtle parchment stamp backing)
 */
const INK_SMOKED = "#344252";
const INK_SMOKED_MID = "#4a5d73";
const INK_VIOLET = "#51485f";
const INK_VIOLET_DEEP = "#393145";
const INK_INK = "#1e242b";

const SCROLL_STAMPS: StampConfig[] = [
  { variant: 2, leftPct: 12, rotateDeg: -9, pStart: 0.00, pEnd: 0.36, scale: 1.15, ink: INK_SMOKED },
  { variant: 1, leftPct: 84, rotateDeg: 8, pStart: 0.02, pEnd: 0.38, scale: 1.18, ink: INK_VIOLET_DEEP },
  { variant: 8, leftPct: 38, rotateDeg: -8, pStart: 0.07, pEnd: 0.43, scale: 1.08, ink: INK_VIOLET, over: true },
  { variant: 4, leftPct: 24, rotateDeg: 6, pStart: 0.11, pEnd: 0.47, scale: 1.12, ink: INK_SMOKED },
  { variant: 3, leftPct: 73, rotateDeg: -6, pStart: 0.15, pEnd: 0.51, scale: 1.16, ink: INK_SMOKED_MID },
  { variant: 9, leftPct: 10, rotateDeg: 7, pStart: 0.20, pEnd: 0.56, scale: 1.12, ink: INK_INK },
  { variant: 6, leftPct: 62, rotateDeg: 7, pStart: 0.22, pEnd: 0.58, scale: 1.08, ink: INK_SMOKED, over: true },
  { variant: 0, leftPct: 88, rotateDeg: -7, pStart: 0.24, pEnd: 0.60, scale: 1.16, ink: INK_VIOLET },
  { variant: 5, leftPct: 36, rotateDeg: 5, pStart: 0.29, pEnd: 0.65, scale: 1.14, ink: INK_SMOKED_MID, over: true },
  { variant: 7, leftPct: 16, rotateDeg: -8, pStart: 0.39, pEnd: 0.75, scale: 1.18, ink: INK_SMOKED },
  { variant: 1, leftPct: 78, rotateDeg: 9, pStart: 0.43, pEnd: 0.79, scale: 1.1, ink: INK_VIOLET },
  { variant: 2, leftPct: 48, rotateDeg: -5, pStart: 0.47, pEnd: 0.83, scale: 1.1, ink: INK_SMOKED, over: true },
  { variant: 0, leftPct: 26, rotateDeg: -6, pStart: 0.52, pEnd: 0.88, scale: 1.16, ink: INK_INK },
  { variant: 8, leftPct: 86, rotateDeg: 6, pStart: 0.56, pEnd: 0.92, scale: 1.1, ink: INK_SMOKED_MID, over: true },
  { variant: 3, leftPct: 64, rotateDeg: -7, pStart: 0.60, pEnd: 0.95, scale: 1.15, ink: INK_VIOLET, over: true },
  { variant: 4, leftPct: 14, rotateDeg: 5, pStart: 0.64, pEnd: 0.98, scale: 1.12, ink: INK_SMOKED },
];

/** Weathered diplomatic rubber-stamp stickers themed strictly to RNSIT MUNSoc (serif + archival mono, zero italics) */
function DiplomaticStamp({ variant, over }: { variant: number; over?: boolean }) {
  const bg = over ? "rgba(218, 204, 188, 0.9)" : "none";
  switch (variant) {
    case 0:
      return (
        <svg width="164" height="72" viewBox="0 0 164 72" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="158" height="66" rx="2" fill={bg} stroke="currentColor" strokeWidth="2.8" />
          <rect x="8" y="8" width="148" height="56" rx="1" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
          <text x="82" y="35" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="25" fontWeight="700" letterSpacing="1.2">RNSMUN&apos;26</text>
          <text x="82" y="54" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="9.2" letterSpacing="1.4">OCT 06–07 · BENGALURU</text>
        </svg>
      );
    case 1:
      return (
        <svg width="166" height="84" viewBox="0 0 166 84" fill="none" aria-hidden="true">
          <ellipse cx="83" cy="42" rx="79" ry="37" fill={bg} stroke="currentColor" strokeWidth="2.8" />
          <ellipse cx="83" cy="42" rx="72" ry="31" stroke="currentColor" strokeWidth="1" />
          <text x="83" y="39" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="24" fontWeight="600">Nexus 3.0</text>
          <text x="83" y="56" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8.8" letterSpacing="1.2">INTRA MUN · MAY 2026</text>
        </svg>
      );
    case 2:
      return (
        <svg width="148" height="68" viewBox="0 0 148 68" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="142" height="62" fill={bg} stroke="currentColor" strokeWidth="2.6" />
          <text x="74" y="33" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="26" fontWeight="700" letterSpacing="2">ATLAS</text>
          <text x="74" y="51" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" letterSpacing="1.1">WORLD AFFAIRS QUIZ</text>
        </svg>
      );
    case 3:
      return (
        <svg width="214" height="72" viewBox="0 0 214 72" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="208" height="66" rx="3" fill={bg} stroke="currentColor" strokeWidth="2.5" />
          <circle cx="28" cy="36" r="14" stroke="currentColor" strokeWidth="2" />
          <path d="M22 36c0-6 12-6 12 0M28 22v28M16 36h24" stroke="currentColor" strokeWidth="1.2" />
          <text x="126" y="33" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="15.5" fontWeight="700" letterSpacing="0.5">KADALEKAYI PARISHE</text>
          <text x="126" y="51" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" letterSpacing="1.1">ZERO WASTE · 10,587 BAGS</text>
        </svg>
      );
    case 4:
      return (
        <svg width="126" height="106" viewBox="0 0 126 106" fill="none" aria-hidden="true">
          <rect x="4" y="4" width="118" height="98" fill={bg} stroke="currentColor" strokeWidth="2.8" />
          <text x="63" y="42" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="30" fontWeight="700" letterSpacing="1.5">UNSC</text>
          <line x1="22" y1="53" x2="104" y2="53" stroke="currentColor" strokeWidth="1.2" />
          <text x="63" y="72" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8.3" letterSpacing="1.1">SECURITY</text>
          <text x="63" y="86" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8.3" letterSpacing="1.1">COUNCIL</text>
        </svg>
      );
    case 5:
      return (
        <svg width="154" height="74" viewBox="0 0 154 74" fill="none" aria-hidden="true">
          <ellipse cx="77" cy="37" rx="73" ry="33" fill={bg} stroke="currentColor" strokeWidth="2.4" strokeDasharray="5 2" />
          <text x="77" y="34" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="22" fontWeight="700" letterSpacing="1.2">QLUE CLUB</text>
          <text x="77" y="51" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8.2" letterSpacing="1.2">QUIZ WING · EST. 2026</text>
        </svg>
      );
    case 6:
      return (
        <svg width="156" height="68" viewBox="0 0 156 68" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="150" height="62" fill={bg} stroke="currentColor" strokeWidth="2.6" />
          <text x="78" y="32" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="23" fontWeight="700" letterSpacing="1">LOK SABHA</text>
          <text x="78" y="50" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8.4" letterSpacing="1.1">DISEC · UNHRC · IP</text>
        </svg>
      );
    case 8:
      return (
        <svg width="138" height="76" viewBox="0 0 138 76" fill="none" aria-hidden="true">
          <circle cx="69" cy="38" r="34" fill={bg} stroke="currentColor" strokeWidth="2.5" />
          <circle cx="69" cy="38" r="28" stroke="currentColor" strokeWidth="1" strokeDasharray="3 2" />
          <text x="69" y="36" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="19" fontWeight="700" letterSpacing="1.5">DISEC</text>
          <text x="69" y="50" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="7.2" letterSpacing="0.9">UNGA FIRST</text>
        </svg>
      );
    case 9:
      return (
        <svg width="160" height="66" viewBox="0 0 160 66" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="154" height="60" rx="28" fill={bg} stroke="currentColor" strokeWidth="2.4" />
          <text x="80" y="32" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="22" fontWeight="600" letterSpacing="0.8">Press Corps</text>
          <text x="80" y="48" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8" letterSpacing="1.2">DISPATCH · RNSIT</text>
        </svg>
      );
    default:
      return (
        <svg width="166" height="70" viewBox="0 0 166 70" fill="none" aria-hidden="true">
          <rect x="3" y="3" width="160" height="64" rx="2" fill={bg} stroke="currentColor" strokeWidth="2.6" />
          <text x="83" y="33" textAnchor="middle" fill="currentColor" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="20" fontWeight="700" letterSpacing="1.2">RNSIT MUNSOC</text>
          <text x="83" y="51" textAnchor="middle" fill="currentColor" fontFamily="IBM Plex Mono, monospace" fontSize="8.5" letterSpacing="1.4">EST. 2023 · RNSIT</text>
        </svg>
      );
  }
}

const WORDMARK_LETTERS = Array.from("RNSIT MUNSoc");

export function ContactSection() {
  const trackRef = useRef<HTMLElement | null>(null);
  const quoteInnerRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const stampRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [inspectedLetter, setInspectedLetter] = useState<{
    idx: number;
    ch: string;
    w: number;
    h: number;
  } | null>(null);

  // Scroll-linked upward stamps + footer quote blur
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let smoothedP = 0;
    let rafId = 0;

    const tick = () => {
      const track = trackRef.current;
      const footer = footerRef.current;

      if (track) {
        const rect = track.getBoundingClientRect();
        const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
        const rawP = Math.max(0, Math.min(1, -rect.top / scrollable));
        smoothedP += (rawP - smoothedP) * (reduced ? 1 : 0.16);
        if (Math.abs(rawP - smoothedP) < 0.0005) smoothedP = rawP;

        for (let i = 0; i < SCROLL_STAMPS.length; i++) {
          const el = stampRefs.current[i];
          if (!el) continue;
          const cfg = SCROLL_STAMPS[i];
          const local = (smoothedP - cfg.pStart) / Math.max(0.01, cfg.pEnd - cfg.pStart);

          if (local <= 0 || local >= 1) {
            el.style.opacity = "0";
            el.style.visibility = "hidden";
            continue;
          }

          const yVh = 66 - local * 132;
          const rot = cfg.rotateDeg + (local - 0.5) * 10;
          const fadeIn = Math.min(1, local / 0.12);
          const fadeOut = Math.min(1, (1 - local) / 0.15);
          const opacity = Math.min(fadeIn, fadeOut) * (cfg.over ? 0.94 : 0.88);

          el.style.visibility = "visible";
          el.style.opacity = opacity.toFixed(3);
          el.style.transform = `translate3d(-50%, calc(-50% + ${yVh.toFixed(2)}vh), 0) rotate(${rot.toFixed(1)}deg) scale(${cfg.scale})`;
        }
      }

      if (footer && quoteInnerRef.current) {
        const fRect = footer.getBoundingClientRect();
        const overlap = Math.max(
          0,
          Math.min(1, (window.innerHeight - fRect.top) / Math.max(1, fRect.height))
        );
        const blurPx = reduced ? 0 : overlap * 6.5;
        quoteInnerRef.current.style.filter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : "none";
        quoteInnerRef.current.style.opacity = (1 - overlap * 0.48).toFixed(3);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleLetterEnter = (
    idx: number,
    ch: string,
    el: HTMLSpanElement | null
  ) => {
    if (!el || ch === " ") return;
    const r = el.getBoundingClientRect();
    setInspectedLetter({
      idx,
      ch,
      w: Math.round(r.width),
      h: Math.round(r.height),
    });
  };

  return (
    <div id="contact" className="tuccio-ending">
      {/* Shared distressed SVG ink filter so stamps look pressed straight into lime plaster */}
      <svg className="tuccio-svg-defs" aria-hidden="true">
        <defs>
          <filter id="munStampDistress" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.9" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* 1. Pinned Quote Stage (layered stamps BOTH beneath AND over the quote!) */}
      <section
        ref={trackRef}
        className="tuccio-quote-track"
        aria-label="Society quote and scroll stamps"
      >
        <div className="tuccio-quote-sticky">
          <div className="tuccio-dotted-cols" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>

          {/* Layer BELOW quote text (z-index: 1) */}
          <div className="tuccio-stamps-layer tuccio-stamps-layer--under" aria-hidden="true">
            {SCROLL_STAMPS.map((cfg, i) =>
              cfg.over ? null : (
                <div
                  key={i}
                  ref={(el) => {
                    stampRefs.current[i] = el;
                  }}
                  className="tuccio-stamp"
                  style={{ left: `${cfg.leftPct}%`, top: "50%", color: cfg.ink }}
                >
                  <DiplomaticStamp variant={cfg.variant} />
                </div>
              )
            )}
          </div>

          <div ref={quoteInnerRef} className="tuccio-quote-band__inner">
            <p className="tuccio-quote-band__text">
              From conferences to community initiatives,{" "}
              <span className="tuccio-quote-accent">RNSIT MUNSoc</span> brings
              curious minds together. Our members explore, question,
              collaborate, and create. Different interests, one community: a
              belief that every student voice matters.
            </p>
          </div>

          {/* Layer OVER quote text (z-index: 3) */}
          <div className="tuccio-stamps-layer tuccio-stamps-layer--over" aria-hidden="true">
            {SCROLL_STAMPS.map((cfg, i) =>
              cfg.over ? (
                <div
                  key={i}
                  ref={(el) => {
                    stampRefs.current[i] = el;
                  }}
                  className="tuccio-stamp tuccio-stamp--over"
                  style={{ left: `${cfg.leftPct}%`, top: "50%", color: cfg.ink }}
                >
                  <DiplomaticStamp variant={cfg.variant} over />
                </div>
              ) : null
            )}
          </div>
        </div>
      </section>

      {/* 2. Compact Dotted-Grid Footer */}
      <footer ref={footerRef} className="tuccio-footer" aria-label="Footer">
        <div className="tuccio-dotted-cols" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>

        {/* Top 3-column architectural row with Engraved UN Celestial Globe Eyes */}
        <div className="tuccio-footer__top">
          <div className="tuccio-footer__cell tuccio-footer__cell--meta">
            <span className="tuccio-mono-note">RNSIT · EST. 2023</span>
            <span className="tuccio-mono-note">BENGALURU, INDIA</span>
          </div>

          <div className="tuccio-footer__cell tuccio-footer__cell--eyes">
            <UnEngravedEyes />
          </div>

          <div className="tuccio-footer__cell tuccio-footer__cell--tagline">
            <p className="tuccio-distressed-tagline">
              DEBATE TO MEAN SOMETHING
            </p>
          </div>
        </div>

        {/* Social & Email links ONLY (navbar already handles site pages) */}
        <nav className="tuccio-footer__nav" aria-label="Social and Contact Links">
          <a
            href="https://www.instagram.com/rnsit.mun/"
            target="_blank"
            rel="noopener noreferrer"
            className="tuccio-bracket-link"
          >
            [ instagram ]
          </a>
          <a
            href="https://www.linkedin.com/company/rnsit-mun-society"
            target="_blank"
            rel="noopener noreferrer"
            className="tuccio-bracket-link"
          >
            [ linkedin ]
          </a>
          <a
            href="mailto:mun@rnsit.ac.in"
            className="tuccio-bracket-link"
          >
            [ mun@rnsit.ac.in ]
          </a>
        </nav>

        {/* Massive Blueprint-Inspectable Wordmark */}
        <div
          className="tuccio-wordmark-wrap"
          onMouseLeave={() => setInspectedLetter(null)}
        >
          <p className="tuccio-wordmark" aria-label="RNSIT MUNSoc">
            {WORDMARK_LETTERS.map((ch, idx) => {
              if (ch === " ") {
                return (
                  <span key={`sp-${idx}`} className="tuccio-wordmark__space">
                    {"\u00A0"}
                  </span>
                );
              }
              const isInspected = inspectedLetter?.idx === idx;
              return (
                <span
                  key={`${ch}-${idx}`}
                  className={`tuccio-letter ${isInspected ? "is-inspected" : ""}`}
                  onMouseEnter={(e) => handleLetterEnter(idx, ch, e.currentTarget)}
                >
                  {isInspected && inspectedLetter && (
                    <span className="tuccio-letter__box" aria-hidden="true">
                      <span className="tuccio-letter__dim">
                        {inspectedLetter.ch} · {inspectedLetter.w} × {inspectedLetter.h} px
                      </span>
                      <i className="tuccio-handle tl" />
                      <i className="tuccio-handle tr" />
                      <i className="tuccio-handle bl" />
                      <i className="tuccio-handle br" />
                    </span>
                  )}
                  <span className="tuccio-letter__glyph">{ch}</span>
                </span>
              );
            })}
          </p>
        </div>

        {/* Clean bottom line */}
        <div className="tuccio-footer__bottom">
          <span>© {new Date().getFullYear()} RNSIT MUNSoc</span>
          <span>RNS Institute of Technology · Bengaluru</span>
        </div>
      </footer>
    </div>
  );
}
