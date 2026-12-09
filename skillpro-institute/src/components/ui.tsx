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
export function Fee({ fee, size = "md", showNote = true, course }: { fee: PublicFee; size?: "sm" | "md" | "lg"; showNote?: boolean; course?: { slug: string; title: string } }) {
  if (fee.kind === "none") return null;
  const big = size === "lg" ? "text-4xl" : size === "md" ? "text-2xl" : "text-lg";
  if (fee.kind === "enquire") {
    return (
      <div>
        <p className="font-display text-base font-bold text-navy">Contact us for fee details</p>
        {showNote && fee.note && <p className="mt-1 text-sm text-muted">{fee.note}</p>}
      </div>
    );
  }
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        {fee.kind === "starting" && <span className="text-sm font-semibold text-muted">Starting from</span>}
        {course ? (
          <FeeButton fee={fee} course={course}><span className={`num font-display font-extrabold text-navy ${big}`}>{formatMoney(fee.amount, fee.currency)}</span></FeeButton>
        ) : (
          <span className={`num font-display font-extrabold text-navy ${big}`}>{formatMoney(fee.amount, fee.currency)}</span>
        )}
        {fee.originalAmount != null && (
          <span className="num text-base text-muted">
            <span className="sr-only">Original price </span>
            <s>{formatMoney(fee.originalAmount, fee.currency)}</s>
          </span>
        )}
      </p>
      {fee.offerEndsOn && <p className="mt-1 text-sm text-muted">Offer valid until {formatDate(fee.offerEndsOn)}</p>}
      {showNote && fee.paymentInfo && <p className="mt-1 text-sm text-ink">{fee.paymentInfo}</p>}
      {showNote && fee.note && <p className="mt-1 text-sm text-muted">{fee.note}</p>}
    </div>
  );
}

/** Compact one-line fee used inside ledger rows. */
export function FeeInline({ fee, course }: { fee: PublicFee; course?: { slug: string; title: string } }) {
  if (fee.kind === "exact" || fee.kind === "starting") {
    const inner = (
      <span className="num font-display font-extrabold text-navy">
        {fee.kind === "starting" && <span className="mr-1 text-xs font-semibold text-muted">from</span>}
        {formatMoney(fee.amount, fee.currency)}
      </span>
    );
    return course ? <FeeButton fee={fee} course={course} className="px-1.5 py-0.5">{inner}</FeeButton> : inner;
  }
  if (fee.kind === "enquire") return <span className="text-sm font-semibold text-muted">Enquire for fee</span>;
  return null;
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
