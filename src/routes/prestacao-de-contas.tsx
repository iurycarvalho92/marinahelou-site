import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Estrela, Folha } from "@/components/Ornaments";
import {
  AXES,
  HERO_IMAGE,
  QUARTERS,
  SECTIONS,
  SECTION_LABEL,
  parseBlocks,
  type Axis,
  type AxisEntry,
  type GalleryItem,
  type Metric,
} from "@/lib/prestacao";
import { getPrestacao } from "@/lib/prestacao.functions";

export const Route = createFileRoute("/prestacao-de-contas")({
  loader: () => getPrestacao(),
  head: () => ({
    meta: [
      { title: "Prestação de contas — Mandato Marina Helou" },
      {
        name: "description",
        content:
          "Prestação de contas continuada do mandato de Marina Helou: ações por eixo, trimestre a trimestre, em infâncias, adolescência, meio ambiente e mulheres.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:title", content: "Prestação de contas — Mandato Marina Helou" },
      {
        property: "og:description",
        content: "Ações do mandato por eixo e trimestre, com números, fiscalização e presença.",
      },
    ],
  }),
  component: PrestacaoPage,
  errorComponent: ({ error }) => (
    <div className="container-page py-24" role="alert">
      <p className="text-lg">Não conseguimos carregar a prestação de contas agora.</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error ? error.message : String(error)}
      </p>
    </div>
  ),
});

