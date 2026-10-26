export const CATEGORIES = [
  "Segurança digital, telas e tecnologia",
  "Infância e primeira infância",
  "Adolescência e juventude",
  "Meio ambiente, clima e sustentabilidade",
  "Mulheres, meninas e igualdade de gênero",
  "Educação",
  "Saúde pública",
  "Segurança pública e direitos humanos",
  "Participação popular, emendas e orçamento",
  "Atuação parlamentar e prestação de contas",
  "Política, democracia e eleições",
  "Territórios, trabalho e desenvolvimento local",
  "Institucional e outros",
] as const;

export type Category = (typeof CATEGORIES)[number];

export interface PostImage {
  id: string;
  url: string;
  alt: string;
  role: string;
  sort_order: number;
}

export interface Post {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  body: string;
  cover_url: string | null;
  author: string;
  published: boolean;
  published_at: string;
  secondary_themes?: string[];
  source_url?: string | null;
  reading_minutes?: number | null;
}

const GRADIENTS: Record<string, string> = {
  "Infância e primeira infância": "from-[#ee6a15] to-[#b83a2a]",
  "Adolescência e juventude": "from-[#ee7e2b] to-[#801a17]",
  "Meio ambiente, clima e sustentabilidade": "from-[#5a7a1e] to-[#2f4a12]",
  "Mulheres, meninas e igualdade de gênero": "from-[#eda5c2] to-[#8a3230]",
  "Segurança digital, telas e tecnologia": "from-[#183a71] to-[#2d2d2d]",
  "Educação": "from-[#c3c45e] to-[#46571f]",
  "Saúde pública": "from-[#eda5c2] to-[#183a71]",
  "Segurança pública e direitos humanos": "from-[#801a17] to-[#2d2d2d]",
  "Participação popular, emendas e orçamento": "from-[#1e3a5f] to-[#2f4a12]",
  "Atuação parlamentar e prestação de contas": "from-[#46571f] to-[#183a71]",
  "Política, democracia e eleições": "from-[#183a71] to-[#801a17]",
  "Territórios, trabalho e desenvolvimento local": "from-[#c3c45e] to-[#ee7e2b]",
  "Institucional e outros": "from-[#46571f] to-[#2d2d2d]",
};

export function gradientFor(category: string) {
  return GRADIENTS[category] ?? "from-[#46571f] to-[#183a71]";
}


export function formatDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function paragraphs(body: string) {
  return body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
