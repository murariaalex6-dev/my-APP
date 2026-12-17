import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { useBrandLogo } from '../../context/BrandLogoContext';
import { MagneticWrapper, LUXURY_EASE } from '../motion/MotionPrimitives';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { QuickAdminLogin } from '../admin/QuickAdminLogin';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export const Header: React.FC = () => {
  const { logoSrc } = useBrandLogo();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 lg:px-10 pt-3">
      <div className="max-w-7xl mx-auto glass-nav rounded-2xl px-3.5 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
        {/* Zone 1: Brand Wordmark + Compact Circular Emblem */}
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 sm:gap-3 text-[#101D40] whitespace-nowrap shrink-0 group"
          aria-label="Alex Muraria — Alex Arts Home"
        >
          <span className="w-9 h-9 rounded-full overflow-hidden border border-[#245BFF]/20 bg-white shadow-[0_4px_14px_rgba(36,91,255,0.16)] shrink-0">
            <img
              src={logoSrc}
              alt="Alex Arts"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover scale-110 transition-transform duration-300 group-hover:scale-125"
            />
          </span>
          <span className="font-display text-lg sm:text-xl font-semibold tracking-tight">
            Alex Muraria
          </span>
        </Link>

        {/* Zone 2: Clean Typography Nav Links with Electric Cobalt Shared Beam */}
        <nav
          aria-label="Primary Exhibition Navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative text-sm font-medium whitespace-nowrap shrink-0 py-1.5 transition-colors ${
                  isActive
                    ? 'text-[#101D40]'
                    : 'text-[#52607D] hover:text-[#245BFF]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-beam"
                      transition={{ duration: 0.35, ease: LUXURY_EASE }}
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#245BFF] to-[#7554E8]"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action + Mobile Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <MagneticWrapper className="hidden sm:inline-block">
            <Link
              to="/contact?type=commission"
              className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide bg-[#245BFF] hover:bg-[#1B49D8] text-white shadow-[0_8px_22px_-6px_rgba(36,91,255,0.5)] transition-all rounded-xl whitespace-nowrap shrink-0"
            >
              Enquire
            </Link>
          </MagneticWrapper>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#101D40] border border-[#245BFF]/18 rounded-xl bg-white/80 hover:bg-[#DCE8FF]/50 transition-colors"
            aria-expanded={mobileOpen}
            aria-controls="mobile-exhibition-nav"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Frosted White Glass Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-exhibition-nav"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: LUXURY_EASE }}
            className="md:hidden max-w-7xl mx-auto mt-2 glass-nav rounded-2xl px-4 py-5 space-y-2"
          >
            <nav aria-label="Mobile Exhibition Navigation" className="flex flex-col space-y-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `px-3.5 py-3 text-base font-medium rounded-xl transition-colors ${
                      isActive
                        ? 'bg-[#DCE8FF]/75 text-[#245BFF] border border-[#245BFF]/20'
                        : 'text-[#171C2B] hover:bg-[#F4F8FF] hover:text-[#245BFF]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="pt-3 border-t border-[#245BFF]/10 flex flex-col gap-2.5">
              <Link
                to="/contact?type=commission"
                className="w-full min-h-[44px] inline-flex items-center justify-center px-4 py-3 text-sm font-semibold bg-[#245BFF] hover:bg-[#1B49D8] text-white rounded-xl"
              >
                Enquire
              </Link>
              <PWAInstallButton variant="glass" className="w-full min-h-[44px] justify-center" />
              <QuickAdminLogin className="w-full min-h-[44px] justify-center" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
