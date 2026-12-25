import { BowPaths } from "./BowShape";

/** Divisória decorativa: linha pontilhada com um pequeno motivo no centro. */
export function Ornament({ kind = "flower", className = "" }: { kind?: "flower" | "heart" | "bow"; className?: string }) {
  return (
    <div className={`flex items-center gap-3 text-berry ${className}`} aria-hidden="true">
      <span className="h-px flex-1 border-t border-dotted border-rose" />
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" className="shrink-0">
        {kind === "flower" && (
          <g fill="currentColor" opacity="0.85">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse key={deg} cx="12" cy="6.5" rx="3" ry="4.5" transform={`rotate(${deg} 12 12)`} />
            ))}
            <circle cx="12" cy="12" r="2.4" fill="var(--color-cream)" />
          </g>
        )}
        {kind === "heart" && (
          <path
            d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}
        {kind === "bow" && (
          <g transform="translate(12 12)">
            <BowPaths width={21} />
          </g>
        )}
      </svg>
      <span className="h-px flex-1 border-t border-dotted border-rose" />
    </div>
  );
}
