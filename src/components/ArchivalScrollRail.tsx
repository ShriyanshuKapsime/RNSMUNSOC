import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface ArchivalScrollRailProps {
  visible: boolean;
  onJump: (selector: string) => void;
}

const CHAPTERS = [
  { id: "#hero", label: "Dispatch" },
  { id: "#about", label: "Chronicle" },
  { id: "#gallery", label: "Archive" },
  { id: "#contact", label: "Seal" },
];

/**
 * Quiet vertical diplomatic dossier rail connecting every section into one
 * continuous scroll story using GSAP ScrollTrigger.
 */
export function ArchivalScrollRail({ visible, onJump }: ArchivalScrollRailProps) {
  const fillRef = useRef<HTMLSpanElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (fillRef.current) {
        gsap.fromTo(
          fillRef.current,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: document.body,
              start: "top top",
              end: "bottom bottom",
              scrub: 0.25,
            },
          }
        );
      }

      CHAPTERS.forEach((ch, idx) => {
        const el = document.querySelector(ch.id);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: "top 48%",
          end: "bottom 48%",
          onEnter: () => setActiveIdx(idx),
          onEnterBack: () => setActiveIdx(idx),
        });
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <aside
      className={`archival-rail ${visible ? "archival-rail--visible" : ""}`}
      aria-label="Page sections"
    >
      <div className="archival-rail__track" aria-hidden="true">
        <span ref={fillRef} className="archival-rail__fill" />
      </div>
      <nav className="archival-rail__stops">
        {CHAPTERS.map((ch, idx) => (
          <button
            key={ch.id}
            type="button"
            className={`archival-rail__dot ${activeIdx === idx ? "is-active" : ""}`}
            aria-label={`Jump to ${ch.label}`}
            onClick={() => onJump(ch.id)}
          >
            <span className="archival-rail__pip" />
            <span className="archival-rail__tip">{ch.label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
