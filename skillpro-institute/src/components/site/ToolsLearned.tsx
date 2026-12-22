import fs from "node:fs";
import path from "node:path";
import { toolsForCourse } from "@/lib/tools";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function logoSrc(file: string): string | null {
  for (const ext of ["svg", "png"]) {
    if (fs.existsSync(path.join(process.cwd(), "public", "logos", `${file}.${ext}`))) return `${base}/logos/${file}.${ext}`;
  }
  return null;
}

export function ToolsLearned({ slug }: { slug: string }) {
  const tools = toolsForCourse(slug);
  if (tools.length === 0) return null;
  return (
    <section aria-label="Tools you will use" className="mt-5 border-t border-rule pt-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Tools you will use</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {tools.map((t) => {
          const src = logoSrc(t.file);
          return (
            <li key={t.name} className="flex items-center gap-2 border border-rule bg-[#ffffff] text-[#263449] px-2.5 py-1.5 text-sm rounded-md">
              {src && /* eslint-disable-next-line @next/next/no-img-element */ <img src={src} alt="" height={20} className="h-5 w-auto max-w-24 object-contain" />}
              <span>{t.name}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted">
        Product names and logos belong to their respective owners. Skill Pro Institute is not affiliated with, endorsed or sponsored by them.
      </p>
    </section>
  );
}
