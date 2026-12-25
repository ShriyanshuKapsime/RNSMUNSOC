import {
  animate,
  cubicBezier,
  motion,
  useMotionValue,
  useTransform,
  wrap,
  type MotionValue,
} from "motion/react";
import {
  createContext,
  memo,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

type GridVariant = "default" | "masonry" | "polaroid";

interface GridContextValue {
  variant: GridVariant;
  wasDraggedRef: React.MutableRefObject<boolean>;
  x: MotionValue<number>;
  y: MotionValue<number>;
}

const fallbackX = { get: () => 0 } as unknown as MotionValue<number>;
const fallbackY = { get: () => 0 } as unknown as MotionValue<number>;

const GridVariantContext = createContext<GridContextValue>({
  variant: "default",
  wasDraggedRef: { current: false },
  x: fallbackX,
  y: fallbackY,
});

const SMOOTH_EASE = cubicBezier(0.18, 0.71, 0.11, 1);

const itemVariants = {
  initial: { opacity: 0, scale: 0.92 },
  animate: (delay: number) => ({
    opacity: 1,
    scale: 1,
    transition: {
      delay,
      duration: 0.45,
      ease: SMOOTH_EASE,
    },
  }),
};

export const DraggableContainer = ({
  className,
  children,
  variant = "masonry",
  autoSpeedX = -22,
  autoSpeedY = -9,
}: {
  className?: string;
  children: ReactNode;
  variant?: GridVariant;
  autoSpeedX?: number;
  autoSpeedY?: number;
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const wasDraggedRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const wheelPauseUntilRef = useRef(0);
  const isDraggingRef = useRef(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const boundsRef = useRef({ halfW: 0, halfH: 0 });
  const initializedRef = useRef(false);

  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const viewport = viewportRef.current;
    if (!canvas || !viewport) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const measure = () => {
      const w = canvas.scrollWidth;
      const h = canvas.scrollHeight;
      if (w < 4 || h < 4) return;
      boundsRef.current = { halfW: w / 2, halfH: h / 2 };

      if (!initializedRef.current) {
        initializedRef.current = true;
        x.set(-w / 4);
        y.set(-h / 4);
      } else {
        x.set(wrap(-w / 2, 0, x.get()));
        y.set(wrap(-h / 2, 0, y.get()));
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(canvas);
    window.addEventListener("resize", measure, { passive: true });

    const unsubX = x.on("change", (latest) => {
      const hw = boundsRef.current.halfW;
      if (hw <= 1) return;
      const wrappedX = wrap(-hw, 0, latest);
      if (Math.abs(wrappedX - latest) > 0.01) {
        x.set(wrappedX);
      }
    });

    const unsubY = y.on("change", (latest) => {
      const hh = boundsRef.current.halfH;
      if (hh <= 1) return;
      const wrappedY = wrap(-hh, 0, latest);
      if (Math.abs(wrappedY - latest) > 0.01) {
        y.set(wrappedY);
      }
    });

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
      wheelPauseUntilRef.current = performance.now() + 550;
      if (isDraggingRef.current) return;
      const dx = event.deltaX;
      const dy = event.deltaY;
      if (Math.abs(dy) > 0) {
        animate(y, y.get() - dy * 1.9, {
          type: "tween",
          duration: 0.65,
          ease: SMOOTH_EASE,
        });
      }
      if (Math.abs(dx) > 0) {
        animate(x, x.get() - dx * 1.9, {
          type: "tween",
          duration: 0.65,
          ease: SMOOTH_EASE,
        });
      }
    };

    // Continuous smooth auto-drift so the gallery gently glides alive with parallax!
    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (
        !reducedMotion &&
        !isDraggingRef.current &&
        now > wheelPauseUntilRef.current &&
        boundsRef.current.halfW > 1
      ) {
        x.set(x.get() + autoSpeedX * dt);
        y.set(y.get() + autoSpeedY * dt);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    viewport.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      unsubX();
      unsubY();
      viewport.removeEventListener("wheel", handleWheel);
    };
  }, [autoSpeedX, autoSpeedY, x, y]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
    wasDraggedRef.current = false;
    isDraggingRef.current = true;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerDownPosRef.current;
    if (!start) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) {
      wasDraggedRef.current = true;
    }
  };

  const handlePointerEnd = () => {
    pointerDownPosRef.current = null;
    isDraggingRef.current = false;
    wheelPauseUntilRef.current = performance.now() + 700;
    setIsDragging(false);
    window.setTimeout(() => {
      wasDraggedRef.current = false;
    }, 60);
  };

  return (
    <GridVariantContext.Provider value={{ variant, wasDraggedRef, x, y }}>
      <div ref={viewportRef} className="ids-viewport">
        <motion.div
          ref={canvasRef}
          className={cn("ids-canvas", isDragging && "is-dragging", className)}
          drag
          dragMomentum={true}
          dragTransition={{
            timeConstant: 210,
            power: 0.28,
            restDelta: 0.2,
            bounceStiffness: 0,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          style={{ x, y }}
        >
          {children}
        </motion.div>
      </div>
    </GridVariantContext.Provider>
  );
};

export const GridItem = ({
  children,
  className,
  onClick,
  delay = 0.06,
  ariaLabel,
  parallax = 0,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  delay?: number;
  ariaLabel?: string;
  /** Subtle depth offset multiplier (e.g. -1..1) for smooth lane parallax */
  parallax?: number;
}) => {
  const { variant, wasDraggedRef, x, y } = useContext(GridVariantContext);

  // Subtle GPU-accelerated lane parallax derived smoothly from the shared motion values
  const py = useTransform(y, (v) =>
    parallax === 0 ? 0 : Math.sin(v * 0.0022 + parallax * 1.4) * (5 + Math.abs(parallax) * 4)
  );
  const px = useTransform(x, (v) =>
    parallax === 0 ? 0 : Math.cos(v * 0.0018 + parallax * 1.1) * (2.5 + Math.abs(parallax) * 2)
  );

  const gridItemStyles = cva("ids-grid-item", {
    variants: {
      variant: {
        default: "ids-grid-item--default",
        masonry: "ids-grid-item--masonry",
        polaroid: "ids-grid-item--polaroid",
      },
    },
    defaultVariants: {
      variant: "masonry",
    },
  });

  const handleClick = () => {
    if (wasDraggedRef.current) return;
    onClick?.();
  };

  return (
    <motion.div
      className={cn(gridItemStyles({ variant }), className)}
      variants={itemVariants}
      custom={delay}
      initial="initial"
      animate="animate"
      style={parallax === 0 ? undefined : { x: px, y: py }}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onClick={onClick ? handleClick : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      {children}
    </motion.div>
  );
};

export const GridBody = memo(
  ({
    children,
    className,
  }: {
    children: ReactNode;
    className?: string;
  }) => {
    const { variant } = useContext(GridVariantContext);

    const gridBodyStyles = cva("ids-grid-body", {
      variants: {
        variant: {
          default: "ids-grid-body--default",
          masonry: "ids-grid-body--masonry",
          polaroid: "ids-grid-body--polaroid",
        },
      },
      defaultVariants: {
        variant: "masonry",
      },
    });

    return (
      <>
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className={cn(gridBodyStyles({ variant }), className)}
          >
            {children}
          </div>
        ))}
      </>
    );
  },
);

GridBody.displayName = "GridBody";
