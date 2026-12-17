import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { ArrowDown, ArrowUp, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { SocialLink } from '../types/database';
import {
  deleteSocialLinkAdmin,
  fetchAllSocialLinksAdmin,
  fetchArtistProfile,
  upsertSocialLinkAdmin,
} from '../lib/profile';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

interface OutletCtx {
  session: Session;
}

export const SocialLinksManager: React.FC = () => {
  const { session } = useOutletContext<OutletCtx>();
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [profileId, setProfileId] = useState(session.user.id);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [platform, setPlatform] = useState('');
  const [displayLabel, setDisplayLabel] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [prof, list] = await Promise.all([
        fetchArtistProfile(),
        fetchAllSocialLinksAdmin(),
      ]);
      if (prof) setProfileId(prof.id);
      setLinks(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load social links.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await upsertSocialLinkAdmin({
        profile_id: profileId,
        platform,
        display_label: displayLabel || null,
        url,
        sort_order: links.length,
        is_active: true,
      });
      setPlatform('');
      setDisplayLabel('');
      setUrl('');
      setNotice('Social link added.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add social link.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (link: SocialLink) => {
    try {
      await upsertSocialLinkAdmin({
        ...link,
        is_active: !link.is_active,
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update link.');
    }
  };

  const handleMove = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= links.length) return;
    try {
      await Promise.all([
        upsertSocialLinkAdmin({ ...links[idx], sort_order: target }),
        upsertSocialLinkAdmin({ ...links[target], sort_order: idx }),
      ]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reorder links.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Remove this social link?')) return;
    try {
      await deleteSocialLinkAdmin(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete link.');
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <PageMeta title="Social Links — Studio Portal" />

      <header className="border-b border-[#245BFF]/12 pb-6 space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
          External Channels
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40]">
          Social Links
        </h1>
      </header>

      {error && (
        <div role="alert" className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-900">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="p-4 rounded-xl bg-[#DCE8FF]/60 border border-[#245BFF]/25 text-sm text-[#101D40] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#245BFF]" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      <GlassSpotlight className="p-6">
        <form onSubmit={handleAdd} className="space-y-4">
          <h2 className="font-display text-xl font-medium text-[#101D40]">Add Social Link</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Platform (e.g. Instagram)"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
            />
            <input
              type="text"
              placeholder="Display Label (@alexarts)"
              value={displayLabel}
              onChange={(e) => setDisplayLabel(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
            />
            <input
              type="url"
              required
              placeholder="https://..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{saving ? 'Adding...' : 'Add Link'}</span>
          </button>
        </form>
      </GlassSpotlight>

      {loading ? (
        <ExhibitionLoader mode="compact" label="Loading Links" />
      ) : links.length === 0 ? (
        <GlassSpotlight className="p-8 text-center text-sm text-[#52607D]">
          No social links configured yet.
        </GlassSpotlight>
      ) : (
        <GlassSpotlight className="divide-y divide-[#245BFF]/10">
          {links.map((link, idx) => (
            <div
              key={link.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#101D40]">
                  {link.display_label || link.platform}{' '}
                  <span className="text-xs font-normal text-[#245BFF]">
                    ({link.is_active ? 'Active' : 'Inactive'})
                  </span>
                </p>
                <p className="text-xs text-[#52607D] truncate">{link.url}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleMove(idx, -1)}
                  disabled={idx === 0}
                  className="p-2 border border-[#245BFF]/16 text-[#52607D] rounded-lg disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleMove(idx, 1)}
                  disabled={idx === links.length - 1}
                  className="p-2 border border-[#245BFF]/16 text-[#52607D] rounded-lg disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleToggle(link)}
                  className="px-3 py-1.5 border border-[#245BFF]/18 text-xs font-medium text-[#101D40] rounded-lg cursor-pointer"
                >
                  {link.is_active ? 'Deactivate' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(link.id)}
                  className="p-2 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </GlassSpotlight>
      )}
    </div>
  );
};
