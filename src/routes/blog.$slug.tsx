import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { formatDate, gradientFor, paragraphs, type PostImage } from "../lib/posts";
import { getPostBySlug } from "../lib/posts.functions";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const result = await getPostBySlug({ data: { slug: params.slug } });
    if (!result.post) throw notFound();
    return result;
  },
  head: ({ loaderData }) => {
    const p = loaderData?.post;
    if (!p) return { meta: [{ title: "Post — Marina Helou" }, { name: "robots", content: "noindex" }] };
    return {
      meta: [
        { title: `${p.title} — Blog da Marina` },
        { name: "description", content: p.excerpt },
        { property: "og:title", content: p.title },
        { property: "og:description", content: p.excerpt },
        { property: "og:type", content: "article" },
        ...(p.cover_url?.startsWith("https://")
          ? [
              { property: "og:image", content: p.cover_url },
              { name: "twitter:image", content: p.cover_url },
            ]
          : []),
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: Post,
  errorComponent: ({ error }) => (
    <div className="container-page py-24" role="alert">
      {error instanceof Error ? error.message : String(error)}
    </div>
  ),
  notFoundComponent: () => (
    <div className="container-page py-24">
      <p className="text-lg">Este post não existe ou não está publicado.</p>
      <Link to="/blog" className="mt-4 inline-block font-semibold text-primary">← Voltar ao blog</Link>
    </div>
  ),
});

function Post() {
  const { post, related, images } = Route.useLoaderData();
  if (!post) return null;

  const body = paragraphs(post.body);
  const extras = (images as PostImage[]).filter((img) => img.url !== post.cover_url);
  const step = extras.length > 0 ? Math.max(2, Math.ceil(body.length / (extras.length + 1))) : 0;

  return (
    <article className="py-14 md:py-20">
      <div className="container-tight">
        <Link to="/blog" className="text-sm font-medium text-muted-foreground hover:text-primary">
          ← Voltar ao blog
        </Link>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <span className="eyebrow">{post.category}</span>
          <span className="text-sm text-muted-foreground">{formatDate(post.published_at)}</span>
          {post.reading_minutes ? (
            <span className="text-sm text-muted-foreground">· {post.reading_minutes} min de leitura</span>
          ) : null}
        </div>

        <h1 className="mt-6 text-4xl leading-[1.1] tracking-tight text-[color:var(--olive)] md:text-5xl">
          {post.title}
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-foreground/70">{post.excerpt}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          por <strong className="font-semibold text-foreground">{post.author}</strong>
        </p>

        {post.cover_url ? (
          <img
            src={post.cover_url}
            alt={post.title}
            className="mt-10 aspect-[16/7] w-full rounded-2xl object-cover"
          />
        ) : (
          <div className={`mt-10 aspect-[16/7] rounded-2xl bg-gradient-to-br ${gradientFor(post.category)}`} aria-hidden />
        )}

        <div className="mt-12 space-y-6 text-lg leading-relaxed text-foreground/80">
          {body.map((paragraph, i) => {
            const slot = step > 0 && i > 0 && i % step === 0 ? extras[Math.floor(i / step) - 1] : undefined;
            const isHeading = paragraph.startsWith("#");
            return (
              <div key={i} className="space-y-6">
                {slot && (
                  <figure className="my-10">
                    <img
                      src={slot.url}
                      alt={slot.alt || post.title}
                      loading="lazy"
                      className="w-full rounded-2xl object-cover"
                    />
                  </figure>
                )}
                {isHeading ? (
                  <h2 className="mt-4 text-2xl text-[color:var(--olive)] md:text-3xl">
                    {paragraph.replace(/^#+\s*/, "")}
                  </h2>
                ) : (
                  <p>{paragraph}</p>
                )}
              </div>
            );
          })}
        </div>

        {post.source_url && (
          <p className="mt-12 text-sm text-muted-foreground">
            Publicado originalmente em{" "}
            <a href={post.source_url} className="font-medium text-primary underline" rel="noopener">
              marinahelou.com.br
            </a>
          </p>
        )}
      </div>


      {related.length > 0 && (
        <section className="container-page mt-24">
          <h2 className="text-2xl text-[color:var(--olive)] md:text-3xl">Continue lendo</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {related.map((p: { slug: string; title: string; category: string }) => (
              <Link
                key={p.slug}
                to="/blog/$slug"
                params={{ slug: p.slug }}
                className="card-soft p-6 transition-shadow hover:shadow-[var(--shadow-lift)]"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{p.category}</p>
                <h3 className="mt-3 text-xl leading-snug text-[color:var(--olive)]">{p.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
