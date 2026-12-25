import { useEffect, useRef, useState } from "react";

/**
 * Shared exact anatomical almond eye curve generator so the sclera,
 * clipPath, lid shadow, lash line, and blink lid align pixel-for-pixel
 * with ZERO sharp corners or mismatched black edges!
 */
function buildEyeCurves(cx: number, cy: number, dir: 1 | -1) {
  const ox = cx - dir * 50; // outer corner
  const ix = cx + dir * 48; // inner tear-duct corner

  const upper = `M ${ox} ${cy + 1} C ${cx - dir * 28} ${cy - 30}, ${cx + dir * 22} ${cy - 28}, ${ix} ${cy + 4}`;
  const lower = `M ${ix} ${cy + 4} C ${cx + dir * 22} ${cy + 23}, ${cx - dir * 28} ${cy + 23}, ${ox} ${cy + 1}`;
  const aperture = `${upper} C ${cx + dir * 22} ${cy + 23}, ${cx - dir * 28} ${cy + 23}, ${ox} ${cy + 1} Z`;

  // Delicate outer wing extension continuing tangent smoothly from upper lid
  const wing = `M ${ox} ${cy + 1} Q ${ox - dir * 7} ${cy - 1}, ${ox - dir * 13} ${cy - 4}`;

  // Smooth natural upper lid crease paralleling the exact upper curve
  const crease = `M ${ox + dir * 5} ${cy - 10} C ${cx - dir * 22} ${cy - 36}, ${cx + dir * 22} ${cy - 34}, ${ix - dir * 3} ${cy - 6}`;

  // Soft lower-lid contour curve
  const underFold = `M ${ox + dir * 12} ${cy + 15} C ${cx - dir * 16} ${cy + 30}, ${cx + dir * 20} ${cy + 29}, ${ix - dir * 10} ${cy + 15}`;

  // Smooth tapered calligraphic eyebrow (zero spiky comb teeth!)
  const browFill =
    `M ${ix + dir * 2} ${cy - 25} ` +
    `C ${cx + dir * 22} ${cy - 44}, ${cx - dir * 18} ${cy - 46}, ${ox - dir * 8} ${cy - 25} ` +
    `C ${cx - dir * 16} ${cy - 38}, ${cx + dir * 20} ${cy - 36}, ${ix + dir * 2} ${cy - 25} Z`;

  // Soft single fine highlight stroke resting along upper edge of brow
  const browLine = `M ${ix} ${cy - 27} C ${cx + dir * 20} ${cy - 41}, ${cx - dir * 16} ${cy - 43}, ${ox - dir * 4} ${cy - 29}`;

  return { ox, ix, upper, lower, aperture, wing, crease, underFold, browFill, browLine };
}

/** Graceful curved UN olive/laurel branch made of tapered botanical leaf pairs */
function OliveLaurelBranch({ side }: { side: -1 | 1 }) {
  const pairs: Array<{ x: number; y: number; ang: number; s: number }> = [
    { x: 112, y: 152, ang: -16, s: 0.78 },
    { x: 96, y: 144, ang: -28, s: 0.9 },
    { x: 80, y: 132, ang: -42, s: 0.98 },
    { x: 67, y: 117, ang: -56, s: 1.02 },
    { x: 58, y: 100, ang: -69, s: 1.0 },
    { x: 54, y: 82, ang: -81, s: 0.96 },
    { x: 55, y: 65, ang: -92, s: 0.9 },
    { x: 62, y: 49, ang: -106, s: 0.8 },
  ];

  const leafPath = "M0 0 C5 -4, 13.5 -3.4, 19.5 0 C13.5 3.4, 5 4, 0 0 Z";

  return (
    <g className={side === -1 ? "mun-olive mun-olive--left" : "mun-olive mun-olive--right"}>
      <g transform={side === 1 ? "translate(520 0) scale(-1 1)" : undefined}>
        <path
          d="M126 156 C96 146, 70 128, 57 100 C49 80, 52 57, 68 38"
          stroke="#574a27"
          strokeWidth="1.2"
          strokeOpacity="0.82"
          fill="none"
          strokeLinecap="round"
        />
        {pairs.map((p, idx) => (
          <g key={idx} transform={`translate(${p.x} ${p.y}) rotate(${p.ang}) scale(${p.s})`}>
            <path d={leafPath} fill="#665830" fillOpacity="0.82" transform="rotate(-28)" />
            <path d={leafPath} fill="#4f4423" fillOpacity="0.8" transform="rotate(24) scale(0.92)" />
          </g>
        ))}
        <path
          d={leafPath}
          fill="#5b4f2a"
          fillOpacity="0.86"
          transform="translate(68 38) rotate(-122) scale(0.92)"
        />
      </g>
    </g>
  );
}

