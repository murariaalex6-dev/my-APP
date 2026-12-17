import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { Profile, SocialLink } from '../../types/database';
import { ExhibitionScrollProgress, LUXURY_EASE } from '../motion/MotionPrimitives';
import { Header } from '../navigation/Header';
import { Footer } from './Footer';
import { FloatingWhatsAppButton } from '../ui/FloatingWhatsAppButton';

interface PublicLayoutProps {
  profile: Profile | null;
  socialLinks: SocialLink[];
}

export const PublicLayout: React.FC<PublicLayoutProps> = ({ profile, socialLinks }) => {
  const location = useLocation();
  const reduced = useReducedMotion();

  return (
    <div className="relative min-h-screen flex flex-col exhibition-atmosphere spatial-grid text-[#171C2B]">
      <ExhibitionScrollProgress />

      {/* Subtle Daylight Pale-Blue & Whisper Violet Ambient Lighting on Pure White */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-44 -left-32 w-[520px] h-[520px] rounded-full bg-[#DCE8FF]/65 blur-[130px]" />
        <div className="absolute top-[24%] -right-36 w-[440px] h-[440px] rounded-full bg-[#7554E8]/[0.06] blur-[140px]" />
        <div className="absolute -bottom-36 left-1/3 w-[520px] h-[420px] rounded-full bg-[#DCE8FF]/55 blur-[140px]" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        <Header />
        <main id="main-content" className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={reduced ? false : { opacity: 0, y: 10, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={reduced ? undefined : { opacity: 0, y: -6, filter: 'blur(4px)' }}
              transition={{ duration: 0.34, ease: LUXURY_EASE }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer profile={profile} socialLinks={socialLinks} />
      </div>

      <FloatingWhatsAppButton />
    </div>
  );
};
