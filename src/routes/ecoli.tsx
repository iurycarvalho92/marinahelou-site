import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  Calendar,
  Download,
  Droplets,
  ExternalLink,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  Info,
  LayoutGrid,
  MapPin,
  Repeat,
  Search,
  ShieldAlert,
  Table as TableIcon,
  X,
} from "lucide-react";
import { EcoliMap } from "@/components/EcoliMap";
import { Estrela, Folha } from "@/components/Ornaments";
import {
  ECOLI_RECORDS,
  MESES_CURTOS,
  MESES_NOMES,
  type EcoliRecord,
} from "@/lib/ecoli-data";

export const Route = createFileRoute("/ecoli")({
  head: () => ({
    meta: [
      {
        title:
          "E. coli na água da Sabesp (2026): os 137 pontos e 68 cidades — Marina Helou",
      },
      {
        name: "description",
        content:
          "Consulte os 137 registros de amostras positivas para Escherichia coli em 68 municípios paulistas atendidos pela Sabesp entre janeiro e setembro de 2026, segundo dados públicos do Sisagua / Ministério da Saúde.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:title",
        content:
          "E. coli na água da Sabesp (2026): consulte as 68 cidades e os 137 pontos de coleta",
      },
      {
        property: "og:description",
        content:
          "Levantamento na base pública do Sisagua / Ministério da Saúde mostra locais, datas e providências registradas entre janeiro e setembro de 2026.",
      },
    ],
  }),
  component: EcoliPage,
});

type QuickFilter = "todos" | "escolas" | "repetidos" | "sem_recoleta";
type ViewMode = "cidades" | "tabela";
type SortField = "cidade" | "iso" | "ponto_de_coleta" | "sistema_de_abastecimento";
type SortDirection = "ascending" | "descending";

const ptCollator = new Intl.Collator("pt-BR", {
  numeric: true,
  sensitivity: "base",
});

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function mentionsRecoleta(providencia: string): boolean {
  const norm = normalizeText(providencia);
  return norm.includes("recolet");
}

function splitPointCode(ponto: string): { code: string | null; address: string } {
  const match = ponto.match(
    /^([0-9]{3}[-/A-Z0-9.]+|RE[0-9]+)\s+(.+)$/i,
  );
  if (!match) {
    return { code: null, address: ponto };
  }
  return { code: match[1], address: match[2] };
}

