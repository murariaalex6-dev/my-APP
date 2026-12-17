import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  LayoutDashboard,
  Image as ImageIcon,
  FolderKanban,
  HardDrive,
  Mail,
  BarChart3,
  UserCog,
  Share2,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import {
  getCurrentSession,
  isAdminUser,
  signOutAdmin,
  subscribeToAuthChanges,
} from '../lib/auth';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { useBrandLogo } from '../context/BrandLogoContext';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/artworks', label: 'Artworks', icon: ImageIcon, end: false },
  { to: '/admin/categories', label: 'Categories', icon: FolderKanban, end: false },
  { to: '/admin/media', label: 'Media Vault', icon: HardDrive, end: false },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Mail, end: false },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3, end: false },
  { to: '/admin/profile', label: 'Profile & Logo', icon: UserCog, end: false },
  { to: '/admin/social', label: 'Social Links', icon: Share2, end: false },
  { to: '/admin/settings', label: 'Site Settings', icon: Settings, end: false },
];

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logoSrc } = useBrandLogo();
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;

    getCurrentSession()
      .then((sess) => {
        if (!active) return;
        if (!sess || !isAdminUser(sess.user)) {
          navigate('/admin/login', { replace: true });
          return;
        }
        setSession(sess);
      })
      .catch(() => {
        if (active) navigate('/admin/login', { replace: true });
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    const unsub = subscribeToAuthChanges((nextSession) => {
      if (!nextSession || !isAdminUser(nextSession.user)) {
        setSession(null);
        navigate('/admin/login', { replace: true });
      } else {
        setSession(nextSession);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [navigate]);

  const handleSignOut = async () => {
    await signOutAdmin();
    navigate('/admin/login', { replace: true });
  };

  if (checking) {
    return (
      <div className="min-h-screen exhibition-atmosphere flex items-center justify-center">
        <ExhibitionLoader mode="compact" label="Verifying Studio Session" />
      </div>
    );
  }

  if (!session || !isAdminUser(session.user)) {
    return null;
  }

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-5">
      <div className="space-y-6">
        <Link to="/admin" className="flex items-center gap-3 pb-4 border-b border-[#245BFF]/10">
          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#245BFF]/20 bg-white shrink-0">
            <img src={logoSrc} alt="Alex Arts" referrerPolicy="no-referrer" className="w-full h-full object-cover scale-110" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-semibold text-[#101D40] leading-tight">
              Studio Portal
            </p>
            <p className="text-[11px] text-[#52607D] truncate">{session.user.email}</p>
          </div>
        </Link>

        <nav aria-label="Studio Dashboard Navigation" className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3.5 py-2.5 text-sm rounded-xl transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[#DCE8FF]/80 text-[#245BFF] border border-[#245BFF]/20 font-semibold shadow-sm'
                      : 'text-[#52607D] hover:bg-[#F4F8FF] hover:text-[#101D40] border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-5 border-t border-[#245BFF]/10">
        <Link
          to="/"
          className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#52607D] hover:text-[#245BFF] transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          <span>View Public Exhibition</span>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen exhibition-atmosphere spatial-grid text-[#171C2B] flex flex-col lg:flex-row">
      {/* Desktop Frosted White Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 glass-nav border-r border-[#245BFF]/12 min-h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Frosted White Header */}
      <div className="lg:hidden sticky top-0 z-40 glass-nav border-b border-[#245BFF]/12 px-4 h-14 flex items-center justify-between">
        <Link to="/admin" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full overflow-hidden border border-[#245BFF]/20 bg-white">
            <img src={logoSrc} alt="Alex Arts" referrerPolicy="no-referrer" className="w-full h-full object-cover scale-110" />
          </div>
          <span className="font-display text-base font-semibold text-[#101D40]">Studio Portal</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen((v) => !v)}
          aria-label={mobileNavOpen ? 'Close studio navigation' : 'Open studio navigation'}
          className="w-10 h-10 flex items-center justify-center border border-[#245BFF]/18 bg-white rounded-xl text-[#101D40]"
        >
          {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileNavOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-[#101D40]/30 backdrop-blur-sm"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="w-72 h-full glass-nav border-r border-[#245BFF]/15 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 sm:p-8 lg:p-10 max-w-6xl">
        <Outlet context={{ session }} />
      </main>
    </div>
  );
};
