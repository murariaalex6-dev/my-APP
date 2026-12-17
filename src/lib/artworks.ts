import type { Artwork, ArtworkPrivateAssets, ArtworkStatus, Category } from '../types/database';
import { assertSupabaseConfigured, isSupabaseConfigured, supabase } from './supabase';

const ARTWORK_PUBLIC_COLUMNS =
  'id, profile_id, category_id, title, slug, description, medium, dimensions, year, artwork_image_path, comparison_image_path, alt_text, is_featured, status, sort_order, published_at, created_at, updated_at';

const CATEGORY_COLUMNS =
  'id, name, slug, description, cover_image_path, sort_order, is_active, created_at, updated_at';

const PRIVATE_ASSET_COLUMNS =
  'id, artwork_id, original_reference_path, working_file_paths, internal_notes, created_at, updated_at';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/** Public: fetch active categories ordered by sort_order */
export async function fetchActiveCategories(): Promise<Category[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('categories')
    .select(CATEGORY_COLUMNS)
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

/** Admin: fetch all categories (active + inactive) */
export async function fetchAllCategoriesAdmin(): Promise<Category[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('categories')
    .select(CATEGORY_COLUMNS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function createCategory(
  payload: Pick<Category, 'name' | 'slug' | 'description' | 'cover_image_path' | 'sort_order' | 'is_active'>
): Promise<Category> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('categories')
    .insert({
      name: payload.name.trim(),
      slug: payload.slug.trim() || slugify(payload.name),
      description: payload.description?.trim() || null,
      cover_image_path: payload.cover_image_path || null,
      sort_order: payload.sort_order ?? 0,
      is_active: payload.is_active ?? true,
    })
    .select(CATEGORY_COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return data as Category;
}

export async function updateCategory(
  id: string,
  payload: Partial<
    Pick<Category, 'name' | 'slug' | 'description' | 'cover_image_path' | 'sort_order' | 'is_active'>
  >
): Promise<Category> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('categories')
    .update({
      ...payload,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select(CATEGORY_COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return data as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Public: fetch published artworks only */
export async function fetchPublishedArtworks(options?: {
  featuredOnly?: boolean;
  categoryId?: string;
  limit?: number;
}): Promise<Artwork[]> {
  if (!isSupabaseConfigured) return [];

  let query = supabase
    .from('artworks')
    .select(`${ARTWORK_PUBLIC_COLUMNS}, category:categories(id, name, slug)`)
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('published_at', { ascending: false });

  if (options?.featuredOnly) {
    query = query.eq('is_featured', true);
  }
  if (options?.categoryId) {
    query = query.eq('category_id', options.categoryId);
  }
  if (options?.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Artwork[];
}

/** Public: fetch a single published artwork by slug */
export async function fetchPublishedArtworkBySlug(slug: string): Promise<Artwork | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('artworks')
    .select(`${ARTWORK_PUBLIC_COLUMNS}, category:categories(id, name, slug)`)
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as unknown as Artwork) ?? null;
}

/** Admin: fetch all artworks regardless of status */
export async function fetchAllArtworksAdmin(): Promise<Artwork[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('artworks')
    .select(`${ARTWORK_PUBLIC_COLUMNS}, category:categories(id, name, slug)`)
    .order('sort_order', { ascending: true })
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Artwork[];
}

export interface UpsertArtworkInput {
  id?: string;
  profile_id: string;
  category_id: string | null;
  title: string;
  slug: string;
  description: string | null;
  medium: string | null;
  dimensions: string | null;
  year: number | null;
  artwork_image_path: string | null;
  comparison_image_path: string | null;
  alt_text: string | null;
  is_featured: boolean;
  status: ArtworkStatus;
  sort_order: number;
  existing_published_at?: string | null;
}

export async function saveArtwork(input: UpsertArtworkInput): Promise<Artwork> {
  assertSupabaseConfigured();
  const title = input.title.trim();
  if (!title) {
    throw new Error('Artwork title is required.');
  }

  if (input.status === 'published' && !input.artwork_image_path) {
    throw new Error('A finished artwork image is required before publishing.');
  }

  const now = new Date().toISOString();
  const publishedAt =
    input.status === 'published'
      ? input.existing_published_at || now
      : input.existing_published_at ?? null;

  const record = {
    profile_id: input.profile_id,
    category_id: input.category_id || null,
    title,
    slug: input.slug.trim() || slugify(title),
    description: input.description?.trim() || null,
    medium: input.medium?.trim() || null,
    dimensions: input.dimensions?.trim() || null,
    year: input.year || null,
    artwork_image_path: input.artwork_image_path || null,
    comparison_image_path: input.comparison_image_path || null,
    alt_text: input.alt_text?.trim() || title,
    is_featured: input.is_featured,
    status: input.status,
    sort_order: input.sort_order ?? 0,
    published_at: publishedAt,
    updated_at: now,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from('artworks')
      .update(record)
      .eq('id', input.id)
      .select(`${ARTWORK_PUBLIC_COLUMNS}, category:categories(id, name, slug)`)
      .single();
    if (error) throw new Error(error.message);
    return data as unknown as Artwork;
  }

  const { data, error } = await supabase
    .from('artworks')
    .insert(record)
    .select(`${ARTWORK_PUBLIC_COLUMNS}, category:categories(id, name, slug)`)
    .single();
  if (error) throw new Error(error.message);
  return data as unknown as Artwork;
}

export async function updateArtworkStatus(
  id: string,
  status: ArtworkStatus,
  existingPublishedAt?: string | null,
  artworkImagePath?: string | null
): Promise<Artwork> {
  assertSupabaseConfigured();
  if (status === 'published' && !artworkImagePath) {
    throw new Error('Cannot publish an artwork without a finished artwork image.');
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('artworks')
    .update({
      status,
      published_at: status === 'published' ? existingPublishedAt || now : existingPublishedAt ?? null,
      updated_at: now,
    })
    .eq('id', id)
    .select(`${ARTWORK_PUBLIC_COLUMNS}, category:categories(id, name, slug)`)
    .single();

  if (error) throw new Error(error.message);
  return data as unknown as Artwork;
}

export async function updateArtworkSortOrder(id: string, sortOrder: number): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase
    .from('artworks')
    .update({ sort_order: sortOrder, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteArtwork(id: string): Promise<void> {
  assertSupabaseConfigured();
  const { error } = await supabase.from('artworks').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Admin-only: fetch private assets for an artwork (1:1 relationship) */
export async function fetchPrivateAssetsAdmin(
  artworkId: string
): Promise<ArtworkPrivateAssets | null> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('artwork_private_assets')
    .select(PRIVATE_ASSET_COLUMNS)
    .eq('artwork_id', artworkId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return (data as ArtworkPrivateAssets) ?? null;
}

export async function fetchAllPrivateAssetsAdmin(): Promise<ArtworkPrivateAssets[]> {
  assertSupabaseConfigured();
  const { data, error } = await supabase
    .from('artwork_private_assets')
    .select(PRIVATE_ASSET_COLUMNS)
    .order('updated_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as ArtworkPrivateAssets[];
}

export async function upsertPrivateAssetsAdmin(payload: {
  artwork_id: string;
  original_reference_path: string | null;
  working_file_paths: string[];
  internal_notes: string | null;
}): Promise<ArtworkPrivateAssets> {
  assertSupabaseConfigured();
  const existing = await fetchPrivateAssetsAdmin(payload.artwork_id);
  const now = new Date().toISOString();

  if (existing) {
    const { data, error } = await supabase
      .from('artwork_private_assets')
      .update({
        original_reference_path: payload.original_reference_path,
        working_file_paths: payload.working_file_paths,
        internal_notes: payload.internal_notes?.trim() || null,
        updated_at: now,
      })
      .eq('id', existing.id)
      .select(PRIVATE_ASSET_COLUMNS)
      .single();
    if (error) throw new Error(error.message);
    return data as ArtworkPrivateAssets;
  }

  const { data, error } = await supabase
    .from('artwork_private_assets')
    .insert({
      artwork_id: payload.artwork_id,
      original_reference_path: payload.original_reference_path,
      working_file_paths: payload.working_file_paths,
      internal_notes: payload.internal_notes?.trim() || null,
      updated_at: now,
    })
    .select(PRIVATE_ASSET_COLUMNS)
    .single();

  if (error) throw new Error(error.message);
  return data as ArtworkPrivateAssets;
}
