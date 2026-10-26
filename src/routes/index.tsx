import { createFileRoute, Link } from "@tanstack/react-router";
import { Estrela, Folha } from "@/components/Ornaments";
import marinaHero from "@/assets/marina-hero-2026c.png.asset.json";
import meioAmbienteFoto from "@/assets/marina-meio-ambiente.jpg.asset.json";
import infanciasFoto from "@/assets/marina-infancias.jpg.asset.json";
import mulheresFoto from "@/assets/marina-mulheres-2.png.asset.json";
import { formatDate, gradientFor, type Post } from "@/lib/posts";
import { listPosts } from "@/lib/posts.functions";

export const Route = createFileRoute("/")({
  loader: async () => (await listPosts()).slice(0, 3),
  head: () => ({
    meta: [
      { title: "Marina Helou — Coragem, presença e resultado" },
      { name: "description", content: "Repositório do mandato: +20 leis aprovadas, R$10M+ em emendas com a população e R$23M+ investidos em São Paulo. Política com escuta, coragem e entrega." },
      { property: "og:title", content: "Marina Helou — Coragem, presença e resultado" },
      { property: "og:description", content: "Repositório do mandato: +20 leis aprovadas, R$10M+ em emendas com a população e R$23M+ investidos em São Paulo." },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Home,
});


const metricas = [
  { valor: "+20", label: "Leis aprovadas", detalhe: "Educação, clima, mulheres e infâncias", band: "band-olive" },
  { valor: "R$10M+", label: "Em emendas com a população", detalhe: "Destinação decidida junto com quem vive o território", band: "band-terracotta" },
  { valor: "R$23M+", label: "Investidos na cidade de São Paulo", detalhe: "Recursos aplicados em equipamentos públicos", band: "band-navy" },
];

const leis = [
  {
    tema: "Educação · Infâncias",
    titulo: "Lei que proíbe celulares nas escolas de São Paulo",
    texto: "Medida concreta para proteger a saúde mental, melhorar o aprendizado e enfrentar quem lucra tratando crianças como produto.",
    link: "https://www.cnnbrasil.com.br/nacional/tarcisio-sanciona-lei-que-proibe-celulares-em-escolas-de-sao-paulo/",
  },
  {
    tema: "Meio Ambiente",
    titulo: "Lei de Gerenciamento de Resíduos em Grandes Eventos",
    texto: "Transforma um problema invisível em responsabilidade compartilhada entre poder público e organizadores.",
    link: "https://www.reciclasampa.com.br/artigo/sao-paulo-tem-lei-lixo-zero-para-grandes-eventos",
  },
  {
    tema: "Mulheres · Cuidado",
    titulo: "Lei que permite e estimula a amamentação em creches",
    texto: "Um direito básico garantido para mães e bebês na rede de educação infantil.",
    link: "https://vejasp.abril.com.br/cidades/lei-garante-direito-a-amamentacao-em-creches-publicas-e-particulares-de-sp/",
  },
];


const pautas = [
  {
    n: "01",
    titulo: "Infâncias e Adolescência",
    slug: "infancias-e-adolescencia",
    foto: infanciasFoto.url,
    alt: "Marina Helou em roda de conversa com uma criança",
    texto:
      "Proteger crianças e adolescentes é uma urgência do presente. Isso significa enfrentar os riscos das redes, cuidar da saúde mental, garantir proteção e devolver às crianças o direito de brincar, aprender e crescer com liberdade.",
  },
  {
    n: "02",
    titulo: "Meio Ambiente e Clima",
    slug: "meio-ambiente-e-clima",
    foto: meioAmbienteFoto.url,
    alt: "Marina Helou em viveiro de mudas, em ação pelo meio ambiente",
    texto:
      "A crise climática já chegou na casa, na escola, no prato e na vida das pessoas. Enfrentar esse desafio exige preparar as cidades com infraestrutura verde, segurança hídrica e políticas públicas que protejam primeiro quem mais sente os impactos.",
  },
  {
    n: "03",
    titulo: "Mulheres",
    slug: "mulheres",
    foto: mulheresFoto.url,
    alt: "Marina Helou com camiseta 'Tudo é político quando você é mulher'",
    texto:
      "Nenhuma mulher deveria viver entre o medo, a sobrecarga e a falta de autonomia. Garantir direitos das mulheres é enfrentar a violência, reconhecer o trabalho do cuidado e criar condições reais para que elas vivam com segurança, renda e liberdade.",
  },
];

function Home() {
  const ultimas = Route.useLoaderData() as Post[];
  return (
    <>
      {/* HERO — faixa creme */}
      <section className="band-cream relative z-10">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <Folha
            variant={3}
            className="absolute -left-48 top-10 hidden h-[440px] w-[440px] text-[color:var(--olive-soft)]/35 lg:block"
          />
        </div>
        <div className="container-page relative grid items-end gap-12 pt-14 md:pt-24 lg:grid-cols-2">
          <div className="space-y-8 pb-14 md:pb-24">
            <div className="space-y-5">
              <h1 className="text-4xl leading-[1.08] tracking-tight text-[color:var(--olive)] sm:text-5xl lg:text-6xl">
                Coragem, presença e <em>resultado</em> para melhorar a vida das pessoas.
              </h1>
              <p className="max-w-lg text-lg leading-relaxed text-foreground/70">
                Política é ouvir de perto, enfrentar o que precisa ser mudado, para gerar impacto real na vida das pessoas.
              </p>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row">
              <Link to="/sobre" className="btn-primary">Conheça a Marina</Link>
              <Link to="/blog" className="btn-ghost">Ver as ações do mandato</Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-sm self-end sm:max-w-md lg:max-w-lg">
            <Folha
              variant={2}
              className="pointer-events-none absolute -right-16 -top-10 -z-10 h-[340px] w-[340px] text-[color:var(--lime)]/55 md:h-[420px] md:w-[420px]"
            />
            <Estrela className="pointer-events-none absolute right-0 -top-4 z-20 h-14 w-14 text-[color:var(--terracotta)] md:h-20 md:w-20" />
            <div className="relative z-10 h-[400px] w-full md:h-[520px] lg:h-[600px]">
              <img
                src={marinaHero.url}
                alt="Retrato de Marina Helou"
                className="block h-full w-full object-contain object-bottom"
              />
            </div>

            <div className="absolute -left-2 bottom-0 z-20 max-w-[260px] translate-y-1/3 rounded-2xl bg-[color:var(--olive-deep)] p-5 text-white shadow-[var(--shadow-lift)] sm:max-w-[280px] md:-left-12 md:p-7">
              <div className="flex items-center gap-2">
                <Estrela className="h-5 w-5 shrink-0 text-[color:var(--salmon)]" />
                <p className="font-serif text-2xl italic leading-none md:text-3xl">Marina Helou</p>
              </div>
              <p className="mt-3 text-base leading-snug font-medium text-white/90 md:text-lg">
                Deputada Estadual por São Paulo, 2 mandatos.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* NÚMEROS — cards modulares, cada um em sua cor */}
      <section className="band-sand border-y border-[color:var(--olive)]/15">
        <div className="container-page py-16 md:py-20">
          <div className="max-w-2xl">
            <p className="section-label">
              <Estrela className="h-5 w-5 shrink-0 text-[color:var(--terracotta)]" />
              <span className="shrink-0">O mandato em números</span>
            </p>

            <h2 className="mt-5 text-3xl tracking-tight text-[color:var(--olive-deep)] md:text-4xl">
              O que já <em>virou entrega</em> na vida das pessoas.
            </h2>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {metricas.map((m) => (
              <div
                key={m.label}
                className={`${m.band} flex flex-col justify-between rounded-2xl p-7 shadow-[var(--shadow-soft)]`}
              >
                <p className="font-serif text-5xl leading-none md:text-6xl">{m.valor}</p>
                <div className="mt-6">
                  <p className="text-sm font-semibold">{m.label}</p>
                  <p className="mt-1.5 text-sm opacity-75">{m.detalhe}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LEIS — faixa oliva, com destaque */}
      <section className="band-olive relative overflow-hidden">
        <Folha
          variant={2}
          flip
          className="pointer-events-none absolute -right-28 -top-16 hidden h-[420px] w-[420px] text-[color:var(--olive-soft)]/30 lg:block"
        />
        <div className="container-page relative py-20 md:py-24">
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--salmon)]">
                <Estrela className="h-3 w-3" /> Leis aprovadas
              </p>
              <h2 className="mt-5 text-4xl tracking-tight md:text-5xl">
                Leis que <em>mudam o dia a dia</em> de quem vive São Paulo.
              </h2>
            </div>
            <Link to="/blog" className="text-sm font-semibold text-[color:var(--salmon)] hover:underline">
              Ações do meu mandato →
            </Link>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {leis.map((l, i) => (
              <article
                key={l.titulo}
                className="flex flex-col rounded-2xl bg-white/[0.07] p-8 ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/[0.12]"
              >
                <p className="font-serif text-3xl text-[color:var(--salmon)]">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-white/60">{l.tema}</p>
                <h3 className="mt-3 text-2xl leading-snug">{l.titulo}</h3>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-white/75">{l.texto}</p>
                <a
                  href={l.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[color:var(--salmon)] hover:gap-3"
                >
                  Ler notícia <span aria-hidden>→</span>
                </a>
              </article>
            ))}
          </div>

        </div>
      </section>

      {/* PAUTAS — faixa creme com fotos */}
      <section className="band-cream relative overflow-hidden">
        <div className="container-page relative py-20 md:py-28">
          <div className="max-w-2xl">
            <p className="section-label">
              <Estrela className="h-5 w-5 shrink-0 text-[color:var(--terracotta)]" />
              <span className="shrink-0">As 3 pautas</span>
            </p>
            <h2 className="mt-6 text-4xl tracking-tight text-[color:var(--olive)] md:text-5xl">
              Onde a Marina <em>coloca energia</em> todos os dias.
            </h2>
          </div>


          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {pautas.map((p, i) => (
              <article key={p.slug} className="card-soft flex flex-col overflow-hidden p-0">
                <div className="relative aspect-[4/3] overflow-hidden bg-[color:var(--cream-deep)]">
                  <Folha
                    variant={((i % 3) + 1) as 1 | 2 | 3}
                    className={`pointer-events-none absolute ${i === 1 ? "-right-10 -top-10" : i === 2 ? "-left-10 -bottom-10" : "-left-10 -top-10"} -z-10 h-48 w-48 text-[color:var(--olive-soft)]/40 md:h-56 md:w-56`}
                    flip={i === 1}
                  />
                  <img src={p.foto} alt={p.alt} loading="lazy" className="relative h-full w-full object-cover" />
                  <span className="absolute left-4 top-4 rounded-full bg-[color:var(--olive-deep)]/85 px-3 py-1 font-serif text-sm text-white">
                    {p.n}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-8">
                  <h3 className="text-2xl leading-snug text-[color:var(--olive)]">{p.titulo}</h3>
                  <p className="mt-4 flex-1 text-sm leading-relaxed text-foreground/70">{p.texto}</p>
                  <Link
                    to="/blog/$slug"
                    params={{ slug: p.slug }}
                    className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:gap-3"
                  >
                    Saiba mais <span aria-hidden>→</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ÚLTIMAS NOTÍCIAS */}
      {ultimas.length > 0 && (
        <section className="band-navy relative overflow-hidden">
          <Folha
            variant={1}
            className="pointer-events-none absolute -left-24 -bottom-20 hidden h-[380px] w-[380px] text-white/10 lg:block"
          />
          <div className="container-page relative py-20 md:py-24">
            <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--salmon)]">
                  <Estrela className="h-3 w-3" /> Últimas notícias
                </p>
                <h2 className="mt-5 text-4xl tracking-tight md:text-5xl">
                  O que <em>saiu de mais novo</em> do mandato.
                </h2>
              </div>
              <Link to="/blog" className="text-sm font-semibold text-[color:var(--salmon)] hover:underline">
                Ver todas as notícias →
              </Link>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {ultimas.map((p) => (
                <Link
                  key={p.slug}
                  to="/blog/$slug"
                  params={{ slug: p.slug }}
                  className="group flex flex-col overflow-hidden rounded-2xl bg-white/[0.07] ring-1 ring-white/15 transition-colors hover:bg-white/[0.12]"
                >
                  {p.cover_url ? (
                    <img src={p.cover_url} alt={p.title} loading="lazy" className="h-44 w-full object-cover" />
                  ) : (
                    <div className={`h-44 bg-gradient-to-br ${gradientFor(p.category)}`} aria-hidden />
                  )}
                  <div className="flex flex-1 flex-col p-7">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--salmon)]">
                      {p.category}
                    </p>
                    <h3 className="mt-3 text-xl leading-snug">{p.title}</h3>
                    <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-white/75">{p.excerpt}</p>
                    <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-sm">
                      <span className="text-white/60">{formatDate(p.published_at)}</span>
                      <span className="font-semibold text-[color:var(--salmon)]">Leia mais →</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );

}
