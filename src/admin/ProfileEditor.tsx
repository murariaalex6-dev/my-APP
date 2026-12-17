import React, { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { CheckCircle2, Image as ImageIcon, RotateCcw, Video } from 'lucide-react';
import {
  fetchArtistProfile,
  fetchPublicSiteSettings,
  updateArtistProfileAdmin,
  upsertSiteSettingAdmin,
} from '../lib/profile';
import { BUCKETS, getPublicStorageUrl, uploadSiteAsset } from '../lib/storage';
import {
  BrandShowcaseMode,
  DEFAULT_STATIC_LOGO_SRC,
  useBrandLogo,
} from '../context/BrandLogoContext';
import { useToast } from '../components/ui/ToastProvider';
import { StorageUploadField } from '../components/dashboard/StorageUploadField';
import { ExhibitionLoader } from '../components/ui/ExhibitionLoader';
import { PageMeta } from '../components/ui/PageMeta';
import { GlassSpotlight } from '../components/motion/MotionPrimitives';

interface OutletCtx {
  session: Session;
}

export const ProfileEditor: React.FC = () => {
  const { session } = useOutletContext<OutletCtx>();
  const { setBrandConfig } = useBrandLogo();
  const { notify } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingLogo, setSavingLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [brandLogoPath, setBrandLogoPath] = useState<string | null>(null);
  const [showcaseMode, setShowcaseMode] = useState<BrandShowcaseMode>('video');

  const [profileId, setProfileId] = useState<string>(session.user.id);
  const [displayName, setDisplayName] = useState('Alex Muraria');
  const [slug, setSlug] = useState('alex-muraria');
  const [location, setLocation] = useState('');
  const [artistStatement, setArtistStatement] = useState('');
  const [bio, setBio] = useState('');
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [heroPath, setHeroPath] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetchArtistProfile(),
      fetchPublicSiteSettings().catch(() => ({} as Record<string, unknown>)),
    ])
      .then(([prof, settings]) => {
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

        const logoSetting = settings.brand_logo_path;
        if (typeof logoSetting === 'string' && logoSetting.trim()) {
          setBrandLogoPath(logoSetting.trim());
        }
        const modeSetting = settings.brand_showcase_mode;
        if (modeSetting === 'image' || modeSetting === 'video') {
          setShowcaseMode(modeSetting);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load profile.'))
      .finally(() => setLoading(false));
  }, []);

  const persistBrandLogo = async (
    nextPath: string | null,
    nextMode: BrandShowcaseMode,
    successMessage: string
  ) => {
    setSavingLogo(true);
    setError(null);
    setNotice(null);

    try {
      await Promise.all([
        upsertSiteSettingAdmin({
          key: 'brand_logo_path',
          value: nextPath,
          is_public: true,
          description: 'Custom Alex Arts studio logo stored in site-assets/branding',
        }),
        upsertSiteSettingAdmin({
          key: 'brand_showcase_mode',
          value: nextMode,
          is_public: true,
          description: 'Controls whether the circular intro/hero medallion shows video or custom logo image',
        }),
      ]);

      setBrandConfig({
        brandLogoPath: nextPath,
        showcaseMode: nextMode,
      });
      setNotice(successMessage);
      notify({ title: successMessage, tone: 'success' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update studio logo.';
      setError(msg);
      notify({ title: msg, tone: 'error' });
    } finally {
      setSavingLogo(false);
    }
  };

  const handleSaveLogo = async () => {
    await persistBrandLogo(
      brandLogoPath,
      showcaseMode,
      'Brand logo updated across header, footer, and studio.'
    );
  };

  const handleResetLogo = async () => {
    setBrandLogoPath(null);
    setShowcaseMode('video');
    await persistBrandLogo(
      null,
      'video',
      'Restored default Alex Arts signature emblem.'
    );
  };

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
      notify({ title: 'Artist profile saved.', tone: 'success' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update artist profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <ExhibitionLoader mode="compact" label="Loading Profile & Brand Identity" />;
  }

  const liveLogoPreview =
    (brandLogoPath && getPublicStorageUrl(BUCKETS.SITE_ASSETS, brandLogoPath)) ||
    DEFAULT_STATIC_LOGO_SRC;

  return (
    <div className="space-y-8 max-w-3xl">
      <PageMeta title="Profile & Logo — Studio Portal" />

      <header className="border-b border-[#245BFF]/12 pb-6 space-y-2">
        <p className="text-xs uppercase tracking-[0.18em] text-[#245BFF] font-semibold">
          Public Identity &amp; Branding
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#101D40]">
          Artist Profile &amp; Studio Logo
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

      {/* Brand Logo & Medallion Panel */}
      <GlassSpotlight className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#245BFF]/10 pb-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-[#245BFF]/20 bg-white shadow-[0_10px_24px_rgba(36,91,255,0.16)] shrink-0">
              <img
                src={liveLogoPreview}
                alt="Active studio brand logo preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover scale-110"
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#245BFF] font-semibold">
                {brandLogoPath ? 'Custom Studio Logo' : 'Default Alex Arts Emblem'}
              </p>
              <h2 className="font-display text-2xl font-medium text-[#101D40]">
                Site Brand Logo
              </h2>
              <p className="text-xs text-[#52607D]">
                Appears in the navigation bar, footer, sign-in portal, and loaders.
              </p>
            </div>
          </div>
        </div>

        <StorageUploadField
          label="Upload Studio Logo Image"
          helperText="Stored in site-assets/branding. Encoded to crisp 92% WebP (max 800px) for instant loading."
          bucket={BUCKETS.SITE_ASSETS}
          currentPath={brandLogoPath}
          onUpload={(file, cb) => uploadSiteAsset(file, 'branding', cb)}
          onChangePath={setBrandLogoPath}
          maxDimension={800}
          quality={0.92}
        />

        <div className="space-y-2.5">
          <p className="text-xs uppercase tracking-[0.12em] text-[#52607D] font-medium">
            Circular Intro &amp; Homepage Medallion
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setShowcaseMode('video')}
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                showcaseMode === 'video'
                  ? 'border-[#245BFF] bg-[#DCE8FF]/65 text-[#101D40]'
                  : 'border-[#245BFF]/16 bg-white/80 text-[#52607D] hover:text-[#101D40]'
              }`}
            >
              <Video className="w-4 h-4 text-[#245BFF] shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#101D40]">Animated Video Medallion</p>
                <p className="text-[11px] text-[#52607D]">Keep the rotating Alex Arts signature video</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setShowcaseMode('image')}
              className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                showcaseMode === 'image'
                  ? 'border-[#245BFF] bg-[#DCE8FF]/65 text-[#101D40]'
                  : 'border-[#245BFF]/16 bg-white/80 text-[#52607D] hover:text-[#101D40]'
              }`}
            >
              <ImageIcon className="w-4 h-4 text-[#245BFF] shrink-0" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold text-[#101D40]">Uploaded Brand Image</p>
                <p className="text-[11px] text-[#52607D]">Display your uploaded logo in the medallion too</p>
              </div>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={savingLogo}
            onClick={() => void handleSaveLogo()}
            className="px-5 py-2.5 bg-[#245BFF] hover:bg-[#1B49D8] text-white text-xs font-semibold rounded-xl cursor-pointer disabled:opacity-60"
          >
            {savingLogo ? 'Updating Logo...' : 'Save Brand Logo'}
          </button>

          {(brandLogoPath || showcaseMode === 'image') && (
            <button
              type="button"
              disabled={savingLogo}
              onClick={() => void handleResetLogo()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-[#245BFF]/20 hover:border-[#245BFF] text-xs font-medium text-[#101D40] rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset to Default</span>
            </button>
          )}
        </div>
      </GlassSpotlight>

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
              placeholder="Concise artistic statement displayed on the homepage..."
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
              maxDimension={1200}
            />
            <StorageUploadField
              label="Homepage Hero Image"
              bucket={BUCKETS.SITE_ASSETS}
              currentPath={heroPath}
              onUpload={(file, cb) => uploadSiteAsset(file, 'homepage', cb)}
              onChangePath={setHeroPath}
              maxDimension={2000}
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
