import React, { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

export const LUXURY_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Cursor-reactive white frosted glass surface with soft pale-blue radial reflection
 * and a delicate diagonal light sweep on hover.
 */
interface GlassSpotlightProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'panel' | 'subtle';
  lightSweep?: boolean;
}

export const GlassSpotlight: React.FC<GlassSpotlightProps> = ({
  children,
  className = '',
  variant = 'panel',
  lightSweep = true,
  onMouseMove,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      el.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    }
    onMouseMove?.(e);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={`${
        variant === 'panel' ? 'glass-panel' : 'glass-panel-subtle'
      } glass-spotlight ${
        lightSweep ? 'soft-light-sweep' : ''
      } rounded-2xl transition-colors duration-300 hover:border-[#245BFF]/30 ${className}`}
      {...rest}
    >
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};

/**
 * Subtle spring-physics magnetic wrapper for primary exhibition CTAs.
 */
interface MagneticWrapperProps {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

export const MagneticWrapper: React.FC<MagneticWrapperProps> = ({
  children,
  strength = 0.22,
  className = '',
}) => {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 260, damping: 20, mass: 0.4 });

  if (reduced) {
    return <div className={`inline-block ${className}`}>{children}</div>;
  }

  return (
    <motion.div
      style={{ x: springX, y: springY }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const dx = e.clientX - (rect.left + rect.width / 2);
        const dy = e.clientY - (rect.top + rect.height / 2);
        x.set(dx * strength);
        y.set(dy * strength);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
};

/**
 * Kinetic blur-to-focus reveal container for headlines and exhibition statements.
 */
interface KineticRevealProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

export const KineticReveal: React.FC<KineticRevealProps> = ({
  children,
  delay = 0,
  className = '',
}) => {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{ duration: 0.72, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Split-text masked word reveal for exhibition headlines and section titles.
 */
interface SplitTextRevealProps {
  text: string;
  className?: string;
  delay?: number;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span';
}

export const SplitTextReveal: React.FC<SplitTextRevealProps> = ({
  text,
  className = '',
  delay = 0,
  as = 'h2',
}) => {
  const reduced = useReducedMotion();
  const Tag = as;
  const words = text.split(' ');

  if (reduced) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <Tag className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0"
        >
          <motion.span
            initial={{ y: '105%', opacity: 0, filter: 'blur(4px)' }}
            whileInView={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{
              duration: 0.56,
              delay: delay + idx * 0.045,
              ease: LUXURY_EASE,
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
};

/**
 * Hand-drawn electric cobalt SVG graphite stroke divider that sketches across on scroll.
 */
export const GraphiteStrokeDivider: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const reduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 ${className}`}
    >
      <svg
        viewBox="0 0 1200 18"
        fill="none"
        preserveAspectRatio="none"
        className="w-full h-[10px] overflow-visible"
      >
        <defs>
          <linearGradient id="graphite-stroke-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(36,91,255,0.06)" />
            <stop offset="28%" stopColor="rgba(36,91,255,0.34)" />
            <stop offset="68%" stopColor="rgba(117,84,232,0.22)" />
            <stop offset="100%" stopColor="rgba(36,91,255,0.04)" />
          </linearGradient>
        </defs>
        <motion.path
          d="M0 10 Q 300 4, 620 10 T 1200 9"
          stroke="url(#graphite-stroke-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          initial={reduced ? { pathLength: 1 } : { pathLength: 0, opacity: 0.25 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 1.05, ease: LUXURY_EASE }}
        />
      </svg>
    </div>
  );
};

/**
 * Scroll-triggered architectural section entrance.
 */
export const ExhibitionSectionReveal: React.FC<{
  children: React.ReactNode;
  className?: string;
  delay?: number;
}> = ({ children, className = '', delay = 0 }) => {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 22, filter: 'blur(3px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.68, delay, ease: LUXURY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/**
 * Scroll-linked vertical depth parallax frame.
 */
export const ParallaxFrame: React.FC<{
  children: React.ReactNode;
  className?: string;
  offset?: number;
}> = ({ children, className = '', offset = 24 }) => {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }}>{children}</motion.div>
    </div>
  );
};

/**
 * Razor-thin electric cobalt exhibition scroll indicator with subtle violet tip.
 */
export const ExhibitionScrollProgress: React.FC = () => {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  if (reduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="fixed top-0 left-0 right-0 h-[2px] z-50 bg-gradient-to-r from-[#245BFF] via-[#5E87FF] to-[#7554E8] pointer-events-none"
    />
  );
};
