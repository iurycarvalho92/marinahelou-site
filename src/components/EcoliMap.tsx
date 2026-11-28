import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Calendar,
  ChevronDown,
  ExternalLink,
  GraduationCap,
  MapPin,
  Navigation,
  Repeat,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type { EcoliRecord } from "@/lib/ecoli-data";
import { ECOLI_CITY_GEO, type CityGeoInfo } from "@/lib/ecoli-geo";

export interface MapDisplayRecord extends EcoliRecord {
  fonte?: string;
  tipo_do_local?: string;
  ponto_da_coleta?: string;
  periodo?: string;
  entre_as_68_cidades?: boolean;
  endereco_aproximado?: boolean;
}

export interface CityMapSummary {
  cidade: string;
  count: number;
  schools: number;
  repeated: number;
  isNewVigilanciaCity: boolean;
  records: MapDisplayRecord[];
  geo: CityGeoInfo;
}

interface EcoliMapProps {
  records: MapDisplayRecord[];
  selectedCity: string;
  onSelectCity: (cidade: string) => void;
  datasetMode?: "sabesp" | "vigilancia" | "todas";
}

export function cleanAddressForMapsQuery(ponto: string, cidade: string): string {
  const withoutCode = ponto
    .replace(/^([0-9]{3}[-/A-Z0-9.]+|RE[0-9]+)\s+/i, "")
    .replace(/,\s*altura do nº\s*(\d+)/gi, ", $1")
    .replace(/,\s*altura dos nºs 1 a 99/gi, "")
    .replace(/,\s*número não informado/gi, "")
    .replace(/\*/g, "")
    .replace(/\bU\.M\.A\.?\b/gi, "")
    .replace(/\bVISA\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  return `${withoutCode}, ${cidade} - SP, Brasil`;
}

export function buildGoogleMapsSearchUrl(ponto: string, cidade: string): string {
  const q = cleanAddressForMapsQuery(ponto, cidade);
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

function normalizeCitySearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

const ptCityCollator = new Intl.Collator("pt-BR", {
  numeric: true,
  sensitivity: "base",
});

export function EcoliMap({
  records,
  selectedCity,
  onSelectCity,
  datasetMode = "sabesp",
}: EcoliMapProps) {
  const [focusedRecordId, setFocusedRecordId] = useState<string | null>(null);
  const [showAllPointsMode, setShowAllPointsMode] = useState(false);

  // Estado da busca com autopreenchimento de cidades no mapa
  const [cityQuery, setCityQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const comboboxWrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const citiesOnMap = useMemo<CityMapSummary[]>(() => {
    const byCity = new Map<string, CityMapSummary>();

    for (const r of records) {
      const geo = ECOLI_CITY_GEO[r.cidade];
      if (!geo) continue;

      const existing = byCity.get(r.cidade) ?? {
        cidade: r.cidade,
        count: 0,
        schools: 0,
        repeated: 0,
        isNewVigilanciaCity: r.entre_as_68_cidades === false,
        records: [],
        geo,
      };
      existing.count++;
      if (r.endereco_de_escola_ou_creche) existing.schools++;
      if (r.registros_no_mesmo_ponto > 1) existing.repeated++;
      if (r.entre_as_68_cidades === false) {
        existing.isNewVigilanciaCity = true;
      }
      existing.records.push(r);
      byCity.set(r.cidade, existing);
    }

    return Array.from(byCity.values()).sort((a, b) => a.count - b.count);
  }, [records]);

  // Lista de sugestões de cidades ordenada (prioriza cidades que começam com o termo digitado, depois contém)
  const matchingCities = useMemo(() => {
    const q = normalizeCitySearch(cityQuery);
    const allSorted = [...citiesOnMap].sort(
      (a, b) =>
        b.count - a.count || ptCityCollator.compare(a.cidade, b.cidade),
    );
    if (!q) return allSorted;

    const startsWith: CityMapSummary[] = [];
    const contains: CityMapSummary[] = [];
    for (const c of allSorted) {
      const normName = normalizeCitySearch(c.cidade);
      if (normName.startsWith(q)) {
        startsWith.push(c);
      } else if (normName.includes(q)) {
        contains.push(c);
      }
    }
    return [...startsWith, ...contains];
  }, [citiesOnMap, cityQuery]);

  // Fecha o dropdown ao clicar fora
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        comboboxWrapperRef.current &&
        !comboboxWrapperRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Sincroniza o texto do campo quando selectedCity muda externamente
  useEffect(() => {
    if (selectedCity === "todas") {
      setCityQuery("");
    } else {
      setCityQuery(selectedCity);
    }
  }, [selectedCity]);

  function handleSelectCityFromAutocomplete(cidade: string) {
    onSelectCity(cidade);
    setCityQuery(cidade);
    setIsDropdownOpen(false);
  }

  const activeCityData = useMemo(() => {
    const defaultHighlight =
      datasetMode === "vigilancia" ? "Iperó" : "São Paulo";
    const target =
      selectedCity !== "todas" ? selectedCity : defaultHighlight;
    return (
      citiesOnMap.find((c) => c.cidade === target) ??
      citiesOnMap[citiesOnMap.length - 1] ??
      null
    );
  }, [citiesOnMap, selectedCity, datasetMode]);

  // Quando muda a cidade selecionada, limpa o ponto focado individual
  useEffect(() => {
    setFocusedRecordId(null);
  }, [selectedCity, datasetMode]);

  const isShowingIndividualPoints =
    selectedCity !== "todas" || showAllPointsMode;

  return (
    <div className="card-soft overflow-hidden">
      {/* Cabeçalho do mapa + Busca com Autopreenchimento de Cidades */}
      <div className="border-b border-border bg-[color:var(--cream-deep)]/65 px-5 py-4 md:px-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--brick)]">
              Mapa interativo navegável ·{" "}
              {selectedCity !== "todas"
                ? `${activeCityData?.records.length ?? 0} ponto(s) geolocalizado(s) em ${selectedCity}`
                : `${records.length} registros em ${citiesOnMap.length} cidades`}
            </span>
            <h2 className="mt-0.5 text-2xl md:text-3xl">
              {selectedCity !== "todas" ? (
                <>
                  Pontos de coleta geolocalizados em <em>{selectedCity}</em>
                </>
              ) : (
                <>
                  Busque ou clique em uma cidade para ver os{" "}
                  <em>pontos de coleta</em>
                </>
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {selectedCity !== "todas" ? (
              <button
                type="button"
                onClick={() => {
                  onSelectCity("todas");
                  setCityQuery("");
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[color:var(--navy)] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-opacity hover:opacity-95"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar ao mapa de todas as cidades ({citiesOnMap.length})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowAllPointsMode((v) => !v)}
                aria-pressed={showAllPointsMode}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                  showAllPointsMode
                    ? "border-[color:var(--olive)] bg-[color:var(--olive)] text-white"
                    : "border-border bg-white text-foreground hover:bg-[color:var(--cream)]"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                {showAllPointsMode
                  ? "Agrupar novamente por cidade"
                  : `Mostrar todos os ${records.length} pontos de uma vez`}
              </button>
            )}
          </div>
        </div>

        {/* Barra de busca com autopreenchimento de cidades sempre presente no mapa */}
        <div
          ref={comboboxWrapperRef}
          className="relative mt-4 max-w-xl"
        >
          <label
            htmlFor="map-city-autocomplete"
            className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[color:var(--olive-deep)]"
          >
            Buscar cidade no mapa ({citiesOnMap.length} municípios disponíveis)
          </label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={inputRef}
              id="map-city-autocomplete"
              type="text"
              role="combobox"
              aria-expanded={isDropdownOpen}
              aria-autocomplete="list"
              aria-controls="map-city-listbox"
              autoComplete="off"
              value={cityQuery}
              placeholder="Digite o nome da cidade para aproximar no mapa (ex.: São Paulo, Iperó, Guarulhos, Santos...)"
              onFocus={() => {
                setIsDropdownOpen(true);
                setHighlightedIndex(0);
              }}
              onChange={(e) => {
                setCityQuery(e.target.value);
                setIsDropdownOpen(true);
                setHighlightedIndex(0);
                if (e.target.value.trim() === "" && selectedCity !== "todas") {
                  onSelectCity("todas");
                }
              }}
              onKeyDown={(e) => {
                if (!isDropdownOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
                  setIsDropdownOpen(true);
                  return;
                }
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setHighlightedIndex((prev) =>
                    Math.min(prev + 1, Math.max(matchingCities.length - 1, 0)),
                  );
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setHighlightedIndex((prev) => Math.max(prev - 1, 0));
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  const chosen = matchingCities[highlightedIndex];
                  if (chosen) {
                    handleSelectCityFromAutocomplete(chosen.cidade);
                  }
                } else if (e.key === "Escape") {
                  setIsDropdownOpen(false);
                }
              }}
              className="w-full rounded-xl border border-border bg-white py-2.5 pl-10 pr-20 text-sm font-medium text-foreground shadow-2xs placeholder:font-normal placeholder:text-muted-foreground focus:border-[color:var(--olive)] focus:outline-none focus:ring-2 focus:ring-[color:var(--olive)]/20"
            />
            <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
              {(cityQuery || selectedCity !== "todas") && (
                <button
                  type="button"
                  onClick={() => {
                    setCityQuery("");
                    onSelectCity("todas");
                    setIsDropdownOpen(false);
                    inputRef.current?.focus();
                  }}
                  aria-label="Limpar cidade selecionada"
                  className="rounded-full p-1 text-muted-foreground hover:bg-[color:var(--cream-deep)] hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDropdownOpen((v) => !v)}
                aria-label="Abrir lista de cidades"
                className="rounded-lg p-1 text-muted-foreground hover:bg-[color:var(--cream-deep)] hover:text-foreground"
              >
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${
                    isDropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Lista suspensa de autopreenchimento */}
          {isDropdownOpen && (
            <ul
              id="map-city-listbox"
              role="listbox"
              aria-label="Sugestões de cidades"
              className="absolute left-0 right-0 z-[1000] mt-1.5 max-h-72 overflow-y-auto rounded-xl border border-border bg-white p-1.5 shadow-lg"
            >
              {matchingCities.length === 0 ? (
                <li className="px-3.5 py-3 text-xs text-muted-foreground">
                  Nenhuma cidade encontrada nesta aba para &ldquo;{cityQuery}
                  &rdquo;.
                </li>
              ) : (
                matchingCities.map((c, idx) => {
                  const isHighlighted = idx === highlightedIndex;
                  const isCurrent = selectedCity === c.cidade;
                  return (
                    <li
                      key={c.cidade}
                      role="option"
                      aria-selected={isCurrent}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectCityFromAutocomplete(c.cidade);
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs transition-colors ${
                        isHighlighted
                          ? "bg-[color:var(--cream-deep)] text-foreground"
                          : isCurrent
                            ? "bg-[color:var(--wine)]/10 font-bold text-[color:var(--wine)]"
                            : "text-foreground hover:bg-[color:var(--cream)]"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[color:var(--olive)]" />
                        <span className="font-semibold">{c.cidade}</span>
                        {c.schools > 0 && (
                          <span className="inline-flex items-center gap-1 rounded bg-[color:var(--terracotta)]/15 px-1.5 py-0.5 text-[10px] font-bold text-[color:var(--terracotta)]">
                            <GraduationCap className="h-3 w-3" />
                            Escola/creche
                          </span>
                        )}
                        {datasetMode !== "sabesp" && c.isNewVigilanciaCity && (
                          <span className="rounded bg-[color:var(--navy)]/12 px-1.5 py-0.5 text-[10px] font-bold text-[color:var(--navy)]">
                            Fora das 68
                          </span>
                        )}
                      </div>

                      <span className="shrink-0 rounded-full bg-[color:var(--olive)]/12 px-2 py-0.5 text-[11px] font-bold text-[color:var(--olive-deep)]">
                        {c.count} {c.count === 1 ? "ponto" : "registros"}
                      </span>
                    </li>
                  );
                })
              )}
            </ul>
          )}
        </div>
      </div>

      {/* Corpo: Mapa navegável à esquerda + Lista de pontos da cidade à direita */}
      <div className="grid lg:grid-cols-[1.38fr_1fr]">
        {/* Coluna 1: Mapa Leaflet / OpenStreetMap */}
        <div className="relative flex flex-col justify-between border-b border-border bg-[color:var(--cream)]/55 p-4 md:p-6 lg:border-b-0 lg:border-r">
          <LeafletNavigableMap
            cities={citiesOnMap}
            allRecords={records}
            selectedCity={selectedCity}
            onSelectCity={onSelectCity}
            datasetMode={datasetMode}
            showAllPointsMode={showAllPointsMode}
            focusedRecordId={focusedRecordId}
            onFocusRecord={setFocusedRecordId}
          />

          {/* Legenda do mapa */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white/95 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2 font-semibold text-foreground">
                <span className="inline-block h-3.5 w-3.5 rounded-full bg-[#ee7e2b] ring-2 ring-[#ee7e2b]/40" />
                Escola ou creche
              </span>
              {datasetMode !== "sabesp" && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#183a71]">
                  <span className="inline-block h-3.5 w-3.5 rounded-full bg-[#183a71]" />
                  {isShowingIndividualPoints
                    ? "Ponto da Vigilância Sanitária"
                    : "Nova cidade descoberta na Vigilância"}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <span className="inline-block h-3.5 w-3.5 rounded-full bg-[#801a17]" />
                {isShowingIndividualPoints
                  ? "Ponto do Controle Sabesp"
                  : "Cidade com 2+ registros"}
              </span>
              {!isShowingIndividualPoints && (
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <span className="inline-block h-3 w-3 rounded-full bg-[#46571f]" />
                  Cidade com 1 registro
                </span>
              )}
            </div>
            <span className="text-[11px] font-medium text-muted-foreground">
              {selectedCity !== "todas"
                ? "Clique em um pino ou endereço ao lado para destacar a rua"
                : "Clique em uma cidade para ver cada endereço geolocalizado"}
            </span>
          </div>
        </div>

        {/* Coluna 2: Painel de Endereços da Cidade */}
        <div className="flex flex-col justify-between bg-white p-5 md:p-6">
          {activeCityData ? (
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[color:var(--cream-deep)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[color:var(--olive-deep)]">
                      {selectedCity !== "todas"
                        ? "Pontos abertos no mapa"
                        : "Prévia da cidade · Clique para focar"}
                    </span>
                    {activeCityData.isNewVigilanciaCity && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[color:var(--navy)]/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[color:var(--navy)]">
                        <Sparkles className="h-3 w-3" />
                        Fora das 68 da Sabesp
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-2xl font-medium text-foreground md:text-3xl">
                    {activeCityData.cidade}
                  </h3>
                </div>

                <span className="shrink-0 rounded-full bg-[color:var(--wine)] px-3 py-1 text-xs font-bold text-white">
                  {activeCityData.count}{" "}
                  {activeCityData.count === 1 ? "ponto" : "registros"}
                </span>
              </div>

              {activeCityData.schools > 0 && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-[color:var(--terracotta)]/30 bg-[color:var(--terracotta)]/12 px-3.5 py-2.5 text-xs font-bold text-[color:var(--terracotta)]">
                  <GraduationCap className="h-4 w-4 shrink-0" />
                  <span>
                    {activeCityData.schools}{" "}
                    {activeCityData.schools === 1
                      ? "amostra coletada em endereço de escola ou creche"
                      : "amostras coletadas em endereços de escolas ou creches"}
                  </span>
                </div>
              )}

              <p className="mt-4 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground">
                Clique em um endereço para localizar o pino no mapa (
                {activeCityData.records.length}):
              </p>

              <div className="mt-2.5 max-h-[385px] space-y-2.5 overflow-y-auto pr-1">
                {activeCityData.records.map((rec) => {
                  const recKey = `${rec.fonte ?? "sabesp"}-${rec.id}`;
                  const isFocused = focusedRecordId === recKey;
                  const gmapsUrl = buildGoogleMapsSearchUrl(
                    rec.ponto_de_coleta,
                    rec.cidade,
                  );

                  return (
                    <div
                      key={recKey}
                      onClick={() => {
                        if (selectedCity !== rec.cidade) {
                          onSelectCity(rec.cidade);
                        }
                        setFocusedRecordId(recKey);
                      }}
                      className={`cursor-pointer rounded-xl border p-3.5 text-xs transition-all ${
                        isFocused
                          ? "border-[color:var(--wine)] bg-[color:var(--wine)]/6 ring-1 ring-[color:var(--wine)]"
                          : "border-border bg-[color:var(--cream)]/45 hover:border-[color:var(--olive)] hover:bg-[color:var(--cream)]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md bg-[color:var(--wine)]/10 px-2 py-0.5 font-bold text-[color:var(--wine)]">
                            <Calendar className="h-3 w-3" />
                            {rec.data_coleta}
                          </span>
                          {rec.fonte && (
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                rec.fonte.includes("Vigilância")
                                  ? "bg-[color:var(--navy)]/12 text-[color:var(--navy)]"
                                  : "bg-[color:var(--olive)]/15 text-[color:var(--olive-deep)]"
                              }`}
                            >
                              {rec.fonte.includes("Vigilância")
                                ? "Vigilância Sanitária"
                                : "Controle Sabesp"}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {rec.sistema_de_abastecimento}
                        </span>
                      </div>

                      <p className="mt-2 flex items-start gap-1.5 font-semibold leading-snug text-foreground">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--olive)]" />
                        <span>{rec.ponto_de_coleta}</span>
                      </p>

                      {rec.ponto_da_coleta ||
                      (rec.tipo_do_local &&
                        rec.tipo_do_local !== "não informado") ? (
                        <p className="mt-1 pl-5 text-[11px] text-muted-foreground">
                          {rec.tipo_do_local &&
                          rec.tipo_do_local !== "não informado" ? (
                            <>
                              <strong>Local:</strong> {rec.tipo_do_local} ·{" "}
                            </>
                          ) : null}
                          {rec.ponto_da_coleta ? (
                            <>
                              <strong>Ponto:</strong> {rec.ponto_da_coleta}
                            </>
                          ) : null}
                        </p>
                      ) : (
                        <p className="mt-1.5 pl-5 text-[11px] text-muted-foreground">
                          <strong>Providência:</strong>{" "}
                          {rec.providencia_registrada}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pl-5">
                        <div className="flex flex-wrap gap-1.5">
                          {rec.endereco_de_escola_ou_creche && (
                            <span className="inline-flex items-center gap-1 rounded bg-[color:var(--terracotta)]/15 px-2 py-0.5 text-[11px] font-bold text-[color:var(--terracotta)]">
                              <GraduationCap className="h-3 w-3" />
                              Escola/creche
                            </span>
                          )}
                          {rec.tipo_do_local &&
                            rec.tipo_do_local !== "não informado" &&
                            rec.tipo_do_local !== "Rede de distribuição" &&
                            rec.tipo_do_local !== "Escola ou creche" &&
                            rec.tipo_do_local !== "Estabelecimento de ensino" && (
                              <span className="inline-flex items-center gap-1 rounded bg-[color:var(--olive)]/15 px-2 py-0.5 text-[11px] font-bold text-[color:var(--olive-deep)]">
                                <Building2 className="h-3 w-3" />
                                {rec.tipo_do_local}
                              </span>
                            )}
                          {rec.registros_no_mesmo_ponto > 1 && (
                            <span className="inline-flex items-center gap-1 rounded bg-[color:var(--wine)]/10 px-2 py-0.5 text-[11px] font-bold text-[color:var(--wine)]">
                              <Repeat className="h-3 w-3" />
                              {rec.registros_no_mesmo_ponto}x no mesmo ponto
                            </span>
                          )}
                        </div>

                        <a
                          href={gmapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-bold text-[color:var(--navy)] hover:underline"
                        >
                          Google Maps
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-muted-foreground">
              Nenhum município corresponde aos filtros atuais.
            </div>
          )}

          {activeCityData && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              {selectedCity !== activeCityData.cidade ? (
                <button
                  type="button"
                  onClick={() => onSelectCity(activeCityData.cidade)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[color:var(--olive)] px-4 py-2 text-xs font-bold text-white hover:opacity-95"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  Abrir pontos de {activeCityData.cidade} no mapa
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectCity("todas")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-[color:var(--cream)] px-4 py-2 text-xs font-bold text-foreground hover:bg-[color:var(--cream-deep)]"
                >
                  <X className="h-3.5 w-3.5" />
                  Voltar para todas as cidades
                </button>
              )}

              <a
                href="#consulta-enderecos"
                className="text-xs font-bold text-[color:var(--olive)] hover:underline"
              >
                Ver na listagem completa ↓
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Mapa navegável Leaflet + OpenStreetMap:
 * - Quando `selectedCity === "todas"` (e `!showAllPointsMode`), agrupa por cidade com o número de pontos dentro do marcador.
 * - Ao clicar em uma cidade (ou ativar `showAllPointsMode`), aproxima na cidade e desenha os pinos individuais geolocalizados de cada ponto de coleta.
 */
function LeafletNavigableMap({
  cities,
  allRecords,
  selectedCity,
  onSelectCity,
  datasetMode,
  showAllPointsMode,
  focusedRecordId,
  onFocusRecord,
}: {
  cities: CityMapSummary[];
  allRecords: MapDisplayRecord[];
  selectedCity: string;
  onSelectCity: (c: string) => void;
  datasetMode: "sabesp" | "vigilancia" | "todas";
  showAllPointsMode: boolean;
  focusedRecordId: string | null;
  onFocusRecord: (id: string | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const pointMarkersByIdRef = useRef<Map<string, any>>(new Map());
  const prevViewKeyRef = useRef<string>("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!document.getElementById("leaflet-css-cdn")) {
      const link = document.createElement("link");
      link.id = "leaflet-css-cdn";
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(link);
    }

    function initLeaflet() {
      const L = (window as any).L;
      if (!L || !containerRef.current || mapInstanceRef.current) return;

      const map = L.map(containerRef.current, {
        center: [-22.65, -48.3],
        zoom: 7,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      setReady(true);
    }

    if ((window as any).L) {
      initLeaflet();
    } else {
      let script = document.getElementById(
        "leaflet-js-cdn",
      ) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = "leaflet-js-cdn";
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.async = true;
        document.body.appendChild(script);
      }
      script.addEventListener("load", initLeaflet);
      return () => {
        script?.removeEventListener("load", initLeaflet);
      };
    }
  }, []);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Renderiza clusters por cidade OU pontos geolocalizados individuais
  useEffect(() => {
    const L = (window as any).L;
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!ready || !L || !map || !layer) return;

    layer.clearLayers();
    pointMarkersByIdRef.current.clear();

    const showPoints = selectedCity !== "todas" || showAllPointsMode;

    if (!showPoints) {
      // MODO 1: Agrupado por cidade (com número de registros dentro da bolha)
      for (const city of cities) {
        const hasSchool = city.schools > 0;
        const bgColor = hasSchool
          ? "#ee7e2b"
          : datasetMode !== "sabesp" && city.isNewVigilanciaCity
            ? "#183a71"
            : city.count > 1
              ? "#801a17"
              : "#46571f";
        const size =
          city.count >= 20
            ? 38
            : city.count >= 8
              ? 32
              : city.count >= 3
                ? 27
                : 23;

        const icon = L.divIcon({
          className: "ecoli-city-cluster-icon",
          html: `<div style="
            width:${size}px;
            height:${size}px;
            border-radius:9999px;
            background:${bgColor};
            color:#ffffff;
            border:2.5px solid #ffffff;
            box-shadow:0 2px 8px rgba(0,0,0,0.28);
            display:flex;
            align-items:center;
            justify-content:center;
            font-weight:800;
            font-size:${size >= 32 ? 12 : 11}px;
            font-family:Inter,system-ui,sans-serif;
            cursor:pointer;
          ">${city.count}</div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        });

        const marker = L.marker([city.geo.lat, city.geo.lng], { icon });

        marker.bindTooltip(
          `<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.35">
            <strong>${city.cidade}</strong>: ${city.count} ${
              city.count === 1 ? "ponto de coleta" : "registros"
            }
            ${
              hasSchool
                ? `<br/><span style="color:#d96b18;font-weight:700">★ ${city.schools} em endereço de escola/creche</span>`
                : ""
            }
            ${
              city.isNewVigilanciaCity
                ? `<br/><span style="color:#183a71;font-weight:700">● Nova cidade (Vigilância Sanitária)</span>`
                : ""
            }
            <br/><span style="color:#555;font-size:11px">Clique para abrir os pontos na cidade →</span>
          </div>`,
          { direction: "top" },
        );

        marker.on("click", () => {
          onSelectCity(city.cidade);
        });

        marker.addTo(layer);
      }

      const viewKey = `state-${datasetMode}`;
      if (prevViewKeyRef.current !== viewKey) {
        prevViewKeyRef.current = viewKey;
        map.flyTo([-22.65, -48.3], 7, { duration: 0.6 });
      }
    } else {
      // MODO 2: Pontos individuais geolocalizados (ao clicar em uma cidade ou ver todos)
      const targetRecords =
        selectedCity !== "todas"
          ? allRecords.filter((r) => r.cidade === selectedCity)
          : allRecords;

      const latLngs: [number, number][] = [];

      for (const rec of targetRecords) {
        const fallbackGeo = ECOLI_CITY_GEO[rec.cidade];
        const lat = rec.lat ?? fallbackGeo?.lat;
        const lng = rec.lng ?? fallbackGeo?.lng;
        if (typeof lat !== "number" || typeof lng !== "number") continue;

        latLngs.push([lat, lng]);
        const recKey = `${rec.fonte ?? "sabesp"}-${rec.id}`;
        const isSchool = Boolean(rec.endereco_de_escola_ou_creche);
        const isVigilancia = Boolean(rec.fonte?.includes("Vigilância"));

        const pinColor = isSchool
          ? "#ee7e2b"
          : isVigilancia
            ? "#183a71"
            : "#801a17";

        const pinIcon = L.divIcon({
          className: "ecoli-point-pin-icon",
          html: `<div style="
            width:26px;
            height:26px;
            border-radius:9999px 9999px 9999px 2px;
            transform:rotate(-45deg);
            background:${pinColor};
            border:2.5px solid #ffffff;
            box-shadow:0 3px 10px rgba(0,0,0,0.32);
            display:flex;
            align-items:center;
            justify-content:center;
            cursor:pointer;
          ">
            <div style="
              width:8px;
              height:8px;
              border-radius:9999px;
              background:#ffffff;
              transform:rotate(45deg);
            "></div>
          </div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 26],
          popupAnchor: [0, -26],
        });

        const marker = L.marker([lat, lng], { icon: pinIcon });
        const gmapsUrl = buildGoogleMapsSearchUrl(
          rec.ponto_de_coleta,
          rec.cidade,
        );

        const popupHtml = `
          <div style="font-family:Inter,system-ui,sans-serif;min-width:220px;max-width:280px;line-height:1.4">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px">
              <span style="background:#801a1718;color:#801a17;font-weight:700;font-size:11px;padding:2px 7px;border-radius:5px">
                ${rec.data_coleta}
              </span>
              <span style="font-size:11px;font-weight:700;color:#46571f">
                ${rec.cidade}
              </span>
            </div>
            <div style="font-weight:700;font-size:12.5px;color:#1f1f1f;margin-top:4px">
              ${rec.ponto_de_coleta}
            </div>
            <div style="font-size:11px;color:#555;margin-top:4px">
              <strong>Sistema:</strong> ${rec.sistema_de_abastecimento} (${rec.zona})
            </div>
            ${
              rec.fonte
                ? `<div style="font-size:11px;color:#555;margin-top:2px"><strong>Fonte:</strong> ${rec.fonte}</div>`
                : ""
            }
            ${
              rec.endereco_de_escola_ou_creche
                ? `<div style="margin-top:5px;background:#ee7e2b22;color:#c85a08;font-weight:700;font-size:11px;padding:3px 7px;border-radius:5px">★ Endereço de escola ou creche (${rec.endereco_de_escola_ou_creche})</div>`
                : ""
            }
            <div style="margin-top:8px;padding-top:6px;border-top:1px solid #eee;display:flex;justify-content:space-between;align-items:center">
              <a href="${gmapsUrl}" target="_blank" rel="noreferrer" style="color:#183a71;font-weight:700;font-size:11.5px;text-decoration:underline">
                Abrir no Google Maps ↗
              </a>
            </div>
          </div>
        `;

        marker.bindPopup(popupHtml);
        marker.on("click", () => {
          onFocusRecord(recKey);
        });

        marker.addTo(layer);
        pointMarkersByIdRef.current.set(recKey, marker);
      }

      const viewKey = `points-${selectedCity}-${showAllPointsMode}-${datasetMode}`;
      if (prevViewKeyRef.current !== viewKey && latLngs.length > 0) {
        prevViewKeyRef.current = viewKey;
        if (latLngs.length === 1) {
          map.flyTo(latLngs[0], 15, { duration: 0.65 });
          // Abre o popup automaticamente quando só há 1 ponto na cidade
          const firstMarker = pointMarkersByIdRef.current.values().next().value;
          if (firstMarker) {
            setTimeout(() => firstMarker.openPopup(), 450);
          }
        } else {
          const bounds = L.latLngBounds(latLngs);
          map.flyToBounds(bounds, {
            padding: [42, 42],
            maxZoom: 15,
            duration: 0.65,
          });
        }
      }
    }
  }, [
    ready,
    cities,
    allRecords,
    selectedCity,
    showAllPointsMode,
    datasetMode,
    onSelectCity,
    onFocusRecord,
  ]);

  // Quando o usuário clica em um cartão de endereço na coluna lateral, foca e abre o popup do pino no mapa
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!ready || !map || !focusedRecordId) return;
    const marker = pointMarkersByIdRef.current.get(focusedRecordId);
    if (marker) {
      const ll = marker.getLatLng();
      map.flyTo(ll, Math.max(map.getZoom(), 15), { duration: 0.45 });
      marker.openPopup();
    }
  }, [ready, focusedRecordId]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="h-[480px] w-full overflow-hidden rounded-2xl border border-border bg-[#f6efd8]"
      />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-[#f6efd8]/90 text-sm font-semibold text-muted-foreground">
          Carregando mapa navegável...
        </div>
      )}
    </div>
  );
}
