import { courseArt } from "@/lib/course-art";

/** Course illustration with the official tool logos shown unaltered on a white strip. Renders nothing if there is no art. */
export function CourseArt({ slug, priority = false, logos = true, className = "" }: { slug: string; priority?: boolean; logos?: boolean; className?: string }) {
  const a = courseArt(slug);
  if (!a) return null;
  return (
    <span className={`relative block aspect-video overflow-hidden bg-surface ${className}`}>
      {a.parts ? (
        <span className={`grid h-full w-full gap-0.5 ${a.parts.length > 2 ? "grid-cols-2 grid-rows-2" : "grid-cols-2"}`} role="img" aria-label={a.alt}>
          {a.parts.slice(0, 4).map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.src} src={p.src} alt="" width={640} height={360} loading={priority ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover" />
          ))}
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.src} alt={a.alt} width={1280} height={720} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : undefined} className="block h-full w-full object-cover" />
      )}
      {logos && a.logos.length > 0 && (
        <span className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] items-center gap-2 rounded-lg bg-white/95 px-2.5 py-1.5 shadow">
          {a.logos.map((l) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={l.name} src={l.src} alt={l.name} title={l.name} height={24} className="h-5 w-auto max-w-20 object-contain sm:h-6" loading={priority ? "eager" : "lazy"} />
          ))}
        </span>
      )}
    </span>
  );
}
