import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const WHATSAPP_URL = 'https://wa.me/254114769050';

export const FloatingWhatsAppButton: React.FC = () => {
  const reduced = useReducedMotion();

  return (
    <motion.a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact Alex Arts on WhatsApp"
      title="Chat on WhatsApp (+254 114 769 050)"
      initial={reduced ? false : { opacity: 0, scale: 0.85, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      whileHover={reduced ? undefined : { scale: 1.07, y: -2 }}
      whileTap={reduced ? undefined : { scale: 0.96 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 sm:right-6 z-40 group flex items-center gap-2.5 rounded-full p-1.5 bg-white/90 backdrop-blur-xl border border-[#245BFF]/18 shadow-[0_14px_34px_-8px_rgba(16,29,64,0.22)] hover:border-[#25D366]/50 hover:shadow-[0_18px_40px_-8px_rgba(37,211,102,0.32)] transition-shadow"
    >
      <span className="hidden md:inline-block pl-3 pr-0.5 text-xs font-semibold text-[#101D40] group-hover:text-[#128C7E] transition-colors whitespace-nowrap">
        WhatsApp
      </span>
      <span className="w-11 h-11 rounded-full bg-[#25D366] text-white flex items-center justify-center shadow-inner shrink-0">
        <svg
          viewBox="0 0 32 32"
          fill="currentColor"
          className="w-5 h-5"
          aria-hidden="true"
        >
          <path d="M16.01 3.2C9.04 3.2 3.38 8.85 3.38 15.82c0 2.22.58 4.4 1.69 6.32L3.2 28.8l6.83-1.79a12.57 12.57 0 0 0 5.98 1.52h.01c6.96 0 12.62-5.66 12.62-12.63 0-3.37-1.31-6.54-3.7-8.93A12.54 12.54 0 0 0 16.01 3.2zm7.34 17.95c-.31.87-1.8 1.66-2.49 1.76-.64.1-1.45.14-2.34-.15-.54-.17-1.23-.4-2.12-.79-3.73-1.61-6.17-5.36-6.36-5.61-.19-.25-1.52-2.02-1.52-3.86 0-1.84.96-2.74 1.3-3.12.34-.37.75-.47 1-.47.25 0 .5 0 .72.01.23.01.54-.09.85.65.31.75 1.06 2.59 1.15 2.78.09.19.16.41.03.66-.13.25-.19.41-.37.62-.19.22-.39.49-.56.66-.19.19-.38.39-.16.77.22.37.98 1.61 2.1 2.61 1.44 1.28 2.65 1.68 3.03 1.87.37.19.59.16.81-.09.22-.25.94-1.09 1.19-1.47.25-.37.5-.31.84-.19.34.12 2.18 1.03 2.55 1.21.37.19.62.28.72.44.09.15.09.9-.22 1.77z" />
        </svg>
      </span>
    </motion.a>
  );
};
