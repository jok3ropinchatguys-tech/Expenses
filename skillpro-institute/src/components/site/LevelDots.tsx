/** Level indicator: filled dots up to the current level, like the reference dashboards. */
export function LevelDots({ level, total }: { level: number; total: number }) {
  return (
    <span className="inline-flex items-center gap-1.5" role="img" aria-label={`Level ${level} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} aria-hidden="true" className={`h-2 w-2 rounded-full ${i < level ? "bg-brand shadow-[0_0_8px_rgba(212,180,131,0.8)]" : "bg-white/20"}`} />
      ))}
    </span>
  );
}
