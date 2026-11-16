import { getSupabase, type Article, type ArticleImage, type Collection, type Named, type Variant } from "./supabase";

export async function getArticles(): Promise<Article[]> {
  const { data, error } = await getSupabase()
    .from("public_articles")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Article[];
}

export async function getArticle(slug: string) {
  const { data: article, error } = await getSupabase().from("public_articles").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!article) return null;

  const [variants, images] = await Promise.all([
    getSupabase().from("public_variants").select("*").eq("article_id", article.id),
    getSupabase().from("public_article_images").select("*").eq("article_id", article.id).order("sort_order"),
  ]);
  if (variants.error) throw variants.error;
  if (images.error) throw images.error;

  return {
    article: article as Article,
    variants: (variants.data ?? []) as Variant[],
    images: (images.data ?? []) as ArticleImage[],
  };
}

export async function getCollections(): Promise<Collection[]> {
  const { data, error } = await getSupabase().from("public_collections").select("*");
  if (error) throw error;
  return (data ?? []) as Collection[];
}

export async function getSizes(): Promise<Named[]> {
  const { data, error } = await getSupabase().from("public_sizes").select("*");
  if (error) throw error;
  return (data ?? []) as Named[];
}

export async function getColors(): Promise<Named[]> {
  const { data, error } = await getSupabase().from("public_colors").select("*");
  if (error) throw error;
  return (data ?? []) as Named[];
}
