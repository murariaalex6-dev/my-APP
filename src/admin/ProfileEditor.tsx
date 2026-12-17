import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { CheckCircle2 } from 'lucide-react';
import { fetchArtistProfile, updateArtistProfileAdmin } from '../lib/profile';
import { BUCKETS, uploadSiteAsset } from '../lib/storage';
import { StorageUploadField } from '../components/dashboard/StorageUploadField';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

interface OutletCtx {
  session: Session;
}

export const ProfileEditor: React.FC = () => {
  const { session } = useOutletContext<OutletCtx>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [profileId, setProfileId] = useState<string>(session.user.id);
  const [displayName, setDisplayName] = useState('Alex Muraria');
  const [slug, setSlug] = useState('alex-muraria');
  const [location, setLocation] = useState('');
  const [artistStatement, setArtistStatement] = useState('');
  const [bio, setBio] = useState('');
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [heroPath, setHeroPath] = useState<string | null>(null);

  useEffect(() => {
    fetchArtistProfile()
      .then((prof) => {
        if (prof) {
          setProfileId(prof.id);
          setDisplayName(prof.display_name || 'Alex Muraria');
          setSlug(prof.slug || 'alex-muraria');
          setLocation(prof.location || '');
          setArtistStatement(prof.artist_statement || '');
          setBio(prof.bio || '');
          setAvatarPath(prof.avatar_image_path);
          setHeroPath(prof.hero_image_path);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load profile.'))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      await updateArtistProfileAdmin(profileId || session.user.id, {
        display_name: displayName.trim(),
        slug: slug.trim(),
        location: location.trim() || null,
        artist_statement: artistStatement.trim() || null,
        bio: bio.trim() || null,
        avatar_image_path: avatarPath,
        hero_image_path: heroPath,
      });
      setNotice('Artist profile saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update artist profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <ExhibitionLoader mode="compact" label="Loading Artist Profile" />;
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <PageMeta title="Artist Profile — Studio Portal" />

      <header className="border-b border-[#245BFF]/12 pb-6 space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
          Public Identity
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40]">
          Artist Profile Editor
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

      <GlassSpotlight className="p-6 sm:p-8">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D]">
                Display Name *
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D]">
                Profile Slug *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm font-mono text-[#171C2B]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D]">
              Location
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or Studio Location"
              className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D]">
              Artistic Statement
            </label>
            <textarea
              rows={3}
              value={artistStatement}
              onChange={(e) => setArtistStatement(e.target.value)}
              placeholder="Concise artistic statement displayed on the homepage and about page..."
              className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs uppercase tracking-[0.12em] text-[#52607D]">
              Biography
            </label>
            <textarea
              rows={6}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Artist biography..."
              className="w-full px-3.5 py-2.5 bg-white border border-[#245BFF]/18 rounded-xl text-sm text-[#171C2B]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StorageUploadField
              label="Artist Portrait (Avatar)"
              bucket={BUCKETS.SITE_ASSETS}
              currentPath={avatarPath}
              onUpload={(file, cb) => uploadSiteAsset(file, 'profile', cb)}
              onChangePath={setAvatarPath}
            />
            <StorageUploadField
              label="Homepage Hero Image"
              bucket={BUCKETS.SITE_ASSETS}
              currentPath={heroPath}
              onUpload={(file, cb) => uploadSiteAsset(file, 'homepage', cb)}
              onChangePath={setHeroPath}
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              {saving ? 'Saving Profile...' : 'Save Artist Profile'}
            </button>
          </div>
        </form>
      </GlassSpotlight>
    </div>
  );
};
