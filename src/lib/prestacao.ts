export const AXES = ["Infância", "Adolescência", "Meio Ambiente", "Mulheres"] as const;
export type Axis = (typeof AXES)[number];

export const QUARTERS = [
  "Janeiro a Março",
  "Abril a Junho",
  "Julho a Setembro",
  "Outubro a Dezembro",
] as const;

export const YEARS = [2023, 2024, 2025] as const;

export const SECTIONS = ["fiscalizacao", "participacao"] as const;
export type Section = (typeof SECTIONS)[number];

export const SECTION_LABEL: Record<string, string> = {
  fiscalizacao: "Fiscalização e proposições",
  participacao: "Participação e presença",
};

export type AxisEntry = {
  id: string;
  axis: string;
  year: number;
  quarter: string;
  quarter_order: number;
  content: string;
};

export type GalleryItem = {
  id: string;
  section: string;
  title: string;
  body: string;
  image_url: string;
  sort_order: number;
};

export type Metric = { id: string; label: string; value: string; sort_order: number };

export const HERO_IMAGE =
  "/__l5e/assets-v1/45b5a306-41fd-4949-8d78-37a47d5acaa7/marina-pc-2026.png";

/** Divide o texto em blocos, marcando linhas curtas sem pontuação final como títulos. */
export function parseBlocks(content: string) {
  return content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((text) => {
      const isHeading = text.length <= 90 && !/[.:;!?]$/.test(text) && text.split("\n").length <= 2;
      return { text, isHeading };
    });
}
