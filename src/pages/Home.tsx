import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Compass, Layers } from 'lucide-react';
import type { Artwork, Category, Profile } from '../types/database';
import { fetchActiveCategories, fetchPublishedArtworks } from '../lib/artworks';
import { BUCKETS, getPublicStorageUrl } from '../lib/storage';
import { VideoLogo } from '../components/ui/VideoLogo';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { ArtworkCard } from '../components/gallery/ArtworkCard';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { PageMeta } from '../components/ui/PageMeta';
import { TypewriterText } from '../components/ui/TypewriterText';
import { ColorMixText } from '../components/ui/ColorMixText';
import { PWAInstallButton } from '../components/pwa/PWAInstallButton';
import {
  ExhibitionSectionReveal,
  GlassSpotlight,
  GraphiteStrokeDivider,
  KineticReveal,
  MagneticWrapper,
  ParallaxFrame,
  SplitTextReveal,
} from '../components/motion/MotionPrimitives';

interface HomeProps {
  profile: Profile | null;
  siteSettings: Record<string, unknown>;
  introActive?: boolean;
}

const HERO_TYPEWRITER_PHRASES = [
  'Hand-Drawn Graphite & Charcoal.',
  'Living Digital Art Exhibition.',
  'Intimate Portrait Studies.',
  'Precision in Every Line.',
];

