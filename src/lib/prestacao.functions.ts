import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { AxisEntry, GalleryItem, Metric } from "./prestacao";

function publicClient() {
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  return createClient<Database>(process.env.SUPABASE_URL!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const getPrestacao = createServerFn({ method: "GET" }).handler(async () => {
  const supabase = publicClient();
  const [entries, gallery, metrics] = await Promise.all([
    supabase
      .from("pc_axis_entries")
      .select("id, axis, year, quarter, quarter_order, content")
      .order("year", { ascending: false })
      .order("quarter_order", { ascending: true }),
    supabase
      .from("pc_gallery_items")
      .select("id, section, title, body, image_url, sort_order")
      .order("sort_order", { ascending: true }),
    supabase.from("pc_metrics").select("id, label, value, sort_order").order("sort_order", { ascending: true }),
  ]);
  const err = entries.error || gallery.error || metrics.error;
  if (err) throw new Error(err.message);
  return {
    entries: (entries.data ?? []) as AxisEntry[],
    gallery: (gallery.data ?? []) as GalleryItem[],
    metrics: (metrics.data ?? []) as Metric[],
  };
});
