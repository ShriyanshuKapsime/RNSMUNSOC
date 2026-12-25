import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SOCIETY_COPY } from "../data/societyData";

gsap.registerPlugin(ScrollTrigger);

interface JourneySlide {
  year: string;
  indexLabel: string;
  title: string;
  note: string;
  tag: string;
  image: string;
  imageAlt: string;
}

const JOURNEY_SLIDES: JourneySlide[] = [
  {
    year: "2023",
    indexLabel: "01",
    title: SOCIETY_COPY.historyMilestones[0].title,
    note: SOCIETY_COPY.historyMilestones[0].note,
    tag: "Inauguration",
    image: "/photos/journey/inauguration-2023.jpg",
    imageAlt: "Founding RNSIT MUNSoc inauguration ceremony group photograph",
  },
  {
    year: "2024",
    indexLabel: "02",
    title: SOCIETY_COPY.historyMilestones[1].title,
    note: SOCIETY_COPY.historyMilestones[1].note,
    tag: "Nexus 1.0",
    image: "/photos/journey/nexus-1-2024.jpg",
    imageAlt: "RNSIT MUNSoc organizing team with committee gavel during Nexus 1.0",
  },
  {
    year: "2025",
    indexLabel: "03",
    title: SOCIETY_COPY.historyMilestones[2].title,
    note: SOCIETY_COPY.historyMilestones[2].note,
    tag: "Expansion",
    image: "/photos/drive/stormwater-audits-01.jpg",
    imageAlt: "RNSIT MUNSoc members during a stormwater audit campus initiative",
  },
  {
    year: "2026",
    indexLabel: "04",
    title: SOCIETY_COPY.historyMilestones[3].title,
    note: SOCIETY_COPY.historyMilestones[3].note,
    tag: "RNSMUN'26",
    image: "/photos/journey/rnsmun-2026.jpg",
    imageAlt: "RNSIT MUNSoc core team on stage behind RNSMUN 2026 block letters",
  },
];

const TOTAL = JOURNEY_SLIDES.length;

