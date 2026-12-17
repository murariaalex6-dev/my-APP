import React, { useEffect, useState } from 'react';
import type { ArtworkView } from '../types/database';
import { fetchArtworkViewsAdmin } from '../lib/analytics';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

export const AnalyticsDashboard: React.FC = () => {
  const [views, setViews] = useState<ArtworkView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchArtworkViewsAdmin()
      .then(setViews)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to load artwork analytics.')
      )
      .finally(() => setLoading(false));
  }, []);

  const totalViews = views.reduce((sum, v) => sum + Number(v.view_count || 0), 0);
  const maxView = views.reduce((m, v) => Math.max(m, Number(v.view_count || 0)), 0);
  const recentlyViewed = [...views]
    .filter((v) => v.last_viewed_at)
    .sort(
      (a, b) =>
        new Date(b.last_viewed_at!).getTime() - new Date(a.last_viewed_at!).getTime()
    )
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <PageMeta title="Artwork Analytics — Studio Portal" />

      <header className="border-b border-[#245BFF]/12 pb-6 space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
          Aggregate Metrics
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40]">
          Artwork Views
        </h1>
        <p className="text-sm text-[#52607D]">
          Privacy-preserving aggregate view counters recorded anonymously when published artwork detail pages are opened. No visitor identities or session trails are collected.
        </p>
      </header>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
          {error}
        </div>
      )}

      {loading ? (
        <ExhibitionLoader mode="compact" label="Loading Aggregate Views" />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GlassSpotlight className="p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#52607D]">
                Total Recorded Views
              </p>
              <p className="font-display text-4xl font-semibold text-[#101D40] mt-2 tabular-nums">
                {totalViews}
              </p>
            </GlassSpotlight>
            <GlassSpotlight className="p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#52607D]">
                Works With Views
              </p>
              <p className="font-display text-4xl font-semibold text-[#101D40] mt-2 tabular-nums">
                {views.length}
              </p>
            </GlassSpotlight>
            <GlassSpotlight className="p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#52607D]">
                Highest Single Artwork
              </p>
              <p className="font-display text-4xl font-semibold text-[#245BFF] mt-2 tabular-nums">
                {maxView}
              </p>
            </GlassSpotlight>
          </div>

          <GlassSpotlight className="p-6 space-y-5">
            <h2 className="font-display text-2xl font-medium text-[#101D40]">
              Comparative Artwork Popularity
            </h2>

            {views.length === 0 ? (
              <p className="text-sm text-[#52607D] py-6 text-center">
                No artwork views have been recorded yet.
              </p>
            ) : (
              <div className="space-y-4">
                {views.map((row) => {
                  const count = Number(row.view_count || 0);
                  const pct = maxView > 0 ? Math.max(4, Math.round((count / maxView) * 100)) : 0;
                  return (
                    <div key={row.artwork_id} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="font-medium text-[#101D40] truncate">
                          {row.artwork?.title || row.artwork_id}
                        </span>
                        <span className="text-xs font-semibold text-[#245BFF] tabular-nums shrink-0">
                          {count} {count === 1 ? 'view' : 'views'}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#DCE8FF] overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#245BFF] to-[#7554E8] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </GlassSpotlight>

          {recentlyViewed.length > 0 && (
            <GlassSpotlight className="p-6 space-y-4">
              <h2 className="font-display text-2xl font-medium text-[#101D40]">
                Recently Viewed Works
              </h2>
              <ul className="divide-y divide-[#245BFF]/10 text-sm">
                {recentlyViewed.map((item) => (
                  <li
                    key={item.artwork_id}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <span className="font-medium text-[#101D40]">
                      {item.artwork?.title || item.artwork_id}
                    </span>
                    <span className="text-xs text-[#52607D] tabular-nums">
                      {item.last_viewed_at
                        ? new Date(item.last_viewed_at).toLocaleString()
                        : '—'}
                    </span>
                  </li>
                ))}
              </ul>
            </GlassSpotlight>
          )}
        </>
      )}
    </div>
  );
};