export const Home: React.FC<HomeProps> = ({
  profile,
  siteSettings,
  introActive = false,
}) => {
  const [featuredWorks, setFeaturedWorks] = useState<Artwork[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [works, cats] = await Promise.all([
          fetchPublishedArtworks({ featuredOnly: true, limit: 4 }),
          fetchActiveCategories(),
        ]);
        if (!active) return;

        if (works.length === 0) {
          const latest = await fetchPublishedArtworks({ limit: 4 });
          if (active) setFeaturedWorks(latest);
        } else {
          setFeaturedWorks(works);
        }
        setCategories(cats);
      } catch {
        // Graceful empty state if backend is unreachable or key unset
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const heroImageUrl = getPublicStorageUrl(BUCKETS.SITE_ASSETS, profile?.hero_image_path);
  const leadFeaturedUrl = featuredWorks[0]
    ? getPublicStorageUrl(BUCKETS.PUBLIC_ARTWORK, featuredWorks[0].artwork_image_path)
    : null;
  const activeHeroImage = heroImageUrl || leadFeaturedUrl;

  const statementText =
    profile?.artist_statement ||
    (typeof siteSettings.hero_statement === 'string' && siteSettings.hero_statement) ||
    'Original graphite and charcoal works exploring human presence, stillness, and the precision of hand-drawn form within a contemporary digital exhibition.';

  return (
    <>
      <PageMeta
        title="Alex Muraria — Digital Art Exhibition & Studio (Alex Arts)"
        description="Explore original graphite and charcoal works, photograph-to-drawing studies, and commissions by visual artist Alex Muraria (Alex Arts)."
      />

      {/* Luminous Pure White & Electric Cobalt Editorial Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-18 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 sm:gap-12 lg:gap-14 items-center">
          {/* Left Column: Expressive Typographic Hierarchy + Typewriter */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-7 sm:space-y-9">
            <div className="space-y-5 sm:space-y-6">
              <KineticReveal delay={0.04}>
                <p className="text-xs uppercase tracking-[0.2em] sm:tracking-[0.22em] text-[#245BFF] font-semibold">
                  Contemporary Drawing Exhibition &amp; Studio
                </p>
              </KineticReveal>

              <KineticReveal delay={0.1}>
                <div className="space-y-3">
                  <h1 className="font-display text-4xl sm:text-6xl xl:text-[72px] font-semibold tracking-tight leading-[1.04] text-[#101D40] headline-balance">
                    {profile?.display_name || 'Alex Muraria'}
                  </h1>
                  <div className="font-display text-lg sm:text-2xl min-h-[1.6em] text-[#101D40]">
                    <TypewriterText
                      phrases={HERO_TYPEWRITER_PHRASES}
                      active={!introActive}
                      enableSound={!introActive}
                    />
                  </div>
                </div>
              </KineticReveal>

              <KineticReveal delay={0.18}>
                <p className="text-base sm:text-lg text-[#171C2B]/85 leading-relaxed max-w-xl">
                  <ColorMixText text={statementText} />
                </p>
              </KineticReveal>
            </div>

            <KineticReveal delay={0.26} className="space-y-7 sm:space-y-8">
              <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                <MagneticWrapper>
                  <Link
                    to="/gallery"
                    className="soft-light-sweep min-h-[46px] inline-flex items-center gap-2.5 px-6 sm:px-7 py-3 bg-[#245BFF] hover:bg-[#1B49D8] text-white shadow-[0_14px_32px_-10px_rgba(36,91,255,0.55)] transition-all text-sm font-semibold rounded-xl whitespace-nowrap"
                  >
                    <span>Explore Gallery</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </MagneticWrapper>

                <Link
                  to="/contact?type=commission"
                  className="min-h-[46px] inline-flex items-center gap-2 px-6 py-3 glass-panel-subtle hover:border-[#245BFF]/35 text-[#101D40] hover:text-[#245BFF] transition-all text-sm font-medium rounded-xl whitespace-nowrap"
                >
                  <span>Enquire</span>
                </Link>

                <PWAInstallButton variant="glass" className="min-h-[46px]" />
              </div>

              <div className="pt-5 sm:pt-6 border-t border-[#245BFF]/12 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#52607D]">
                <span className="font-semibold text-[#101D40]">Signature Identity: Alex Arts</span>
                <span aria-hidden="true">&middot;</span>
                <span>{profile?.location || 'Private Studio & Digital Exhibition'}</span>
                <span aria-hidden="true">&middot;</span>
                <Link to="/contact?type=commission" className="text-[#245BFF] font-medium hover:underline">
                  Commissions Open
                </Link>
              </div>
            </KineticReveal>
          </div>

          {/* Right Column: Hero Artwork Plate OR Compact Circular Alex Arts Video Logo */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            {activeHeroImage ? (
              <ParallaxFrame className="w-full" offset={16}>
                <GlassSpotlight className="p-3 sm:p-4">
                  <ArtworkImage
                    src={activeHeroImage}
                    alt={
                      featuredWorks[0]?.alt_text ||
                      `${profile?.display_name || 'Alex Muraria'} exhibition feature`
                    }
                    title={featuredWorks[0]?.title || 'Exhibition Feature'}
                    priority
                    aspectClassName="aspect-[4/4.3]"
                  />
                  {featuredWorks[0] && (
                    <div className="pt-3.5 px-1 flex items-center justify-between gap-4 text-xs text-[#52607D]">
                      <span className="truncate">
                        Featured Work:{' '}
                        <strong className="font-semibold text-[#101D40]">
                          {featuredWorks[0].title}
                        </strong>
                      </span>
                      <Link
                        to={`/artwork/${featuredWorks[0].slug}`}
                        className="inline-flex items-center gap-1 text-[#245BFF] font-medium hover:underline whitespace-nowrap shrink-0"
                      >
                        <span>View Study</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </GlassSpotlight>
              </ParallaxFrame>
            ) : (
              <div className="glass-panel rounded-3xl px-6 py-8 sm:px-8 sm:py-9 flex flex-col items-center justify-center w-full max-w-sm lg:w-auto">
                <VideoLogo mode="showcase" autoPlay loop showControls />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Dedicated Alex Arts Circular Monogram Band when Artwork occupies Hero */}
      {activeHeroImage && (
        <ExhibitionSectionReveal>
          <GraphiteStrokeDivider />
          <section className="py-14 sm:py-16 lg:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
              <GlassSpotlight className="p-6 sm:p-10 lg:p-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <p className="text-xs uppercase tracking-[0.2em] text-[#245BFF] font-semibold">
                      Studio Signature
                    </p>
                    <SplitTextReveal
                      text="The Alex Arts Monogram"
                      className="font-display text-2xl sm:text-4xl font-semibold text-[#101D40]"
                    />
                    <p className="text-sm sm:text-base text-[#171C2B]/85 leading-relaxed max-w-xl">
                      <ColorMixText text="Every exhibition plate carries the unmistakable hand-drawn blue pencil signature of Alex Arts—bridging physical graphite craft with a spatial digital presentation." />
                    </p>
                  </div>
                  <div className="lg:col-span-5 flex justify-center lg:justify-end">
                    <VideoLogo mode="showcase" autoPlay loop showControls />
                  </div>
                </div>
              </GlassSpotlight>
            </div>
          </section>
        </ExhibitionSectionReveal>
      )}

      {/* Featured Works */}
      <ExhibitionSectionReveal>
        <GraphiteStrokeDivider />
        <section className="py-16 sm:py-20 lg:py-26">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 sm:mb-12">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#245BFF] font-semibold">
                  Selected Exhibition
                </p>
                <SplitTextReveal
                  text="Featured Works"
                  className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40] mt-1.5"
                />
              </div>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#245BFF] hover:text-[#1B49D8] transition-colors whitespace-nowrap"
              >
                <span>View Complete Gallery</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            {loading ? (
              <ExhibitionLoader mode="compact" label="Curating Exhibition" />
            ) : featuredWorks.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-9">
                {featuredWorks.map((work, idx) => (
                  <div key={work.id} className={idx === 0 ? 'md:col-span-2 lg:col-span-1' : ''}>
                    <ArtworkCard artwork={work} featuredLayout={idx === 0} />
                  </div>
                ))}
              </div>
            ) : (
              <GlassSpotlight className="p-7 sm:p-12 text-center max-w-2xl mx-auto">
                <div className="space-y-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
                    Exhibition Catalogue
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#101D40]">
                    Your exhibition is ready for its first artwork.
                  </h3>
                  <p className="text-sm text-[#171C2B]/85 leading-relaxed">
                    <ColorMixText text="No published artworks have been placed on view yet. Once graphite and charcoal works are uploaded in the Studio Portal, they appear here automatically." />
                  </p>
                  <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                    <Link
                      to="/admin/login"
                      className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white transition-all text-xs font-semibold rounded-xl"
                    >
                      <span>Open Studio Portal</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/contact?type=commission"
                      className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 glass-panel-subtle hover:border-[#245BFF]/35 text-[#101D40] text-xs font-medium rounded-xl"
                    >
                      <span>Enquire</span>
                    </Link>
                  </div>
                </div>
              </GlassSpotlight>
            )}
          </div>
        </section>
      </ExhibitionSectionReveal>

      {/* Artist Profile */}
      <ExhibitionSectionReveal>
        <GraphiteStrokeDivider />
        <section className="py-16 sm:py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <GlassSpotlight variant="subtle" className="p-6 sm:p-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
                <div className="lg:col-span-4 space-y-2">
                  <p className="text-xs uppercase tracking-[0.2em] text-[#245BFF] font-semibold">
                    Artist Profile
                  </p>
                  <SplitTextReveal
                    text={profile?.display_name || 'Alex Muraria'}
                    className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40]"
                  />
                  {profile?.location && (
                    <p className="text-sm text-[#52607D]">{profile.location}</p>
                  )}
                </div>

                <div className="lg:col-span-8 space-y-6">
                  {profile?.bio ? (
                    <p className="text-base sm:text-lg text-[#171C2B]/85 leading-relaxed whitespace-pre-line max-w-prose">
                      <ColorMixText text={profile.bio} />
                    </p>
                  ) : (
                    <p className="text-base text-[#171C2B]/85 leading-relaxed max-w-prose">
                      <ColorMixText text="The artist biography is ready to be authored from the Studio Profile Editor. Every line, study, and commission is archived directly in the Alex Arts catalogue." />
                    </p>
                  )}

                  <Link
                    to="/contact"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#245BFF] hover:text-[#1B49D8] transition-colors"
                  >
                    <span>Contact the Studio</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </GlassSpotlight>
          </div>
        </section>
      </ExhibitionSectionReveal>

      {/* Selected Collections */}
      <ExhibitionSectionReveal>
        <GraphiteStrokeDivider />
        <section className="py-16 sm:py-20 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#245BFF] font-semibold">
                  Curated Series
                </p>
                <SplitTextReveal
                  text="Selected Collections"
                  className="font-display text-3xl font-semibold text-[#101D40] mt-1.5"
                />
              </div>
            </div>

            {categories.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {categories.map((cat) => {
                  const coverUrl = getPublicStorageUrl(BUCKETS.SITE_ASSETS, cat.cover_image_path);
                  return (
                    <Link
                      key={cat.id}
                      to={`/gallery?category=${encodeURIComponent(cat.slug)}`}
                      className="group block rounded-2xl"
                    >
                      <GlassSpotlight className="p-4 h-full flex flex-col justify-between">
                        {coverUrl ? (
                          <ArtworkImage
                            src={coverUrl}
                            alt={cat.name}
                            title={cat.name}
                            aspectClassName="aspect-[16/10]"
                            className="mb-4"
                          />
                        ) : (
                          <div className="aspect-[16/10] rounded-xl bg-[#F4F8FF] border border-[#245BFF]/10 flex items-center justify-center mb-4">
                            <Layers className="w-5 h-5 text-[#245BFF]" aria-hidden="true" />
                          </div>
                        )}
                        <div className="space-y-1.5 px-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display text-xl font-medium text-[#101D40] group-hover:text-[#245BFF] transition-colors">
                              {cat.name}
                            </h3>
                            <ArrowUpRight
                              className="w-4 h-4 text-[#52607D] group-hover:text-[#245BFF] transition-colors"
                              aria-hidden="true"
                            />
                          </div>
                          {cat.description && (
                            <p className="text-sm text-[#52607D] line-clamp-2">{cat.description}</p>
                          )}
                        </div>
                      </GlassSpotlight>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <GlassSpotlight variant="subtle" className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Compass className="w-5 h-5 text-[#245BFF] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#101D40]">
                        No active collections configured yet
                      </p>
                      <p className="text-xs text-[#52607D] mt-0.5">
                        Create and activate exhibition categories in the Studio Portal to group works into curated series.
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/gallery"
                    className="text-xs font-semibold text-[#245BFF] hover:underline whitespace-nowrap"
                  >
                    Browse Gallery &rarr;
                  </Link>
                </div>
              </GlassSpotlight>
            )}
          </div>
        </section>
      </ExhibitionSectionReveal>

      {/* Commission Call to Action — sparing use of Selective Violet #7554E8 accent */}
      <ExhibitionSectionReveal>
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-4 sm:pt-6">
          <GlassSpotlight className="p-7 sm:p-12 lg:p-14">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-3 max-w-2xl">
                <p className="text-xs uppercase tracking-[0.2em] text-[#7554E8] font-semibold">
                  Private Commissions &amp; Acquisitions
                </p>
                <SplitTextReveal
                  text="Discuss an original drawing or bespoke commission with the studio."
                  className="font-display text-2xl sm:text-4xl font-semibold text-[#101D40] headline-balance"
                />
                <p className="text-sm sm:text-base text-[#171C2B]/85 leading-relaxed">
                  <ColorMixText text="Enquiries regarding exhibition works, private portrait commissions, or archival availability are received directly through the Alex Arts desk." />
                </p>
              </div>
              <div className="shrink-0">
                <MagneticWrapper>
                  <Link
                    to="/contact?type=commission"
                    className="soft-light-sweep min-h-[46px] inline-flex items-center gap-2 px-7 py-3.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white shadow-[0_14px_32px_-10px_rgba(36,91,255,0.55)] transition-all text-sm font-semibold rounded-xl whitespace-nowrap"
                  >
                    <span>Enquire Now</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </MagneticWrapper>
              </div>
            </div>
          </GlassSpotlight>
        </section>
      </ExhibitionSectionReveal>
    </>
  );
};
