import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { Artwork, Category } from '../types/database';
import { fetchActiveCategories, fetchPublishedArtworks } from '../lib/artworks';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { ArtworkCard } from '../components/gallery/ArtworkCard';
import { PageMeta } from '../components/ui/PageMeta';
import {
  GlassSpotlight,
  KineticReveal,
  LUXURY_EASE,
  SplitTextReveal,
} from '../components/motion/MotionPrimitives';

const PAGE_SIZE = 12;

interface FilterTab {
  slug: string;
  label: string;
  kind: 'all' | 'preset' | 'category';
}

const PRESET_MEDIUM_CATEGORIES: Array<{
  slug: string;
  label: string;
  keywords: string[];
}> = [
  {
    slug: 'graphite',
    label: 'Graphite',
    keywords: ['graphite', 'pencil', 'lead'],
  },
  {
    slug: 'charcoal',
    label: 'Charcoal',
    keywords: ['charcoal', 'vine charcoal', 'compressed charcoal'],
  },
  {
    slug: 'digital-mixed-media',
    label: 'Digital Mixed-Media',
    keywords: ['digital', 'mixed-media', 'mixed media', 'procreate', 'stylus'],
  },
];

function matchesFilterSlug(art: Artwork, slug: string): boolean {
  if (slug === 'all') return true;

  const preset = PRESET_MEDIUM_CATEGORIES.find((p) => p.slug === slug);
  if (preset) {
    if (art.category?.slug === slug) return true;
    const searchable = [
      art.category?.name ?? '',
      art.category?.slug ?? '',
      art.medium ?? '',
      art.title,
      art.description ?? '',
    ]
      .join(' ')
      .toLowerCase();

    return preset.keywords.some((kw) => searchable.includes(kw));
  }

  return art.category?.slug === slug;
}

export const Gallery: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSlug = searchParams.get('category') || 'all';
  const reduced = useReducedMotion();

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

  const filterTabs = useMemo<FilterTab[]>(() => {
    const presetSlugs = new Set(PRESET_MEDIUM_CATEGORIES.map((p) => p.slug));
    const extraCategories = categories.filter(
      (cat) =>
        !presetSlugs.has(cat.slug) &&
        !PRESET_MEDIUM_CATEGORIES.some((p) =>
          p.keywords.some((kw) => cat.name.toLowerCase().includes(kw))
        )
    );

    return [
      { slug: 'all', label: 'All Works', kind: 'all' },
      ...PRESET_MEDIUM_CATEGORIES.map((p) => ({
        slug: p.slug,
        label: p.label,
        kind: 'preset' as const,
      })),
      ...extraCategories.map((cat) => ({
        slug: cat.slug,
        label: cat.name,
        kind: 'category' as const,
      })),
    ];
  }, [categories]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const tab of filterTabs) {
      counts[tab.slug] = artworks.filter((art) => matchesFilterSlug(art, tab.slug)).length;
    }
    return counts;
  }, [artworks, filterTabs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return artworks.filter((art) => {
      const matchesCategory = matchesFilterSlug(art, activeSlug);
      const matchesSearch =
        !q ||
        art.title.toLowerCase().includes(q) ||
        (art.medium && art.medium.toLowerCase().includes(q)) ||
        (art.category?.name && art.category.name.toLowerCase().includes(q)) ||
        (art.description && art.description.toLowerCase().includes(q));
      return matchesCategory && matchesSearch;
    });
  }, [artworks, activeSlug, search]);

  const activeTabLabel =
    filterTabs.find((t) => t.slug === activeSlug)?.label || 'Selected Category';
  const visibleArtworks = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const setCategoryFilter = (slug: string) => {
    setVisibleCount(PAGE_SIZE);
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <PageMeta
        title="Exhibition Gallery — Alex Muraria (Alex Arts)"
        description="Browse published graphite, charcoal, and digital mixed-media works by visual artist Alex Muraria."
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
            <SplitTextReveal
              as="h1"
              text="Artwork Gallery"
              className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#101D40]"
            />
            <p className="text-sm text-[#52607D] tabular-nums">
              {loading
                ? 'Loading catalogue...'
                : `${filtered.length} ${filtered.length === 1 ? 'work' : 'works'} on view`}
            </p>
          </div>
        </header>

        {/* Glass Category Filter Bar & Search */}
        <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#245BFF]/10">
          <div
            role="tablist"
            aria-label="Filter artworks by medium or collection"
            className="inline-flex items-center gap-1.5 p-1.5 glass-panel-subtle rounded-2xl overflow-x-auto max-w-full sm:flex-wrap"
          >
            {filterTabs.map((tab) => {
              const isActive = activeSlug === tab.slug;
              const count = tabCounts[tab.slug] ?? 0;

              return (
                <button
                  key={tab.slug}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setCategoryFilter(tab.slug)}
                  className={`relative min-h-[40px] px-4 py-2 text-xs font-medium rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    isActive
                      ? 'text-white'
                      : 'text-[#52607D] hover:text-[#101D40]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="gallery-category-active"
                      transition={
                        reduced
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 360, damping: 30 }
                      }
                      className="absolute inset-0 rounded-xl bg-[#245BFF] shadow-[0_6px_18px_-6px_rgba(36,91,255,0.5)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                  {!loading && artworks.length > 0 && (
                    <span
                      className={`relative z-10 tabular-nums text-[11px] ${
                        isActive ? 'text-white/80' : 'text-[#52607D]/75'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80 shrink-0">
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
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52607D] hover:text-[#101D40] cursor-pointer"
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
                    : `No works found in ${activeTabLabel}.`}
                </h2>
                <p className="text-sm text-[#171C2B]/80">
                  {artworks.length === 0
                    ? 'Published artworks added in the Studio Portal will be curated here.'
                    : 'Try clearing your search query or switching back to All Works.'}
                </p>
                {artworks.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setCategoryFilter('all');
                    }}
                    className="min-h-[42px] px-5 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
                  >
                    Show All Works
                  </button>
                ) : (
                  <Link
                    to="/admin/login"
                    className="min-h-[42px] inline-flex items-center px-5 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl"
                  >
                    Sign In to Studio Portal
                  </Link>
                )}
              </div>
            </GlassSpotlight>
          ) : (
            <>
              <motion.div
                layout={!reduced}
                transition={{ duration: 0.28, ease: LUXURY_EASE }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12"
              >
                <AnimatePresence mode="popLayout">
                  {visibleArtworks.map((work) => (
                    <motion.div
                      key={work.id}
                      layout={!reduced}
                      initial={reduced ? false : { opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0, scale: 0.96 }}
                      transition={{ duration: 0.24, ease: LUXURY_EASE }}
                    >
                      <ArtworkCard
                        artwork={work}
                        featuredLayout={work.is_featured}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>

              {hasMore && (
                <div className="mt-14 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="min-h-[44px] px-6 py-3 glass-panel-subtle hover:border-[#245BFF]/35 text-sm font-medium text-[#101D40] rounded-xl transition-colors cursor-pointer"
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
