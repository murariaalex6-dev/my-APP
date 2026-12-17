import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { LUXURY_EASE } from '../motion/MotionPrimitives';

interface ArtworkZoomLightboxProps {
  open: boolean;
  onClose: () => void;
  src: string;
  alt: string;
  title: string;
  medium?: string | null;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.5;

export const ArtworkZoomLightbox: React.FC<ArtworkZoomLightboxProps> = ({
  open,
  onClose,
  src,
  alt,
  title,
  medium,
}) => {
  const reduced = useReducedMotion();
  const [zoom, setZoom] = useState(1);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const resetView = useCallback(() => {
    setZoom(1);
    animate(x, 0, { duration: 0.25, ease: LUXURY_EASE });
    animate(y, 0, { duration: 0.25, ease: LUXURY_EASE });
  }, [x, y]);

  const changeZoom = useCallback(
    (delta: number) => {
      setZoom((prev) => {
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((prev + delta) * 100) / 100));
        if (next <= 1.02) {
          animate(x, 0, { duration: 0.22, ease: LUXURY_EASE });
          animate(y, 0, { duration: 0.22, ease: LUXURY_EASE });
        }
        return next;
      });
    },
    [x, y]
  );

  useEffect(() => {
    if (!open) {
      setZoom(1);
      x.set(0);
      y.set(0);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        changeZoom(0.4);
      } else if (e.key === '-') {
        e.preventDefault();
        changeZoom(-0.4);
      } else if (e.key === '0') {
        e.preventDefault();
        resetView();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, changeZoom, resetView, x, y]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    changeZoom(delta);
  };

  const handleDoubleClick = () => {
    if (zoom > 1.2) {
      resetView();
    } else {
      setZoom(2.2);
    }
  };

  const panLimit = Math.max(0, (zoom - 1) * 260);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduced ? undefined : { opacity: 0 }}
          transition={{ duration: 0.24, ease: LUXURY_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-white/94 backdrop-blur-2xl flex flex-col justify-between p-3 sm:p-6"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-4 z-20"
          >
            <div className="min-w-0">
              <p className="font-display text-base sm:text-lg font-semibold text-[#101D40] truncate">
                {title}
              </p>
              {medium && (
                <p className="text-xs text-[#52607D] truncate">{medium}</p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close full-frame inspection"
              className="w-11 h-11 rounded-xl bg-white hover:bg-[#DCE8FF] border border-[#245BFF]/20 text-[#101D40] flex items-center justify-center cursor-pointer shadow-sm shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Interactive Zoom & Pan Stage */}
          <div
            ref={stageRef}
            onClick={(e) => e.stopPropagation()}
            onWheel={handleWheel}
            onDoubleClick={handleDoubleClick}
            className="relative flex-1 flex items-center justify-center overflow-hidden my-3 rounded-2xl touch-none"
          >
            <motion.div
              drag={zoom > 1}
              dragConstraints={{
                left: -panLimit,
                right: panLimit,
                top: -panLimit,
                bottom: panLimit,
              }}
              dragElastic={0.1}
              style={{ x, y }}
              initial={reduced ? false : { opacity: 0, scale: 0.94, filter: 'blur(6px)' }}
              animate={{ opacity: 1, scale: zoom, filter: 'blur(0px)' }}
              exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3, ease: LUXURY_EASE }}
              className={`max-h-[76vh] max-w-full flex items-center justify-center ${
                zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
              }`}
            >
              <img
                src={src}
                alt={alt}
                draggable={false}
                referrerPolicy="no-referrer"
                className="max-h-[74vh] max-w-full object-contain rounded-xl shadow-[0_24px_70px_rgba(16,29,64,0.18)] select-none"
              />
            </motion.div>
          </div>

          {/* Bottom Frosted Zoom HUD */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col sm:flex-row items-center justify-between gap-3 z-20"
          >
            <p className="text-xs text-[#52607D] hidden sm:block">
              Scroll or double-tap to inspect linework &middot; Drag when zoomed
            </p>

            <div className="inline-flex items-center gap-1.5 p-1.5 glass-panel rounded-2xl shadow-sm">
              <button
                type="button"
                onClick={() => changeZoom(-0.4)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                className="w-9 h-9 rounded-xl bg-white hover:bg-[#DCE8FF] disabled:opacity-40 text-[#101D40] border border-[#245BFF]/12 flex items-center justify-center cursor-pointer transition-colors"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2.5 text-xs font-mono font-semibold text-[#101D40] tabular-nums min-w-[54px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => changeZoom(0.4)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                className="w-9 h-9 rounded-xl bg-white hover:bg-[#DCE8FF] disabled:opacity-40 text-[#101D40] border border-[#245BFF]/12 flex items-center justify-center cursor-pointer transition-colors"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetView}
                disabled={zoom === 1}
                aria-label="Reset zoom"
                className="w-9 h-9 rounded-xl bg-white hover:bg-[#DCE8FF] disabled:opacity-40 text-[#101D40] border border-[#245BFF]/12 flex items-center justify-center cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
