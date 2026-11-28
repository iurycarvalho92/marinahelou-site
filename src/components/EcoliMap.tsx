import { useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  ExternalLink,
  GraduationCap,
  Layers,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  Navigation,
  Repeat,
  Sparkles,
  X,
} from "lucide-react";
import type { EcoliRecord } from "@/lib/ecoli-data";
import {
  ECOLI_CITY_GEO,
  SP_STATE_SVG_PATHS,
  type CityGeoInfo,
} from "@/lib/ecoli-geo";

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

// Labels fixos no mapa vetorial para orientação geográfica
const REFERENCE_LABELS = [
  "São Paulo",
  "São José dos Campos",
  "Presidente Prudente",
  "Adamantina",
  "Assis",
  "Apiaí",
  "Santos",
  "Iperó",
  "Bragança Paulista",
  "Santo André",
  "Mauá",
  "Fernandópolis",
  "Ubatuba",
];

export function EcoliMap({
  records,
  selectedCity,
  onSelectCity,
  datasetMode = "sabesp",
}: EcoliMapProps) {
  const [mapMode, setMapMode] = useState<"vetorial" | "ruas">("vetorial");
  const [zoomRmsp, setZoomRmsp] = useState(false);
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);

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

  const activeCityData = useMemo(() => {
    const defaultHighlight =
      datasetMode === "vigilancia" ? "Iperó" : "São Paulo";
    const target =
      selectedCity !== "todas"
        ? selectedCity
        : hoveredCity ?? defaultHighlight;
    return (
      citiesOnMap.find((c) => c.cidade === target) ??
      citiesOnMap[citiesOnMap.length - 1] ??
      null
    );
  }, [citiesOnMap, selectedCity, hoveredCity, datasetMode]);

  const currentViewBox = zoomRmsp ? "415 245 275 215" : "0 0 800 520";
  const strokeScale = zoomRmsp ? 0.45 : 1;

  return (
    <div className="card-soft overflow-hidden">
      {/* Cabeçalho e controles do mapa */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-[color:var(--cream-deep)]/65 px-5 py-4 md:px-7">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[color:var(--brick)]">
            Distribuição geográfica · {citiesOnMap.length} municípios no mapa
          </span>
          <h2 className="mt-0.5 text-2xl md:text-3xl">
            {datasetMode === "vigilancia" ? (
              <>
                Mapa das coletas da <em>Vigilância Sanitária</em> na rede Sabesp
              </>
            ) : datasetMode === "todas" ? (
              <>
                Mapa consolidado: <em>140 municípios</em> (Sabesp + Vigilância)
              </>
            ) : (
              <>
                Mapa das 68 cidades do controle da <em>Sabesp</em>
              </>
            )}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Alternador Vetorial vs Mapa Navegável de Ruas */}
          <div
            className="inline-flex rounded-xl border border-border bg-white p-1 text-xs font-bold shadow-2xs"
            role="group"
            aria-label="Tipo de mapa"
          >
            <button
              type="button"
              onClick={() => setMapMode("vetorial")}
              aria-pressed={mapMode === "vetorial"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                mapMode === "vetorial"
                  ? "bg-[color:var(--olive)] text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" />
              Mapa do Estado (IBGE)
            </button>
            <button
              type="button"
              onClick={() => setMapMode("ruas")}
              aria-pressed={mapMode === "ruas"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                mapMode === "ruas"
                  ? "bg-[color:var(--olive)] text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Mapa Navegável (OpenStreetMap)
            </button>
          </div>

          {mapMode === "vetorial" && (
            <button
              type="button"
              onClick={() => setZoomRmsp((v) => !v)}
              aria-pressed={zoomRmsp}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                zoomRmsp
                  ? "border-[color:var(--wine)] bg-[color:var(--wine)] text-white"
                  : "border-border bg-white text-foreground hover:bg-[color:var(--cream)]"
              }`}
            >
              {zoomRmsp ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Ver Estado inteiro
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Ampliar Grande SP, Litoral e Vale
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Corpo: Mapa à esquerda + Painel de endereços da cidade à direita */}
      <div className="grid lg:grid-cols-[1.35fr_1fr]">
        {/* Coluna 1: Visualização do Mapa */}
        <div className="relative flex flex-col justify-between border-b border-border bg-[color:var(--cream)]/55 p-4 md:p-6 lg:border-b-0 lg:border-r">
          {mapMode === "vetorial" ? (
            <div className="relative">
              <svg
                viewBox={currentViewBox}
                role="img"
                aria-label={`Mapa do Estado de São Paulo destacando ${citiesOnMap.length} municípios com amostras positivas para E. coli em 2026`}
                className="h-auto w-full select-none rounded-2xl border border-border/70 bg-[#f6efd8] shadow-inner transition-all duration-300"
              >
                <defs>
                  <radialGradient id="spMapBg" cx="50%" cy="50%" r="70%">
                    <stop offset="0%" stopColor="#fff8e4" />
                    <stop offset="100%" stopColor="#efe4c2" />
                  </radialGradient>
                  <filter
                    id="spDropShadow"
                    x="-10%"
                    y="-10%"
                    width="120%"
                    height="120%"
                  >
                    <feDropShadow
                      dx="0"
                      dy="3"
                      stdDeviation="4"
                      floodColor="#46571f"
                      floodOpacity="0.16"
                    />
                  </filter>
                </defs>

                <rect
                  x="0"
                  y="0"
                  width="800"
                  height="520"
                  fill="url(#spMapBg)"
                />

                <g
                  stroke="#46571f"
                  strokeOpacity="0.08"
                  strokeWidth={1 * strokeScale}
                  strokeDasharray={`${4 * strokeScale} ${4 * strokeScale}`}
                >
                  <line x1="0" y1="130" x2="800" y2="130" />
                  <line x1="0" y1="260" x2="800" y2="260" />
                  <line x1="0" y1="390" x2="800" y2="390" />
                  <line x1="200" y1="0" x2="200" y2="520" />
                  <line x1="400" y1="0" x2="400" y2="520" />
                  <line x1="600" y1="0" x2="600" y2="520" />
                </g>

                <g filter="url(#spDropShadow)">
                  {SP_STATE_SVG_PATHS.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill="#fffdf5"
                      stroke="#46571f"
                      strokeWidth={1.6 * strokeScale}
                      strokeLinejoin="round"
                    />
                  ))}
                </g>

                {citiesOnMap.map((city) => {
                  const isSelected = selectedCity === city.cidade;
                  const isHovered = hoveredCity === city.cidade;
                  const hasSchool = city.schools > 0;

                  const baseRadius =
                    city.count >= 20
                      ? 17
                      : city.count >= 9
                        ? 13.5
                        : city.count >= 4
                          ? 10.5
                          : city.count >= 2
                            ? 7.8
                            : 5.8;
                  const r = baseRadius * (zoomRmsp ? 0.52 : 1);

                  const fillColor = hasSchool
                    ? "#ee7e2b" // Terracota para escola/creche
                    : datasetMode !== "sabesp" && city.isNewVigilanciaCity
                      ? "#183a71" // Azul-marinho para cidade nova descoberta na Vigilância
                      : city.count > 1
                        ? "#801a17" // Vinho para múltiplos registros
                        : "#46571f"; // Oliva para 1 registro

                  const showLabel =
                    isSelected ||
                    isHovered ||
                    (zoomRmsp
                      ? city.count >= 2 || hasSchool
                      : REFERENCE_LABELS.includes(city.cidade) ||
                        city.count >= 6);

                  return (
                    <g
                      key={city.cidade}
                      transform={`translate(${city.geo.svgX}, ${city.geo.svgY})`}
                      onClick={() =>
                        onSelectCity(
                          selectedCity === city.cidade ? "todas" : city.cidade,
                        )
                      }
                      onMouseEnter={() => setHoveredCity(city.cidade)}
                      onMouseLeave={() =>
                        setHoveredCity((prev) =>
                          prev === city.cidade ? null : prev,
                        )
                      }
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`${city.cidade}: ${city.count} amostra(s) positiva(s)${
                        hasSchool
                          ? `, sendo ${city.schools} em endereço de escola ou creche`
                          : ""
                      }`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onSelectCity(
                            selectedCity === city.cidade
                              ? "todas"
                              : city.cidade,
                          );
                        }
                      }}
                    >
                      {(isSelected || isHovered || hasSchool) && (
                        <circle
                          r={r + (isSelected ? 5.5 : 3.2) * strokeScale}
                          fill="none"
                          stroke={isSelected ? "#183a71" : fillColor}
                          strokeWidth={(isSelected ? 2.2 : 1.3) * strokeScale}
                          strokeOpacity={isSelected ? 0.95 : 0.55}
                        />
                      )}

                      <circle
                        r={r}
                        fill={fillColor}
                        fillOpacity={isSelected || isHovered ? 0.98 : 0.86}
                        stroke="#fffdf5"
                        strokeWidth={1.5 * strokeScale}
                      />

                      {city.count >= 2 && (
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#ffffff"
                          fontSize={
                            (city.count >= 10 ? 9.5 : 8.5) *
                            (zoomRmsp ? 0.55 : 1)
                          }
                          fontWeight="700"
                          style={{ pointerEvents: "none" }}
                        >
                          {city.count}
                        </text>
                      )}

                      {showLabel && (
                        <g
                          transform={`translate(0, ${
                            -(r + 5 * strokeScale)
                          })`}
                          style={{ pointerEvents: "none" }}
                        >
                          <rect
                            x={
                              -(city.cidade.length * 3.1 + 8) *
                              (zoomRmsp ? 0.52 : 1)
                            }
                            y={-11 * (zoomRmsp ? 0.52 : 1)}
                            width={
                              (city.cidade.length * 6.2 + 16) *
                              (zoomRmsp ? 0.52 : 1)
                            }
                            height={15 * (zoomRmsp ? 0.52 : 1)}
                            rx={4 * (zoomRmsp ? 0.52 : 1)}
                            fill={isSelected ? "#183a71" : "#2d2d2d"}
                            fillOpacity={isSelected || isHovered ? 0.95 : 0.82}
                          />
                          <text
                            textAnchor="middle"
                            y={-1.5 * (zoomRmsp ? 0.52 : 1)}
                            fill="#ffffff"
                            fontSize={8.5 * (zoomRmsp ? 0.52 : 1)}
                            fontWeight="700"
                          >
                            {city.cidade}
                            {city.count > 1 ? ` (${city.count})` : ""}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>

              {selectedCity !== "todas" && (
                <button
                  type="button"
                  onClick={() => onSelectCity("todas")}
                  className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[color:var(--navy)] px-3.5 py-1.5 text-xs font-bold text-white shadow-md hover:opacity-95"
                >
                  Filtro ativo: {selectedCity}
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <LeafletInteractiveMap
              cities={citiesOnMap}
              selectedCity={selectedCity}
              onSelectCity={onSelectCity}
              datasetMode={datasetMode}
            />
          )}

          {/* Legenda do mapa */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white/90 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2 font-semibold text-foreground">
                <span className="inline-block h-3.5 w-3.5 rounded-full bg-[#ee7e2b] ring-2 ring-[#ee7e2b]/40" />
                Com registro em escola/creche
              </span>
              {datasetMode !== "sabesp" && (
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#183a71]">
                  <span className="inline-block h-3.5 w-3.5 rounded-full bg-[#183a71]" />
                  Nova cidade descoberta na Vigilância (fora das 68)
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <span className="inline-block h-3.5 w-3.5 rounded-full bg-[#801a17]" />
                2+ registros (entre as 68)
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <span className="inline-block h-3 w-3 rounded-full bg-[#46571f]" />
                1 registro
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              Clique em qualquer ponto para ver os endereços
            </span>
          </div>
        </div>

        {/* Coluna 2: Painel de Endereços da Cidade em Foco */}
        <div className="flex flex-col justify-between bg-white p-5 md:p-6">
          {activeCityData ? (
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[color:var(--cream-deep)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[color:var(--olive-deep)]">
                      {selectedCity !== "todas"
                        ? "Município selecionado"
                        : "Município em destaque no mapa"}
                    </span>
                    {activeCityData.isNewVigilanciaCity && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[color:var(--navy)]/12 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[color:var(--navy)]">
                        <Sparkles className="h-3 w-3" />
                        Fora da lista das 68 da Sabesp
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground">
                      IBGE {activeCityData.geo.ibge}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-2xl font-medium text-foreground md:text-3xl">
                    {activeCityData.cidade}
                  </h3>
                </div>

                <span className="shrink-0 rounded-full bg-[color:var(--wine)] px-3 py-1 text-xs font-bold text-white">
                  {activeCityData.count}{" "}
                  {activeCityData.count === 1 ? "registro" : "registros"}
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
                Pontos de coleta e datas em {activeCityData.cidade} (
                {activeCityData.records.length}):
              </p>

              <div className="mt-2.5 max-h-[370px] space-y-2.5 overflow-y-auto pr-1">
                {activeCityData.records.map((rec) => {
                  const gmapsUrl = buildGoogleMapsSearchUrl(
                    rec.ponto_de_coleta,
                    rec.cidade,
                  );
                  return (
                    <div
                      key={`${rec.fonte ?? "sabesp"}-${rec.id}`}
                      className="rounded-xl border border-border bg-[color:var(--cream)]/45 p-3.5 text-xs transition-colors hover:bg-[color:var(--cream)]"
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
                          {rec.sistema_de_abastecimento} · Zona {rec.zona}
                        </span>
                      </div>

                      <p className="mt-2 flex items-start gap-1.5 font-semibold leading-snug text-foreground">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--olive)]" />
                        <span>{rec.ponto_de_coleta}</span>
                      </p>

                      {rec.ponto_da_coleta || rec.tipo_do_local ? (
                        <p className="mt-1 pl-5 text-[11px] text-muted-foreground">
                          {rec.tipo_do_local &&
                          rec.tipo_do_local !== "não informado" ? (
                            <>
                              <strong>Tipo do local:</strong>{" "}
                              {rec.tipo_do_local} ·{" "}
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
                              Escola/creche ({rec.endereco_de_escola_ou_creche})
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
                          className="inline-flex items-center gap-1 font-bold text-[color:var(--navy)] hover:underline"
                        >
                          Abrir rua no mapa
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
                  Filtrar listagem por {activeCityData.cidade}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectCity("todas")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-[color:var(--cream)] px-4 py-2 text-xs font-bold text-foreground hover:bg-[color:var(--cream-deep)]"
                >
                  <X className="h-3.5 w-3.5" />
                  Mostrar todas as cidades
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
 * Mapa interativo navegável usando tiles oficiais do OpenStreetMap (100% gratuito e sem marca d'água / API Key).
 */
function LeafletInteractiveMap({
  cities,
  selectedCity,
  onSelectCity,
  datasetMode,
}: {
  cities: CityMapSummary[];
  selectedCity: string;
  onSelectCity: (c: string) => void;
  datasetMode: "sabesp" | "vigilancia" | "todas";
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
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

  useEffect(() => {
    const L = (window as any).L;
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!ready || !L || !map || !layer) return;

    layer.clearLayers();

    for (const city of cities) {
      const isSelected = selectedCity === city.cidade;
      const hasSchool = city.schools > 0;
      const color = hasSchool
        ? "#ee7e2b"
        : datasetMode !== "sabesp" && city.isNewVigilanciaCity
          ? "#183a71"
          : city.count > 1
            ? "#801a17"
            : "#46571f";
      const radius =
        city.count >= 20
          ? 18
          : city.count >= 7
            ? 14
            : city.count >= 3
              ? 11
              : city.count === 2
                ? 9
                : 7.5;

      const marker = L.circleMarker([city.geo.lat, city.geo.lng], {
        radius: isSelected ? radius + 3 : radius,
        fillColor: color,
        color: isSelected ? "#183a71" : "#ffffff",
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.9,
      });

      marker.bindTooltip(
        `<strong>${city.cidade}</strong>: ${city.count} registro(s)${
          hasSchool ? `<br/>★ ${city.schools} em escola/creche` : ""
        }${
          city.isNewVigilanciaCity
            ? `<br/>Novo município (Vigilância Sanitária)`
            : ""
        }`,
        { direction: "top" },
      );

      marker.on("click", () => {
        onSelectCity(city.cidade);
      });

      marker.addTo(layer);
    }

    if (selectedCity !== "todas") {
      const target = cities.find((c) => c.cidade === selectedCity);
      if (target) {
        map.flyTo([target.geo.lat, target.geo.lng], 11, { duration: 0.6 });
      }
    } else {
      map.flyTo([-22.65, -48.3], 7, { duration: 0.6 });
    }
  }, [ready, cities, selectedCity, onSelectCity, datasetMode]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="h-[460px] w-full overflow-hidden rounded-2xl border border-border bg-[#f6efd8]"
      />
      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-[#f6efd8]/90 text-sm font-semibold text-muted-foreground">
          Carregando mapa OpenStreetMap...
        </div>
      )}
    </div>
  );
}