function getStreetMapUrl(ponto: string, cidade: string): string {
  const cleaned = ponto
    .replace(/^([0-9]{3}[-/A-Z0-9.]+|RE[0-9]+)\s+/i, "")
    .replace(/\*/g, "")
    .replace(/\bU\.M\.A\.?\b/gi, "")
    .replace(/\bVISA\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${cleaned}, ${cidade} - SP, Brasil`,
  )}`;
}

function EcoliPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState<string>("todas");
  const [selectedMonth, setSelectedMonth] = useState<number | "todos">("todos");
  const [quickFilter, setQuickFilter] = useState<QuickFilter>("todos");
  const [viewMode, setViewMode] = useState<ViewMode>("cidades");
  const [cityOrderMode, setCityOrderMode] = useState<"volume" | "alfabetica">(
    "volume",
  );
  const [showAllCitiesPills, setShowAllCitiesPills] = useState(false);

  const [sortField, setSortField] = useState<SortField>("cidade");
  const [sortDirection, setSortDirection] =
    useState<SortDirection>("ascending");
  const [sortAnnouncement, setSortAnnouncement] = useState("");

  // Estatísticas globais e agregações
  const stats = useMemo(() => {
    const byCity = new Map<
      string,
      {
        cidade: string;
        count: number;
        schools: number;
        repeated: number;
        records: EcoliRecord[];
      }
    >();
    const byMonth = new Map<number, number>();
    for (let m = 1; m <= 9; m++) byMonth.set(m, 0);

    let schoolCount = 0;
    let schoolOfficialCount = 0;
    let schoolResearchCount = 0;
    let noRecoletaCount = 0;
    const uniquePoints = new Set<string>();
    const repeatedPoints = new Set<string>();

    for (const r of ECOLI_RECORDS) {
      const pointKey = `${r.cidade}::${r.ponto_de_coleta}`;
      uniquePoints.add(pointKey);
      if (r.registros_no_mesmo_ponto > 1) {
        repeatedPoints.add(pointKey);
      }
      if (r.endereco_de_escola_ou_creche) {
        schoolCount++;
        if (r.endereco_de_escola_ou_creche.includes("base")) {
          schoolOfficialCount++;
        } else {
          schoolResearchCount++;
        }
      }
      if (!mentionsRecoleta(r.providencia_registrada)) {
        noRecoletaCount++;
      }

      byMonth.set(r.mes, (byMonth.get(r.mes) ?? 0) + 1);

      const cityEntry = byCity.get(r.cidade) ?? {
        cidade: r.cidade,
        count: 0,
        schools: 0,
        repeated: 0,
        records: [],
      };
      cityEntry.count++;
      if (r.endereco_de_escola_ou_creche) cityEntry.schools++;
      if (r.registros_no_mesmo_ponto > 1) cityEntry.repeated++;
      cityEntry.records.push(r);
      byCity.set(r.cidade, cityEntry);
    }

    const citiesAlpha = Array.from(byCity.values()).sort((a, b) =>
      ptCollator.compare(a.cidade, b.cidade),
    );
    const citiesByVolume = [...citiesAlpha].sort(
      (a, b) => b.count - a.count || ptCollator.compare(a.cidade, b.cidade),
    );

    const monthSeries = Array.from(byMonth.entries()).map(([mes, total]) => ({
      mes,
      nome: MESES_NOMES[mes],
      curto: MESES_CURTOS[mes],
      total,
    }));

    return {
      totalRecords: ECOLI_RECORDS.length,
      totalCities: byCity.size,
      totalUniquePoints: uniquePoints.size,
      totalRepeatedPoints: repeatedPoints.size,
      schoolCount,
      schoolOfficialCount,
      schoolResearchCount,
      noRecoletaCount,
      citiesAlpha,
      citiesByVolume,
      monthSeries,
      maxMonthTotal: Math.max(...monthSeries.map((m) => m.total), 1),
    };
  }, []);

  // Filtro combinando busca, cidade, mês e filtro rápido
  const filteredRecords = useMemo(() => {
    const q = normalizeText(searchQuery.trim());

    return ECOLI_RECORDS.filter((r) => {
      if (selectedCity !== "todas" && r.cidade !== selectedCity) return false;
      if (selectedMonth !== "todos" && r.mes !== selectedMonth) return false;

      if (quickFilter === "escolas" && !r.endereco_de_escola_ou_creche)
        return false;
      if (quickFilter === "repetidos" && r.registros_no_mesmo_ponto <= 1)
        return false;
      if (
        quickFilter === "sem_recoleta" &&
        mentionsRecoleta(r.providencia_registrada)
      )
        return false;

      if (q) {
        const haystack = normalizeText(
          `${r.cidade} ${r.data_coleta} ${r.ponto_de_coleta} ${r.sistema_de_abastecimento} ${r.zona} ${r.providencia_registrada} ${r.endereco_de_escola_ou_creche}`,
        );
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [searchQuery, selectedCity, selectedMonth, quickFilter]);

  // Ordenação para a visão em tabela
  const sortedTableRecords = useMemo(() => {
    const factor = sortDirection === "ascending" ? 1 : -1;
    return [...filteredRecords].sort((a, b) => {
      if (sortField === "iso") {
        const cmp = a.iso.localeCompare(b.iso);
        if (cmp !== 0) return factor * cmp;
        return ptCollator.compare(a.cidade, b.cidade);
      }
      const cmp = ptCollator.compare(a[sortField], b[sortField]);
      if (cmp !== 0) return factor * cmp;
      return a.iso.localeCompare(b.iso);
    });
  }, [filteredRecords, sortField, sortDirection]);

  // Agrupamento por cidade para a visão em cartões
  const groupedByCity = useMemo(() => {
    const map = new Map<string, EcoliRecord[]>();
    for (const r of filteredRecords) {
      const list = map.get(r.cidade) ?? [];
      list.push(r);
      map.set(r.cidade, list);
    }
    const entries = Array.from(map.entries()).map(([cidade, records]) => ({
      cidade,
      records: [...records].sort((a, b) => a.iso.localeCompare(b.iso)),
      schoolsCount: records.filter((x) => Boolean(x.endereco_de_escola_ou_creche))
        .length,
    }));

    if (cityOrderMode === "volume") {
      return entries.sort(
        (a, b) =>
          b.records.length - a.records.length ||
          ptCollator.compare(a.cidade, b.cidade),
      );
    }
    return entries.sort((a, b) => ptCollator.compare(a.cidade, b.cidade));
  }, [filteredRecords, cityOrderMode]);

  function handleSort(field: SortField, label: string) {
    let nextDir: SortDirection = "ascending";
    if (sortField === field) {
      nextDir = sortDirection === "ascending" ? "descending" : "ascending";
    }
    setSortField(field);
    setSortDirection(nextDir);
    setSortAnnouncement(
      `Tabela ordenada por ${label} em ordem ${
        nextDir === "ascending" ? "crescente" : "decrescente"
      }, ${filteredRecords.length} registros exibidos.`,
    );
  }

  function clearAllFilters() {
    setSearchQuery("");
    setSelectedCity("todas");
    setSelectedMonth("todos");
    setQuickFilter("todos");
  }

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    selectedCity !== "todas" ||
    selectedMonth !== "todos" ||
    quickFilter !== "todos";

  const displayedCitiesList =
    cityOrderMode === "volume" ? stats.citiesByVolume : stats.citiesAlpha;
  const visibleCityPills = showAllCitiesPills
    ? displayedCitiesList
    : displayedCitiesList.slice(0, 24);

  return (
    <>
      {/* HERO */}
      <section className="band-wine relative overflow-hidden">
        <Folha
          variant={2}
          className="pointer-events-none absolute -right-16 -top-12 hidden h-96 w-96 text-[color:var(--salmon)]/15 md:block"
        />
        <div className="container-page relative py-14 md:py-20">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--lime)] px-3.5 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[color:var(--olive-deep)]">
              <Estrela className="h-3.5 w-3.5" />
              Água da Sabesp · 2026
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-white/90">
              Fonte: Sisagua / Ministério da Saúde
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1 text-xs font-medium text-white/80">
              Marina Helou + Marina Bragante
            </span>
          </div>

          <h1 className="mt-6 max-w-4xl text-4xl tracking-tight md:text-6xl">
            Pontos de coleta com amostras positivas para <em>E. coli</em> em São
            Paulo
          </h1>

          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-white/85">
            Entre janeiro e setembro de 2026, o painel público do{" "}
            <strong>Sisagua (Ministério da Saúde)</strong> registrou{" "}
            <strong>137 amostras positivas</strong> para{" "}
            <em>Escherichia coli</em> na rede de distribuição da Sabesp, em{" "}
            <strong>68 municípios paulistas</strong>. Organizamos abaixo a lista
            completa com todas as cidades, datas de coleta, endereços dos pontos
            e providências informadas pela concessionária.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#consulta-enderecos"
              className="inline-flex items-center gap-2 rounded-xl bg-[color:var(--lime)] px-5 py-3 text-sm font-bold text-[color:var(--olive-deep)] shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <Search className="h-4 w-4" />
              Consultar cidades e endereços
            </a>
            <a
              href="/dados/pontos_por_cidade.csv"
              download="pontos_por_cidade_ecoli_sabesp_2026.csv"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Download className="h-4 w-4" />
              Baixar planilha completa (CSV)
            </a>
          </div>
        </div>
      </section>

      {/* NÚMEROS PRINCIPAIS + ORIGEM DE CADA DADO */}
      <section className="band-cream border-b border-border">
        <div className="container-page py-12 md:py-16">
          <p className="section-label">
            <Estrela className="h-3.5 w-3.5" />
            Resumo do levantamento (Jan–Set 2026)
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-soft flex flex-col justify-between p-6">
              <div>
                <span className="inline-block rounded-md bg-[color:var(--wine)]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--wine)]">
                  Dado oficial · Sisagua
                </span>
                <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--wine)]">
                  {stats.totalRecords}
                </p>
                <p className="mt-2 text-base font-semibold text-foreground">
                  Amostras positivas para <em>E. coli</em>
                </p>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Coletadas e analisadas pela própria Sabesp na rede de
                distribuição entre janeiro e setembro de 2026.
              </p>
            </div>

            <div className="card-soft flex flex-col justify-between p-6">
              <div>
                <span className="inline-block rounded-md bg-[color:var(--navy)]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--navy)]">
                  Dado oficial + Levantamento
                </span>
                <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--navy)]">
                  {stats.totalCities}
                </p>
                <p className="mt-2 text-base font-semibold text-foreground">
                  Municípios paulistas
                </p>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                Em {stats.totalUniquePoints} pontos de coleta distintos. A
                imprensa havia nomeado 17 cidades; levantamos todas as 68 na
                base pública.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setQuickFilter(quickFilter === "escolas" ? "todos" : "escolas");
                document
                  .getElementById("consulta-enderecos")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`card-soft flex flex-col justify-between p-6 text-left transition-all hover:-translate-y-0.5 ${
                quickFilter === "escolas"
                  ? "ring-2 ring-[color:var(--terracotta)]"
                  : ""
              }`}
            >
              <div>
                <span className="inline-block rounded-md bg-[color:var(--terracotta)]/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--terracotta)]">
                  14 na base + 3 por endereço
                </span>
                <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--terracotta)]">
                  {stats.schoolCount}
                </p>
                <p className="mt-2 text-base font-semibold text-foreground">
                  Registros em endereços de escolas e creches
                </p>
              </div>
              <p className="mt-3 text-xs font-medium text-[color:var(--terracotta)] underline">
                Em 15 cidades · Clique para filtrar os 17 registros →
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setQuickFilter(
                  quickFilter === "repetidos" ? "todos" : "repetidos",
                );
                document
                  .getElementById("consulta-enderecos")
                  ?.scrollIntoView({ behavior: "smooth" });
              }}
              className={`card-soft flex flex-col justify-between p-6 text-left transition-all hover:-translate-y-0.5 ${
                quickFilter === "repetidos"
                  ? "ring-2 ring-[color:var(--olive)]"
                  : ""
              }`}
            >
              <div>
                <span className="inline-block rounded-md bg-[color:var(--olive)]/12 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--olive)]">
                  Nosso levantamento
                </span>
                <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--olive)]">
                  {stats.totalRepeatedPoints}
                </p>
                <p className="mt-2 text-base font-semibold text-foreground">
                  Pontos com mais de 1 registro no ano
                </p>
              </div>
              <p className="mt-3 text-xs font-medium text-[color:var(--olive)] underline">
                11 amostras em 5 endereços (Embu-Guaçu, SJC, Apiaí e São
                Lourenço) →
              </p>
            </button>
          </div>

          {/* Nota de contexto importante */}
          <div className="mt-6 rounded-2xl border border-[color:var(--olive)]/25 bg-[color:var(--cream-deep)]/70 p-5 md:p-6">
            <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
              <div className="flex gap-3.5">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[color:var(--olive)]" />
                <div className="text-sm leading-relaxed text-foreground">
                  <p className="font-semibold text-[color:var(--olive-deep)]">
                    Como interpretar os registros do Sisagua
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    Cada linha representa uma amostra do controle mensal da
                    Sabesp que testou <strong>Presente</strong> para{" "}
                    <em>Escherichia coli</em> (e coliformes totais) no ponto e
                    na data indicados. O registro mostra onde a amostra foi
                    coletada —{" "}
                    <strong>
                      não significa que a água esteja fora do padrão hoje
                    </strong>
                    , nem indica ocorrência de doença.
                  </p>
                </div>
              </div>

              <div className="flex gap-3.5 border-t border-border pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[color:var(--wine)]" />
                <div className="text-sm leading-relaxed text-foreground">
                  <p className="font-semibold text-[color:var(--wine)]">
                    O que diz a Sabesp e o que falta na base pública
                  </p>
                  <p className="mt-1 text-muted-foreground">
                    A Sabesp informa que realizou novas coletas (contraprovas)
                    com resultado negativo e que a água está própria para
                    consumo. Porém, a base pública do Sisagua{" "}
                    <strong>não traz a data nem o laudo das recoletas</strong> —
                    e em <strong>{stats.noRecoletaCount} dos 137 registros</strong>{" "}
                    o campo de providência não menciona nova coleta.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MAPA INTERATIVO + GRÁFICO MENSAL + PANORAMA DAS 68 CIDADES */}
      <section id="mapa-ecoli" className="band-sand border-b border-border scroll-mt-20">
        <div className="container-page py-12 md:py-16">
          {/* Mapa Interativo do Estado de São Paulo */}
          <div className="mb-8">
            <EcoliMap
              records={
                selectedCity === "todas"
                  ? filteredRecords
                  : ECOLI_RECORDS.filter((r) => {
                      if (selectedMonth !== "todos" && r.mes !== selectedMonth)
                        return false;
                      if (
                        quickFilter === "escolas" &&
                        !r.endereco_de_escola_ou_creche
                      )
                        return false;
                      if (
                        quickFilter === "repetidos" &&
                        r.registros_no_mesmo_ponto <= 1
                      )
                        return false;
                      if (
                        quickFilter === "sem_recoleta" &&
                        mentionsRecoleta(r.providencia_registrada)
                      )
                        return false;
                      return true;
                    })
              }
              selectedCity={selectedCity}
              onSelectCity={setSelectedCity}
            />
          </div>

          <div className="grid gap-8 lg:grid-cols-[1fr_1.35fr]">
            {/* Evolução mensal */}
            <div className="card-soft p-6 md:p-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--brick)]">
                    Distribuição no tempo
                  </span>
                  <h2 className="mt-1 text-2xl">Registros por mês em 2026</h2>
                </div>
                {selectedMonth !== "todos" && (
                  <button
                    type="button"
                    onClick={() => setSelectedMonth("todos")}
                    className="inline-flex items-center gap-1 rounded-full bg-[color:var(--cream-deep)] px-3 py-1 text-xs font-semibold text-foreground hover:bg-border"
                  >
                    Limpar mês <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Clique em uma barra para filtrar os pontos coletados naquele
                mês.
              </p>

              <div className="mt-6 space-y-2.5">
                {stats.monthSeries.map((m) => {
                  const pct = Math.round(
                    (m.total / stats.maxMonthTotal) * 100,
                  );
                  const isSelected = selectedMonth === m.mes;
                  return (
                    <button
                      key={m.mes}
                      type="button"
                      onClick={() =>
                        setSelectedMonth(isSelected ? "todos" : m.mes)
                      }
                      aria-pressed={isSelected}
                      className={`group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors ${
                        isSelected
                          ? "bg-[color:var(--wine)]/10 ring-1 ring-[color:var(--wine)]"
                          : "hover:bg-[color:var(--cream)]"
                      }`}
                    >
                      <span className="w-20 shrink-0 text-xs font-semibold text-foreground">
                        {m.nome}
                      </span>
                      <div className="relative h-6 flex-1 overflow-hidden rounded-md bg-[color:var(--cream-deep)]">
                        <div
                          className={`h-full rounded-md transition-all ${
                            isSelected
                              ? "bg-[color:var(--wine)]"
                              : "bg-[color:var(--terracotta)] group-hover:bg-[color:var(--wine)]"
                          }`}
                          style={{ width: `${Math.max(pct, 6)}%` }}
                        />
                      </div>
                      <span className="w-10 shrink-0 text-right font-serif text-lg font-bold text-foreground">
                        {m.total}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panorama das 68 cidades */}
            <div className="card-soft flex flex-col justify-between p-6 md:p-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--brick)]">
                      Mapa de municípios · 68 cidades
                    </span>
                    <h2 className="mt-1 text-2xl">
                      Selecione uma cidade para ver os endereços
                    </h2>
                  </div>

                  <div className="inline-flex rounded-lg border border-border bg-[color:var(--cream)] p-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setCityOrderMode("volume")}
                      className={`rounded-md px-2.5 py-1 transition-colors ${
                        cityOrderMode === "volume"
                          ? "bg-[color:var(--olive)] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Mais registros
                    </button>
                    <button
                      type="button"
                      onClick={() => setCityOrderMode("alfabetica")}
                      className={`rounded-md px-2.5 py-1 transition-colors ${
                        cityOrderMode === "alfabetica"
                          ? "bg-[color:var(--olive)] text-white"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      A–Z
                    </button>
                  </div>
                </div>

                <p className="mt-1.5 text-xs text-muted-foreground">
                  Cidades marcadas com{" "}
                  <span className="inline-flex items-center gap-1 font-semibold text-[color:var(--terracotta)]">
                    <GraduationCap className="h-3.5 w-3.5" /> escola/creche
                  </span>{" "}
                  possuem ao menos um ponto de coleta em endereço escolar.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCity("todas")}
                    aria-pressed={selectedCity === "todas"}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      selectedCity === "todas"
                        ? "bg-[color:var(--olive)] text-white"
                        : "border border-border bg-[color:var(--cream)] text-foreground hover:bg-[color:var(--cream-deep)]"
                    }`}
                  >
                    Todas as 68 cidades ({stats.totalRecords})
                  </button>

                  {visibleCityPills.map((c) => {
                    const active = selectedCity === c.cidade;
                    return (
                      <button
                        key={c.cidade}
                        type="button"
                        onClick={() =>
                          setSelectedCity(active ? "todas" : c.cidade)
                        }
                        aria-pressed={active}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                          active
                            ? "bg-[color:var(--wine)] font-semibold text-white shadow-xs"
                            : "border border-border bg-white text-foreground hover:border-[color:var(--olive)] hover:bg-[color:var(--cream)]"
                        }`}
                      >
                        <span>{c.cidade}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.2 text-[11px] font-bold ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-[color:var(--cream-deep)] text-[color:var(--olive-deep)]"
                          }`}
                        >
                          {c.count}
                        </span>
                        {c.schools > 0 && (
                          <GraduationCap
                            className={`h-3.5 w-3.5 ${
                              active
                                ? "text-[color:var(--lime)]"
                                : "text-[color:var(--terracotta)]"
                            }`}
                            aria-label={`${c.schools} registro(s) em endereço de escola ou creche`}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowAllCitiesPills((v) => !v)}
                  className="text-xs font-bold text-[color:var(--olive)] underline hover:text-[color:var(--olive-deep)]"
                >
                  {showAllCitiesPills
                    ? "Mostrar menos cidades"
                    : `Ver todas as 68 cidades na lista rápida (+${
                        displayedCitiesList.length - visibleCityPills.length
                      })`}
                </button>
                <span className="text-xs text-muted-foreground">
                  51 das 68 cidades não haviam sido nomeadas na imprensa
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORADOR PRINCIPAL DE ENDEREÇOS E DATAS */}
      <section id="consulta-enderecos" className="band-cream scroll-mt-20">
        <div className="container-page py-12 md:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="section-label">
                <Estrela className="h-3.5 w-3.5" />
                Consulta pública · Ponto por ponto
              </p>
              <h2 className="mt-3 text-3xl tracking-tight md:text-4xl">
                Endereços e datas de coleta com <em>E. coli</em>
              </h2>
            </div>

            {/* Alternador de visualização */}
            <div
              className="inline-flex rounded-xl border border-border bg-white p-1 shadow-2xs"
              role="group"
              aria-label="Modo de visualização"
            >
              <button
                type="button"
                onClick={() => setViewMode("cidades")}
                aria-pressed={viewMode === "cidades"}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                  viewMode === "cidades"
                    ? "bg-[color:var(--olive)] text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
                Agrupado por cidade
              </button>
              <button
                type="button"
                onClick={() => setViewMode("tabela")}
                aria-pressed={viewMode === "tabela"}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                  viewMode === "tabela"
                    ? "bg-[color:var(--olive)] text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <TableIcon className="h-4 w-4" />
                Tabela completa ({filteredRecords.length})
              </button>
            </div>
          </div>

          {/* Barra de busca e filtros */}
          <div className="card-soft mt-6 p-5 md:p-6">
            <div className="grid gap-3.5 md:grid-cols-[1.5fr_1fr_0.8fr]">
              {/* Campo de busca textual */}
              <div>
                <label
                  htmlFor="ecoli-search"
                  className="block text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  Buscar endereço, rua, bairro, escola ou cidade
                </label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="ecoli-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ex.: São José dos Campos, Rua Nazaré Paulista, Escola, UBS, Guarapiranga..."
                    className="w-full rounded-xl border border-input bg-[color:var(--cream)]/60 py-2.5 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-[color:var(--olive)] focus:bg-white focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Limpar busca"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-border hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Seletor de Cidade */}
              <div>
                <label
                  htmlFor="ecoli-city-select"
                  className="block text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  Município ({stats.totalCities})
                </label>
                <select
                  id="ecoli-city-select"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-input bg-[color:var(--cream)]/60 px-3.5 py-2.5 text-sm font-medium text-foreground focus:border-[color:var(--olive)] focus:bg-white focus:outline-none"
                >
                  <option value="todas">
                    Todas as 68 cidades (137 registros)
                  </option>
                  {stats.citiesAlpha.map((c) => (
                    <option key={c.cidade} value={c.cidade}>
                      {c.cidade} ({c.count}{" "}
                      {c.count === 1 ? "registro" : "registros"})
                      {c.schools > 0 ? " · ★ Escola/Creche" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* Seletor de Mês */}
              <div>
                <label
                  htmlFor="ecoli-month-select"
                  className="block text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  Mês da coleta (2026)
                </label>
                <select
                  id="ecoli-month-select"
                  value={selectedMonth}
                  onChange={(e) =>
                    setSelectedMonth(
                      e.target.value === "todos"
                        ? "todos"
                        : Number(e.target.value),
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-input bg-[color:var(--cream)]/60 px-3.5 py-2.5 text-sm font-medium text-foreground focus:border-[color:var(--olive)] focus:bg-white focus:outline-none"
                >
                  <option value="todos">Janeiro a Setembro (Todos)</option>
                  {stats.monthSeries.map((m) => (
                    <option key={m.mes} value={m.mes}>
                      {m.nome} de 2026 ({m.total}{" "}
                      {m.total === 1 ? "registro" : "registros"})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Filtros rápidos por recorte */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">
                  <Filter className="h-3.5 w-3.5" /> Recortes:
                </span>

                <button
                  type="button"
                  onClick={() => setQuickFilter("todos")}
                  aria-pressed={quickFilter === "todos"}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    quickFilter === "todos"
                      ? "bg-[color:var(--olive)] text-white"
                      : "border border-border bg-[color:var(--cream)] text-foreground hover:bg-[color:var(--cream-deep)]"
                  }`}
                >
                  Todos ({stats.totalRecords})
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setQuickFilter(
                      quickFilter === "escolas" ? "todos" : "escolas",
                    )
                  }
                  aria-pressed={quickFilter === "escolas"}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    quickFilter === "escolas"
                      ? "bg-[color:var(--terracotta)] text-white"
                      : "border border-border bg-[color:var(--cream)] text-foreground hover:bg-[color:var(--cream-deep)]"
                  }`}
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  Endereços de escolas e creches ({stats.schoolCount})
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setQuickFilter(
                      quickFilter === "repetidos" ? "todos" : "repetidos",
                    )
                  }
                  aria-pressed={quickFilter === "repetidos"}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    quickFilter === "repetidos"
                      ? "bg-[color:var(--wine)] text-white"
                      : "border border-border bg-[color:var(--cream)] text-foreground hover:bg-[color:var(--cream-deep)]"
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" />
                  Pontos com repetição (11 registros em 5 pontos)
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setQuickFilter(
                      quickFilter === "sem_recoleta" ? "todos" : "sem_recoleta",
                    )
                  }
                  aria-pressed={quickFilter === "sem_recoleta"}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    quickFilter === "sem_recoleta"
                      ? "bg-[color:var(--navy)] text-white"
                      : "border border-border bg-[color:var(--cream)] text-foreground hover:bg-[color:var(--cream-deep)]"
                  }`}
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  Sem menção a recoleta na providência ({stats.noRecoletaCount})
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[color:var(--wine)]/10 px-3 py-1.5 text-xs font-bold text-[color:var(--wine)] hover:bg-[color:var(--wine)]/20"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar todos os filtros
                </button>
              )}
            </div>
          </div>

          {/* Barra de status dos resultados */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-muted-foreground">
              Exibindo{" "}
              <strong className="text-foreground">
                {filteredRecords.length}
              </strong>{" "}
              {filteredRecords.length === 1
                ? "registro encontrado"
                : "registros encontrados"}{" "}
              em{" "}
              <strong className="text-foreground">
                {groupedByCity.length}
              </strong>{" "}
              {groupedByCity.length === 1 ? "município" : "municípios"}.
            </p>
            <a
              href="/dados/pontos_por_cidade.csv"
              download="pontos_por_cidade_ecoli_sabesp_2026.csv"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[color:var(--olive)] hover:underline"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Baixar base filtrada original (.CSV)
            </a>
          </div>

          {/* Estado vazio */}
          {filteredRecords.length === 0 && (
            <div className="card-soft mt-6 p-12 text-center">
              <p className="font-serif text-2xl text-foreground">
                Nenhum ponto de coleta encontrado com esses filtros
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Tente buscar por outro termo ou limpar os filtros ativos para
                ver todas as 68 cidades.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="btn-solid mt-5"
              >
                Ver todos os 137 registros
              </button>
            </div>
          )}

          {/* VISÃO 1: AGRUPADO POR CIDADE */}
          {filteredRecords.length > 0 && viewMode === "cidades" && (
            <div className="mt-6 space-y-6">
              {groupedByCity.map((group) => (
                <article
                  key={group.cidade}
                  className="card-soft overflow-hidden"
                >
                  {/* Cabeçalho da Cidade */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[color:var(--cream-deep)]/65 px-6 py-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-2xl font-medium text-foreground md:text-3xl">
                        {group.cidade}
                      </h3>
                      <span className="rounded-full bg-[color:var(--olive)] px-3 py-0.5 text-xs font-bold text-white">
                        {group.records.length}{" "}
                        {group.records.length === 1
                          ? "amostra positiva"
                          : "amostras positivas"}
                      </span>
                      {group.schoolsCount > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--terracotta)]/15 px-3 py-0.5 text-xs font-bold text-[color:var(--terracotta)]">
                          <GraduationCap className="h-3.5 w-3.5" />
                          {group.schoolsCount} em endereço de escola/creche
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">
                      {group.records.length === 1
                        ? `Coleta em ${group.records[0].data_coleta}`
                        : `De ${group.records[0].data_coleta} a ${
                            group.records[group.records.length - 1].data_coleta
                          }`}
                    </span>
                  </div>

                  {/* Lista de pontos da cidade */}
                  <div className="divide-y divide-border">
                    {group.records.map((r) => {
                      const { code, address } = splitPointCode(
                        r.ponto_de_coleta,
                      );
                      const hasRecoleta = mentionsRecoleta(
                        r.providencia_registrada,
                      );

                      return (
                        <div
                          key={r.id}
                          className="grid gap-4 p-5 transition-colors hover:bg-[color:var(--cream)]/40 md:grid-cols-[150px_1.6fr_1fr_1.1fr] md:items-start md:px-6"
                        >
                          {/* Data da coleta */}
                          <div>
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[color:var(--wine)]/10 px-2.5 py-1 text-xs font-bold text-[color:var(--wine)]">
                              <Calendar className="h-3.5 w-3.5" />
                              <time dateTime={r.iso}>{r.data_coleta}</time>
                            </span>
                            <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">
                              {MESES_NOMES[r.mes]} de 2026
                            </p>
                          </div>

                          {/* Endereço / Ponto de coleta */}
                          <div>
                            <div className="flex items-start gap-2">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--olive)]" />
                              <div>
                                <p className="text-sm font-semibold leading-snug text-foreground">
                                  {address}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                  {code && (
                                    <span>
                                      Código Sabesp:{" "}
                                      <code className="rounded bg-[color:var(--cream-deep)] px-1.5 py-0.5 font-mono text-[11px] text-foreground">
                                        {code}
                                      </code>
                                    </span>
                                  )}
                                  <a
                                    href={getStreetMapUrl(
                                      r.ponto_de_coleta,
                                      r.cidade,
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-bold text-[color:var(--navy)] hover:underline"
                                  >
                                    Ver rua no mapa
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              </div>
                            </div>

                            {/* Badges de escola ou ponto repetido */}
                            {(r.endereco_de_escola_ou_creche ||
                              r.registros_no_mesmo_ponto > 1) && (
                              <div className="mt-2.5 flex flex-wrap gap-2 pl-6">
                                {r.endereco_de_escola_ou_creche && (
                                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--terracotta)]/30 bg-[color:var(--terracotta)]/12 px-2.5 py-1 text-xs font-bold text-[color:var(--terracotta)]">
                                    <GraduationCap className="h-3.5 w-3.5" />
                                    Endereço de escola ou creche (
                                    {r.endereco_de_escola_ou_creche})
                                  </span>
                                )}
                                {r.registros_no_mesmo_ponto > 1 && (
                                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--wine)]/25 bg-[color:var(--wine)]/10 px-2.5 py-1 text-xs font-bold text-[color:var(--wine)]">
                                    <Repeat className="h-3.5 w-3.5" />
                                    Ponto com {r.registros_no_mesmo_ponto}{" "}
                                    registros em 2026
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Sistema de abastecimento e zona */}
                          <div className="text-xs">
                            <p className="font-bold uppercase tracking-[0.08em] text-muted-foreground">
                              Sistema de abastecimento
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 font-medium text-foreground">
                              <Droplets className="h-3.5 w-3.5 shrink-0 text-[color:var(--navy)]" />
                              {r.sistema_de_abastecimento}
                            </p>
                            <span className="mt-1.5 inline-block rounded bg-[color:var(--cream-deep)] px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              Zona {r.zona}
                            </span>
                          </div>

                          {/* Providência registrada */}
                          <div className="text-xs">
                            <p className="font-bold uppercase tracking-[0.08em] text-muted-foreground">
                              Providência informada na base
                            </p>
                            <p className="mt-1 leading-relaxed text-foreground">
                              {r.providencia_registrada}
                            </p>
                            {!hasRecoleta && (
                              <span className="mt-1.5 inline-flex items-center gap-1 rounded bg-[color:var(--navy)]/10 px-2 py-0.5 text-[11px] font-semibold text-[color:var(--navy)]">
                                <AlertCircle className="h-3 w-3" />
                                Sem menção a nova coleta no campo
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* VISÃO 2: TABELA COMPLETA RESPONSIVA E ORDENÁVEL */}
          {filteredRecords.length > 0 && viewMode === "tabela" && (
            <div className="card-soft mt-6 overflow-hidden">
              <div role="status" className="sr-only">
                {sortAnnouncement}
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-labelledby="ecoli-table-caption"
                className="ecoli-table-wrapper"
              >
                <table className="ecoli-table text-left text-sm">
                  <caption
                    id="ecoli-table-caption"
                    className="border-b border-border bg-[color:var(--cream-deep)]/50 px-6 py-3 text-left text-xs font-semibold text-muted-foreground"
                  >
                    Registros de amostras positivas para E. coli na rede da
                    Sabesp (janeiro a setembro de 2026) — Clique nos cabeçalhos
                    para ordenar
                  </caption>
                  <thead className="bg-[color:var(--olive-deep)] text-xs uppercase tracking-[0.08em] text-white">
                    <tr>
                      <th
                        scope="col"
                        aria-sort={
                          sortField === "cidade" ? sortDirection : undefined
                        }
                        className="border-b border-white/15"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort("cidade", "Município")}
                          className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left font-bold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[color:var(--lime)]"
                        >
                          <span>Município</span>
                          <ArrowUpDown
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 opacity-75"
                          />
                        </button>
                      </th>

                      <th
                        scope="col"
                        aria-sort={
                          sortField === "iso" ? sortDirection : undefined
                        }
                        className="border-b border-white/15"
                      >
                        <button
                          type="button"
                          onClick={() => handleSort("iso", "Data da coleta")}
                          className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left font-bold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[color:var(--lime)]"
                        >
                          <span>Data</span>
                          <ArrowUpDown
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 opacity-75"
                          />
                        </button>
                      </th>

                      <th
                        scope="col"
                        aria-sort={
                          sortField === "ponto_de_coleta"
                            ? sortDirection
                            : undefined
                        }
                        className="border-b border-white/15"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleSort("ponto_de_coleta", "Ponto de coleta")
                          }
                          className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left font-bold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[color:var(--lime)]"
                        >
                          <span>Ponto de coleta (Endereço na base)</span>
                          <ArrowUpDown
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 opacity-75"
                          />
                        </button>
                      </th>

                      <th
                        scope="col"
                        aria-sort={
                          sortField === "sistema_de_abastecimento"
                            ? sortDirection
                            : undefined
                        }
                        className="border-b border-white/15"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleSort(
                              "sistema_de_abastecimento",
                              "Sistema de abastecimento",
                            )
                          }
                          className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left font-bold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[color:var(--lime)]"
                        >
                          <span>Sistema / Zona</span>
                          <ArrowUpDown
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 opacity-75"
                          />
                        </button>
                      </th>

                      <th
                        scope="col"
                        className="border-b border-white/15 px-4 py-3 font-bold"
                      >
                        Providência registrada
                      </th>

                      <th
                        scope="col"
                        className="border-b border-white/15 px-4 py-3 font-bold"
                      >
                        Destaques
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border bg-white">
                    {sortedTableRecords.map((r) => (
                      <tr
                        key={r.id}
                        className="transition-colors hover:bg-[color:var(--cream)]/50"
                      >
                        <th
                          scope="row"
                          className="bg-white px-4 py-3.5 font-semibold text-foreground"
                        >
                          {r.cidade}
                        </th>
                        <td
                          data-value={r.iso}
                          className="whitespace-nowrap px-4 py-3.5 font-medium text-[color:var(--wine)]"
                        >
                          <time dateTime={r.iso}>{r.data_coleta}</time>
                        </td>
                        <td className="px-4 py-3.5 text-foreground">
                          {r.ponto_de_coleta}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {r.sistema_de_abastecimento}
                          </span>{" "}
                          · {r.zona}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-foreground">
                          {r.providencia_registrada}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <div className="flex flex-wrap gap-1.5">
                            {r.endereco_de_escola_ou_creche ? (
                              <span className="inline-flex items-center gap-1 rounded bg-[color:var(--terracotta)]/15 px-2 py-0.5 font-bold text-[color:var(--terracotta)]">
                                <GraduationCap className="h-3 w-3" />
                                Escola/creche ({r.endereco_de_escola_ou_creche})
                              </span>
                            ) : null}
                            {r.registros_no_mesmo_ponto > 1 ? (
                              <span className="inline-flex items-center gap-1 rounded bg-[color:var(--wine)]/12 px-2 py-0.5 font-bold text-[color:var(--wine)]">
                                <Repeat className="h-3 w-3" />
                                {r.registros_no_mesmo_ponto}x no mesmo ponto
                              </span>
                            ) : null}
                            {!r.endereco_de_escola_ou_creche &&
                            r.registros_no_mesmo_ponto <= 1 ? (
                              <span className="text-muted-foreground">—</span>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* O QUE ESTAMOS FAZENDO (AÇÕES INSTITUCIONAIS) */}
      <section className="band-olive relative overflow-hidden">
        <Folha
          variant={1}
          className="pointer-events-none absolute -bottom-20 -left-16 hidden h-80 w-80 text-[color:var(--lime)]/15 md:block"
        />
        <div className="container-page relative py-14 md:py-20">
          <p className="section-label">
            <Estrela className="h-3.5 w-3.5" />
            Providências institucionais · Marina Helou + Marina Bragante
          </p>
          <h2 className="mt-4 max-w-3xl text-3xl tracking-tight md:text-5xl">
            As famílias têm o direito de saber como a água é{" "}
            <em>fiscalizada</em>
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80">
            A Sabesp afirma que todas as novas coletas deram negativo e que a
            água está própria para consumo, mas esses laudos de contraprova não
            estão disponíveis na base pública do Sisagua. Por isso, estamos
            cobrando transparência pelos caminhos institucionais:
          </p>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
              <span className="inline-block rounded-full bg-[color:var(--lime)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[color:var(--olive-deep)]">
                1 · Alesp
              </span>
              <h3 className="mt-4 text-2xl">
                Convocação na Comissão de Infraestrutura
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-white/80">
                Pedido para que a Comissão de Infraestrutura da Alesp convoque o
                presidente da Sabesp e o diretor-presidente da Arsesp para dar
                explicações públicas sobre os 137 registros.
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
              <span className="inline-block rounded-full bg-[color:var(--lime)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[color:var(--olive-deep)]">
                2 · Laudos e Vigilância
              </span>
              <h3 className="mt-4 text-2xl">
                Cobrança das contraprovas de cada ponto
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-white/80">
                Ofícios cobrando os laudos das novas coletas da Sabesp e da
                Arsesp, além de requerimento à Secretaria Estadual da Saúde com
                os resultados de todas as análises da vigilância sanitária.
              </p>
            </div>

            <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
              <span className="inline-block rounded-full bg-[color:var(--lime)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[color:var(--olive-deep)]">
                3 · Ministério Público
              </span>
              <h3 className="mt-4 text-2xl">
                Apuração dos registros em escolas e creches
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-white/80">
                Acionamento do Ministério Público com o levantamento dos
                registros em endereços de escolas e creches, para apurar se as
                unidades foram notificadas e que providências foram tomadas em
                cada cidade.
              </p>
            </div>
          </div>

          {/* Metodologia e fonte */}
          <div className="mt-10 rounded-2xl border border-white/15 bg-[color:var(--olive-deep)]/60 p-6 text-xs leading-relaxed text-white/75">
            <p className="font-bold uppercase tracking-[0.12em] text-[color:var(--lime)]">
              Fonte e nota metodológica
            </p>
            <p className="mt-2">
              <strong>Fonte primária:</strong> Ministério da Saúde — Sistema de
              Informação de Vigilância da Qualidade da Água para Consumo Humano
              (Sisagua), conjunto de dados abertos{" "}
              <em>&ldquo;Controle mensal — Amostras fora do padrão&rdquo;</em>,
              atualizado em 17/11/2026. Recorte aplicado:{" "}
              <code>SG_UF = SP</code>, <code>NU_ANO = 2026</code>,{" "}
              <code>NU_MES = 1 a 9</code>,{" "}
              <code>PARAMETRO = Escherichia coli</code>,{" "}
              <code>SG_INSTITUICAO = SABESP</code> (CNPJ 43.776.517/0001-80). Os
              textos de endereço e de providência são exibidos exatamente como
              preenchidos pela concessionária na base oficial. A indicação de
              endereço de escola ou creche distingue os 14 registros em que a
              própria Sabesp anotou referência escolar no campo de ponto de
              coleta (&ldquo;sim, pela base&rdquo;) dos 3 registros em que o
              cruzamento de rua e número localizou unidade escolar no mesmo
              endereço (&ldquo;sim, pela pesquisa de endereços&rdquo;).
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
