import folha1 from "@/assets/folha-1.png.asset.json";
import folha2 from "@/assets/folha-2.png.asset.json";
import folha3 from "@/assets/folha-3.png.asset.json";

const LEAVES = {
  1: folha1.url,
  2: folha2.url,
  3: folha3.url,
} as const;

/** Estrela da identidade Marina Helou — herda a cor via currentColor. */
export function Estrela({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 156.86 156.86"
      aria-hidden
      focusable="false"
      className={className}
      fill="currentColor"
    >
      <polygon points="134.11 22.76 92.47 72.57 156.86 78.13 92.43 84.18 133.67 133.67 84.18 92.43 78.13 156.86 72.57 92.47 22.76 134.11 64.39 84.29 0 78.74 64.44 72.68 23.19 23.19 72.68 64.44 78.74 0 84.29 64.39 134.11 22.76" />
    </svg>
  );
}

/**
 * Ornamento orgânico da marca, aplicado como máscara para assumir
 * qualquer cor do design system (currentColor).
 */
export function Folha({
  variant = 1,
  className = "",
  flip = false,
}: {
  variant?: 1 | 2 | 3;
  className?: string;
  flip?: boolean;
}) {
  return (
    <span
      aria-hidden
      className={className}
      style={{
        display: "block",
        backgroundColor: "currentColor",
        WebkitMaskImage: `url(${LEAVES[variant]})`,
        maskImage: `url(${LEAVES[variant]})`,
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        transform: flip ? "scaleX(-1)" : undefined,
      }}
    />
  );
}
