import { FeeButton } from "@/components/site/FeeButton";
import Link from "next/link";
import type { ReactNode } from "react";
import type { PublicFee } from "@/lib/types";
import { formatDate, formatMoney } from "@/lib/format";

export function SectionLabel({ n, children }: { n?: string; children: ReactNode }) {
  return (
    <p className="folio">
      {n && <span aria-hidden="true">{n}</span>}
      <span>{children}</span>
    </p>
  );
}

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((it, i) => (
          <li key={it.name} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {it.href ? (
              <Link href={it.href} className="text-muted underline-offset-4 hover:underline">
                {it.name}
              </Link>
            ) : (
              <span aria-current="page" className="font-semibold text-navy">
                {it.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Public fee presentation. Never shows 0, placeholders, or a strike-through without a real original price. */
/** Prices are intentionally not shown on the public site; courses show an enquiry prompt instead. */
export function Fee(_props: { fee?: PublicFee; size?: "sm" | "md" | "lg"; showNote?: boolean; course?: { slug: string; title: string } }) {
  return null;
}

export function FeeInline(_props: { fee?: PublicFee; course?: { slug: string; title: string } }) {
  return <span className="text-sm font-semibold text-brand">Enquire →</span>;
}

export function JsonLd({ data }: { data: unknown }) {
  // "<" is escaped so content can never close the script element.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function FaqList({ items, headingLevel = 3 }: { items: { id: string; question: string; answer: string }[]; headingLevel?: 2 | 3 }) {
  const H = `h${headingLevel}` as "h2" | "h3";
  return (
    <div className="divide-y divide-rule border-y border-rule">
      {items.map((f) => (
        <details key={f.id} className="group py-4">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
            <H className="!text-base !font-bold sm:!text-[1.05rem]">{f.question}</H>
            <span aria-hidden="true" className="mt-0.5 font-display text-xl leading-none text-brand group-open:hidden">+</span>
            <span aria-hidden="true" className="mt-0.5 hidden font-display text-xl leading-none text-brand group-open:inline">−</span>
          </summary>
          <p className="mt-3 max-w-[68ch] whitespace-pre-line">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
