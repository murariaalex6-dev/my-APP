import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Maximize2, Share2 } from 'lucide-react';
import type { Artwork, Profile } from '../types/database';
import { fetchPublishedArtworkBySlug, fetchPublishedArtworks } from '../lib/artworks';
import { recordArtworkView } from '../lib/analytics';
import { BUCKETS, getPublicStorageUrl } from '../lib/storage';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { ArtworkImage } from '../components/ui/ArtworkImage';
import { BeforeAfterComparison } from '../components/comparison/BeforeAfterComparison';
import { ArtworkCard } from '../components/gallery/ArtworkCard';
import { ArtworkZoomLightbox } from '../components/gallery/ArtworkZoomLightbox';
import { PageMeta } from '../components/ui/PageMeta';
import { useToast } from '../components/ui/ToastProvider';
import {
  GlassSpotlight,
  GraphiteStrokeDivider,
  MagneticWrapper,
  SplitTextReveal,
} from '../components/motion/MotionPrimitives';

interface ArtworkDetailProps {
  profile: Profile | null;
}

export const ArtworkDetail: React.FC<ArtworkDetailProps> = ({ profile }) => {
  const { slug } = useParams<{ slug: string }>();
  const { notify } = useToast();
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [related, setRelated] = useState<Artwork[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let mounted = true;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const found = await fetchPublishedArtworkBySlug(slug);
        if (!mounted) return;
        setArtwork(found);

        if (found) {
          void recordArtworkView(found.id);

          const pool = await fetchPublishedArtworks({
            categoryId: found.category_id || undefined,
            limit: 4,
          });
          if (mounted) {
            setRelated(pool.filter((a) => a.id !== found.id).slice(0, 3));
          }
        }
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unable to load artwork.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [slug]);

  const handleCopyShareLink = async () => {
    if (!artwork) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      notify({
        tone: 'success',
        title: 'Exhibition link copied',
        description: `Ready to share "${artwork.title}".`,
      });
    } catch {
      notify({
        tone: 'info',
        title: 'Share this artwork',
        description: 'Copy the URL from your browser address bar to share.',
      });
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-20">
        <ExhibitionLoader mode="compact" label="Opening Exhibition Plate" />
      </div>
    );
  }

  if (error || !artwork) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <PageMeta title="Artwork Not Found — Alex Muraria" />
        <GlassSpotlight className="p-10 space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#101D40]">
            {error ? 'Unable to load artwork' : 'Artwork not found'}
          </h1>
          <p className="text-sm text-[#171C2B]/80">
            {error || 'This work may be archived, unpublished, or the link may have changed.'}
          </p>
          <Link
            to="/gallery"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#245BFF] text-white text-xs font-semibold rounded-xl"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Gallery</span>
          </Link>
        </GlassSpotlight>
      </div>
    );
  }

  const artworkUrl = getPublicStorageUrl(BUCKETS.PUBLIC_ARTWORK, artwork.artwork_image_path);
  const comparisonUrl = artwork.comparison_image_path
    ? getPublicStorageUrl(BUCKETS.PUBLIC_ARTWORK, artwork.comparison_image_path)
    : null;

  return (
    <>
      <PageMeta
        title={`${artwork.title} — ${profile?.display_name || 'Alex Muraria'}`}
        description={
          artwork.description ||
          `${artwork.title}${artwork.medium ? `, ${artwork.medium}` : ''}${artwork.year ? ` (${artwork.year})` : ''} by Alex Muraria.`
        }
      />

      <article className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-20">
        {/* Back Breadcrumb */}
        <div className="mb-8">
          <Link
            to="/gallery"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-[#52607D] hover:text-[#245BFF] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Gallery</span>
          </Link>
        </div>

        {/* Sticky Storytelling Layout: Pinned Artwork Plate + Scrollable Story & Specs */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-7 lg:sticky lg:top-24">
            <GlassSpotlight className="p-3 sm:p-5">
              <div
                onClick={() => artworkUrl && setLightboxOpen(true)}
                className={artworkUrl ? 'cursor-zoom-in' : undefined}
              >
                <ArtworkImage
                  src={artworkUrl}
                  alt={artwork.alt_text || artwork.title}
                  title={artwork.title}
                  priority
                  aspectClassName="aspect-[4/4.5]"
                  imgClassName="object-contain w-full h-full bg-white"
                />
              </div>
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                {artworkUrl ? (
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    aria-label="Inspect artwork full size with zoom and pan"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52607D] hover:text-[#245BFF] transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Inspect &amp; Zoom</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52607D] hover:text-[#245BFF] transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Share Link</span>
                </button>
              </div>
            </GlassSpotlight>
          </div>

          <div className="lg:col-span-5">
            <GlassSpotlight variant="subtle" className="p-6 sm:p-8 space-y-7">
              <header className="space-y-3 border-b border-[#245BFF]/10 pb-6">
                {artwork.category?.name && (
                  <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
                    {artwork.category.name}
                  </p>
                )}
                <SplitTextReveal
                  as="h1"
                  text={artwork.title}
                  className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#101D40] headline-balance"
                />
                <p className="text-sm text-[#52607D]">
                  By {profile?.display_name || 'Alex Muraria'}
                </p>
              </header>

              {artwork.description && (
                <p className="text-sm sm:text-base text-[#171C2B]/85 leading-relaxed whitespace-pre-line">
                  {artwork.description}
                </p>
              )}

              <dl className="divide-y divide-[#245BFF]/10 border-y border-[#245BFF]/10 text-sm">
                {artwork.medium && (
                  <div className="py-3.5 flex justify-between gap-4">
                    <dt className="text-xs uppercase tracking-[0.14em] text-[#52607D]">Medium</dt>
                    <dd className="text-[#101D40] font-medium text-right">{artwork.medium}</dd>
                  </div>
                )}
                {artwork.dimensions && (
                  <div className="py-3.5 flex justify-between gap-4">
                    <dt className="text-xs uppercase tracking-[0.14em] text-[#52607D]">Dimensions</dt>
                    <dd className="text-[#101D40] font-medium text-right tabular-nums">{artwork.dimensions}</dd>
                  </div>
                )}
                {artwork.year && (
                  <div className="py-3.5 flex justify-between gap-4">
                    <dt className="text-xs uppercase tracking-[0.14em] text-[#52607D]">Year</dt>
                    <dd className="text-[#101D40] font-medium text-right tabular-nums">{artwork.year}</dd>
                  </div>
                )}
                {artwork.category?.name && (
                  <div className="py-3.5 flex justify-between gap-4">
                    <dt className="text-xs uppercase tracking-[0.14em] text-[#52607D]">Collection</dt>
                    <dd className="text-[#101D40] font-medium text-right">{artwork.category.name}</dd>
                  </div>
                )}
              </dl>

              <div className="space-y-3 pt-1">
                <MagneticWrapper className="w-full">
                  <Link
                    to={`/contact?type=commission&artwork=${artwork.id}`}
                    className="soft-light-sweep w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white shadow-[0_12px_28px_-8px_rgba(36,91,255,0.5)] transition-all text-sm font-semibold rounded-xl"
                  >
                    <span>Enquire About This Work</span>
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </MagneticWrapper>
                <p className="text-xs text-[#52607D]">
                  Studio enquiries regarding availability, framing, or similar commissions are answered directly by the artist.
                </p>
              </div>
            </GlassSpotlight>
          </div>
        </div>

        {/* Approved Photograph-to-Drawing Comparison with Animated Sketch-to-Art Wipe */}
        {artworkUrl && comparisonUrl && (
          <BeforeAfterComparison
            artworkUrl={artworkUrl}
            comparisonUrl={comparisonUrl}
            artworkAlt={artwork.alt_text || artwork.title}
            title={artwork.title}
          />
        )}

        {/* Related Works */}
        {related.length > 0 && (
          <>
            <GraphiteStrokeDivider className="mt-16" />
            <section className="pt-14">
              <div className="flex items-end justify-between mb-8">
                <SplitTextReveal
                  text="Related Works"
                  className="font-display text-3xl font-semibold text-[#101D40]"
                />
                <Link to="/gallery" className="text-sm font-semibold text-[#245BFF] hover:underline">
                  View All &rarr;
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                {related.map((item) => (
                  <ArtworkCard key={item.id} artwork={item} />
                ))}
              </div>
            </section>
          </>
        )}
      </article>

      {/* Interactive Zoom & Pan Frosted Gallery Lightbox */}
      {artworkUrl && (
        <ArtworkZoomLightbox
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
          src={artworkUrl}
          alt={artwork.alt_text || artwork.title}
          title={artwork.title}
          medium={artwork.medium}
        />
      )}
    </>
  );
};
