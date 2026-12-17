import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import type { Profile, SocialLink } from './types/database';
import {
  fetchActiveSocialLinks,
  fetchArtistProfile,
  fetchPublicSiteSettings,
} from './lib/profile';
import { VideoLogo } from './components/ui/VideoLogo';
import { LUXURY_EASE } from './components/motion/MotionPrimitives';
import { PublicLayout } from './components/layout/PublicLayout';
import { OfflineIndicator } from './components/pwa/OfflineIndicator';
import { ToastProvider } from './components/ui/ToastProvider';
import { BrandLogoProvider } from './context/BrandLogoContext';
import { Home } from './pages/Home';
import { Gallery } from './pages/Gallery';
import { ArtworkDetail } from './pages/ArtworkDetail';
import { Contact } from './pages/Contact';
import { AdminLogin } from './admin/AdminLogin';
import { AdminLayout } from './admin/AdminLayout';
import { AdminDashboard } from './admin/AdminDashboard';
import { ArtworkManager } from './admin/ArtworkManager';
import { CategoryManager } from './admin/CategoryManager';
import { MediaManager } from './admin/MediaManager';
import { EnquiriesManager } from './admin/EnquiriesManager';
import { AnalyticsDashboard } from './admin/AnalyticsDashboard';
import { ProfileEditor } from './admin/ProfileEditor';
import { SocialLinksManager } from './admin/SocialLinksManager';
import { SettingsManager } from './admin/SettingsManager';

const INTRO_SESSION_KEY = 'alex_arts_video_intro_played';

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [siteSettings, setSiteSettings] = useState<Record<string, unknown>>({});

  // Play the official Alex Arts circular video logo on initial exhibition arrival
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const isAdminPath = window.location.pathname.startsWith('/admin');
    if (isAdminPath) return false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return false;
    return !sessionStorage.getItem(INTRO_SESSION_KEY);
  });

  useEffect(() => {
    Promise.all([
      fetchArtistProfile().catch(() => null),
      fetchActiveSocialLinks().catch(() => []),
      fetchPublicSiteSettings().catch(() => ({})),
    ]).then(([prof, links, settings]) => {
      setProfile(prof);
      setSocialLinks(links);
      setSiteSettings(settings);
    });
  }, []);

  const dismissIntro = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    }
    setShowIntro(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <BrandLogoProvider siteSettings={siteSettings}>
        <ToastProvider>
          <OfflineIndicator />
          {/* Initial Exhibition Circular Video Logo Curtain */}
          <AnimatePresence>
            {showIntro && (
              <motion.div
                key="video-intro-curtain"
                aria-label="Exhibition Introduction"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 1.02, filter: 'blur(8px)' }}
                transition={{ duration: 0.6, ease: LUXURY_EASE }}
                className="fixed inset-0 z-50 exhibition-atmosphere spatial-grid flex flex-col items-center justify-center p-6"
              >
                <VideoLogo
                  mode="intro"
                  autoPlay
                  loop={false}
                  showControls
                  onEnded={() => {
                    window.setTimeout(dismissIntro, 500);
                  }}
                />

                <button
                  type="button"
                  onClick={dismissIntro}
                  className="mt-7 px-6 py-2.5 glass-panel hover:border-[#245BFF]/40 rounded-full text-xs uppercase tracking-[0.18em] text-[#101D40] hover:text-[#245BFF] font-medium transition-all cursor-pointer"
                >
                  Enter Exhibition &rarr;
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <BrowserRouter>
            <Routes>
              {/* Public Digital Exhibition */}
              <Route
                element={<PublicLayout profile={profile} socialLinks={socialLinks} />}
              >
                <Route
                  path="/"
                  element={
                    <Home
                      profile={profile}
                      siteSettings={siteSettings}
                      introActive={showIntro}
                    />
                  }
                />
                <Route path="/gallery" element={<Gallery />} />
                <Route
                  path="/artwork/:slug"
                  element={<ArtworkDetail profile={profile} />}
                />
                <Route
                  path="/contact"
                  element={<Contact profile={profile} socialLinks={socialLinks} />}
                />
              </Route>

              {/* Private Studio Administration */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="artworks" element={<ArtworkManager />} />
                <Route path="categories" element={<CategoryManager />} />
                <Route path="media" element={<MediaManager />} />
                <Route path="enquiries" element={<EnquiriesManager />} />
                <Route path="analytics" element={<AnalyticsDashboard />} />
                <Route path="profile" element={<ProfileEditor />} />
                <Route path="social" element={<SocialLinksManager />} />
                <Route path="settings" element={<SettingsManager />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </BrandLogoProvider>
    </MotionConfig>
  );
}
