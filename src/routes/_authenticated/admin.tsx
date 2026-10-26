import { createFileRoute, Link, Outlet, useMatches, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, type Post } from "@/lib/posts";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Administração do blog — Marina Helou" },
      { name: "description", content: "Painel interno para publicar e editar as notícias do mandato." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Administração do blog" },
      { property: "og:description", content: "Painel interno do mandato." },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const matches = useMatches();
  const hasChild = matches.some(
    (m) => m.routeId !== "/_authenticated/admin" && m.routeId.startsWith("/_authenticated/admin"),
  );
  return hasChild ? <Outlet /> : <AdminList />;
}

export function useIsAdmin() {
  return useQuery({
    queryKey: ["is-admin"],
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return false;
      const { data, error } = await supabase.rpc("has_role", {
        _user_id: userData.user.id,
        _role: "admin",
      });
      if (error) throw error;
      return Boolean(data);
    },
  });
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function sair() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <section className="band-cream min-h-[70vh]">
      <div className="container-page py-12 md:py-16">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Área restrita</p>
            <h1 className="mt-2 text-3xl text-[color:var(--olive)] md:text-4xl">Notícias do blog</h1>
          </div>
          <button onClick={sair} className="rounded-full border border-border px-5 py-2.5 text-sm font-medium">
            Sair
          </button>
        </div>
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function AdminList() {
  const queryClient = useQueryClient();
  const { data: isAdmin, isLoading: loadingRole } = useIsAdmin();

  const { data: posts, isLoading } = useQuery({
    queryKey: ["admin-posts"],
    enabled: isAdmin === true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id, slug, title, category, excerpt, body, cover_url, author, published, published_at")
        .order("published_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Post[];
    },
  });

  async function apagar(id: string, title: string) {
    if (!confirm(`Apagar "${title}"? Essa ação não pode ser desfeita.`)) return;
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) return toast.error("Não foi possível apagar.");
    toast.success("Notícia apagada.");
    queryClient.invalidateQueries({ queryKey: ["admin-posts"] });
  }

  if (loadingRole) return <AdminShell>Carregando…</AdminShell>;

  if (!isAdmin) {
    return (
      <AdminShell>
        <div className="card-soft p-8">
          <h2 className="text-xl text-[color:var(--olive)]">Sem permissão</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Esta conta está autenticada, mas ainda não tem o papel de administradora. Peça para liberar o acesso.
          </p>
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          to="/admin/prestacao"
          className="rounded-full border border-border px-6 py-3 text-sm font-semibold"
        >
          Prestação de contas
        </Link>
        <Link
          to="/admin/$id"
          params={{ id: "novo" }}
          className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          + Nova notícia
        </Link>
      </div>

      {isLoading && <p className="mt-8 text-sm text-muted-foreground">Carregando notícias…</p>}

      <div className="mt-6 space-y-3">
        {(posts ?? []).map((p) => (
          <div key={p.id} className="card-soft flex flex-wrap items-center gap-4 p-5">
            {p.cover_url && (
              <img src={p.cover_url} alt="" className="h-14 w-20 rounded-md object-cover" />
            )}
            <div className="min-w-52 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{p.category}</p>
              <h3 className="mt-1 text-lg leading-snug text-[color:var(--olive)]">{p.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatDate(p.published_at)} · {p.published ? "Publicada" : "Rascunho"}
              </p>
            </div>
            <div className="flex gap-2">
              <Link
                to="/admin/$id"
                params={{ id: p.id }}
                className="rounded-full border border-border px-4 py-2 text-sm font-medium"
              >
                Editar
              </Link>
              <button
                onClick={() => apagar(p.id, p.title)}
                className="rounded-full border border-border px-4 py-2 text-sm font-medium text-[color:var(--wine,#801a17)]"
              >
                Apagar
              </button>
            </div>
          </div>
        ))}
        {posts && posts.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma notícia ainda. Crie a primeira.</p>
        )}
      </div>
    </AdminShell>
  );
}
