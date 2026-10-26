import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Post, PostImage } from "./posts";
import { publicClient, POST_FIELDS as FIELDS, POST_LIST_FIELDS } from "./posts.server";

export const listPosts = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("posts")
    .select(POST_LIST_FIELDS)
    .eq("published", true)
    .order("published_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({ ...p, body: "" })) as Post[];
});

export const getPostBySlug = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ slug: z.string().max(200) }).parse(input))
  .handler(async ({ data }) => {
    const supabase = publicClient();
    const { data: post, error } = await supabase
      .from("posts")
      .select(FIELDS)
      .eq("slug", data.slug)
      .eq("published", true)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!post) return { post: null, related: [], images: [] as PostImage[] };

    const typed = post as Post;
    const [{ data: images }, { data: related }] = await Promise.all([
      supabase
        .from("post_images")
        .select("id, url, alt, role, sort_order")
        .eq("post_id", typed.id)
        .order("sort_order", { ascending: true }),
      supabase
        .from("posts")
        .select("slug, title, category")
        .eq("published", true)
        .eq("category", typed.category)
        .neq("slug", data.slug)
        .order("published_at", { ascending: false })
        .limit(3),
    ]);
    return { post: typed, related: related ?? [], images: (images ?? []) as PostImage[] };
  });