function PrestacaoPage() {
  const { entries, gallery, metrics } = Route.useLoaderData() as {
    entries: AxisEntry[];
    gallery: GalleryItem[];
    metrics: Metric[];
  };
  const [axis, setAxis] = useState<Axis>("Infância");

  const years = useMemo(
    () =>
      Array.from(new Set(entries.filter((e) => e.axis === axis).map((e) => e.year))).sort((a, b) => b - a),
    [entries, axis],
  );
  const [year, setYear] = useState<number | null>(null);
  const activeYear = year !== null && years.includes(year) ? year : (years[0] ?? null);

  const quarters = useMemo(
    () =>
      entries
        .filter((e) => e.axis === axis && e.year === activeYear)
        .sort((a, b) => a.quarter_order - b.quarter_order),
    [entries, axis, activeYear],
  );

  const [quarter, setQuarter] = useState<string | null>(null);
  const activeQuarter =
    quarters.find((q) => q.quarter === quarter) ?? quarters[0] ?? null;


  return (
    <>
      {/* Hero */}
      <section className="band-olive relative overflow-hidden">
        <Folha
          variant={2}
          className="pointer-events-none absolute -right-16 -top-10 hidden h-96 w-96 text-[color:var(--lime)]/30 md:block"
        />
        <div className="container-page relative grid gap-10 pt-14 md:grid-cols-[1.1fr_0.9fr] md:items-end md:pt-20">
          <div className="pb-14 md:pb-20">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--salmon)]">
              Mandato aberto
            </p>
            <h1 className="mt-5 text-4xl tracking-tight md:text-6xl">
              Prestação de contas <em>continuada</em>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">
              Cada trimestre, o registro do que foi feito: projetos, fiscalização, articulação e presença nos
              territórios. Um mandato que se explica.
            </p>
          </div>
          <div className="relative self-end">
            <Folha
              variant={1}
              className="pointer-events-none absolute -left-8 -top-8 h-40 w-40 text-[color:var(--terracotta)]"
            />
            <img
              src={HERO_IMAGE}
              alt="Marina Helou em atividade do mandato"
              loading="eager"
              className="relative block aspect-[4/5] w-full rounded-t-[2rem] object-cover object-top"
            />
          </div>

        </div>
      </section>

      {/* Números */}
      <section className="band-cream">
        <div className="container-page py-14 md:py-20">
          <p className="section-label">Os números do mandato</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((m) => (
              <div key={m.id} className="card-soft p-7">
                <p className="font-serif text-5xl leading-none text-[color:var(--terracotta)]">{m.value}</p>
                <p className="mt-3 text-sm font-medium uppercase tracking-[0.1em] text-muted-foreground">
                  {m.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Eixos */}
      <section className="band-sand relative overflow-hidden">
        <div className="container-page py-14 md:py-20">
          <p className="section-label">Ações por eixo</p>
          <h2 className="mt-4 max-w-2xl text-3xl tracking-tight md:text-4xl">
            Escolha um <em>eixo</em>, um ano e veja o que aconteceu
          </h2>

          <div className="mt-8 flex flex-wrap gap-2.5">
            {AXES.map((a) => (
              <button
                key={a}
                onClick={() => {
                  setAxis(a);
                  setYear(null);
                }}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
                  a === axis
                    ? "bg-[color:var(--olive)] text-white"
                    : "border border-border text-foreground hover:bg-[color:var(--cream-deep)]"
                }`}
              >
                {a}
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {years.map((y) => (
              <button
                key={y}
                onClick={() => {
                  setYear(y);
                  setQuarter(null);
                }}
                className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                  y === activeYear
                    ? "bg-[color:var(--terracotta)] text-white"
                    : "border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {y}
              </button>
            ))}
          </div>

          {quarters.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {quarters.map((q) => (
                <button
                  key={q.id}
                  onClick={() => setQuarter(q.quarter)}
                  className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] transition-colors ${
                    q.quarter === activeQuarter?.quarter
                      ? "bg-[color:var(--olive)] text-white"
                      : "border border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {q.quarter}
                </button>
              ))}
            </div>
          )}

          <div className="mt-10">
            {activeQuarter ? (
              <article className="card-soft p-7 md:p-10">
                <div className="flex items-center gap-2.5">
                  <Estrela className="h-3.5 w-3.5 text-[color:var(--terracotta)]" />
                  <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-[color:var(--olive)]">
                    {activeQuarter.quarter} · {activeQuarter.year}
                  </h3>
                </div>
                <div className="mt-5 space-y-3">
                  {parseBlocks(activeQuarter.content).map((b, i) =>
                    b.isHeading ? (
                      <h4 key={i} className="font-serif text-xl leading-snug text-[color:var(--wine)]">
                        {b.text}
                      </h4>
                    ) : (
                      <p key={i} className="whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">
                        {b.text}
                      </p>
                    ),
                  )}
                </div>
              </article>
            ) : (
              <p className="text-sm text-muted-foreground">
                Ainda não há registro publicado para esse eixo neste ano.
              </p>
            )}
          </div>

        </div>
      </section>

      {/* Galerias */}
      {SECTIONS.map((section, idx) => {
        const items = gallery.filter((g) => g.section === section);
        if (items.length === 0) return null;
        return (
          <section key={section} className={idx % 2 === 0 ? "band-olive-deep" : "band-cream"}>
            <div className="container-page py-14 md:py-20">
              <p className="section-label">{SECTION_LABEL[section]}</p>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((g) => (
                  <figure
                    key={g.id}
                    className={`overflow-hidden rounded-[1.5rem] ${
                      idx % 2 === 0 ? "bg-white/5" : "card-soft"
                    }`}
                  >
                    {g.image_url && (
                      <img
                        src={g.image_url}
                        alt={g.title || "Registro do mandato"}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover"
                      />
                    )}
                    <figcaption className="p-6">
                      {g.title && (
                        <h3
                          className={`font-serif text-xl leading-snug ${
                            idx % 2 === 0 ? "text-white" : "text-[color:var(--olive)]"
                          }`}
                        >
                          {g.title}
                        </h3>
                      )}
                      {g.body && (
                        <p
                          className={`mt-2 text-sm leading-relaxed ${
                            idx % 2 === 0 ? "text-white/70" : "text-muted-foreground"
                          }`}
                        >
                          {g.body}
                        </p>
                      )}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </>
  );
}

export { QUARTERS };
