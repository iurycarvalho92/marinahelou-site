import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES, slugify, type Post } from "@/lib/posts";
import { AdminShell, useIsAdmin } from "./admin";

export const Route = createFileRoute("/_authenticated/admin/$id")({
  head: () => ({
    meta: [
      { title: "Editar notícia — Administração" },
      { name: "description", content: "Criar ou editar uma notícia do blog do mandato." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Editar notícia" },
      { property: "og:description", content: "Painel interno do mandato." },
    ],
  }),
  component: Editor,
});

const schema = z.object({
  title: z.string().trim().min(4, "Título muito curto").max(160),
  slug: z.string().trim().min(3).max(120).regex(/^[a-z0-9-]+$/, "Endereço só com letras minúsculas, números e hífen"),
  category: z.string().min(2),
  excerpt: z.string().trim().min(10, "Escreva um resumo").max(400),
  body: z.string().trim().min(20, "Escreva o texto da notícia"),
  author: z.string().trim().min(2).max(80),
  published_at: z.string().min(8),
  published: z.boolean(),
  cover_url: z.string().trim().min(1).nullable(),
});

const empty = {
  title: "",
  slug: "",
  category: CATEGORIES[0] as string,
  excerpt: "",
  body: "",
  author: "Marina Helou",
  published_at: new Date().toISOString().slice(0, 10),
  published: true,
  cover_url: null as string | null,
};

function Editor() {
  const { id } = Route.useParams();
  const isNew = id === "novo";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: isAdmin, isLoading: loadingRole } = useIsAdmin();

  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);

  const { data: post } = useQuery({
    queryKey: ["admin-post", id],
    enabled: !isNew && isAdmin === true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id, slug, title, category, excerpt, body, cover_url, author, published, published_at")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as Post | null;
    },
  });

  useEffect(() => {
    if (post) {
      setForm({
        title: post.title,
        slug: post.slug,
        category: post.category,
        excerpt: post.excerpt,
        body: post.body,
        author: post.author,
        published_at: post.published_at,
        published: post.published,
        cover_url: post.cover_url,
      });
      setSlugTouched(true);
    }
  }, [post]);

  function set<K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function enviarCapa(file: File) {
    if (file.size > 5 * 1024 * 1024) return toast.error("Imagem muito grande (máx. 5MB).");
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error } = await supabase.storage.from("post-covers").upload(path, file, { upsert: false });
    setUploading(false);
    if (error) return toast.error("Não foi possível enviar a imagem.");
    const { data } = supabase.storage.from("post-covers").getPublicUrl(path);
    set("cover_url", data.publicUrl);
    toast.success("Imagem enviada.");
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);

    setSaving(true);
    const payload = parsed.data;
    const { error } = isNew
      ? await supabase.from("posts").insert(payload)
      : await supabase.from("posts").update(payload).eq("id", id);
    setSaving(false);

    if (error) {
      toast.error(
        error.message.includes("duplicate") ? "Já existe uma notícia com esse endereço." : "Não foi possível salvar.",
      );
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
    toast.success(isNew ? "Notícia criada." : "Notícia atualizada.");
    navigate({ to: "/admin" });
  }

  if (loadingRole) return <AdminShell>Carregando…</AdminShell>;
  if (!isAdmin)
    return (
      <AdminShell>
        <p className="text-sm text-muted-foreground">Sem permissão para editar notícias.</p>
      </AdminShell>
    );

  const inputCls = "mt-2 w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm";

  return (
    <AdminShell>
      <Link to="/admin" className="text-sm font-medium text-muted-foreground hover:text-primary">
        ← Voltar para a lista
      </Link>

      <form onSubmit={salvar} className="card-soft mt-6 max-w-3xl p-6 md:p-8">
        <h2 className="text-2xl text-[color:var(--olive)]">{isNew ? "Nova notícia" : "Editar notícia"}</h2>

        <label className="mt-8 block text-sm font-medium">Título</label>
        <input
          className={inputCls}
          value={form.title}
          onChange={(e) => {
            set("title", e.target.value);
            if (!slugTouched) set("slug", slugify(e.target.value));
          }}
        />

        <label className="mt-5 block text-sm font-medium">Endereço (slug)</label>
        <input
          className={inputCls}
          value={form.slug}
          onChange={(e) => {
            setSlugTouched(true);
            set("slug", slugify(e.target.value));
          }}
        />

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mt-5 block text-sm font-medium">Categoria</label>
            <select className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mt-5 block text-sm font-medium">Data de publicação</label>
            <input
              type="date"
              className={inputCls}
              value={form.published_at}
              onChange={(e) => set("published_at", e.target.value)}
            />
          </div>
        </div>

        <label className="mt-5 block text-sm font-medium">Autor</label>
        <input className={inputCls} value={form.author} onChange={(e) => set("author", e.target.value)} />

        <label className="mt-5 block text-sm font-medium">Resumo</label>
        <textarea
          rows={3}
          className={inputCls}
          value={form.excerpt}
          onChange={(e) => set("excerpt", e.target.value)}
        />

        <label className="mt-5 block text-sm font-medium">
          Texto <span className="font-normal text-muted-foreground">(separe parágrafos com uma linha em branco)</span>
        </label>
        <textarea rows={14} className={inputCls} value={form.body} onChange={(e) => set("body", e.target.value)} />

        <label className="mt-5 block text-sm font-medium">Imagem de capa</label>
        {form.cover_url && (
          <div className="mt-3 flex items-center gap-4">
            <img src={form.cover_url} alt="Capa" className="h-24 w-40 rounded-lg object-cover" />
            <button
              type="button"
              onClick={() => set("cover_url", null)}
              className="text-sm font-medium text-muted-foreground underline"
            >
              Remover
            </button>
          </div>
        )}
        <input
          type="file"
          accept="image/*"
          className="mt-3 block w-full text-sm"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void enviarCapa(file);
          }}
        />
        {uploading && <p className="mt-2 text-xs text-muted-foreground">Enviando imagem…</p>}

        {!isNew && <ImagensDoPost postId={id} />}


        <label className="mt-6 flex items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => set("published", e.target.checked)}
            className="h-4 w-4"
          />
          Publicada no site
        </label>

        <button
          type="submit"
          disabled={saving || uploading}
          className="mt-8 rounded-full bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? "Salvando…" : "Salvar"}
        </button>
      </form>
    </AdminShell>
  );
}