/** Smooth engraved eye containing a live cursor-tracking hemisphere globe iris */
function EngravedGlobeEye({
  cx,
  cy,
  clipId,
  irisRef,
  meridianRef,
  dir,
  hemisphere,
}: {
  cx: number;
  cy: number;
  clipId: string;
  irisRef: React.RefObject<SVGGElement | null>;
  meridianRef: React.RefObject<SVGGElement | null>;
  dir: 1 | -1;
  hemisphere: "west" | "east";
}) {
  const c = buildEyeCurves(cx, cy, dir);

  return (
    <g>
      {/* Subtle seamless orbital shading behind the eye */}
      <ellipse cx={cx} cy={cy - 1} rx="68" ry="38" fill="url(#engSocketSoft)" />

      {/* Smooth calligraphic brow (zero spiky comb strokes) */}
      <path d={c.browFill} fill="#473c21" fillOpacity="0.72" />
      <path d={c.browLine} stroke="#362c16" strokeOpacity="0.34" strokeWidth="0.95" strokeLinecap="round" fill="none" />

      {/* Delicate upper lid crease & soft lower fold */}
      <path d={c.crease} stroke="#504124" strokeOpacity="0.36" strokeWidth="1.05" strokeLinecap="round" fill="none" />
      <path d={c.underFold} stroke="#574627" strokeOpacity="0.22" strokeWidth="1.2" strokeLinecap="round" fill="none" />

      {/* Warm shaded sclera matched precisely to aperture */}
      <path d={c.aperture} fill="url(#engSclera)" />

      <g clipPath={`url(#${clipId})`}>
        {/* Soft natural inner tear-duct corner warmth */}
        <ellipse cx={c.ix - dir * 3} cy={cy + 3.5} rx="7.5" ry="5.5" fill="#8d6550" fillOpacity="0.26" />

        {/* Live cursor-tracking olive-bronze WORLD GLOBE iris */}
        <g ref={irisRef} className="mun-eye-iris">
          <g transform={`translate(${cx} ${cy + 1})`}>
            {/* Sphere ocean base */}
            <circle r="20.5" fill="url(#engGlobeOcean)" />

            {/* Subtle real continental silhouettes: Americas (left) / Eurasia-Africa (right) */}
            {hemisphere === "west" ? (
              <g fill="#2d2916" fillOpacity="0.86">
                <path d="M-13.5 -12.5 C-9.5 -15.5, -2 -16.5, 4 -11.5 C5.8 -8.5, 2 -5.5, -1 -3.8 C-3 -2, -5 0, -3 2 L-5 3 C-8 0, -10 -4, -13.5 -6.5 Z" />
                <path d="M5 -16.5 C8 -17.5, 11.5 -15.5, 9.5 -11.5 C7 -11.5, 5 -13.5, 5 -16.5 Z" />
                <path d="M-3 2 C0 3, 4 5, 8 9 C9 12, 6 16, 2 18.5 C0 17.5, -1 13.5, -2 9.5 C-3 6.5, -4 4.5, -3 2 Z" />
              </g>
            ) : (
              <g fill="#2d2916" fillOpacity="0.86">
                <path d="M-9.5 -12.5 C-5.5 -15.5, 1 -15.5, 5 -11.5 C6 -8.5, 2 -6.5, -2 -6.5 C-6 -6.5, -8.5 -8.5, -9.5 -12.5 Z" />
                <path d="M-8.5 -3.8 C-4 -5.8, 3 -4.8, 7 -1 C8 3, 5 7, 3 12 C2 15.5, -2 16.5, -4 13.5 C-5 9.5, -7 6.5, -9.5 3 C-11.5 0, -10.5 -2, -8.5 -3.8 Z" />
                <path d="M3 -12.5 C8.5 -14.5, 15.5 -11.5, 17.5 -5.5 C15.5 -2, 12.5 -1, 9.5 2 C7.5 1, 6 -1, 5 -4 C3 -6, 2 -9, 3 -12.5 Z" />
                <path d="M12 7 C14.5 6, 17.5 8, 16.5 10.5 C14.5 11.5, 12 9.5, 12 7 Z" />
              </g>
            )}

            {/* Slowly breathing/shimmering latitude & longitude graticule */}
            <g ref={meridianRef} fill="none" stroke="#ded3af" strokeOpacity="0.4" strokeWidth="0.5">
              <ellipse rx="20.5" ry="6.8" />
              <ellipse rx="20.5" ry="13.8" />
              <ellipse rx="8.8" ry="20.5" />
              <ellipse rx="15.8" ry="20.5" />
              <line x1="-20.5" y1="0" x2="20.5" y2="0" />
              <line x1="0" y1="-20.5" x2="0" y2="20.5" />
            </g>

            {/* Soft dark limbal ring + curved glass specular reflection */}
            <circle r="20.1" fill="none" stroke="#282112" strokeOpacity="0.52" strokeWidth="1.25" />
            <ellipse cx="-6.6" cy="-7.6" rx="6.6" ry="3" fill="#f7eed8" fillOpacity="0.34" transform="rotate(-24 -6.6 -7.6)" />
            <circle cx="6.2" cy="6.6" r="1.3" fill="#f3e9d2" fillOpacity="0.32" />
          </g>
        </g>

        {/* Soft upper-lid ambient shadow curved smoothly along top of eyeball */}
        <path
          d={`M ${oxPad(c.ox, dir, 6)} ${cy - 32} H ${oxPad(c.ix, (dir === 1 ? -1 : 1), 6)} V ${cy - 6} C ${cx + dir * 20} ${cy - 20}, ${cx - dir * 24} ${cy - 20}, ${oxPad(c.ox, dir, 6)} ${cy - 6} Z`}
          fill="url(#engLidShadow)"
        />

        {/* Smooth plaster-toned upper eyelid shutter for natural blink */}
        <g className="mun-eyelid">
          <rect x={cx - 58} y={cy - 34} width="116" height="66" fill="url(#engEyelidFill)" />
          <path d={c.lower} stroke="#3c311b" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </g>
      </g>

      {/* Smooth continuous upper lash line + gentle outer wing (zero kinks!) */}
      <path d={c.wing} stroke="#3a3019" strokeOpacity="0.82" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d={c.upper} stroke="#312814" strokeOpacity="0.9" strokeWidth="2.15" strokeLinecap="round" fill="none" />
      <path d={c.lower} stroke="#4b3e22" strokeOpacity="0.48" strokeWidth="1.05" strokeLinecap="round" fill="none" />
    </g>
  );
}

