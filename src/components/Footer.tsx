import { Link } from "@tanstack/react-router";
import { Folha } from "@/components/Ornaments";
import { Instagram, Youtube } from "lucide-react";
import { INSTAGRAM, YOUTUBE, TIKTOK } from "@/lib/links";
import logo from "@/assets/marina-logo-creme.png.asset.json";

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M19.5 6.6a5.7 5.7 0 0 1-3.6-1.2 5.6 5.6 0 0 1-2-4.1h-3.6v13.5a2.7 2.7 0 1 1-2.7-2.7c.27 0 .53.04.79.11V8.6a6.3 6.3 0 1 0 5.51 6.24V9.7a9.15 9.15 0 0 0 5.6 1.9V8a5.85 5.85 0 0 1-0-1.4z" />
    </svg>
  );
}

const socials = [
  { href: INSTAGRAM, label: "Instagram", Icon: Instagram },
  { href: YOUTUBE, label: "YouTube", Icon: Youtube },
  { href: TIKTOK, label: "TikTok", Icon: TikTokIcon },
];

export function Footer() {
  return (
    <footer className="band-olive-deep relative mt-0 overflow-hidden">
      <Folha
        variant={1}
        className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 text-white/[0.06]"
      />
      <div className="container-page relative grid gap-10 py-14 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <img src={logo.url} alt="Marina Helou" className="h-16 w-auto md:h-20" />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/75">
            Um repositório do mandato: leis aprovadas, recursos destinados e as pautas que movem o
            trabalho da Marina em São Paulo.
          </p>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">Navegue</p>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/" className="text-white/80 hover:text-[color:var(--salmon)]">Home</Link></li>
            <li><Link to="/sobre" className="text-white/80 hover:text-[color:var(--salmon)]">Sobre a Marina</Link></li>
            <li><Link to="/blog" className="text-white/80 hover:text-[color:var(--salmon)]">Blog</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/55">Acompanhe</p>
          <div className="mt-4 flex items-center gap-3">
            {socials.map(({ href, label, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                className="rounded-lg border border-white/20 p-2.5 text-white/85 transition-colors hover:border-white/60"
              >
                <Icon className="h-4.5 w-4.5" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-white/55">
          <p>© {new Date().getFullYear()} Marina Helou.</p>
        </div>
      </div>
    </footer>
  );
}
