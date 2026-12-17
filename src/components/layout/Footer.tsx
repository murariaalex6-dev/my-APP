import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Profile, SocialLink } from '../../types/database';
import { useBrandLogo } from '../../context/BrandLogoContext';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { useCurrentYear } from '../../hooks/useCurrentYear';
import { QuickAdminLogin } from '../admin/QuickAdminLogin';

interface FooterProps {
  profile: Profile | null;
  socialLinks: SocialLink[];
}

export const Footer: React.FC<FooterProps> = ({ profile, socialLinks }) => {
  const year = useCurrentYear();
  const { logoSrc } = useBrandLogo();
  const displayName = profile?.display_name || 'Alex Muraria';

  return (
    <footer className="relative border-t border-[#245BFF]/12 bg-[#F7FAFF]/90 backdrop-blur-xl text-[#171C2B] mt-20 sm:mt-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-24 sm:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#245BFF]/10">
          {/* Identity */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full overflow-hidden border border-[#245BFF]/20 bg-white shadow-[0_6px_18px_rgba(36,91,255,0.16)] shrink-0">
                <img
                  src={logoSrc}
                  alt="Alex Arts"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-110"
                />
              </div>
              <div>
                <p className="font-display text-2xl font-semibold tracking-tight text-[#101D40]">
                  {displayName}
                </p>
                <p className="text-xs text-[#52607D]">
                  {profile?.location || 'Visual Artist · Graphite & Charcoal Studio'}
                </p>
              </div>
            </div>
            {profile?.artist_statement && (
              <p className="text-sm text-[#171C2B]/80 leading-relaxed max-w-md">
                {profile.artist_statement}
              </p>
            )}
          </div>

          {/* Exhibition Navigation */}
          <div className="md:col-span-3 space-y-3">
            <p className="text-xs uppercase tracking-[0.16em] text-[#245BFF] font-semibold">
              Exhibition
            </p>
            <ul className="space-y-2.5 text-sm">
              {[
                { to: '/', label: 'Home' },
                { to: '/gallery', label: 'Artwork Gallery' },
                { to: '/contact', label: 'Contact & Commissions' },
              ].map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[#52607D] hover:text-[#245BFF] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Connect & Socials */}
          <div className="md:col-span-4 space-y-3">
            <p className="text-xs uppercase tracking-[0.16em] text-[#245BFF] font-semibold">
              Connect
            </p>
            {socialLinks.length > 0 ? (
              <ul className="space-y-2.5 text-sm">
                {socialLinks.map((link) => (
                  <li key={link.id}>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#171C2B] hover:text-[#245BFF] transition-colors"
                    >
                      <span>{link.display_label || link.platform}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#52607D]">
                Direct studio correspondence is available via the commission enquiry desk.
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                to="/contact?type=commission"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245BFF] hover:text-[#1B49D8] transition-colors"
              >
                <span>Inquire about a commission</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <PWAInstallButton variant="glass" />
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#52607D]">
          <p className="tabular-nums">
            &copy; {year} {displayName} (Alex Arts). All original drawings and exhibition materials reserved.
          </p>
          <QuickAdminLogin />
        </div>
      </div>
    </footer>
  );
};
