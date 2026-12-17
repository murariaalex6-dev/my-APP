import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Columns2, MoveHorizontal, Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { ExhibitionLoader } from '../ui/ExhibitionLoader';
import { GlassSpotlight, SplitTextReveal } from '../motion/MotionPrimitives';

interface BeforeAfterComparisonProps {
  artworkUrl: string;
  comparisonUrl: string;
  artworkAlt: string;
  title: string;
}

export const BeforeAfterComparison: React.FC<BeforeAfterComparisonProps> = ({
  artworkUrl,
  comparisonUrl,
  artworkAlt,
  title,
}) => {
  const reduced = useReducedMotion();
  const [position, setPosition] = useState(50);
  const [viewMode, setViewMode] = useState<'slider' | 'split'>('slider');
  const [loadedCount, setLoadedCount] = useState(0);
  const [sweeping, setSweeping] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const sweepRafRef = useRef<number | null>(null);
  const hasAutoPlayedRef = useRef(false);

  const stopSweep = useCallback(() => {
    if (sweepRafRef.current !== null) {
      cancelAnimationFrame(sweepRafRef.current);
      sweepRafRef.current = null;
    }
    setSweeping(false);
  }, []);

  const runSketchToArtWipe = useCallback(() => {
    if (reduced) return;
    stopSweep();
    setViewMode('slider');
    setSweeping(true);

    const duration = 2200;
    const start = performance.now();

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    const frame = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / duration);

      // Phase 1 (0 -> 0.5): sweep 50% -> 88% (reference reveal) -> Phase 2 (0.5 -> 1): sweep 88% -> 18% -> settle 50%
      let nextPos = 50;
      if (progress < 0.45) {
        const t = easeInOutCubic(progress / 0.45);
        nextPos = 15 + t * 72; // 15% -> 87%
      } else {
        const t = easeInOutCubic((progress - 0.45) / 0.55);
        nextPos = 87 - t * 37; // 87% -> 50%
      }

      setPosition(Math.round(nextPos * 10) / 10);

      if (progress < 1) {
        sweepRafRef.current = requestAnimationFrame(frame);
      } else {
        sweepRafRef.current = null;
        setPosition(50);
        setSweeping(false);
      }
    };

    sweepRafRef.current = requestAnimationFrame(frame);
  }, [reduced, stopSweep]);

  useEffect(() => {
    return () => stopSweep();
  }, [stopSweep]);

  // Auto-play the sketch-to-finished-art wipe once when both images load and section enters view
  useEffect(() => {
    if (reduced || loadedCount < 2 || hasAutoPlayedRef.current) return;
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAutoPlayedRef.current) {
          hasAutoPlayedRef.current = true;
          runSketchToArtWipe();
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [loadedCount, reduced, runSketchToArtWipe]);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.min(100, Math.max(0, Math.round(pct * 10) / 10)));
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    stopSweep();
    draggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateFromClientX(e.clientX);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      draggingRef.current = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    stopSweep();
    const step = e.shiftKey ? 10 : 2;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setPosition((p) => Math.max(0, p - step));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setPosition((p) => Math.min(100, p + step));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setPosition(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setPosition(100);
    }
  };

  const handleImageReady = () => {
    setLoadedCount((c) => Math.min(2, c + 1));
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="comparison-heading"
      className="border-t border-[#245BFF]/12 pt-14 mt-16"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
            Study &amp; Process
          </p>
          <SplitTextReveal
            text="Reference to Finished Drawing"
            className="font-display text-2xl sm:text-3xl font-semibold text-[#101D40] mt-1"
          />
          <span id="comparison-heading" className="sr-only">
            Reference to Finished Drawing
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {!reduced && (
            <button
              type="button"
              onClick={runSketchToArtWipe}
              disabled={sweeping || loadedCount < 2}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 glass-panel-subtle hover:border-[#245BFF]/35 disabled:opacity-50 text-xs font-medium text-[#101D40] hover:text-[#245BFF] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 text-[#245BFF]" aria-hidden="true" />
              <span>{sweeping ? 'Revealing...' : 'Play Wipe'}</span>
            </button>
          )}

          <div className="inline-flex items-center gap-1 p-1 glass-panel-subtle rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('slider')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'slider'
                  ? 'bg-[#245BFF] text-white shadow-[0_4px_14px_rgba(36,91,255,0.3)]'
                  : 'text-[#52607D] hover:text-[#101D40]'
              }`}
            >
              <MoveHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Slider</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopSweep();
                setViewMode('split');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'split'
                  ? 'bg-[#245BFF] text-white shadow-[0_4px_14px_rgba(36,91,255,0.3)]'
                  : 'text-[#52607D] hover:text-[#101D40]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Side by Side</span>
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'slider' ? (
        <div className="space-y-3">
          <GlassSpotlight className="p-2.5 sm:p-3 max-w-4xl">
            <div
              ref={containerRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className="relative w-full aspect-[4/3] bg-[#F4F8FF] rounded-xl overflow-hidden select-none touch-none cursor-ew-resize"
            >
              {loadedCount < 2 && (
                <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/90">
                  <ExhibitionLoader mode="compact" size="md" label="Preparing Comparison" />
                </div>
              )}

              {/* Base Layer: Finished Artwork */}
              <img
                src={artworkUrl}
                alt={`${artworkAlt} — finished artwork`}
                referrerPolicy="no-referrer"
                onLoad={handleImageReady}
                onError={handleImageReady}
                draggable={false}
                className="absolute inset-0 w-full h-full object-contain bg-white"
              />

              {/* Clipped Layer: Approved Reference Photograph */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
              >
                <img
                  src={comparisonUrl}
                  alt={`${title} — approved reference photograph`}
                  referrerPolicy="no-referrer"
                  onLoad={handleImageReady}
                  onError={handleImageReady}
                  draggable={false}
                  className="absolute inset-0 w-full h-full object-contain bg-[#F4F8FF]"
                />
              </div>

              {/* Floating Frosted White Glass Labels */}
              <div className="pointer-events-none absolute top-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-white/85 backdrop-blur-md border border-[#245BFF]/18 text-[#245BFF] text-[11px] tracking-[0.14em] uppercase font-semibold shadow-sm">
                Reference
              </div>
              <div className="pointer-events-none absolute top-3 right-3 z-10 px-3 py-1.5 rounded-lg bg-white/85 backdrop-blur-md border border-[#245BFF]/18 text-[#101D40] text-[11px] tracking-[0.14em] uppercase font-semibold shadow-sm">
                Artwork
              </div>

              {/* Electric Cobalt Divider Beam & Frosted Handle */}
              <div
                role="slider"
                tabIndex={0}
                aria-label="Comparison position between approved reference photograph and finished artwork"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(position)}
                onKeyDown={onKeyDown}
                style={{ left: `${position}%` }}
                className="absolute inset-y-0 z-10 -translate-x-1/2 flex items-center justify-center focus-visible:outline-none group"
              >
                <div className="w-[2px] h-full bg-gradient-to-b from-[#245BFF] via-[#5E87FF] to-[#7554E8] shadow-[0_0_12px_rgba(36,91,255,0.45)]" />
                <div className="absolute w-11 h-11 rounded-full bg-white/95 backdrop-blur-xl border border-[#245BFF]/45 text-[#245BFF] shadow-[0_8px_24px_rgba(36,91,255,0.28)] flex items-center justify-center group-focus-visible:ring-2 group-focus-visible:ring-[#245BFF]">
                  <MoveHorizontal className="w-4 h-4" aria-hidden="true" />
                </div>
              </div>
            </div>
          </GlassSpotlight>

          <p className="text-xs text-[#52607D] tabular-nums">
            Drag the handle or use left and right arrow keys to compare the approved reference study with the finished drawing ({Math.round(position)}% reference).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl">
          <GlassSpotlight className="p-3">
            <figure className="space-y-3">
              <div className="aspect-[4/3] bg-[#F4F8FF] rounded-xl overflow-hidden">
                <img
                  src={comparisonUrl}
                  alt={`${title} — approved reference photograph`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <figcaption className="text-xs uppercase tracking-[0.14em] text-[#245BFF] font-medium px-1">
                Fig. 1 — Approved Reference
              </figcaption>
            </figure>
          </GlassSpotlight>
          <GlassSpotlight className="p-3">
            <figure className="space-y-3">
              <div className="aspect-[4/3] bg-white rounded-xl overflow-hidden">
                <img
                  src={artworkUrl}
                  alt={`${artworkAlt} — finished drawing`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <figcaption className="text-xs uppercase tracking-[0.14em] text-[#101D40] font-medium px-1">
                Fig. 2 — Finished Artwork
              </figcaption>
            </figure>
          </GlassSpotlight>
        </div>
      )}
    </section>
  );
};
