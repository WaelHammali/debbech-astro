import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, requireEnv } from "./env";

type RuntimeEnv = Record<string, string | undefined> | undefined;

// Built per call rather than at module scope: on Cloudflare Workers the values only exist on the
// request's own bindings, so a module-level client would be constructed before they are readable.
// Anon key only, and only ever against the public_* views (never base tables): the same read
// surface the public catalog already exposes, so RLS stays the enforcement boundary.
export function getSupabase(runtimeEnv?: RuntimeEnv): SupabaseClient {
  return createClient(requireEnv("SUPABASE_URL", runtimeEnv), requireEnv("SUPABASE_ANON_KEY", runtimeEnv), {
    auth: { persistSession: false },
  });
}

export function imageBase(runtimeEnv?: RuntimeEnv): string {
  return env("SUPABASE_URL", runtimeEnv) ?? "";
}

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

/** Only ever called while prerendering, so the build environment supplies SUPABASE_URL. */
export function imageUrl(storagePath: string): string {
  return `${imageBase()}/storage/v1/object/public/article-images/${storagePath}`;
}
