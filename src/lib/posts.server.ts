import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const POST_LIST_FIELDS =
  "id, slug, title, category, excerpt, cover_url, author, published, published_at, secondary_themes, source_url, reading_minutes";

export const POST_FIELDS =
  "id, slug, title, category, excerpt, body, cover_url, author, published, published_at, secondary_themes, source_url, reading_minutes";

export function publicClient() {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  return createClient<Database>(process.env['SUPABASE_URL']!, key, {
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