function ImagensDoPost({ postId }: { postId: string }) {
  const queryClient = useQueryClient();
  const [enviando, setEnviando] = useState(false);

  const { data: imagens } = useQuery({
    queryKey: ["admin-post-images", postId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("post_images")
        .select("id, url, alt, role, sort_order")
        .eq("post_id", postId)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function adicionar(file: File) {
    if (file.size > 5 * 1024 * 1024) return toast.error("Imagem muito grande (máx. 5MB).");
    setEnviando(true);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("post-covers").upload(path, file);
    if (upErr) {
      setEnviando(false);
      return toast.error("Não foi possível enviar a imagem.");
    }
    const { data } = supabase.storage.from("post-covers").getPublicUrl(path);
    const { error } = await supabase.from("post_images").insert({
      post_id: postId,
      url: data.publicUrl,
      alt: "",
      role: "corpo",
      sort_order: (imagens?.length ?? 0) + 1,
    });
    setEnviando(false);
    if (error) return toast.error("Não foi possível salvar a imagem.");
    toast.success("Imagem adicionada.");
    queryClient.invalidateQueries({ queryKey: ["admin-post-images", postId] });
  }

  async function remover(id: string) {
    const { error } = await supabase.from("post_images").delete().eq("id", id);
    if (error) return toast.error("Não foi possível remover.");
    queryClient.invalidateQueries({ queryKey: ["admin-post-images", postId] });
  }

  return (
    <div className="mt-8 border-t border-border pt-6">
      <p className="text-sm font-medium">
        Imagens do texto{" "}
        <span className="font-normal text-muted-foreground">(aparecem intercaladas entre os parágrafos)</span>
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        {(imagens ?? []).map((img) => (
          <div key={img.id} className="w-32">
            <img src={img.url} alt={img.alt} className="h-20 w-32 rounded-md object-cover" />
            <button
              type="button"
              onClick={() => void remover(img.id)}
              className="mt-1 text-xs text-muted-foreground underline"
            >
              Remover
            </button>
          </div>
        ))}
      </div>
      <input
        type="file"
        accept="image/*"
        className="mt-4 block w-full text-sm"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void adicionar(file);
        }}
      />
      {enviando && <p className="mt-2 text-xs text-muted-foreground">Enviando…</p>}
    </div>
  );
}