function oxPad(x: number, dir: 1 | -1, amount: number) {
  return x - dir * amount;
}

export function UnEngravedEyes() {
  const wrapRef = useRef<SVGSVGElement | null>(null);
  const leftIrisRef = useRef<SVGGElement | null>(null);
  const rightIrisRef = useRef<SVGGElement | null>(null);
  const leftMeridianRef = useRef<SVGGElement | null>(null);
  const rightMeridianRef = useRef<SVGGElement | null>(null);

  const targetLookRef = useRef({ x: 0, y: 0 });
  const currentLookRef = useRef({ x: 0, y: 0 });
  const lastMoveTimeRef = useRef(0);
  const [isBlinking, setIsBlinking] = useState(false);

  // Realistic organic blink timing (occasional natural double-blink too!)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const triggerBlink = (after: () => void) => {
      setIsBlinking(true);
      timer = window.setTimeout(() => {
        setIsBlinking(false);
        after();
      }, 150);
    };
    const schedule = () => {
      const wait = 3400 + Math.random() * 2800;
      timer = window.setTimeout(() => {
        triggerBlink(() => {
          if (Math.random() < 0.22) {
            timer = window.setTimeout(() => triggerBlink(schedule), 170);
          } else {
            schedule();
          }
        });
      }, wait);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, []);

  // Passive pointermove listener so underlying plaster stays 100% live
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!wrapRef.current) return;
      lastMoveTimeRef.current = performance.now();
      const r = wrapRef.current.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width * 0.5);
      const dy = e.clientY - (r.top + r.height * 0.5);
      const ang = Math.atan2(dy, dx);
      const dist = Math.min(1, Math.hypot(dx, dy) / 320);
      targetLookRef.current.x = Math.cos(ang) * dist * 10.5;
      targetLookRef.current.y = Math.sin(ang) * dist * 3.8;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Silky damped cursor tracking + gentle idle breathing glance + subtle globe rotation feel
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    const tick = (now: number) => {
      const idleSec = (now - lastMoveTimeRef.current) / 1000;
      // Gentle living breathing drift when user stops moving mouse for > 2.2s
      let txTarget = targetLookRef.current.x;
      let tyTarget = targetLookRef.current.y;
      if (!reduced && idleSec > 2.2) {
        const blend = Math.min(1, (idleSec - 2.2) / 1.5);
        const t = now * 0.00075;
        txTarget = txTarget * (1 - blend * 0.55) + Math.sin(t) * 4.5 * blend;
        tyTarget = tyTarget * (1 - blend * 0.55) + Math.cos(t * 1.4) * 1.4 * blend;
      }

      const ease = reduced ? 1 : 0.085;
      currentLookRef.current.x += (txTarget - currentLookRef.current.x) * ease;
      currentLookRef.current.y += (tyTarget - currentLookRef.current.y) * ease;

      const tx = currentLookRef.current.x.toFixed(2);
      const ty = currentLookRef.current.y.toFixed(2);
      leftIrisRef.current?.setAttribute("transform", `translate(${tx} ${ty})`);
      rightIrisRef.current?.setAttribute("transform", `translate(${tx} ${ty})`);

      // Ultra-subtle parallax longitude shimmer inside the globes
      const gx = (currentLookRef.current.x * 0.12).toFixed(2);
      leftMeridianRef.current?.setAttribute("transform", `translate(${gx} 0)`);
      rightMeridianRef.current?.setAttribute("transform", `translate(${gx} 0)`);

      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const leftClip = buildEyeCurves(180, 97, 1).aperture;
  const rightClip = buildEyeCurves(340, 97, -1).aperture;

  return (
    <svg
      ref={wrapRef}
      className={`mun-engraved-eyes ${isBlinking ? "is-blinking" : ""}`}
      width="520"
      height="190"
      viewBox="0 0 520 190"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="engSocketSoft" cx="50%" cy="50%" r="54%">
          <stop offset="0%" stopColor="#6f583a" stopOpacity="0.16" />
          <stop offset="68%" stopColor="#856b4b" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#b69e86" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="engSclera" cx="50%" cy="56%" r="58%">
          <stop offset="0%" stopColor="#efe4cf" />
          <stop offset="62%" stopColor="#d8c5aa" />
          <stop offset="100%" stopColor="#ae957a" />
        </radialGradient>
        <radialGradient id="engGlobeOcean" cx="42%" cy="38%" r="64%">
          <stop offset="0%" stopColor="#8d8356" />
          <stop offset="52%" stopColor="#635c38" />
          <stop offset="88%" stopColor="#3c3720" />
          <stop offset="100%" stopColor="#262212" />
        </radialGradient>
        <linearGradient id="engLidShadow" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3a2f18" stopOpacity="0.38" />
          <stop offset="65%" stopColor="#3a2f18" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#3a2f18" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="engEyelidFill" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#a38a70" />
          <stop offset="65%" stopColor="#b69e86" />
          <stop offset="100%" stopColor="#947b62" />
        </linearGradient>
        <clipPath id="engLeftEyeClip">
          <path d={leftClip} />
        </clipPath>
        <clipPath id="engRightEyeClip">
          <path d={rightClip} />
        </clipPath>
      </defs>

      {/* Symmetrical gently breathing UN olive-laurel branches */}
      <OliveLaurelBranch side={-1} />
      <OliveLaurelBranch side={1} />

      {/* Identical symmetrical Eastern Hemisphere globes (Eurasia/Africa/India) in both eyes */}
      <EngravedGlobeEye
        cx={180}
        cy={97}
        clipId="engLeftEyeClip"
        irisRef={leftIrisRef}
        meridianRef={leftMeridianRef}
        dir={1}
        hemisphere="east"
      />
      <EngravedGlobeEye
        cx={340}
        cy={97}
        clipId="engRightEyeClip"
        irisRef={rightIrisRef}
        meridianRef={rightMeridianRef}
        dir={-1}
        hemisphere="east"
      />
    </svg>
  );
}
