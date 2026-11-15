import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.SUPABASE_URL;
const key = import.meta.env.SUPABASE_ANON_KEY;
if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_ANON_KEY not set");

// Anon key only, and only ever against the public_* views (never base tables): the same
// read surface the public catalog already exposes, so RLS stays the enforcement boundary.
export const supabase = createClient(url, key, { auth: { persistSession: false } });

export interface Article {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  gender: string;
  display_state: string;
  min_price_millimes: number | null;
  cover_image_storage_path: string | null;
  collection_id: string | null;
  published_at: string | null;
  available_colors: { id: string; hex: string }[] | null;
}

export interface Variant {
  id: string;
  article_id: string;
  size_id: string;
  color_id: string;
  price_millimes: number;
  display_state: string;
}

export interface ArticleImage {
  article_id: string;
  storage_path: string;
  color_id: string | null;
  sort_order: number;
}

export interface Collection {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  description_en: string | null;
  description_ar: string | null;
}

export interface Named {
  id: string;
  label?: string;
  name_en?: string;
  name_ar?: string;
  hex?: string;
}

export function imageUrl(storagePath: string): string {
  return `${url}/storage/v1/object/public/article-images/${storagePath}`;
}
