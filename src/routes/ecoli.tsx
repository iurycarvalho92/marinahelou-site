import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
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
  Sparkles,
  Table as TableIcon,
  X,
} from "lucide-react";
import {
  buildGoogleMapsSearchUrl,
  EcoliMap,
  type MapDisplayRecord,
} from "@/components/EcoliMap";
import { Estrela, Folha } from "@/components/Ornaments";
import {
  ECOLI_RECORDS,
  MESES_CURTOS,
  MESES_NOMES,
} from "@/lib/ecoli-data";
import { VIGILANCIA_RECORDS } from "@/lib/ecoli-vigilancia-data";

export const Route = createFileRoute("/ecoli")({
  head: () => ({
    meta: [
      {
        title:
          "Monitoramento de E. coli na água da Sabesp (2026) — Marina Helou",
      },
      {
        name: "description",
        content:
          "Consulte no mapa e na busca aberta os municípios, endereços e datas com amostras positivas para Escherichia coli na rede da Sabesp em 2026 (Controle Mensal e Vigilância Sanitária / Sisagua).",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      {
        property: "og:title",
        content:
          "Monitoramento de E. coli na água da Sabesp (2026) — Consulta por cidade e endereço",
      },
      {
        property: "og:description",
        content:
          "Mapa interativo e base pública com os registros do Controle da Sabesp (137) e a descoberta na Vigilância Sanitária (197) no Sisagua / Ministério da Saúde.",
      },
    ],
  }),
  component: EcoliPage,
});

type DatasetTab = "sabesp" | "vigilancia" | "todas";
type QuickFilter =
  | "todos"
  | "escolas"
  | "repetidos"
  | "sem_recoleta"
  | "novas_cidades"
  | "locais_identificados"
  | "pos_setembro";
type ViewMode = "cidades" | "tabela";
type SortField =
  | "cidade"
  | "iso"
  | "ponto_de_coleta"
  | "sistema_de_abastecimento";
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

function isVigilanciaPublicOrSchoolOrHealth(r: MapDisplayRecord): boolean {
  if (r.endereco_aproximado === false) return true;
  const p = r.ponto_de_coleta.toUpperCase();
  return (
    p.includes("EE ALEXANDRINA BASSITH") ||
    p.includes("SECRETARIA DE MOBILIDADE URBANA")
  );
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

// Normaliza os 137 registros do Controle da Sabesp
const SABESP_DISPLAY_RECORDS: MapDisplayRecord[] = ECOLI_RECORDS.map((r) => ({
  ...r,
  fonte: "Controle mensal (Sabesp)",
  tipo_do_local: r.endereco_de_escola_ou_creche
    ? "Escola ou creche"
    : "Rede de distribuição",
  ponto_da_coleta: "Rede / Reservatório",
  periodo: "janeiro a setembro",
  entre_as_68_cidades: true,
  endereco_aproximado: false,
}));

// Normaliza os 197 registros da Vigilância Sanitária (incluindo EE Alexandrina Bassith e Secretaria em Embu das Artes)
const VIGILANCIA_DISPLAY_RECORDS: MapDisplayRecord[] = VIGILANCIA_RECORDS.map(
  (r) => {
    const upper = r.ponto_de_coleta.toUpperCase();
    const isExtraSchool = upper.includes("EE ALEXANDRINA BASSITH");
    const isExtraPublic = upper.includes("SECRETARIA DE MOBILIDADE URBANA");
    return {
      ...r,
      id: 1000 + r.id,
      endereco_de_escola_ou_creche:
        r.endereco_de_escola_ou_creche ||
        (isExtraSchool ? "sim, pela vigilância" : ""),
      tipo_do_local: isExtraSchool
        ? "Estabelecimento de ensino"
        : isExtraPublic
          ? "Órgão público"
          : r.tipo_do_local,
    };
  },
);

const COMBINED_DISPLAY_RECORDS: MapDisplayRecord[] = [
  ...SABESP_DISPLAY_RECORDS,
  ...VIGILANCIA_DISPLAY_RECORDS,
];

function EcoliPage() {
  const [activeTab, setActiveTab] = useState<DatasetTab>("sabesp");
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

  function switchTab(nextTab: DatasetTab) {
    setActiveTab(nextTab);
    setSelectedCity("todas");
    setSelectedMonth("todos");
    setQuickFilter("todos");
    setSearchQuery("");
  }

  const activeDataset = useMemo<MapDisplayRecord[]>(() => {
    if (activeTab === "vigilancia") return VIGILANCIA_DISPLAY_RECORDS;
    if (activeTab === "todas") return COMBINED_DISPLAY_RECORDS;
    return SABESP_DISPLAY_RECORDS;
  }, [activeTab]);

  // Estatísticas da aba ativa
  const stats = useMemo(() => {
    const byCity = new Map<
      string,
      {
        cidade: string;
        count: number;
        schools: number;
        repeated: number;
        isNewCity: boolean;
        records: MapDisplayRecord[];
      }
    >();
    const maxMonth = activeTab === "sabesp" ? 9 : 11;
    const byMonth = new Map<number, number>();
    for (let m = 1; m <= maxMonth; m++) byMonth.set(m, 0);

    let schoolCount = 0;
    let noRecoletaCount = 0;
    let newCitiesRecordsCount = 0;
    let identifiedPublicCount = 0;
    let postSeptemberCount = 0;
    const uniquePoints = new Set<string>();
    const repeatedPoints = new Set<string>();
    const newCitiesSet = new Set<string>();

    for (const r of activeDataset) {
      const pointKey = `${r.cidade}::${r.ponto_de_coleta}`;
      uniquePoints.add(pointKey);
      if (r.registros_no_mesmo_ponto > 1) {
        repeatedPoints.add(pointKey);
      }
      if (r.endereco_de_escola_ou_creche) {
        schoolCount++;
      }
      if (!mentionsRecoleta(r.providencia_registrada)) {
        noRecoletaCount++;
      }
      if (r.entre_as_68_cidades === false) {
        newCitiesRecordsCount++;
        newCitiesSet.add(r.cidade);
      }
      if (isVigilanciaPublicOrSchoolOrHealth(r)) {
        identifiedPublicCount++;
      }
      if (r.mes > 9) {
        postSeptemberCount++;
      }

      byMonth.set(r.mes, (byMonth.get(r.mes) ?? 0) + 1);

      const cityEntry = byCity.get(r.cidade) ?? {
        cidade: r.cidade,
        count: 0,
        schools: 0,
        repeated: 0,
        isNewCity: r.entre_as_68_cidades === false,
        records: [],
      };
      cityEntry.count++;
      if (r.endereco_de_escola_ou_creche) cityEntry.schools++;
      if (r.registros_no_mesmo_ponto > 1) cityEntry.repeated++;
      if (r.entre_as_68_cidades === false) cityEntry.isNewCity = true;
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
      totalRecords: activeDataset.length,
      totalCities: byCity.size,
      totalUniquePoints: uniquePoints.size,
      totalRepeatedPoints: repeatedPoints.size,
      schoolCount,
      noRecoletaCount,
      newCitiesCount: newCitiesSet.size,
      newCitiesRecordsCount,
      identifiedPublicCount,
      postSeptemberCount,
      citiesAlpha,
      citiesByVolume,
      monthSeries,
      maxMonthTotal: Math.max(...monthSeries.map((m) => m.total), 1),
    };
  }, [activeDataset, activeTab]);

  // Filtro combinando busca, cidade, mês e filtro rápido
  const filteredRecords = useMemo(() => {
    const q = normalizeText(searchQuery.trim());

    return activeDataset.filter((r) => {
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
      if (quickFilter === "novas_cidades" && r.entre_as_68_cidades !== false)
        return false;
      if (
        quickFilter === "locais_identificados" &&
        !isVigilanciaPublicOrSchoolOrHealth(r)
      )
        return false;
      if (quickFilter === "pos_setembro" && r.mes <= 9) return false;

      if (q) {
        const haystack = normalizeText(
          `${r.cidade} ${r.data_coleta} ${r.ponto_de_coleta} ${r.sistema_de_abastecimento} ${r.zona} ${r.providencia_registrada} ${r.endereco_de_escola_ou_creche} ${r.tipo_do_local ?? ""} ${r.ponto_da_coleta ?? ""} ${r.fonte ?? ""}`,
        );
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [activeDataset, searchQuery, selectedCity, selectedMonth, quickFilter]);

  // Registros para o mapa (mantém todos os municípios visíveis mesmo quando 1 cidade está selecionada)
  const mapRecords = useMemo(() => {
    if (selectedCity === "todas") return filteredRecords;
    const q = normalizeText(searchQuery.trim());
    return activeDataset.filter((r) => {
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
      if (quickFilter === "novas_cidades" && r.entre_as_68_cidades !== false)
        return false;
      if (
        quickFilter === "locais_identificados" &&
        !isVigilanciaPublicOrSchoolOrHealth(r)
      )
        return false;
      if (quickFilter === "pos_setembro" && r.mes <= 9) return false;
      if (q) {
        const haystack = normalizeText(
          `${r.cidade} ${r.data_coleta} ${r.ponto_de_coleta} ${r.sistema_de_abastecimento} ${r.zona} ${r.providencia_registrada} ${r.endereco_de_escola_ou_creche} ${r.tipo_do_local ?? ""} ${r.ponto_da_coleta ?? ""} ${r.fonte ?? ""}`,
        );
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeDataset,
    filteredRecords,
    selectedCity,
    selectedMonth,
    quickFilter,
    searchQuery,
  ]);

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

  const groupedByCity = useMemo(() => {
    const map = new Map<string, MapDisplayRecord[]>();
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
      isNewCity: records.some((x) => x.entre_as_68_cidades === false),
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
    : displayedCitiesList.slice(0, 54);

  return (
    <>
      {/* HERO GENÉRICO E INSTITUCIONAL */}
      <section className="band-wine relative overflow-hidden">
        <Folha
          variant={2}
          className="pointer-events-none absolute -right-16 -top-12 hidden h-96 w-96 text-[color:var(--salmon)]/15 md:block"
        />
        <div className="container-page relative py-11 md:py-16">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--lime)] px-3.5 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[color:var(--olive-deep)]">
              <Estrela className="h-3.5 w-3.5" />
              Transparência da Água · 2026
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-white/90">
              Dados públicos: Sisagua / Ministério da Saúde
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1 text-xs font-medium text-white/80">
              Marina Helou + Marina Bragante
            </span>
          </div>

          <h1 className="mt-5 max-w-4xl text-4xl tracking-tight md:text-6xl">
            Monitoramento de <em>E. coli</em> na água distribuída pela Sabesp em
            São Paulo
          </h1>

          <p className="mt-4 max-w-3xl text-base leading-relaxed text-white/85 md:text-lg">
            Painel público de consulta às amostras que testaram positivo para{" "}
            <em>Escherichia coli</em> na rede de distribuição da Sabesp ao longo
            de 2026. Navegue pelas abas abaixo para consultar tanto os dados do{" "}
            <strong>Controle Mensal da concessionária</strong> quanto o
            levantamento inédito nas coletas das{" "}
            <strong>Vigilâncias Sanitárias Municipais</strong>.
          </p>
        </div>
      </section>

      {/* BARRA DE ABAS */}
      <div
        id="painel-abas-ecoli"
        className="sticky top-20 z-30 border-b border-border bg-white/95 shadow-2xs backdrop-blur"
      >
        <div className="container-page">
          <div
            role="tablist"
            aria-label="Bases de dados de E. coli na rede da Sabesp"
            className="ecoli-tablist"
          >
            <button
              type="button"
              role="tab"
              id="tab-sabesp"
              aria-selected={activeTab === "sabesp"}
              onClick={() => switchTab("sabesp")}
              className="flex items-center gap-2.5 px-5 py-4 text-sm font-bold text-foreground transition-colors hover:bg-[color:var(--cream)]/60"
            >
              <span>1. Controle da Sabesp</span>
              <span className="rounded-full bg-[color:var(--wine)]/12 px-2.5 py-0.5 text-xs font-bold text-[color:var(--wine)]">
                137 registros · 68 cidades
              </span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-vigilancia"
              aria-selected={activeTab === "vigilancia"}
              onClick={() => switchTab("vigilancia")}
              className="flex items-center gap-2.5 px-5 py-4 text-sm font-bold text-foreground transition-colors hover:bg-[color:var(--cream)]/60"
            >
              <Sparkles className="h-4 w-4 text-[color:var(--terracotta)]" />
              <span>2. Descoberta: Vigilância Sanitária</span>
              <span className="rounded-full bg-[color:var(--terracotta)] px-2.5 py-0.5 text-xs font-bold text-white">
                +197 registros · 90 cidades
              </span>
            </button>

            <button
              type="button"
              role="tab"
              id="tab-todas"
              aria-selected={activeTab === "todas"}
              onClick={() => switchTab("todas")}
              className="flex items-center gap-2.5 px-5 py-4 text-sm font-bold text-foreground transition-colors hover:bg-[color:var(--cream)]/60"
            >
              <span>3. Soma das Duas Bases</span>
              <span className="rounded-full bg-[color:var(--olive)]/15 px-2.5 py-0.5 text-xs font-bold text-[color:var(--olive-deep)]">
                334 registros · 140 cidades
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* CONTEÚDO DO PAINEL ATIVO */}
      <div
        role="tabpanel"
        aria-labelledby={
          activeTab === "sabesp"
            ? "tab-sabesp"
            : activeTab === "vigilancia"
              ? "tab-vigilancia"
              : "tab-todas"
        }
      >
        {/* INTRODUÇÃO E NÚMEROS PRINCIPAIS DA ABA ATIVA */}
        <section className="band-cream border-b border-border">
          <div className="container-page py-10 md:py-14">
            {activeTab === "sabesp" && (
              <>
                {/* Diagramação editorial da Aba 1 */}
                <div className="mb-8 grid gap-6 rounded-2xl border border-border bg-white p-6 shadow-2xs md:grid-cols-[1.35fr_1fr] md:items-center md:p-8">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[color:var(--wine)]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--wine)]">
                      Aba 1 · Conjunto &ldquo;Controle mensal — Amostras fora do
                      padrão&rdquo;
                    </span>
                    <h2 className="mt-3 text-2xl tracking-tight md:text-4xl">
                      Os 137 registros reportados pela própria <em>Sabesp</em>{" "}
                      em 68 municípios
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
                      Entre janeiro e setembro de 2026, o painel público do{" "}
                      <strong className="text-foreground">
                        Sisagua (Ministério da Saúde)
                      </strong>{" "}
                      registrou{" "}
                      <strong className="text-foreground">
                        137 amostras positivas
                      </strong>{" "}
                      para <em>Escherichia coli</em> coletadas e analisadas pela
                      própria Sabesp na rede de distribuição, em{" "}
                      <strong className="text-foreground">
                        68 municípios paulistas
                      </strong>
                      . Organizamos abaixo a lista integral das cidades, datas,
                      endereços dos pontos de coleta e providências registradas.
                    </p>
                  </div>

                  <div className="flex flex-col justify-between gap-4 rounded-xl border border-border/80 bg-[color:var(--cream)]/60 p-5">
                    <div className="space-y-2.5 text-xs">
                      <p className="font-bold uppercase tracking-[0.12em] text-[color:var(--olive-deep)]">
                        O que o levantamento na base bruta acrescenta:
                      </p>
                      <div className="flex items-start gap-2 text-foreground">
                        <span className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-[color:var(--wine)]" />
                        <span>
                          <strong>51 cidades inéditas:</strong> o noticiário
                          nomeava 17 municípios; levantamos todas as 68 cidades.
                        </span>
                      </div>
                      <div className="flex items-start gap-2 text-foreground">
                        <span className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-[color:var(--terracotta)]" />
                        <span>
                          <strong>17 registros em escolas e creches:</strong>{" "}
                          em 15 cidades (14 descritos na base + 3 por endereço).
                        </span>
                      </div>
                      <div className="flex items-start gap-2 text-foreground">
                        <span className="mt-0.5 inline-block h-2 w-2 shrink-0 rounded-full bg-[color:var(--olive)]" />
                        <span>
                          <strong>131 pontos geolocalizados:</strong> rua,
                          número e código do ponto de monitoramento.
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-3">
                      <a
                        href="/dados/pontos_por_cidade.csv"
                        download="pontos_por_cidade_ecoli_sabesp_2026.csv"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[color:var(--olive)] px-3.5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-95"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Baixar planilha (137 registros)
                      </a>
                    </div>
                  </div>
                </div>

                {/* 4 Cards da Aba 1 */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                      distribuição entre janeiro e setembro de 2026 (em 124.015
                      análises).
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
                      Em {stats.totalUniquePoints} pontos de coleta distintos.
                      51 cidades (com 69 dos 137 registros) não apareciam nas
                      matérias.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setQuickFilter(
                        quickFilter === "escolas" ? "todos" : "escolas",
                      );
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
              </>
            )}

            {activeTab === "vigilancia" && (
              <>
                {/* Diagramação editorial aprimorada da Aba 2 */}
                <div className="mb-8 overflow-hidden rounded-2xl border border-border bg-white shadow-2xs">
                  <div className="border-b border-border bg-[color:var(--navy)] px-6 py-5 text-white md:px-8 md:py-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--lime)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[color:var(--olive-deep)]">
                          <Sparkles className="h-3.5 w-3.5" />
                          Investigação própria · Dados inéditos
                        </span>
                        <span className="text-xs font-medium text-white/80">
                          Conjunto &ldquo;Vigilância — Parâmetros básicos
                          (2026)&rdquo; · Sisagua
                        </span>
                      </div>
                      <a
                        href="/dados/vigilancia_pontos_por_cidade.csv"
                        download="vigilancia_pontos_por_cidade_ecoli_sabesp_2026.csv"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/25"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Baixar CSV da Vigilância (197)
                      </a>
                    </div>

                    <h2 className="mt-3 max-w-3xl text-2xl tracking-tight text-white md:text-4xl">
                      O que a imprensa não mostrou: as coletas das{" "}
                      <em>vigilâncias sanitárias municipais</em> na rede da
                      Sabesp
                    </h2>
                  </div>

                  <div className="grid divide-y divide-border md:grid-cols-3 md:divide-x md:divide-y-0">
                    <div className="p-5 md:p-6">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--wine)]">
                        1 · Por que este dado é novo
                      </span>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Toda a cobertura da imprensa baseou-se apenas nas 137
                        amostras informadas pela própria concessionária (base de{" "}
                        <em>Controle mensal</em>). Nenhum levantamento havia
                        cruzado os sistemas da Sabesp com a base independente da{" "}
                        <strong className="text-foreground">
                          Vigilância Sanitária
                        </strong>
                        .
                      </p>
                    </div>

                    <div className="p-5 md:p-6">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--navy)]">
                        2 · Como fizemos o cruzamento
                      </span>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Extraímos todos os códigos oficiais de sistemas de
                        abastecimento operados pela Sabesp em SP e filtramos as
                        coletas feitas pelas{" "}
                        <strong className="text-foreground">
                          vigilâncias municipais
                        </strong>{" "}
                        diretamente na rede de distribuição (cavaletes,
                        hidrômetros e torneiras antes da reservação).
                      </p>
                    </div>

                    <div className="bg-[color:var(--cream)]/45 p-5 md:p-6">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[color:var(--olive-deep)]">
                        3 · O que descobrimos
                      </span>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        Mais{" "}
                        <strong className="text-foreground">
                          197 amostras positivas para E. coli
                        </strong>{" "}
                        em 2026, espalhadas por{" "}
                        <strong className="text-foreground">
                          90 municípios
                        </strong>{" "}
                        — incluindo{" "}
                        <strong className="text-[color:var(--navy)]">
                          72 cidades que não estavam na lista das 68
                        </strong>{" "}
                        e 18 registros em escolas, unidades de saúde e órgãos
                        públicos.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 4 Cards da Aba 2 (Com o 4º card mostrando o número 18 de Escolas, Saúde e Órgãos Públicos) */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="card-soft flex flex-col justify-between p-6">
                    <div>
                      <span className="inline-block rounded-md bg-[color:var(--wine)]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--wine)]">
                        Vigilância Sanitária · 2026
                      </span>
                      <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--wine)]">
                        197
                      </p>
                      <p className="mt-2 text-base font-semibold text-foreground">
                        Amostras positivas na rede da Sabesp
                      </p>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                      192 entre janeiro e setembro (em 35.719 coletas) + 5 em
                      outubro e novembro (última positiva em 10/11/2026, em
                      Guarulhos).
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setQuickFilter(
                        quickFilter === "novas_cidades"
                          ? "todos"
                          : "novas_cidades",
                      );
                      document
                        .getElementById("consulta-enderecos")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={`card-soft flex flex-col justify-between p-6 text-left transition-all hover:-translate-y-0.5 ${
                      quickFilter === "novas_cidades"
                        ? "ring-2 ring-[color:var(--navy)]"
                        : ""
                    }`}
                  >
                    <div>
                      <span className="inline-block rounded-md bg-[color:var(--navy)]/12 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--navy)]">
                        Descoberta · Fora das 68
                      </span>
                      <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--navy)]">
                        72
                      </p>
                      <p className="mt-2 text-base font-semibold text-foreground">
                        Novas cidades que não estavam na lista das 68
                      </p>
                    </div>
                    <p className="mt-3 text-xs font-medium text-[color:var(--navy)] underline">
                      131 registros em cidades como Iperó (12), Bragança
                      Paulista (6), União Paulista (5), Caieiras (4), Osasco (3)
                      →
                    </p>
                  </button>

                  <div className="card-soft flex flex-col justify-between p-6">
                    <div>
                      <span className="inline-block rounded-md bg-[color:var(--terracotta)]/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--terracotta)]">
                        Taxa 5x maior que a do controle
                      </span>
                      <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--terracotta)]">
                        0,54%
                      </p>
                      <p className="mt-2 text-base font-semibold text-foreground">
                        Taxa de positividade na vigilância (jan–set)
                      </p>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                      Quase 5 vezes a taxa reportada pela própria Sabesp
                      (0,11%), embora menor que a média dos demais prestadores do
                      estado na vigilância (0,66%).
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setQuickFilter(
                        quickFilter === "locais_identificados"
                          ? "todos"
                          : "locais_identificados",
                      );
                      document
                        .getElementById("consulta-enderecos")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={`card-soft flex flex-col justify-between p-6 text-left transition-all hover:-translate-y-0.5 ${
                      quickFilter === "locais_identificados"
                        ? "ring-2 ring-[color:var(--olive)]"
                        : ""
                    }`}
                  >
                    <div>
                      <span className="inline-block rounded-md bg-[color:var(--olive)]/12 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--olive)]">
                        Escolas, Saúde e Órgãos Públicos
                      </span>
                      <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--olive)]">
                        {stats.identifiedPublicCount}
                      </p>
                      <p className="mt-2 text-base font-semibold text-foreground">
                        Registros em escolas, saúde e equipamentos públicos
                      </p>
                    </div>
                    <p className="mt-3 text-xs font-medium text-[color:var(--olive)] underline">
                      6 em escolas/educação, 4 em saúde (Santa Casa, CAPS, PSF,
                      VISA) e 8 em equipamentos públicos →
                    </p>
                  </button>
                </div>
              </>
            )}

            {activeTab === "todas" && (
              <>
                <p className="section-label">
                  <Estrela className="h-3.5 w-3.5" />
                  Visão consolidada · Controle Sabesp (137) + Vigilância
                  Sanitária (197)
                </p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="card-soft p-6">
                    <span className="inline-block rounded-md bg-[color:var(--wine)]/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--wine)]">
                      Total nas duas bases (2026)
                    </span>
                    <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--wine)]">
                      334
                    </p>
                    <p className="mt-2 text-base font-semibold text-foreground">
                      Amostras positivas para <em>E. coli</em>
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      329 de janeiro a setembro (137 Sabesp + 192 Vigilância) +
                      5 da Vigilância em outubro/novembro.
                    </p>
                  </div>

                  <div className="card-soft p-6">
                    <span className="inline-block rounded-md bg-[color:var(--navy)]/12 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--navy)]">
                      Municípios atingidos
                    </span>
                    <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--navy)]">
                      140
                    </p>
                    <p className="mt-2 text-base font-semibold text-foreground">
                      Cidades paulistas com registro
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      50 só na base da Sabesp, 72 só na base da Vigilância
                      Sanitária e 18 cidades presentes em ambas.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setQuickFilter(
                        quickFilter === "escolas" ? "todos" : "escolas",
                      );
                      document
                        .getElementById("consulta-enderecos")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="card-soft p-6 text-left transition-all hover:-translate-y-0.5"
                  >
                    <span className="inline-block rounded-md bg-[color:var(--terracotta)]/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--terracotta)]">
                      Escolas e Creches
                    </span>
                    <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--terracotta)]">
                      {stats.schoolCount}
                    </p>
                    <p className="mt-2 text-base font-semibold text-foreground">
                      Registros em endereços escolares
                    </p>
                    <p className="mt-2 text-xs font-medium text-[color:var(--terracotta)] underline">
                      17 no Controle da Sabesp + 5 na Vigilância Sanitária →
                    </p>
                  </button>

                  <div className="card-soft p-6">
                    <span className="inline-block rounded-md bg-[color:var(--olive)]/12 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--olive)]">
                      Transparência de contraprovas
                    </span>
                    <p className="mt-4 font-serif text-5xl leading-none text-[color:var(--olive)]">
                      235
                    </p>
                    <p className="mt-2 text-base font-semibold text-foreground">
                      Registros sem menção a recoleta
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      38 no controle da Sabesp + todos os 197 registros da
                      Vigilância Sanitária sem providência informada.
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* MAPA NAVEGÁVEL COM PONTOS GEOLOCALIZADOS + GRÁFICO MENSAL + LISTA DE CIDADES */}
        <section
          id="mapa-ecoli"
          className="band-sand border-b border-border scroll-mt-24"
        >
          <div className="container-page py-12 md:py-16">
            <div className="mb-8">
              <EcoliMap
                records={mapRecords}
                selectedCity={selectedCity}
                onSelectCity={setSelectedCity}
                datasetMode={activeTab}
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

                <div className="mt-5 space-y-2">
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
                        className={`group flex w-full items-center gap-3 rounded-lg px-2 py-1 text-left transition-colors ${
                          isSelected
                            ? "bg-[color:var(--wine)]/10 ring-1 ring-[color:var(--wine)]"
                            : "hover:bg-[color:var(--cream)]"
                        }`}
                      >
                        <span className="w-20 shrink-0 text-xs font-semibold text-foreground">
                          {m.nome}
                        </span>
                        <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-[color:var(--cream-deep)]">
                          <div
                            className={`h-full rounded-md transition-all ${
                              isSelected
                                ? "bg-[color:var(--wine)]"
                                : "bg-[color:var(--terracotta)] group-hover:bg-[color:var(--wine)]"
                            }`}
                            style={{
                              width: `${m.total > 0 ? Math.max(pct, 6) : 0}%`,
                            }}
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

              {/* Panorama das cidades da aba ativa */}
              <div className="card-soft flex flex-col justify-between p-6 md:p-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--brick)]">
                        Municípios nesta aba · {stats.totalCities} cidades
                      </span>
                      <h2 className="mt-1 text-2xl">
                        Clique em uma cidade para ver seus pontos no mapa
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
                    {activeTab !== "sabesp" ? (
                      <>
                        Cidades com selo azul{" "}
                        <span className="font-semibold text-[color:var(--navy)]">
                          nova
                        </span>{" "}
                        não constavam nas 68 cidades do controle da Sabesp.
                      </>
                    ) : (
                      <>
                        Cidades marcadas com{" "}
                        <span className="inline-flex items-center gap-1 font-semibold text-[color:var(--terracotta)]">
                          <GraduationCap className="h-3.5 w-3.5" /> escola/creche
                        </span>{" "}
                        possuem ao menos um ponto em endereço escolar.
                      </>
                    )}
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
                      Todas as {stats.totalCities} cidades ({stats.totalRecords}
                      )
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
                          {activeTab !== "sabesp" && c.isNewCity && (
                            <span
                              className={`rounded px-1 text-[9px] font-bold uppercase ${
                                active
                                  ? "bg-[color:var(--lime)] text-[color:var(--olive-deep)]"
                                  : "bg-[color:var(--navy)]/12 text-[color:var(--navy)]"
                              }`}
                            >
                              nova
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  {displayedCitiesList.length > 54 && (
                    <button
                      type="button"
                      onClick={() => setShowAllCitiesPills((v) => !v)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[color:var(--olive)] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-all hover:-translate-y-0.5 hover:bg-[color:var(--olive-deep)]"
                    >
                      {showAllCitiesPills ? (
                        <>
                          <ChevronUp className="h-4 w-4" />
                          Mostrar apenas as 54 primeiras cidades
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4" />
                          Ver todas as {stats.totalCities} cidades (+
                          {displayedCitiesList.length - visibleCityPills.length}{" "}
                          municípios)
                        </>
                      )}
                    </button>
                  )}
                  <span className="text-xs font-medium text-muted-foreground">
                    {activeTab === "vigilancia"
                      ? "72 cidades inéditas + 18 que já apareciam na Sabesp"
                      : activeTab === "todas"
                        ? "140 municípios paulistas somando as duas bases"
                        : "51 das 68 cidades não haviam sido nomeadas na imprensa"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* EXPLORADOR PRINCIPAL DE ENDEREÇOS E DATAS */}
        <section id="consulta-enderecos" className="band-cream scroll-mt-24">
          <div className="container-page py-12 md:py-16">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="section-label">
                  <Estrela className="h-3.5 w-3.5" />
                  Consulta pública · Ponto por ponto
                </p>
                <h2 className="mt-3 text-3xl tracking-tight md:text-4xl">
                  {activeTab === "vigilancia" ? (
                    <>
                      Locais e datas da <em>Vigilância Sanitária</em> (197
                      registros)
                    </>
                  ) : activeTab === "todas" ? (
                    <>
                      Todos os <em>334 registros</em> nas 140 cidades
                    </>
                  ) : (
                    <>
                      Endereços e datas do controle da <em>Sabesp</em> (137
                      registros)
                    </>
                  )}
                </h2>
              </div>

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
                      placeholder="Ex.: Iperó, Bragança Paulista, Osasco, Escola, Santa Casa, Cantareira..."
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
                      Todas as {stats.totalCities} cidades ({stats.totalRecords}{" "}
                      registros)
                    </option>
                    {stats.citiesAlpha.map((c) => (
                      <option key={c.cidade} value={c.cidade}>
                        {c.cidade} ({c.count}{" "}
                        {c.count === 1 ? "registro" : "registros"})
                        {c.schools > 0 ? " · ★ Escola/Creche" : ""}
                        {activeTab !== "sabesp" && c.isNewCity
                          ? " · [Nova cidade]"
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>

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
                    <option value="todos">Todos os meses disponíveis</option>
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

                  {activeTab !== "sabesp" && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuickFilter(
                          quickFilter === "novas_cidades"
                            ? "todos"
                            : "novas_cidades",
                        )
                      }
                      aria-pressed={quickFilter === "novas_cidades"}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        quickFilter === "novas_cidades"
                          ? "bg-[color:var(--navy)] text-white"
                          : "border border-border bg-[color:var(--cream)] text-foreground hover:bg-[color:var(--cream-deep)]"
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      72 novas cidades fora das 68 (
                      {stats.newCitiesRecordsCount})
                    </button>
                  )}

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
                    Escolas e creches ({stats.schoolCount})
                  </button>

                  {activeTab === "vigilancia" && (
                    <button
                      type="button"
                      onClick={() =>
                        setQuickFilter(
                          quickFilter === "locais_identificados"
                            ? "todos"
                            : "locais_identificados",
                        )
                      }
                      aria-pressed={quickFilter === "locais_identificados"}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        quickFilter === "locais_identificados"
                          ? "bg-[color:var(--olive)] text-white"
                          : "border border-border bg-[color:var(--cream)] text-foreground hover:bg-[color:var(--cream-deep)]"
                      }`}
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      Escolas, Saúde e Órgãos Públicos (
                      {stats.identifiedPublicCount})
                    </button>
                  )}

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
                    Pontos com repetição
                  </button>

                  {activeTab === "sabesp" ? (
                    <button
                      type="button"
                      onClick={() =>
                        setQuickFilter(
                          quickFilter === "sem_recoleta"
                            ? "todos"
                            : "sem_recoleta",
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
                      Sem menção a recoleta ({stats.noRecoletaCount})
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setQuickFilter(
                          quickFilter === "pos_setembro"
                            ? "todos"
                            : "pos_setembro",
                        )
                      }
                      aria-pressed={quickFilter === "pos_setembro"}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        quickFilter === "pos_setembro"
                          ? "bg-[color:var(--wine)] text-white"
                          : "border border-border bg-[color:var(--cream)] text-foreground hover:bg-[color:var(--cream-deep)]"
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      Outubro e Novembro ({stats.postSeptemberCount})
                    </button>
                  )}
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
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="/dados/pontos_por_cidade.csv"
                  download="pontos_por_cidade_ecoli_sabesp_2026.csv"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[color:var(--olive)] hover:underline"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  CSV Controle Sabesp (137)
                </a>
                <a
                  href="/dados/vigilancia_pontos_por_cidade.csv"
                  download="vigilancia_pontos_por_cidade_ecoli_sabesp_2026.csv"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[color:var(--navy)] hover:underline"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  CSV Vigilância Sanitária (197)
                </a>
              </div>
            </div>

            {/* Estado vazio */}
            {filteredRecords.length === 0 && (
              <div className="card-soft mt-6 p-12 text-center">
                <p className="font-serif text-2xl text-foreground">
                  Nenhum ponto de coleta encontrado com esses filtros
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Tente buscar por outro termo ou limpar os filtros ativos.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="btn-solid mt-5"
                >
                  Ver todos os {stats.totalRecords} registros desta aba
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
                        {activeTab !== "sabesp" && group.isNewCity && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[color:var(--navy)] px-3 py-0.5 text-xs font-bold text-white">
                            <Sparkles className="h-3 w-3" />
                            Nova cidade (fora das 68 da Sabesp)
                          </span>
                        )}
                        {group.schoolsCount > 0 && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[color:var(--terracotta)]/15 px-3 py-0.5 text-xs font-bold text-[color:var(--terracotta)]">
                            <GraduationCap className="h-3.5 w-3.5" />
                            {group.schoolsCount} em endereço de escola/creche
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCity(group.cidade);
                          document
                            .getElementById("mapa-ecoli")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-white px-3 py-1 text-xs font-bold text-[color:var(--navy)] hover:bg-[color:var(--cream)]"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        Ver pontos de {group.cidade} no mapa ↑
                      </button>
                    </div>

                    <div className="divide-y divide-border">
                      {group.records.map((r) => {
                        const { code, address } = splitPointCode(
                          r.ponto_de_coleta,
                        );
                        const isVigilancia = r.fonte?.includes("Vigilância");
                        const hasRecoleta = mentionsRecoleta(
                          r.providencia_registrada,
                        );

                        return (
                          <div
                            key={`${r.fonte}-${r.id}`}
                            className="grid gap-4 p-5 transition-colors hover:bg-[color:var(--cream)]/40 md:grid-cols-[160px_1.6fr_1fr_1.1fr] md:items-start md:px-6"
                          >
                            {/* Data e Fonte */}
                            <div>
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[color:var(--wine)]/10 px-2.5 py-1 text-xs font-bold text-[color:var(--wine)]">
                                <Calendar className="h-3.5 w-3.5" />
                                <time dateTime={r.iso}>{r.data_coleta}</time>
                              </span>
                              <p className="mt-1.5 text-[11px] font-medium text-muted-foreground">
                                {MESES_NOMES[r.mes]} de 2026
                              </p>
                              <span
                                className={`mt-1.5 inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  isVigilancia
                                    ? "bg-[color:var(--navy)]/12 text-[color:var(--navy)]"
                                    : "bg-[color:var(--olive)]/15 text-[color:var(--olive-deep)]"
                                }`}
                              >
                                {isVigilancia
                                  ? "Vigilância Sanitária"
                                  : "Controle Sabesp"}
                              </span>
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
                                    {r.endereco_aproximado && (
                                      <span className="rounded bg-[color:var(--cream-deep)] px-1.5 py-0.5 text-[11px]">
                                        Numeração aproximada por quadra
                                      </span>
                                    )}
                                    <a
                                      href={buildGoogleMapsSearchUrl(
                                        r.ponto_de_coleta,
                                        r.cidade,
                                      )}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 font-bold text-[color:var(--navy)] hover:underline"
                                    >
                                      Ver rua no Google Maps
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  </div>
                                </div>
                              </div>

                              {(r.endereco_de_escola_ou_creche ||
                                r.registros_no_mesmo_ponto > 1 ||
                                (r.tipo_do_local &&
                                  r.tipo_do_local !== "não informado" &&
                                  r.tipo_do_local !== "Rede de distribuição")) && (
                                <div className="mt-2.5 flex flex-wrap gap-2 pl-6">
                                  {r.endereco_de_escola_ou_creche && (
                                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--terracotta)]/30 bg-[color:var(--terracotta)]/12 px-2.5 py-1 text-xs font-bold text-[color:var(--terracotta)]">
                                      <GraduationCap className="h-3.5 w-3.5" />
                                      Endereço de escola ou creche (
                                      {r.endereco_de_escola_ou_creche})
                                    </span>
                                  )}
                                  {r.tipo_do_local &&
                                    r.tipo_do_local !== "não informado" &&
                                    r.tipo_do_local !== "Rede de distribuição" &&
                                    r.tipo_do_local !== "Escola ou creche" &&
                                    r.tipo_do_local !==
                                      "Estabelecimento de ensino" && (
                                      <span className="inline-flex items-center gap-1.5 rounded-md bg-[color:var(--olive)]/12 px-2.5 py-1 text-xs font-bold text-[color:var(--olive-deep)]">
                                        <Building2 className="h-3.5 w-3.5" />
                                        {r.tipo_do_local}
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
                                {r.ponto_da_coleta
                                  ? ` · ${r.ponto_da_coleta}`
                                  : ""}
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
                      Sabesp (2026) — Clique nos cabeçalhos para ordenar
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
                          Fonte / Providência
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
                          key={`${r.fonte}-${r.id}`}
                          className="transition-colors hover:bg-[color:var(--cream)]/50"
                        >
                          <th
                            scope="row"
                            className="bg-white px-4 py-3.5 font-semibold text-foreground"
                          >
                            <div>{r.cidade}</div>
                            {activeTab !== "sabesp" &&
                              r.entre_as_68_cidades === false && (
                                <span className="mt-0.5 inline-block rounded bg-[color:var(--navy)]/12 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[color:var(--navy)]">
                                  Fora das 68
                                </span>
                              )}
                          </th>
                          <td
                            data-value={r.iso}
                            className="whitespace-nowrap px-4 py-3.5 font-medium text-[color:var(--wine)]"
                          >
                            <time dateTime={r.iso}>{r.data_coleta}</time>
                          </td>
                          <td className="px-4 py-3.5 text-foreground">
                            <div>{r.ponto_de_coleta}</div>
                            <a
                              href={buildGoogleMapsSearchUrl(
                                r.ponto_de_coleta,
                                r.cidade,
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[color:var(--navy)] hover:underline"
                            >
                              Ver rua no Google Maps{" "}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                              {r.sistema_de_abastecimento}
                            </span>{" "}
                            · {r.zona}
                            {r.ponto_da_coleta ? (
                              <div className="mt-0.5 text-[11px]">
                                {r.ponto_da_coleta}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-foreground">
                            <div className="font-semibold text-muted-foreground">
                              {r.fonte}
                            </div>
                            <div className="mt-0.5">
                              {r.providencia_registrada}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <div className="flex flex-wrap gap-1.5">
                              {r.endereco_de_escola_ou_creche ? (
                                <span className="inline-flex items-center gap-1 rounded bg-[color:var(--terracotta)]/15 px-2 py-0.5 font-bold text-[color:var(--terracotta)]">
                                  <GraduationCap className="h-3 w-3" />
                                  Escola/creche (
                                  {r.endereco_de_escola_ou_creche})
                                </span>
                              ) : null}
                              {r.tipo_do_local &&
                              r.tipo_do_local !== "não informado" &&
                              r.tipo_do_local !== "Rede de distribuição" &&
                              r.tipo_do_local !== "Escola ou creche" &&
                              r.tipo_do_local !==
                                "Estabelecimento de ensino" ? (
                                <span className="inline-flex items-center gap-1 rounded bg-[color:var(--olive)]/15 px-2 py-0.5 font-bold text-[color:var(--olive-deep)]">
                                  {r.tipo_do_local}
                                </span>
                              ) : null}
                              {r.registros_no_mesmo_ponto > 1 ? (
                                <span className="inline-flex items-center gap-1 rounded bg-[color:var(--wine)]/12 px-2 py-0.5 font-bold text-[color:var(--wine)]">
                                  <Repeat className="h-3 w-3" />
                                  {r.registros_no_mesmo_ponto}x no mesmo ponto
                                </span>
                              ) : null}
                              {!r.endereco_de_escola_ou_creche &&
                              r.registros_no_mesmo_ponto <= 1 &&
                              (!r.tipo_do_local ||
                                r.tipo_do_local === "não informado" ||
                                r.tipo_do_local === "Rede de distribuição") ? (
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

            {/* Nota de contexto e privacidade no rodapé da consulta */}
            <div className="mt-8 rounded-2xl border border-[color:var(--olive)]/25 bg-[color:var(--cream-deep)]/70 p-5 md:p-6">
              <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
                <div className="flex gap-3.5">
                  <Info className="mt-0.5 h-5 w-5 shrink-0 text-[color:var(--olive)]" />
                  <div className="text-sm leading-relaxed text-foreground">
                    <p className="font-semibold text-[color:var(--olive-deep)]">
                      Como interpretar os registros do Sisagua
                    </p>
                    <p className="mt-1 text-muted-foreground">
                      Cada linha representa uma amostra que testou{" "}
                      <strong>Presente</strong> para <em>Escherichia coli</em>{" "}
                      no ponto e na data indicados. O registro mostra onde a
                      amostra foi coletada —{" "}
                      <strong>
                        não significa que a água esteja fora do padrão hoje
                      </strong>
                      , nem indica ocorrência de doença. Na aba da Vigilância
                      Sanitária, endereços residenciais têm o número aproximado
                      pela centena da via para preservar moradores.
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
                      <strong>não disponibiliza os laudos das recoletas</strong>
                      , e nas 197 amostras positivas da Vigilância Sanitária o
                      campo de providência está em branco.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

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
            estão disponíveis na base pública do Sisagua — e a base da
            Vigilância Sanitária mostra mais 197 amostras positivas sem nenhuma
            providência registrada. Por isso, estamos cobrando transparência:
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
                explicações públicas sobre os registros do controle e da
                vigilância.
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
                os resultados e providências das 197 amostras positivas da
                vigilância sanitária.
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
                registros em endereços de escolas, creches e unidades de saúde,
                para apurar se as unidades foram notificadas e que providências
                foram tomadas em cada cidade.
              </p>
            </div>
          </div>

          <div className="mt-10 rounded-2xl border border-white/15 bg-[color:var(--olive-deep)]/60 p-6 text-xs leading-relaxed text-white/75">
            <p className="font-bold uppercase tracking-[0.12em] text-[color:var(--lime)]">
              Fonte e nota metodológica das duas abas
            </p>
            <p className="mt-2">
              <strong>Aba 1 (Controle mensal da Sabesp):</strong> Ministério da
              Saúde / Sisagua, conjunto{" "}
              <em>&ldquo;Controle mensal — Amostras fora do padrão&rdquo;</em>{" "}
              (atualizado em 17/11/2026), recorte <code>SG_UF = SP</code>,{" "}
              <code>NU_ANO = 2026</code>, <code>NU_MES = 1 a 9</code>,{" "}
              <code>PARAMETRO = Escherichia coli</code>,{" "}
              <code>SG_INSTITUICAO = SABESP</code> (137 registros em 68
              municípios).
            </p>
            <p className="mt-2">
              <strong>Aba 2 (Descoberta na Vigilância Sanitária):</strong>{" "}
              Ministério da Saúde / Sisagua, conjunto{" "}
              <em>&ldquo;Vigilância — Parâmetros básicos (2026)&rdquo;</em>,
              cruzado com a lista de códigos de sistemas de abastecimento (
              <code>NU_SOLUCAO_ABASTECIMENTO</code>) operados pela Sabesp em São
              Paulo no conjunto de controle de parâmetros básicos de 2026, com{" "}
              <code>TP_PROCEDENCIA_COLETA = SISTEMA DE DISTRIBUIÇÃO</code>,{" "}
              <code>PARAMETRO = Escherichia coli</code> e{" "}
              <code>RESULTADO = PRESENTE</code> (197 amostras distintas em 90
              municípios no ano de 2026, sendo 192 de janeiro a setembro em 89
              municípios e 5 em outubro/novembro).
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
