import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { LUXURY_EASE } from '../motion/MotionPrimitives';

interface ArtworkImageProps {
  src: string | null | undefined;
  alt: string;
  title?: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  aspectClassName?: string;
}

export const ArtworkImage: React.FC<ArtworkImageProps> = ({
  src,
  alt,
  title,
  className = '',
  imgClassName = 'object-cover w-full h-full',
  priority = false,
  aspectClassName = 'aspect-[4/5]',
}) => {
  const reduced = useReducedMotion();
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setErrored(false);
  }, [src]);

  if (!src || errored) {
    return (
      <div
        className={`relative overflow-hidden bg-[#F4F8FF] border border-[#245BFF]/12 flex flex-col items-center justify-center p-6 text-center rounded-xl ${aspectClassName} ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sparkles className="w-5 h-5 text-[#245BFF] mb-2" aria-hidden="true" />
        <p className="font-display text-lg text-[#101D40]">{title || alt}</p>
        <p className="text-xs text-[#52607D] mt-1">Image awaiting exhibition upload</p>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-[#F4F8FF] rounded-xl ${aspectClassName} ${className}`}
    >
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-10 skeleton-shimmer"
        />
      )}

      <motion.div
        initial={
          reduced
            ? false
            : {
                clipPath: 'inset(7% 0% 0% 0% round 12px)',
                scale: 1.045,
                opacity: 0,
                filter: 'blur(4px)',
              }
        }
        animate={
          loaded
            ? {
                clipPath: 'inset(0% 0% 0% 0% round 12px)',
                scale: 1,
                opacity: 1,
                filter: 'blur(0px)',
              }
            : undefined
        }
        transition={{ duration: 0.72, ease: LUXURY_EASE }}
        className="w-full h-full will-change-transform"
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(true);
            setErrored(true);
          }}
          className={imgClassName}
        />
      </motion.div>
    </div>
  );
};
