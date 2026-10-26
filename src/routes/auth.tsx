import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Entrar — Administração do site" },
      { name: "description", content: "Acesso restrito à equipe do mandato para publicar notícias no blog." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Entrar — Administração" },
      { property: "og:description", content: "Acesso restrito à equipe do mandato." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    setLoading(false);
    if (error) {
      toast.error("Não foi possível entrar. Confira e-mail e senha.");
      return;
    }
    navigate({ to: "/admin", replace: true });
  }

  return (
    <section className="band-cream">
      <div className="container-page flex min-h-[70vh] items-center justify-center py-16">
        <form onSubmit={onSubmit} className="card-soft w-full max-w-md p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Área restrita</p>
          <h1 className="mt-3 text-3xl text-[color:var(--olive)]">Entrar</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Acesso da equipe do mandato para publicar notícias. As contas são criadas internamente.
          </p>

          <label className="mt-8 block text-sm font-medium" htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm"
          />

          <label className="mt-5 block text-sm font-medium" htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className="mt-2 w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm"
          />

          <button
            type="submit"
            disabled={loading}
            className="mt-8 w-full rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {loading ? "Aguarde…" : "Entrar"}
          </button>
        </form>
      </div>
    </section>
  );
}

