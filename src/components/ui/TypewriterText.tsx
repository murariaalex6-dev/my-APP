import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Volume2, VolumeX } from 'lucide-react';

interface TypewriterTextProps {
  phrases: string[];
  typingSpeed?: number;
  deletingSpeed?: number;
  pauseDuration?: number;
  enableSound?: boolean;
  active?: boolean;
  className?: string;
}

export const TypewriterText: React.FC<TypewriterTextProps> = ({
  phrases,
  typingSpeed = 52,
  deletingSpeed = 24,
  pauseDuration = 2200,
  enableSound = false,
  active = true,
  className = '',
}) => {
  const reduced = useReducedMotion();
  const safePhrases = phrases.length > 0 ? phrases : ['Original Graphite & Charcoal Studies'];

  const [phraseIndex, setPhraseIndex] = useState(0);
  const [displayed, setDisplayed] = useState(() => (reduced ? safePhrases[0] : ''));
  const [isDeleting, setIsDeleting] = useState(false);
  const [isInViewport, setIsInViewport] = useState(true);
  const [userMuted, setUserMuted] = useState(false);

  const containerRef = useRef<HTMLSpanElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getOrCreateAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    return audioCtxRef.current;
  }, []);

  const unlockAudio = useCallback(() => {
    if (!enableSound || reduced) return;
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }, [enableSound, reduced, getOrCreateAudioContext]);

  const playKeystrokeSound = useCallback(
    (char: string) => {
      if (
        !enableSound ||
        !active ||
        userMuted ||
        reduced ||
        !isInViewport ||
        typeof document === 'undefined' ||
        document.visibilityState !== 'visible'
      ) {
        return;
      }

      const ctx = getOrCreateAudioContext();
      if (!ctx) return;

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
        return;
      }

      try {
        const now = ctx.currentTime;
        const isSpace = char === ' ';
        const pitchJitter = 0.92 + Math.random() * 0.16;

        // 1. Crisp filtered key-click transient
        const bufferSize = Math.floor(ctx.sampleRate * 0.018);
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
        }

        const noiseSource = ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime((isSpace ? 950 : 1850) * pitchJitter, now);
        filter.Q.setValueAtTime(1.5, now);

        const noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(isSpace ? 0.032 : 0.045, now);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

        noiseSource.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);
        noiseSource.start(now);

        // 2. Subtle warm mechanical body tap
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime((isSpace ? 125 : 195) * pitchJitter, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.022);

        oscGain.gain.setValueAtTime(isSpace ? 0.025 : 0.02, now);
        oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.024);
      } catch {
        // Ignore transient audio playback restrictions
      }
    },
    [enableSound, active, userMuted, reduced, isInViewport, getOrCreateAudioContext]
  );

  // Track viewport visibility so sound stops immediately if scrolled offscreen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  // Unlock Web Audio cleanly on first user interaction & close AudioContext on unmount
  useEffect(() => {
    if (!enableSound || reduced) return;

    unlockAudio();

    const handleGesture = () => {
      unlockAudio();
    };

    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    window.addEventListener('touchstart', handleGesture, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
      window.removeEventListener('touchstart', handleGesture);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [enableSound, reduced, unlockAudio]);

  // Typewriter character cadence
  useEffect(() => {
    if (reduced) {
      setDisplayed(safePhrases[0]);
      return;
    }

    if (!active) return;

    const current = safePhrases[phraseIndex % safePhrases.length];
    let timeoutId: number;

    if (!isDeleting && displayed.length < current.length) {
      const nextChar = current.charAt(displayed.length);
      timeoutId = window.setTimeout(() => {
        setDisplayed(current.slice(0, displayed.length + 1));
        playKeystrokeSound(nextChar);
      }, typingSpeed);
    } else if (!isDeleting && displayed.length === current.length) {
      timeoutId = window.setTimeout(() => {
        setIsDeleting(true);
      }, pauseDuration);
    } else if (isDeleting && displayed.length > 0) {
      timeoutId = window.setTimeout(() => {
        setDisplayed(current.slice(0, displayed.length - 1));
      }, deletingSpeed);
    } else {
      setIsDeleting(false);
      setPhraseIndex((prev) => (prev + 1) % safePhrases.length);
    }

    return () => window.clearTimeout(timeoutId);
  }, [
    displayed,
    isDeleting,
    phraseIndex,
    pauseDuration,
    deletingSpeed,
    typingSpeed,
    reduced,
    active,
    safePhrases,
    playKeystrokeSound,
  ]);

  const toggleSound = () => {
    const nextMuted = !userMuted;
    setUserMuted(nextMuted);
    if (!nextMuted) {
      unlockAudio();
    }
  };

  return (
    <span ref={containerRef} className={`inline-flex items-center flex-wrap gap-1.5 ${className}`}>
      <span className="inline-flex items-baseline gap-1">
        <span className="bg-gradient-to-r from-[#101D40] via-[#245BFF] to-[#7554E8] bg-clip-text text-transparent font-semibold">
          {displayed}
        </span>
        {!reduced && (
          <span
            aria-hidden="true"
            className="inline-block w-[2px] h-[1.05em] translate-y-[0.12em] bg-[#245BFF] rounded-full animate-pulse"
          />
        )}
      </span>

      {enableSound && !reduced && (
        <button
          type="button"
          onClick={toggleSound}
          aria-label={userMuted ? 'Enable typing sound' : 'Mute typing sound'}
          title={userMuted ? 'Enable typing sound' : 'Mute typing sound'}
          className="inline-flex items-center justify-center w-6 h-6 rounded-md text-[#52607D] hover:text-[#245BFF] hover:bg-[#DCE8FF]/60 transition-colors cursor-pointer shrink-0"
        >
          {userMuted ? (
            <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-[#245BFF]" aria-hidden="true" />
          )}
        </button>
      )}
    </span>
  );
};
