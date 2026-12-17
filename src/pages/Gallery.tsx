import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { Artwork, Category } from '../types/database';
import { fetchActiveCategories, fetchPublishedArtworks } from '../lib/artworks';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { ArtworkCard } from '../components/gallery/ArtworkCard';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight, KineticReveal } from '../components/motion/MotionPrimitives';

const PAGE_SIZE = 12;

export const Gallery: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSlug = searchParams.get('category') || 'all';

  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [arts, cats] = await Promise.all([
          fetchPublishedArtworks(),
          fetchActiveCategories(),
        ]);
        if (!mounted) return;
        setArtworks(arts);
        setCategories(cats);
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Unable to load gallery.');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return artworks.filter((art) => {
      const matchesCategory =
        activeSlug === 'all' || art.category?.slug === activeSlug;
      const matchesSearch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        (art.medium && art.medium.toLowerCase().includes(q)) ||
        (art.description && art.description.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [artworks, activeSlug, search]);

  const visibleArtworks = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const setCategoryFilter = (slug: string) => {
    setVisibleCount(PAGE_SIZE);
    if (slug === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', slug);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <>
      <PageMeta
        title="Exhibition Gallery — Alex Muraria (Alex Arts)"
        description="Browse published graphite, charcoal, and studio drawings by visual artist Alex Muraria."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-10 pb-20">
        {/* Header */}
        <header className="pb-8 border-b border-[#245BFF]/12 space-y-4">
          <KineticReveal>
            <p className="text-xs uppercase tracking-[0.2em] text-[#245BFF] font-semibold">
              Digital Exhibition
            </p>
          </KineticReveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <KineticReveal delay={0.08}>
              <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#101D40]">
                Artwork Gallery
              </h1>
            </KineticReveal>
            <p className="text-sm text-[#52607D] tabular-nums">
              {loading
                ? 'Loading catalogue...'
                : `${filtered.length} ${filtered.length === 1 ? 'work' : 'works'} on view`}
            </p>
          </div>
        </header>

        {/* Glass Filter & Search Bar */}
        <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#245BFF]/10">
          <div
            role="group"
            aria-label="Filter by collection"
            className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap"
          >
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeSlug === 'all'
                  ? 'bg-[#245BFF] text-white border-[#245BFF] shadow-[0_6px_18px_-6px_rgba(36,91,255,0.45)]'
                  : 'glass-panel-subtle text-[#52607D] hover:text-[#101D40] hover:border-[#245BFF]/30'
              }`}
            >
              All Works
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.slug)}
                className={`min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeSlug === cat.slug
                    ? 'bg-[#245BFF] text-white border-[#245BFF] shadow-[0_6px_18px_-6px_rgba(36,91,255,0.45)]'
                    : 'glass-panel-subtle text-[#52607D] hover:text-[#101D40] hover:border-[#245BFF]/30'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search
              className="w-4 h-4 text-[#52607D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              aria-label="Search artworks by title or medium"
              placeholder="Search by title or medium..."
              className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#245BFF]/16 rounded-xl text-base sm:text-sm text-[#171C2B] placeholder:text-[#94A3B8] focus:border-[#245BFF]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52607D] hover:text-[#101D40]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="pt-10">
          {loading ? (
            <ExhibitionLoader mode="compact" label="Loading Exhibition Works" />
          ) : error ? (
            <GlassSpotlight className="p-8 text-center max-w-xl mx-auto">
              <p className="font-display text-xl text-[#101D40]">Unable to load gallery</p>
              <p className="text-sm text-[#52607D] mt-2">{error}</p>
            </GlassSpotlight>
          ) : visibleArtworks.length === 0 ? (
            <GlassSpotlight className="p-10 text-center max-w-2xl mx-auto">
              <div className="space-y-4">
                <SlidersHorizontal className="w-6 h-6 text-[#245BFF] mx-auto" aria-hidden="true" />
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#101D40]">
                  {artworks.length === 0
                    ? 'Your exhibition is ready for its first artwork.'
                    : 'No works match the current filter.'}
                </h2>
                <p className="text-sm text-[#171C2B]/80">
                  {artworks.length === 0
                    ? 'Published artworks added in the Studio Portal will be curated here.'
                    : 'Try clearing your search query or selecting All Works.'}
                </p>
                {artworks.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCategoryFilter('all');
                    }}
                    className="px-5 py-2.5 bg-[#245BFF] text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Reset Filters
                  </button>
                ) : (
                  <Link
                    to="/admin/login"
                    className="inline-block px-5 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl"
                  >
                    Sign In to Studio Portal
                  </Link>
                )}
              </div>
            </GlassSpotlight>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                {visibleArtworks.map((work) => (
                  <ArtworkCard
                    key={work.id}
                    artwork={work}
                    featuredLayout={work.is_featured}
                  />
                ))}
              </div>

              {hasMore && (
                <div className="mt-14 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="px-6 py-3 glass-panel-subtle hover:border-[#245BFF]/35 text-sm font-medium text-[#101D40] rounded-xl transition-colors cursor-pointer"
                  >
                    Load More Works ({filtered.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};