export function AboutSection() {
  const trackRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const titleRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const barFillRef = useRef<HTMLSpanElement | null>(null);
  const sealRef = useRef<SVGSVGElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Subtle archival chronicle seal turns smoothly with scroll progress via GSAP ScrollTrigger
  useEffect(() => {
    const track = trackRef.current;
    const seal = sealRef.current;
    if (!track || !seal) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      gsap.to(seal, {
        rotate: 90,
        ease: "none",
        scrollTrigger: {
          trigger: track,
          start: "top bottom",
          end: "bottom top",
          scrub: 0.45,
        },
      });
    }, track);

    return () => ctx.revert();
  }, []);

  // Scroll-linked pinned horizontal carousel physics (smooth damped rAF)
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let smoothedP = 0;
    let rafId = 0;
    let lastActive = 0;

    const tick = () => {
      const track = trackRef.current;
      if (!track) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const rawP = Math.max(0, Math.min(1, -rect.top / scrollable));

      smoothedP += (rawP - smoothedP) * (reduced ? 1 : 0.14);
      if (Math.abs(rawP - smoothedP) < 0.0004) smoothedP = rawP;

      const slideFloat = smoothedP * (TOTAL - 1);
      const isNarrow = window.innerWidth < 900;
      const stepPx = isNarrow
        ? Math.min(window.innerWidth * 0.88, 360)
        : Math.min(window.innerWidth * 0.36, 470);

      for (let i = 0; i < TOTAL; i++) {
        const delta = i - slideFloat;
        const absD = Math.abs(delta);

        const card = cardRefs.current[i];
        if (card) {
          const tx = delta * stepPx;
          const scale = 1 - Math.min(absD, 1.4) * 0.16;
          const opacity = Math.max(0.0, 1 - Math.max(0, absD - 0.32) * 0.92);
          const ty = absD * (isNarrow ? 6 : 16);
          card.style.transform = `translate3d(calc(-50% + ${tx.toFixed(1)}px), calc(-50% + ${ty.toFixed(1)}px), 0) scale(${scale.toFixed(3)})`;
          card.style.opacity = opacity.toFixed(3);
          card.style.zIndex = String(Math.round(20 - absD * 6));
          card.style.pointerEvents = absD < 0.55 ? "auto" : "none";
        }

        const tEl = titleRefs.current[i];
        if (tEl) {
          const tx = delta * (stepPx * 0.88);
          const tAlpha = Math.max(0.14, 1 - absD * 0.72);
          tEl.style.transform = `translate3d(calc(-50% + ${tx.toFixed(1)}px), 0, 0)`;
          tEl.style.opacity = tAlpha.toFixed(3);
        }
      }

      if (barFillRef.current) {
        const fillPct = Math.max(6, smoothedP * 100);
        barFillRef.current.style.transform = `scaleX(${(fillPct / 100).toFixed(3)})`;
      }

      const nearest = Math.min(TOTAL - 1, Math.max(0, Math.round(slideFloat)));
      if (nearest !== lastActive) {
        lastActive = nearest;
        setActiveIndex(nearest);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const jumpToChapter = (idx: number) => {
    const track = trackRef.current;
    if (!track) return;
    const top = track.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const targetY = top + (idx / (TOTAL - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const active = JOURNEY_SLIDES[activeIndex];

  return (
    <section
      ref={trackRef}
      id="about"
      className="about-pin-track"
      aria-labelledby="about-heading"
    >
      <div className="about-pin-sticky">
        <div className="about-pin-grid">
          {/* LEFT: Pinned Rich Editorial About Column */}
          <div className="about-pin-left">
            <svg
              ref={sealRef}
              className="about-watermark-seal"
              width="210"
              height="210"
              viewBox="0 0 210 210"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="105" cy="105" r="96" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
              <circle cx="105" cy="105" r="76" stroke="currentColor" strokeWidth="0.9" />
              <ellipse cx="105" cy="105" rx="76" ry="32" stroke="currentColor" strokeWidth="0.8" />
              <ellipse cx="105" cy="105" rx="32" ry="76" stroke="currentColor" strokeWidth="0.8" />
              <line x1="29" y1="105" x2="181" y2="105" stroke="currentColor" strokeWidth="0.8" />
              <line x1="105" y1="29" x2="105" y2="181" stroke="currentColor" strokeWidth="0.8" />
            </svg>
            <div className="about-pin-left__top">
              <p className="about-pin-eyebrow">Society &amp; Mandate</p>
              <h2 id="about-heading" className="about-pin-title">
                {SOCIETY_COPY.aboutHeading}
              </h2>
              <p className="about-pin-lead">
                Founded at RNS Institute of Technology in 2023, RNSIT Model
                United Nations Society is a student-run home for diplomacy,
                structured debate, research, and public speaking, welcoming
                first-time delegates and seasoned chairs alike.
              </p>
              <p className="about-pin-body">
                Across six specialized wings:{" "}
                <span className="about-wing-mark">Delegation &amp; Debate</span>,{" "}
                <span className="about-wing-mark">Design</span>,{" "}
                <span className="about-wing-mark">Photography &amp; Video</span>,{" "}
                <span className="about-wing-mark">Documentation</span>,{" "}
                <span className="about-wing-mark">Technical</span>, and{" "}
                <span className="about-wing-mark">Social Media</span>. We have
                hosted 10+ events, including weekly mock councils, intra- and
                inter-collegiate conferences, world-affairs quizzes, and
                community drives that turn curiosity into real-world impact.
              </p>
            </div>

            <div className="about-pin-left__bottom">
              <dl className="about-pin-stats">
                {SOCIETY_COPY.stats.map((s) => (
                  <div key={s.label}>
                    <dd>{s.value}</dd>
                    <dt>{s.label}</dt>
                  </div>
                ))}
              </dl>

              <div className="about-pin-progress">
                <div className="about-pin-progress__meta">
                  <span className="about-pin-progress__idx">
                    {active.indexLabel} / {String(TOTAL).padStart(2, "0")}
                  </span>
                  <span className="about-pin-progress__yr">{active.year}</span>
                </div>
                <div className="about-pin-progress__rail">
                  <span ref={barFillRef} className="about-pin-progress__fill" />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Scroll-Driven Pinned Horizontal Journey Carousel */}
          <div className="about-pin-right" aria-label="Society Journey Carousel">
            <div className="about-pin-years" aria-hidden="true">
              {JOURNEY_SLIDES.map((slide, idx) => (
                <span
                  key={slide.year}
                  ref={(el) => {
                    titleRefs.current[idx] = el;
                  }}
                  className="about-pin-year-word"
                >
                  {slide.year}
                </span>
              ))}
            </div>

            <div className="about-pin-stage">
              {JOURNEY_SLIDES.map((slide, idx) => (
                <article
                  key={slide.year}
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                  className="about-carousel-card"
                >
                  <div className="about-carousel-card__media">
                    <img src={slide.image} alt={slide.imageAlt} draggable={false} />
                    <span className="about-carousel-card__badge">
                      {slide.tag} · {slide.year}
                    </span>
                  </div>
                  <div className="about-carousel-card__copy">
                    <h3>{slide.title}</h3>
                    <p>{slide.note}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className="about-pin-dots" role="tablist" aria-label="Jump to year">
              {JOURNEY_SLIDES.map((slide, idx) => (
                <button
                  key={slide.year}
                  type="button"
                  role="tab"
                  aria-selected={idx === activeIndex}
                  className={`about-pin-dot ${idx === activeIndex ? "is-active" : ""}`}
                  onClick={() => jumpToChapter(idx)}
                >
                  {slide.year}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
