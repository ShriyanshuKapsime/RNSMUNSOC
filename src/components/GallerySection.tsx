import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { GALLERY_PLATES, type GalleryPlate } from "../data/societyData";
import {
  DraggableContainer,
  GridBody,
  GridItem,
} from "@/components/ui/infinite-drag-scroll";

interface GallerySectionProps {
  onLightboxChange?: (open: boolean) => void;
}

export function GallerySection({ onLightboxChange }: GallerySectionProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const offsetRef = useRef(0);
  const halfWidthRef = useRef(1);
  const velocityRef = useRef(0);
  const isPausedRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startOffset: number;
    lastX: number;
    moved: boolean;
  }>({ active: false, startX: 0, startOffset: 0, lastX: 0, moved: false });

  const [fullOpen, setFullOpen] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const reducedMotionRef = useRef(false);

  const platesLoop = [...GALLERY_PLATES, ...GALLERY_PLATES];
  // Pad full-grid batches to a complete multiple of 6 columns so there is never an empty seam row
  const fullGridRemainder = GALLERY_PLATES.length % 6;
  const fillerPicks = [14, 17, 20, 23, 26]; // distinct events away from top/bottom seam edges
  const fullGridItems =
    fullGridRemainder === 0
      ? GALLERY_PLATES.map((plate, originalIndex) => ({ plate, originalIndex }))
      : [
          ...GALLERY_PLATES.map((plate, originalIndex) => ({ plate, originalIndex })),
          ...Array.from({ length: 6 - fullGridRemainder }, (_, k) => {
            const pick = fillerPicks[k % fillerPicks.length] % GALLERY_PLATES.length;
            return { plate: GALLERY_PLATES[pick], originalIndex: pick };
          }),
        ];
  const anyOverlayOpen = fullOpen || expandedIndex !== null;

  const wrapOffset = useCallback((value: number) => {
    const hw = halfWidthRef.current;
    if (hw <= 1) return 0;
    let next = value % hw;
    if (next > 0) next -= hw;
    return next;
  }, []);

  const applyTransform = useCallback((value: number) => {
    if (!trackRef.current) return;
    trackRef.current.style.transform = `translate3d(${value.toFixed(2)}px, 0, 0)`;
  }, []);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const measure = () => {
      if (!trackRef.current) return;
      halfWidthRef.current = Math.max(1, trackRef.current.scrollWidth / 2);
      offsetRef.current = wrapOffset(offsetRef.current);
      applyTransform(offsetRef.current);
    };

    measure();
    const ro = new ResizeObserver(measure);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", measure, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!dragStateRef.current.active) {
        if (!isPausedRef.current && !reducedMotionRef.current && !anyOverlayOpen) {
          offsetRef.current -= 28 * dt;
        }
        if (Math.abs(velocityRef.current) > 0.15) {
          offsetRef.current += velocityRef.current * dt;
          velocityRef.current *= Math.pow(0.04, dt);
        } else {
          velocityRef.current = 0;
        }
        offsetRef.current = wrapOffset(offsetRef.current);
        applyTransform(offsetRef.current);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [anyOverlayOpen, applyTransform, wrapOffset]);

  // Lock page scrolling & wire keyboard navigation for both overlays
  useEffect(() => {
    onLightboxChange?.(anyOverlayOpen);
    if (!anyOverlayOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (expandedIndex !== null) {
          setExpandedIndex(null);
        } else if (fullOpen) {
          setFullOpen(false);
        }
      } else if (expandedIndex !== null && e.key === "ArrowRight") {
        setExpandedIndex((prev) => (prev === null ? 0 : (prev + 1) % GALLERY_PLATES.length));
      } else if (expandedIndex !== null && e.key === "ArrowLeft") {
        setExpandedIndex((prev) =>
          prev === null ? 0 : (prev - 1 + GALLERY_PLATES.length) % GALLERY_PLATES.length
        );
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [anyOverlayOpen, expandedIndex, fullOpen, onLightboxChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startOffset: offsetRef.current,
      lastX: e.clientX,
      moved: false,
    };
    velocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const step = e.clientX - dragStateRef.current.lastX;
    dragStateRef.current.lastX = e.clientX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
    }
    velocityRef.current = step * 36;
    offsetRef.current = wrapOffset(dragStateRef.current.startOffset + dx);
    applyTransform(offsetRef.current);
  };

  const endDrag = () => {
    dragStateRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      offsetRef.current = wrapOffset(offsetRef.current - delta);
      velocityRef.current = -delta * 4;
      applyTransform(offsetRef.current);
    }
  };

  const nudgeGallery = (dir: -1 | 1) => {
    velocityRef.current = dir * -720;
  };

  const handleOpenPlate = (index: number) => {
    if (dragStateRef.current.moved) return;
    setExpandedIndex(index % GALLERY_PLATES.length);
  };

  const activePlate: GalleryPlate | null =
    expandedIndex !== null ? GALLERY_PLATES[expandedIndex] : null;

  return (
    <section id="gallery" className="gallery-section" aria-labelledby="gallery-heading">
      <div className="gallery-section__header">
        <div>
          <p className="section-eyebrow">Archive</p>
          <h2 id="gallery-heading" className="section-heading">
            Gallery
          </h2>
        </div>

        <div className="gallery-section__controls">
          <span className="gallery-section__hint">Drag · Click to expand</span>
          <button
            type="button"
            className="gallery-full-btn"
            onClick={() => setFullOpen(true)}
            aria-label="Open full-screen infinite gallery"
          >
            <Maximize2 size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>Full Gallery</span>
          </button>
          <button
            type="button"
            className="gallery-arrow-btn"
            aria-label="Scroll gallery left"
            onClick={() => nudgeGallery(-1)}
          >
            <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="gallery-arrow-btn"
            aria-label="Scroll gallery right"
            onClick={() => nudgeGallery(1)}
          >
            <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Clean horizontal image-only strip (zero visible descriptions) */}
      <div
        ref={viewportRef}
        className="gallery-viewport"
        role="region"
        aria-label="Infinite horizontal image gallery"
        onMouseEnter={() => {
          isPausedRef.current = true;
        }}
        onMouseLeave={() => {
          isPausedRef.current = false;
          endDrag();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onWheel={handleWheel}
      >
        <div ref={trackRef} className="gallery-track">
          {platesLoop.map((plate, idx) => (
            <button
              key={`${plate.id}-${idx}`}
              type="button"
              className={`gallery-plate gallery-plate--${plate.aspect}`}
              aria-label={`View gallery photo ${(idx % GALLERY_PLATES.length) + 1}`}
              aria-hidden={idx >= GALLERY_PLATES.length ? true : undefined}
              tabIndex={idx >= GALLERY_PLATES.length ? -1 : 0}
              onClick={() => handleOpenPlate(idx)}
            >
              <span className="gallery-plate__frame">
                <img
                  src={plate.image}
                  alt={plate.imageAlt}
                  draggable={false}
                  loading="lazy"
                />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Full-Mode Infinite Drag + Scroll Gallery Window (no new page!) */}
      {fullOpen &&
        createPortal(
          <div
            className="gallery-full-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Full-screen infinite gallery"
          >
            <div className="gallery-full-modal__bar">
              <div className="gallery-full-modal__title">
                <span className="gallery-full-modal__label">Gallery</span>
                <span className="gallery-full-modal__count">
                  Drag or scroll · Click any image
                </span>
              </div>
              <button
                type="button"
                className="gallery-full-modal__close"
                onClick={() => setFullOpen(false)}
                aria-label="Close full gallery"
              >
                <span>Close</span>
                <X size={15} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>

            <DraggableContainer variant="masonry" autoSpeedX={-24} autoSpeedY={-10}>
              <GridBody>
                {fullGridItems.map(({ plate, originalIndex }, index) => {
                  const col = index % 6;
                  const parallax = (col % 2 === 0 ? 1 : -1) * (0.45 + (col % 3) * 0.28);
                  return (
                    <GridItem
                      key={`${plate.id}-${index}`}
                      delay={0.02 + (index % 12) * 0.02}
                      parallax={parallax}
                      ariaLabel={`View gallery photo ${originalIndex + 1}`}
                      onClick={() => setExpandedIndex(originalIndex)}
                      className={`ids-photo-card ids-photo-card--${plate.aspect}`}
                    >
                      <img
                        src={plate.image}
                        alt={plate.imageAlt}
                        draggable={false}
                        className="ids-photo-card__img"
                      />
                    </GridItem>
                  );
                })}
              </GridBody>
            </DraggableContainer>
          </div>,
          document.body
        )}

      {/* Single-Image Clean Lightbox (opens above both inline strip and full gallery!) */}
      {activePlate &&
        expandedIndex !== null &&
        createPortal(
          <div
            className="gallery-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`Gallery photo ${expandedIndex + 1} of ${GALLERY_PLATES.length}`}
            onClick={() => setExpandedIndex(null)}
          >
            <div
              className="gallery-lightbox__inner"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="gallery-lightbox__top gallery-lightbox__top--minimal">
                <button
                  type="button"
                  className="gallery-lightbox__close"
                  aria-label="Close expanded image"
                  onClick={() => setExpandedIndex(null)}
                >
                  Close
                  <X size={14} strokeWidth={1.6} aria-hidden="true" />
                </button>
              </div>

              <div className="gallery-lightbox__media">
                <div key={activePlate.id} className="gallery-lightbox__plate">
                  <img src={activePlate.image} alt={activePlate.imageAlt} />
                </div>
              </div>

              <div className="gallery-lightbox__bottom gallery-lightbox__bottom--minimal">
                <div className="gallery-lightbox__nav">
                  <button
                    type="button"
                    className="gallery-lightbox__btn"
                    aria-label="Previous image"
                    onClick={() =>
                      setExpandedIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + GALLERY_PLATES.length) % GALLERY_PLATES.length
                      )
                    }
                  >
                    <ChevronLeft size={14} strokeWidth={1.6} aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    className="gallery-lightbox__btn"
                    aria-label="Next image"
                    onClick={() =>
                      setExpandedIndex((prev) =>
                        prev === null ? 0 : (prev + 1) % GALLERY_PLATES.length
                      )
                    }
                  >
                    Next
                    <ChevronRight size={14} strokeWidth={1.6} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
