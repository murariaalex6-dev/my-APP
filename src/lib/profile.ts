import type { Profile, SiteSetting, SocialLink } from '../types/database';
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from './supabase';

const PROFILE_COLUMNS =
  'id, display_name, slug, bio, artist_statement, location, avatar_image_path, hero_image_path, created_at, updated_at';

const SOCIAL_COLUMNS =
  'id, profile_id, platform, display_label, url, sort_order, is_active, created_at, updated_at';

const SETTING_COLUMNS = 'key, value, is_public, description, updated_at';

/** Public: fetch the single artist profile (alex-muraria) */
export async function fetchArtistProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('slug', 'alex-muraria')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (data) return data as Profile;

  // Fallback to first profile row if slug was modified by admin
  const { data: fallback, error: fbErr } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (fbErr) throw new Error(fbErr.message);
  return (fallback as Profile) ?? null;
}

/** Admin: update artist profile identified by authenticated administrator ID */
export async function updateArtistProfileAdmin(
  profileId: string,
  payload: Partial<
    Pick<
      Profile,
      'display_name' | 'slug' | 'bio' | 'artist_statement' | 'location' | 'avatar_image_path' | 'hero_image_path'
    >
  >
): Promise<Profile> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('profiles')
    .update({
      ...payload,
      updated_at: new Date().toISOString(),
    })
    .eq('id', profileId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return data as Profile;
}

/** Public: fetch active social links */
export async function fetchActiveSocialLinks(): Promise<SocialLink[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('social_links')
    .select(SOCIAL_COLUMNS)
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as SocialLink[];
}

/** Admin: fetch all social links */
export async function fetchAllSocialLinksAdmin(): Promise<SocialLink[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('social_links')
    .select(SOCIAL_COLUMNS)
    .order('sort_order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as SocialLink[];
}

export async function upsertSocialLinkAdmin(
  payload: Partial<SocialLink> & { profile_id: string; platform: string; url: string }
): Promise<SocialLink> {
  assertSupabaseConfigured();
  const now = new Date().toISOString();
  const cleanUrl = payload.url.trim();
  if (!/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('Social link URL must begin with https:// or http://');
  }

  if (payload.id) {
    const { data, error } = await supabase
      .from('social_links')
      .update({
        platform: payload.platform.trim(),
        display_label: payload.display_label?.trim() || null,
        url: cleanUrl,
        sort_order: payload.sort_order ?? 0,
        is_active: payload.is_active ?? true,
        updated_at: now,
      })
      .eq('id', payload.id)
      .select(SOCIAL_COLUMNS)
      .single();
    if (error) throw new Error(error.message);
    return data as SocialLink;
  }

  const { data, error } = await supabase
    .from('social_links')
    .insert({
      profile_id: payload.profile_id,
      platform: payload.platform.trim(),
      display_label: payload.display_label?.trim() || null,
      url: cleanUrl,
      sort_order: payload.sort_order ?? 0,
      is_active: payload.is_active ?? true,
      updated_at: now,
    })
    .select(SOCIAL_COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return data as SocialLink;
}

export async function deleteSocialLinkAdmin(id: string): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase.from('social_links').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Public: fetch public site settings (`is_public = true`) */
export async function fetchPublicSiteSettings(): Promise<Record<string, unknown>> {
  if (!isSupabaseConfigured) return {};
  const { data, error } = await supabase
    .from('site_settings')
    .select(SETTING_COLUMNS)
    .eq('is_public', true);

  if (error) throw new Error(error.message);
  const map: Record<string, unknown> = {};
  for (const row of (data ?? []) as SiteSetting[]) {
    map[row.key] = row.value;
  }
  return map;
}

/** Admin: fetch all site settings */
export async function fetchAllSiteSettingsAdmin(): Promise<SiteSetting[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('site_settings')
    .select(SETTING_COLUMNS)
    .order('key', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as SiteSetting[];
}

export async function upsertSiteSettingAdmin(payload: {
  key: string;
  value: unknown;
  is_public: boolean;
  description?: string | null;
}): Promise<SiteSetting> {
  assertSupabaseConfigured();
  const cleanKey = payload.key.trim();
  if (!cleanKey) throw new Error('Setting key is required.');

  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        key: cleanKey,
        value: payload.value,
        is_public: payload.is_public,
        description: payload.description?.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    )
    .select(SETTING_COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return data as SiteSetting;
}

export async function deleteSiteSettingAdmin(key: string): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase.from('site_settings').delete().eq('key', key);
  if (error) throw new Error(error.message);
}
