import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface ArchivalDividerProps {
  label: string;
  code: string;
  accent?: "smoked" | "violet";
}

/**
 * Tactile diplomatic fold-rule bridging two sections so the page reads as
 * one connected UN archival folio instead of stacked blocks.
 */
export function ArchivalDivider({ label, code, accent = "smoked" }: ArchivalDividerProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sealRef = useRef<HTMLDivElement | null>(null);
  const leftLineRef = useRef<HTMLSpanElement | null>(null);
  const rightLineRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrap,
          start: "top 92%",
          end: "top 40%",
          scrub: 0.45,
        },
      });

      if (leftLineRef.current && rightLineRef.current) {
        tl.fromTo(
          [leftLineRef.current, rightLineRef.current],
          { scaleX: 0.12 },
          { scaleX: 1, ease: "none" },
          0
        );
      }

      if (sealRef.current) {
        tl.fromTo(
          sealRef.current,
          { rotate: -10, scale: 0.94, opacity: 0.55 },
          { rotate: 0, scale: 1, opacity: 1, ease: "none" },
          0
        );
      }
    }, wrap);

    return () => ctx.revert();
  }, []);

  return (
    <div
      ref={wrapRef}
      className={`archival-divider archival-divider--${accent}`}
      aria-hidden="true"
    >
      <span ref={leftLineRef} className="archival-divider__line archival-divider__line--left" />
      <div ref={sealRef} className="archival-divider__seal">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2.5 2" />
          <circle cx="12" cy="12" r="5" stroke="currentColor" strokeWidth="1" />
          <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" stroke="currentColor" strokeWidth="1" />
        </svg>
        <span className="archival-divider__text">{label}</span>
        <span className="archival-divider__code">{code}</span>
      </div>
      <span ref={rightLineRef} className="archival-divider__line archival-divider__line--right" />
    </div>
  );
}
