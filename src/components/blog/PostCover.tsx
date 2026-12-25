import { BowPaths } from "./BowShape";

/**
 * Capa do post: a foto enviada no painel ou, se não houver, uma ilustração
 * em SVG (listras, xadrez, poá ou corações) escolhida pelo slug — assim todo
 * post tem imagem e a home nunca fica "pelada".
 */

const PALETTES = [
  { bg: "#F2D4D2", fg: "#E8B4B8", motif: "#C97B7E" },
  { bg: "#FBF6F0", fg: "#F2D4D2", motif: "#8E4A4F" },
  { bg: "#F7EFE6", fg: "#E5D3C5", motif: "#C97B7E" },
  { bg: "#E8B4B8", fg: "#F2D4D2", motif: "#8E4A4F" },
];
const PATTERNS = ["stripes", "gingham", "dots", "hearts"] as const;
const MOTIFS = ["heart", "flower", "bow", "star"] as const;

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return Math.abs(h);
}

function Motif({ kind, color }: { kind: (typeof MOTIFS)[number]; color: string }) {
  switch (kind) {
    case "heart":
      return <path d="M0 22s-26-15-26-34a14 14 0 0 1 26-8 14 14 0 0 1 26 8c0 19-26 34-26 34Z" fill={color} />;
    case "flower":
      return (
        <g fill={color}>
          {[0, 72, 144, 216, 288].map((d) => (
            <ellipse key={d} cx="0" cy="-15" rx="10" ry="15" transform={`rotate(${d})`} />
          ))}
          <circle r="8" fill="#FBF6F0" />
        </g>
      );
    case "bow":
      return (
        <g transform="translate(0 0)">
          <BowPaths width={92} />
        </g>
      );
    default:
      return <path d="m0-28 8 18 20 2-15 13 5 20L0 15l-18 10 5-20-15-13 20-2Z" fill={color} />;
  }
}

export function PostIllustration({ seed, className = "" }: { seed: string; className?: string }) {
  const h = hash(seed);
  const pal = PALETTES[h % PALETTES.length]!;
  const pattern = PATTERNS[(h >> 3) % PATTERNS.length]!;
  const motif = MOTIFS[(h >> 6) % MOTIFS.length]!;
  const id = `p${h.toString(36)}`;

  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <pattern id={id} width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill={pal.bg} />
          {pattern === "stripes" && <rect width="12" height="24" fill={pal.fg} />}
          {pattern === "gingham" && (
            <>
              <rect width="12" height="24" fill={pal.fg} opacity=".55" />
              <rect width="24" height="12" fill={pal.fg} opacity=".55" />
            </>
          )}
          {pattern === "dots" && (
            <>
              <circle cx="6" cy="6" r="3" fill={pal.fg} />
              <circle cx="18" cy="18" r="3" fill={pal.fg} />
            </>
          )}
          {pattern === "hearts" && (
            <path d="M12 17s-6-3.6-6-8a3.2 3.2 0 0 1 6-1.6A3.2 3.2 0 0 1 18 9c0 4.4-6 8-6 8Z" fill={pal.fg} />
          )}
        </pattern>
      </defs>
      <rect width="400" height="300" fill={`url(#${id})`} />
      <circle cx="200" cy="150" r="62" fill="#FBF6F0" opacity=".9" />
      <circle cx="200" cy="150" r="54" fill="none" stroke={pal.motif} strokeDasharray="3 5" strokeWidth="1.5" />
      <g transform="translate(200 154)">
        <Motif kind={motif} color={pal.motif} />
      </g>
    </svg>
  );
}

export function PostCover({
  coverUrl,
  seed,
  className = "",
  alt = "",
}: {
  coverUrl: string | null;
  seed: string;
  className?: string;
  alt?: string;
}) {
  if (coverUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={coverUrl} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  }
  return <PostIllustration seed={seed} className={className} />;
}
