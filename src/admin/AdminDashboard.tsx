import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Plus } from 'lucide-react';
import type { Artwork, ArtworkView, Category, CommissionEnquiry } from '../types/database';
import { fetchAllArtworksAdmin, fetchAllCategoriesAdmin } from '../lib/artworks';
import { fetchEnquiriesAdmin } from '../lib/enquiries';
import { fetchArtworkViewsAdmin } from '../lib/analytics';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

export const AdminDashboard: React.FC = () => {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [enquiries, setEnquiries] = useState<CommissionEnquiry[]>([]);
  const [views, setViews] = useState<ArtworkView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [arts, cats, enqs, vws] = await Promise.all([
          fetchAllArtworksAdmin(),
          fetchAllCategoriesAdmin(),
          fetchEnquiriesAdmin(),
          fetchArtworkViewsAdmin(),
        ]);
        if (!active) return;
        setArtworks(arts);
        setCategories(cats);
        setEnquiries(enqs);
        setViews(vws);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <ExhibitionLoader mode="compact" label="Loading Studio Overview" />;
  }

  const publishedCount = artworks.filter((a) => a.status === 'published').length;
  const draftCount = artworks.filter((a) => a.status === 'draft').length;
  const newEnquiriesCount = enquiries.filter((e) => e.status === 'new').length;
  const totalViews = views.reduce((sum, v) => sum + Number(v.view_count || 0), 0);
  const topViewed = views[0] ?? null;
  const recentArtworks = [...artworks]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-10">
      <PageMeta title="Studio Overview — Alex Muraria (Alex Arts)" />

      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#245BFF]/12 pb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
            Studio Overview
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40] mt-1">
            Exhibition Summary
          </h1>
        </div>
        <Link
          to="/admin/artworks?new=1"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white transition-all text-xs font-semibold rounded-xl whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Artwork</span>
        </Link>
      </header>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
          {error}
        </div>
      )}

      {/* KPI Strip */}
      <section aria-label="Studio Metrics" className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label: 'Published Artworks', value: publishedCount, to: '/admin/artworks' },
          { label: 'Draft Artworks', value: draftCount, to: '/admin/artworks' },
          { label: 'Categories', value: categories.length, to: '/admin/categories' },
          { label: 'Total Enquiries', value: enquiries.length, to: '/admin/enquiries' },
          { label: 'New Enquiries', value: newEnquiriesCount, to: '/admin/enquiries' },
          { label: 'Recorded Artwork Views', value: totalViews, to: '/admin/analytics' },
        ].map((stat) => (
          <Link key={stat.label} to={stat.to} className="block rounded-2xl">
            <GlassSpotlight className="p-5">
              <p className="text-xs uppercase tracking-[0.14em] text-[#52607D]">{stat.label}</p>
              <p className="font-display text-4xl font-semibold text-[#101D40] mt-2 tabular-nums">
                {stat.value}
              </p>
            </GlassSpotlight>
          </Link>
        ))}
      </section>

      {/* Two-Column Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <GlassSpotlight className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#245BFF]/10 pb-3">
            <h2 className="font-display text-xl font-medium text-[#101D40]">
              Recently Updated Artworks
            </h2>
            <Link to="/admin/artworks" className="text-xs font-semibold text-[#245BFF] hover:underline">
              Manage All &rarr;
            </Link>
          </div>

          {recentArtworks.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-[#171C2B]/80">
                No artworks have been created yet. Upload your first finished drawing to begin curating the exhibition.
              </p>
              <Link
                to="/admin/artworks?new=1"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245BFF] hover:underline"
              >
                <span>Create First Artwork</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#245BFF]/10">
              {recentArtworks.map((work) => (
                <li key={work.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#101D40] truncate">{work.title}</p>
                    <p className="text-xs text-[#52607D]">
                      <span className="capitalize font-medium text-[#245BFF]">{work.status}</span>
                      <span aria-hidden="true"> &middot; </span>
                      <span>Updated {new Date(work.updated_at).toLocaleDateString()}</span>
                    </p>
                  </div>
                  <Link
                    to={`/admin/artworks?edit=${work.id}`}
                    className="text-xs font-semibold text-[#245BFF] hover:underline whitespace-nowrap"
                  >
                    Edit
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </GlassSpotlight>

        <GlassSpotlight className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#245BFF]/10 pb-3">
            <h2 className="font-display text-xl font-medium text-[#101D40]">
              Most-Viewed Artwork
            </h2>
            <Link to="/admin/analytics" className="text-xs font-semibold text-[#245BFF] hover:underline">
              Analytics &rarr;
            </Link>
          </div>

          {!topViewed || !topViewed.artwork ? (
            <p className="text-sm text-[#52607D] py-8 text-center">
              Aggregate view counts will appear here once published artworks receive visits.
            </p>
          ) : (
            <div className="space-y-3 pt-2">
              <p className="font-display text-2xl font-semibold text-[#101D40]">
                {topViewed.artwork.title}
              </p>
              <p className="text-sm text-[#171C2B]/80 tabular-nums">
                <strong className="font-semibold text-[#245BFF]">
                  {Number(topViewed.view_count)}
                </strong>{' '}
                recorded views
              </p>
              {topViewed.last_viewed_at && (
                <p className="text-xs text-[#52607D]">
                  Last viewed {new Date(topViewed.last_viewed_at).toLocaleString()}
                </p>
              )}
            </div>
          )}
        </GlassSpotlight>
      </div>
    </div>
  );
};
