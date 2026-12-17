import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useBrandLogo } from '../../context/BrandLogoContext';

interface ExhibitionLoaderProps {
  mode?: 'intro' | 'compact';
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * White and Electric Cobalt orbital glass loader anchored by the circular Alex Arts emblem.
 */
export const ExhibitionLoader: React.FC<ExhibitionLoaderProps> = ({
  label = 'Loading',
  size = 'md',
  className = '',
}) => {
  const reduced = useReducedMotion();
  const { logoSrc } = useBrandLogo();
  const dimClass =
    size === 'sm' ? 'w-11 h-11' : size === 'lg' ? 'w-20 h-20' : 'w-14 h-14';

  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 py-8 ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className={`relative ${dimClass} flex items-center justify-center`}>
        {!reduced && (
          <motion.div
            aria-hidden="true"
            animate={{ rotate: 360 }}
            transition={{ duration: 2.1, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#245BFF] border-r-[#DCE8FF]"
          />
        )}
        {!reduced && (
          <motion.div
            aria-hidden="true"
            animate={{ rotate: -360 }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-1.5 rounded-full border border-transparent border-b-[#7554E8]/65 border-l-[#245BFF]/35"
          />
        )}
        <div className="w-[68%] h-[68%] rounded-full overflow-hidden border border-[#245BFF]/20 bg-white shadow-[0_6px_18px_rgba(36,91,255,0.18)]">
          <img
            src={logoSrc}
            alt="Alex Arts"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-110"
          />
        </div>
      </div>
      {label && (
        <p className="text-[11px] tracking-[0.18em] uppercase text-[#52607D] font-medium">
          {label}
        </p>
      )}
    </div>
  );
};
