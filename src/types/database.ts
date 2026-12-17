export type ArtworkStatus = 'draft' | 'published' | 'archived';
export type EnquiryType = 'general' | 'commission';
export type EnquiryStatus = 'new' | 'in_progress' | 'responded' | 'closed';

export interface Profile {
  id: string;
  display_name: string;
  slug: string;
  bio: string | null;
  artist_statement: string | null;
  location: string | null;
  avatar_image_path: string | null;
  hero_image_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  cover_image_path: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Artwork {
  id: string;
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
  published_at: string | null;
  created_at: string;
  updated_at: string;
  category?: Pick<Category, 'id' | 'name' | 'slug'> | null;
}

export interface ArtworkPrivateAssets {
  id: string;
  artwork_id: string;
  original_reference_path: string | null;
  working_file_paths: string[] | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SocialLink {
  id: string;
  profile_id: string;
  platform: string;
  display_label: string | null;
  url: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SiteSetting {
  key: string;
  value: unknown;
  is_public: boolean;
  description: string | null;
  updated_at: string;
}

export interface CommissionEnquiry {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  enquiry_type: EnquiryType;
  artwork_id: string | null;
  status: EnquiryStatus;
  created_at: string;
  artwork?: Pick<Artwork, 'id' | 'title' | 'slug'> | null;
}

export interface ArtworkView {
  artwork_id: string;
  view_count: number;
  last_viewed_at: string | null;
  artwork?: Pick<Artwork, 'id' | 'title' | 'slug' | 'status' | 'artwork_image_path'> | null;
}
