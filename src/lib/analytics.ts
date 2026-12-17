import type { ArtworkView } from '../types/database';
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from './supabase';

// Guard against duplicate counts during strict-mode double renders in the same session
const recordedInSession = new Set<string>();

/**
 * Invoke the deployed `record-artwork-view` Edge Function when an artwork detail page opens.
 * Never updates `artwork_views` directly and never sends visitor identity.
 */
export async function recordArtworkView(artworkId: string): Promise<void> {
  if (!isSupabaseConfigured || !artworkId || recordedInSession.has(artworkId)) return;

  recordedInSession.add(artworkId);
  try {
    await supabase.functions.invoke('record-artwork-view', {
      body: { artwork_id: artworkId },
    });
  } catch {
    // Non-blocking telemetry call; silently allow viewer experience to proceed
    recordedInSession.delete(artworkId);
  }
}

/** Admin-only: fetch aggregate artwork view counts */
export async function fetchArtworkViewsAdmin(): Promise<ArtworkView[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('artwork_views')
    .select(
      'artwork_id, view_count, last_viewed_at, artwork:artworks(id, title, slug, status, artwork_image_path)'
    )
    .order('view_count', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as ArtworkView[];
}
