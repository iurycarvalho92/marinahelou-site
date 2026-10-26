import { createFileRoute, Link, Outlet, useMatches } from "@tanstack/react-router";
import { useState } from "react";
import { CATEGORIES, formatDate, gradientFor, type Post } from "../lib/posts";
import { listPosts } from "../lib/posts.functions";

export const Route = createFileRoute("/blog")({
  loader: () => listPosts(),
  head: () => ({
    meta: [
      { title: "Blog da Marina — Leis, emendas e posições" },
      { name: "description", content: "Textos, análises e prestação de contas do mandato de Marina Helou sobre infâncias, clima, mulheres e mais." },
      { property: "og:title", content: "Blog da Marina Helou" },
      { property: "og:description", content: "Detalhes das leis, emendas e posições do mandato." },
    ],
  }),
  component: BlogLayout,
  errorComponent: ({ error }) => (
    <div className="container-page py-24" role="alert">
      <p className="text-lg">Não conseguimos carregar o blog agora.</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : String(error)}
      </p>
    </div>
  ),
  notFoundComponent: () => <div className="container-page py-24">Nada por aqui ainda.</div>,
});

function BlogLayout() {
  const matches = useMatches();
  const hasChild = matches.some((m) => m.routeId !== "/blog" && m.routeId.startsWith("/blog"));
  if (hasChild) return <Outlet />;
  return <BlogIndex />;
}

function BlogIndex() {
  const posts = Route.useLoaderData() as Post[];
  const [filter, setFilter] = useState<string>("Todas");
  const usadas = CATEGORIES.filter((c) => posts.some((p) => p.category === c));
  const cats: string[] = ["Todas", ...usadas];
  const list = filter === "Todas" ? posts : posts.filter((p) => p.category === filter);
  const [destaque, ...resto] = list;

  return (
    <>
    <section className="band-olive">
      <div className="container-page max-w-2xl py-14 md:py-20">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--salmon)]">Blog</p>
        <h1 className="mt-5 text-4xl tracking-tight md:text-5xl">
          Blog da <em>Marina</em>
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-white/75">
          Aqui você encontra mais detalhes das leis, emendas e posições do meu mandato.
        </p>
      </div>
    </section>
    <section className="band-cream container-page py-14 md:py-20">

      <div className="mt-10 flex flex-wrap gap-2.5">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
              filter === c
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:border-[color:var(--olive-soft)] hover:text-foreground"
            }`}
          >
            {c}
          </button>
        ))}
      </div>


      {destaque && (
        <Link
          to="/blog/$slug"
          params={{ slug: destaque.slug }}
          className="card-soft mt-12 grid gap-0 overflow-hidden transition-shadow hover:shadow-[var(--shadow-lift)] md:grid-cols-2"
        >
          {destaque.cover_url ? (
            <img src={destaque.cover_url} alt={destaque.title} className="min-h-56 w-full object-cover" loading="lazy" />
          ) : (
            <div className={`min-h-56 bg-gradient-to-br ${gradientFor(destaque.category)}`} aria-hidden />
          )}
          <div className="flex flex-col justify-center p-8 md:p-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{destaque.category}</p>
            <h2 className="mt-4 text-2xl leading-snug text-[color:var(--olive)] md:text-3xl">{destaque.title}</h2>
            <p className="mt-4 text-sm leading-relaxed text-foreground/70">{destaque.excerpt}</p>
            <div className="mt-6 flex items-center gap-4 text-sm">
              <span className="text-muted-foreground">{formatDate(destaque.published_at)}</span>
              <span className="font-semibold text-primary">Leia mais →</span>
            </div>
          </div>
        </Link>
      )}

      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {resto.map((p) => (
          <Link
            key={p.slug}
            to="/blog/$slug"
            params={{ slug: p.slug }}
            className="card-soft flex flex-col overflow-hidden transition-shadow hover:shadow-[var(--shadow-lift)]"
          >
            {p.cover_url ? (
              <img src={p.cover_url} alt={p.title} className="h-40 w-full object-cover" loading="lazy" />
            ) : (
              <div className={`h-40 bg-gradient-to-br ${gradientFor(p.category)}`} aria-hidden />
            )}
            <div className="flex flex-1 flex-col p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{p.category}</p>
              <h3 className="mt-3 text-xl leading-snug text-[color:var(--olive)]">{p.title}</h3>
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-foreground/70">{p.excerpt}</p>
              <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-sm">
                <span className="text-muted-foreground">{formatDate(p.published_at)}</span>
                <span className="font-semibold text-primary">Leia mais →</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {list.length === 0 && (
        <p className="mt-16 text-center text-muted-foreground">Nenhum post nesta categoria ainda.</p>
      )}
    </section>
    </>

  );
}
