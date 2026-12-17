import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Volume2, VolumeX, Play, Pause } from 'lucide-react';
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';

export const VIDEO_LOGO_SRC = '/assets/aistudio/video_logo_b80c3b1b.mp4';
export const STATIC_LOGO_SRC = '/assets/aistudio/Alex_logo_83c192b7.jpeg';

interface VideoLogoProps {
  mode?: 'intro' | 'showcase' | 'compact';
  autoPlay?: boolean;
  loop?: boolean;
  showControls?: boolean;
  onEnded?: () => void;
  className?: string;
}

/**
 * Renders the compressed official Alex Arts circular video logo
 * (/assets/aistudio/video_logo_b80c3b1b.mp4) inside a refined frosted glass medallion.
 * Attempts playback with audio first and gracefully falls back to muted autoplay
 * if the browser requires interaction, enabling sound automatically on play/replay gestures.
 */
export const VideoLogo: React.FC<VideoLogoProps> = ({
  mode = 'showcase',
  autoPlay = true,
  loop = false,
  showControls = true,
  onEnded,
  className = '',
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const reduced = useReducedMotion();

  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(autoPlay && !reduced);
  const [ended, setEnded] = useState(false);

  // Subtle 3D interactive glass tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [5, -5]), {
    stiffness: 180,
    damping: 22,
  });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-6, 6]), {
    stiffness: 180,
    damping: 22,
  });

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || reduced || !autoPlay) return;

    let cancelled = false;
    const startPlayback = async () => {
      try {
        // Attempt unmuted autoplay first so audio plays immediately when permitted
        vid.muted = false;
        await vid.play();
        if (!cancelled) {
          setMuted(false);
          setPlaying(true);
        }
      } catch {
        // Browser policy blocked unmuted autoplay; start muted cleanly and offer 1-tap unmute
        try {
          vid.muted = true;
          await vid.play();
          if (!cancelled) {
            setMuted(true);
            setPlaying(true);
          }
        } catch {
          if (!cancelled) setPlaying(false);
        }
      }
    };

    void startPlayback();
    return () => {
      cancelled = true;
    };
  }, [autoPlay, reduced]);

  const handleReplay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    setEnded(false);
    vid.currentTime = 0;
    // User gesture allows unmuted audio playback
    vid.muted = false;
    setMuted(false);
    vid
      .play()
      .then(() => setPlaying(true))
      .catch(() => {
        vid.muted = true;
        setMuted(true);
        vid.play().then(() => setPlaying(true)).catch(() => {});
      });
  };

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      if (ended) vid.currentTime = 0;
      setEnded(false);
      // Enable audio when user clicks play
      if (vid.muted) {
        vid.muted = false;
        setMuted(false);
      }
      vid.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const next = !muted;
    vid.muted = next;
    setMuted(next);
    if (!next && vid.paused) {
      vid.play().then(() => setPlaying(true)).catch(() => {});
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || mode === 'compact') return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const circleSizeClass =
    mode === 'compact'
      ? 'w-28 h-28'
      : mode === 'intro'
        ? 'w-48 h-48 sm:w-56 sm:h-56'
        : 'w-40 h-40 sm:w-48 sm:h-48';

  return (
    <div className={`flex flex-col items-center gap-3.5 ${className}`}>
      <motion.div
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          reduced || mode === 'compact'
            ? undefined
            : { rotateX, rotateY, transformPerspective: 900 }
        }
        className={`relative group ${circleSizeClass} rounded-full p-[3px] bg-gradient-to-br from-[#245BFF]/45 via-[#DCE8FF] to-[#7554E8]/35 shadow-[0_18px_46px_-14px_rgba(36,91,255,0.28)]`}
      >
        {/* Subtle pale-ice ambient halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-[#DCE8FF]/80 via-[#245BFF]/10 to-[#7554E8]/10 blur-xl opacity-80 group-hover:opacity-100 transition-opacity duration-500"
        />

        {/* Circular clipped signature viewport */}
        <div className="relative w-full h-full rounded-full overflow-hidden bg-white border-2 border-white shadow-inner">
          {reduced ? (
            <img
              src={STATIC_LOGO_SRC}
              alt="Alex Arts Signature Logo"
              className="w-full h-full object-cover object-center scale-105"
            />
          ) : (
            <video
              ref={videoRef}
              src={VIDEO_LOGO_SRC}
              autoPlay={autoPlay}
              muted={muted}
              loop={loop}
              playsInline
              preload="auto"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => {
                setPlaying(false);
                setEnded(true);
                onEnded?.();
              }}
              className="w-full h-full object-cover object-center scale-[1.08]"
            />
          )}

          {/* Crisp glass specular rim reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-[#245BFF]/15 bg-gradient-to-b from-white/15 via-transparent to-transparent"
          />
        </div>
      </motion.div>

      {/* Refined frosted white & cobalt controls neatly positioned beneath the circular medallion */}
      {showControls && !reduced && (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full glass-panel shadow-sm">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause Alex Arts video logo' : 'Play Alex Arts video logo'}
            className="w-8 h-8 rounded-full bg-white hover:bg-[#DCE8FF] text-[#101D40] hover:text-[#245BFF] border border-[#245BFF]/12 flex items-center justify-center transition-colors cursor-pointer"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleReplay}
            aria-label="Replay Alex Arts signature with sound"
            className="w-8 h-8 rounded-full bg-white hover:bg-[#DCE8FF] text-[#101D40] hover:text-[#245BFF] border border-[#245BFF]/12 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <span className="px-2 text-[11px] font-medium tracking-[0.14em] uppercase text-[#101D40] whitespace-nowrap">
            Alex Arts
          </span>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Enable video sound' : 'Mute video sound'}
            className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-full border transition-colors cursor-pointer text-[11px] font-medium whitespace-nowrap ${
              muted
                ? 'bg-[#245BFF] text-white border-[#245BFF] hover:bg-[#1B49D8]'
                : 'bg-white text-[#245BFF] border-[#245BFF]/20 hover:bg-[#DCE8FF]'
            }`}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{muted ? 'Sound On' : 'Audio'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
