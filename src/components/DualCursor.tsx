import { useEffect, useRef } from "react";
import gsap from "gsap";

interface DualCursorProps {
  interactive: boolean;
}

export function DualCursor({ interactive }: DualCursorProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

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

    const onMove = (e: PointerEvent) => {
      dotX(e.clientX);
      dotY(e.clientY);
      ringX(e.clientX);
      ringY(e.clientY);
    };

    const onDown = () => rootRef.current?.classList.add("ig-cursor--pressed");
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
      <div ref={ringRef} className="ig-cursor__ring" />
    </div>
  );
}
