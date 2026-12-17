import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { Artwork, EnquiryType, Profile, SocialLink } from '../types/database';
import { fetchPublishedArtworks } from '../lib/artworks';
import { EnquiryForm } from '../components/forms/EnquiryForm';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight, KineticReveal } from '../components/motion/MotionPrimitives';

interface ContactProps {
  profile: Profile | null;
  socialLinks: SocialLink[];
}

export const Contact: React.FC<ContactProps> = ({ profile, socialLinks }) => {
  const [searchParams] = useSearchParams();
  const initialType: EnquiryType =
    searchParams.get('type') === 'commission' ? 'commission' : 'general';
  const initialArtworkId = searchParams.get('artwork') || '';

  const [publishedArtworks, setPublishedArtworks] = useState<Artwork[]>([]);

  useEffect(() => {
    fetchPublishedArtworks()
      .then(setPublishedArtworks)
      .catch(() => {});
  }, []);

  return (
    <>
      <PageMeta
        title="Contact & Commissions — Alex Muraria (Alex Arts)"
        description="Submit a general studio enquiry or commission request to visual artist Alex Muraria."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-20">
        <header className="border-b border-[#245BFF]/12 pb-8 space-y-3">
          <KineticReveal>
            <p className="text-xs uppercase tracking-[0.2em] text-[#245BFF] font-semibold">
              Studio Correspondence
            </p>
          </KineticReveal>
          <KineticReveal delay={0.08}>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#101D40]">
              Contact &amp; Commissions
            </h1>
          </KineticReveal>
        </header>

        <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Studio Guidance */}
          <div className="lg:col-span-5">
            <GlassSpotlight variant="subtle" className="p-7 sm:p-8 space-y-8">
              <div className="space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#101D40]">
                  Commission &amp; Exhibition Desk
                </h2>
                <p className="text-sm sm:text-base text-[#171C2B]/80 leading-relaxed">
                  Whether inquiring about an exhibited work, discussing a bespoke portrait or graphite commission, or arranging curatorial correspondence, please use the form to reach the studio directly.
                </p>
              </div>

              <div className="border-t border-[#245BFF]/10 pt-6 space-y-2.5 text-sm">
                <p className="text-xs uppercase tracking-[0.16em] text-[#245BFF] font-semibold">
                  Studio Details
                </p>
                <p className="text-[#101D40] font-semibold">
                  {profile?.display_name || 'Alex Muraria'}
                </p>
                {profile?.location && <p className="text-[#52607D]">{profile.location}</p>}
              </div>

              {socialLinks.length > 0 && (
                <div className="border-t border-[#245BFF]/10 pt-6 space-y-3">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#245BFF] font-semibold">
                    Social &amp; Links
                  </p>
                  <ul className="space-y-2 text-sm">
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
                </div>
              )}
            </GlassSpotlight>
          </div>

          {/* Enquiry Form */}
          <div className="lg:col-span-7">
            <GlassSpotlight className="p-6 sm:p-10">
              <EnquiryForm
                publishedArtworks={publishedArtworks}
                initialType={initialType}
                initialArtworkId={initialArtworkId}
              />
            </GlassSpotlight>
          </div>
        </div>
      </div>
    </>
  );
};
