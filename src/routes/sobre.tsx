import { Estrela, Folha } from "@/components/Ornaments";
import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/sobre")({
  head: () => ({
    meta: [
      { title: "Sobre a Marina — Presença, coragem e resultado" },
      { name: "description", content: "Deputada estadual por São Paulo, mãe do Martin e da Lara. Marina Helou faz política com escuta, coragem e entrega. Conheça a trajetória rumo à Câmara em 2026." },
      { property: "og:title", content: "Sobre a Marina Helou" },
      { property: "og:description", content: "Presença para ouvir. Coragem para enfrentar. Resultado para transformar." },
      { property: "og:type", content: "profile" },
    ],
  }),
  component: Sobre,
});

const trajetoria = [
  { t: "Formação", d: "Escola Waldorf Rudolf Steiner, Administração Pública pela FGV e especialização em negócios e sustentabilidade pela Fundação Dom Cabral/Cambridge University." },
  { t: "Natura", d: "Oito anos com foco em desenvolvimento humano, onde criou a área de diversidade da empresa." },
  { t: "Vote Nelas", d: "Fundou a organização criada para fortalecer a presença de mais mulheres na política, além da Rede Empresarial de Inclusão Social." },
  { t: "Redes", d: "Foi membro da RAPS e segue membro do RenovaBR." },
];

function Sobre() {
  return (
    <>
      {/* HERO split */}
      <section className="band-cream relative overflow-hidden">
        <Folha
          variant={2}
          className="pointer-events-none absolute -left-40 top-0 hidden h-[480px] w-[480px] text-[color:var(--olive-soft)]/30 lg:block"
        />
        <div className="container-page relative grid items-center gap-12 py-14 md:py-24 lg:grid-cols-2">
        <div>
          <span className="eyebrow inline-flex items-center gap-2"><Estrela className="h-3 w-3 text-primary" /> Sobre a Marina</span>
          <h1 className="mt-6 text-4xl leading-[1.08] tracking-tight text-[color:var(--olive)] sm:text-5xl lg:text-6xl">
            Presença para <em>ouvir</em>. Coragem para <em>enfrentar</em>. Resultado para <em>transformar</em>.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-foreground/70">
            Sou mãe do Martin e da Lara, deputada estadual por São Paulo e acredito em uma política feita com presença.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <Link to="/blog" className="btn-primary">Ver as ações do mandato</Link>
            <Link to="/" className="btn-ghost">O mandato em números</Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-md lg:max-w-none">
          <Folha
            variant={1}
            className="pointer-events-none absolute -right-16 -top-10 -z-10 h-[300px] w-[300px] text-[color:var(--lime)]/50 md:h-[380px] md:w-[380px]"
          />
          <div className="relative aspect-[4/5] overflow-hidden rounded-3xl bg-[color:var(--cream-deep)] shadow-[var(--shadow-lift)]">
            <Folha
              variant={3}
              className="pointer-events-none absolute -bottom-10 -left-10 h-56 w-56 text-[color:var(--olive)]/30"
            />
            <img
              src="/__l5e/assets-v1/a21f4b82-3b5e-4b07-9249-fa8a15d7b0eb/marina-criancas-plenario.jpg"
              alt="Marina Helou com os filhos no plenário da Assembleia Legislativa de São Paulo"
              className="relative h-full w-full object-cover"
            />
          </div>
          <div className="card-soft absolute -bottom-6 -left-4 max-w-[220px] p-5 md:-left-6 md:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">2 mandatos</p>
            <p className="mt-1 text-sm font-semibold leading-tight text-[color:var(--olive)]">
              Política feita com presença, sem palanque.
            </p>
          </div>
        </div>
        </div>
      </section>

      {/* BIOGRAFIA */}
      <section className="band-sand border-y border-[color:var(--olive)]/15">
        <div className="container-page py-16 md:py-24">
          <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr]">
            <div>
              <span className="eyebrow">Biografia</span>
              <div className="mt-6 space-y-4 text-base leading-relaxed text-foreground/75 md:text-lg">
                <p>
                  Uma política que ouve as pessoas, enfrenta desafios com coragem e gera resultados reais nas vidas das pessoas. Nos meus dois mandatos na Assembleia Legislativa, mostrei que essa forma de fazer política funciona.
                </p>
                <p>
                  Aprovei leis importantes para proteger crianças e adolescentes, fortalecer a vida das mulheres, defender o meio ambiente e construir um desenvolvimento mais sustentável. Entre elas, a lei que proibiu o uso de celulares nas escolas de São Paulo, uma medida concreta para proteger a saúde mental, melhorar o aprendizado e enfrentar quem lucra tratando nossas crianças como produtos.
                </p>
              </div>
            </div>

            <div className="grid gap-5 content-start">
              <figure className="overflow-hidden rounded-2xl border border-border shadow-[var(--shadow-soft)]">
                <img src="/__l5e/assets-v1/90c73d4b-a58f-4553-b7d7-1e6e851cc0f8/marina-toca-aqui.jpg" alt="Marina Helou batendo um toca-aqui com uma criança em atividade comunitária" className="h-full w-full object-cover" />
                <figcaption className="bg-card px-5 py-3 text-xs font-medium text-muted-foreground">Presença nos territórios</figcaption>
              </figure>
            </div>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trajetoria.map((i) => (
              <div key={i.t} className="card-soft p-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">{i.t}</p>
                <p className="mt-3 text-sm leading-relaxed text-foreground/75">{i.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* RUMO A 2026 */}
      <section className="band-cream"><div className="container-page py-20 md:py-28">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <span className="eyebrow">Rumo a 2026</span>
            <h2 className="mt-6 text-3xl leading-tight tracking-tight text-[color:var(--olive)] md:text-4xl">
              Quero levar essa política de presença, coragem e resultado para a <em>Câmara dos Deputados</em>.
            </h2>
          </div>
          <div className="space-y-5 text-base leading-relaxed text-foreground/75 md:text-lg">
            <p>
              Porque o Brasil precisa de um Congresso que pare de transformar a política em palco e comece a enfrentar os problemas reais da vida das pessoas.
            </p>
            <p>
              Em São Paulo, construí um legado de leis, diálogo e entregas concretas. Em Brasília, quero seguir lutando por proteção real para nossas crianças e adolescentes, adaptação climática para nossas cidades, desenvolvimento sustentável e autonomia, segurança e dignidade para mulheres e meninas.
            </p>
          </div>
        </div>

        <blockquote className="mt-16 rounded-3xl bg-[color:var(--olive)] px-8 py-12 text-white md:px-14">
          <p className="max-w-3xl font-serif text-2xl italic leading-snug md:text-3xl">
            “Acredito que política boa não é a que grita mais alto. É a que escuta, enfrenta e entrega.”
          </p>
          <footer className="mt-5 text-sm text-white/70">— Marina Helou</footer>
        </blockquote>
        </div>
      </section>
    </>
  );
}
