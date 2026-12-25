import { useEffect, useRef } from "react";
import gsap from "gsap";

interface DualCursorProps {
  interactive?: boolean;
  hideHint?: boolean;
}

const INTERACTIVE_SELECTOR =
  "a, button, input, textarea, select, [role='button'], .event-slide, .about-carousel-card, .gallery-plate, .gallery-lightbox, .gallery-full-modal";
const HIDE_HINT_OVER_SELECTOR = `${INTERACTIVE_SELECTOR}, p, h1, h2, h3, h4, dt, dd, .about-wing-mark, .contact-quote__text`;

export function DualCursor({ interactive = false, hideHint = false }: DualCursorProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const hideHintRef = useRef(hideHint);

  useEffect(() => {
    hideHintRef.current = hideHint;
    if (hideHint) {
      rootRef.current?.classList.remove("ig-cursor--hint");
    }
  }, [hideHint]);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduce || !dotRef.current || !ringRef.current) return;

    const dotX = gsap.quickTo(dotRef.current, "x", { duration: 0.08, ease: "power3.out" });
    const dotY = gsap.quickTo(dotRef.current, "y", { duration: 0.08, ease: "power3.out" });
    const ringX = gsap.quickTo(ringRef.current, "x", { duration: 0.34, ease: "power3.out" });
    const ringY = gsap.quickTo(ringRef.current, "y", { duration: 0.34, ease: "power3.out" });

    // Park off-screen until first move
    gsap.set([dotRef.current, ringRef.current], { x: -100, y: -100 });

    let revealedOnce = false;
    let plasterDistance = 0;
    let lastX = 0;
    let lastY = 0;
    let hasLast = false;

    const setHintVisible = (show: boolean) => {
      rootRef.current?.classList.toggle("ig-cursor--hint", show && !revealedOnce && !hideHintRef.current);
    };

    const onMove = (e: PointerEvent) => {
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);

      const target = e.target as HTMLElement | null;
      const overInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      const overContent = Boolean(target?.closest(HIDE_HINT_OVER_SELECTOR));
      rootRef.current?.classList.toggle("ig-cursor--interactive", overInteractive);

      if (!revealedOnce && !overContent && !hideHintRef.current) {
        if (hasLast) {
          plasterDistance += Math.hypot(e.clientX - lastX, e.clientY - lastY);
          // Dismiss the subtle cue automatically once the user has genuinely explored the plaster
          if (plasterDistance > 360) {
            revealedOnce = true;
            setHintVisible(false);
          } else {
            setHintVisible(true);
          }
        } else {
          setHintVisible(true);
        }
      } else {
        setHintVisible(false);
      }

      lastX = e.clientX;
      lastY = e.clientY;
      hasLast = true;
    };

    const onDown = (e: PointerEvent) => {
      rootRef.current?.classList.add("ig-cursor--pressed");
      const target = e.target as HTMLElement | null;
      if (!target?.closest(INTERACTIVE_SELECTOR) && !hideHintRef.current) {
        revealedOnce = true;
        setHintVisible(false);
      }
    };
    const onUp = () => rootRef.current?.classList.remove("ig-cursor--pressed");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });

    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={`ig-cursor ${interactive ? "ig-cursor--interactive" : ""}`}
      aria-hidden="true"
    >
      <div ref={dotRef} className="ig-cursor__dot" />
      <div ref={ringRef} className="ig-cursor__ring">
        <span className="ig-cursor__label">Reveal</span>
      </div>
    </div>
  );
}
