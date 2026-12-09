"use client";
import Link from "next/link";
import NumberFlow from "@number-flow/react";
import { Award, CheckCheck, Clock, Laptop } from "lucide-react";
import { motion, type Variants } from "motion/react";
import { useRef, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FeeButton } from "@/components/site/FeeButton";
import type { PublicFee } from "@/lib/types";
import { TimelineContent } from "@/components/ui/timeline-animation";

export interface PricingPlan {
  slug: string;
  name: string;
  description: string;
  amount: number | null; // null = "contact us"
  currency: string;
  featured: boolean;
  fee?: PublicFee;
  facts: { icon: "clock" | "mode" | "cert"; text: string }[];
  includes: string[];
}

const ICON = { clock: Clock, mode: Laptop, cert: Award };

function PricingSwitch({ tabs, value, onChange }: { tabs: string[]; value: number; onChange: (i: number) => void }) {
  return (
    <div className="flex justify-center">
      <div role="tablist" aria-label="Course type" className="relative z-10 flex w-fit rounded-full border border-rule bg-white p-1">
        {tabs.map((t, i) => (
          <button key={t} role="tab" aria-selected={value === i} onClick={() => onChange(i)} className={`relative z-10 h-11 rounded-full px-5 font-display text-sm font-bold transition-colors sm:px-7 ${value === i ? "text-white" : "text-muted hover:text-navy"}`}>
            {value === i && <motion.span layoutId="pricing-switch" className="absolute inset-0 rounded-full border-4 border-brand bg-gradient-to-t from-brand via-accent to-brand shadow-sm" transition={{ type: "spring", stiffness: 500, damping: 30 }} />}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const revealVariants: Variants = {
  visible: (i: number) => ({ y: 0, opacity: 1, filter: "blur(0px)", transition: { delay: i * 0.25, duration: 0.5 } }),
  hidden: { filter: "blur(8px)", y: -16, opacity: 0 },
};

export function PricingSection({ groups, note }: { groups: { label: string; plans: PricingPlan[] }[]; note?: string }) {
  const [tab, setTab] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const plans = groups[tab]?.plans ?? [];
  return (
    <section ref={ref} aria-labelledby="pricing-h" className="relative overflow-hidden bg-surface px-4 py-16 sm:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-[10%] top-0 h-full opacity-40" style={{ backgroundImage: "radial-gradient(circle at 50% 0%, #2f80ed 0%, transparent 65%)" }} />
      <div className="relative mx-auto mb-8 max-w-3xl text-center">
        <TimelineContent as="h2" animationNum={0} timelineRef={ref} customVariants={revealVariants} className="!text-3xl sm:!text-5xl">
          <span id="pricing-h">Programs and fees that fit your </span>
          <TimelineContent as="span" animationNum={1} timelineRef={ref} customVariants={revealVariants} className="inline-block rounded-xl border border-dashed border-accent bg-white px-2 py-0.5">
            goal
          </TimelineContent>
        </TimelineContent>
        <TimelineContent as="p" animationNum={2} timelineRef={ref} customVariants={revealVariants} className="mx-auto mt-4 max-w-xl text-muted">
          Pick a single skill or a combined diploma program. Fees are as entered by the institute.
        </TimelineContent>
      </div>
      <TimelineContent as="div" animationNum={3} timelineRef={ref} customVariants={revealVariants}>
        <PricingSwitch tabs={groups.map((g) => g.label)} value={tab} onChange={setTab} />
      </TimelineContent>
      <div className="relative mx-auto grid max-w-6xl gap-4 py-8 md:grid-cols-3">
        {plans.map((p, i) => (
          <TimelineContent key={p.slug} as="div" animationNum={4 + i} timelineRef={ref} customVariants={revealVariants}>
            <Card className={`relative h-full ${p.featured ? "bg-[#eef5ff] ring-2 ring-accent" : ""}`}>
              <CardHeader className="text-left">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="!text-2xl">{p.name}</h3>
                  {p.featured && <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-bold text-white">Featured</span>}
                </div>
                <p className="text-sm text-muted">{p.description}</p>
                <div className="flex items-baseline pt-2">
                  {p.amount != null ? (
                    <FeeButton fee={p.fee ?? { kind: "exact", amount: p.amount, currency: p.currency }} course={{ slug: p.slug, title: p.name }} className="px-2">
                      <NumberFlow value={p.amount} locales="en-IN" format={{ style: "currency", currency: p.currency, maximumFractionDigits: 0 }} className="font-display text-4xl font-extrabold text-navy" />
                    </FeeButton>
                  ) : (
                    <span className="font-display text-xl font-bold text-navy">Contact us for fee</span>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <Link href={`/contact?course=${p.slug}`} className={`mb-6 block w-full rounded-xl border p-3.5 text-center font-display text-lg font-bold no-underline ${p.featured ? "border-accent bg-gradient-to-t from-brand to-accent text-white shadow-lg shadow-accent/30" : "border-navy bg-gradient-to-t from-navy to-[#2c4467] text-white shadow-lg shadow-navy/25"}`}>
                  Enquire now
                </Link>
                <ul className="space-y-2 py-4">
                  {p.facts.map((f) => {
                    const Icon = ICON[f.icon];
                    return (
                      <li key={f.text} className="flex items-center gap-3 text-sm font-semibold text-ink">
                        <Icon size={18} aria-hidden="true" className="text-navy" /> {f.text}
                      </li>
                    );
                  })}
                </ul>
                {p.includes.length > 0 && (
                  <div className="border-t border-rule pt-4">
                    <h4 className="mb-3 text-base">You will cover</h4>
                    <ul className="space-y-2">
                      {p.includes.map((t) => (
                        <li key={t} className="flex items-center gap-3 text-sm text-ink">
                          <span className="grid h-6 w-6 shrink-0 place-content-center rounded-full border border-accent bg-white"><CheckCheck size={14} aria-hidden="true" className="text-accent" /></span>
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <Link href={`/courses/${p.slug}`} className="mt-5 inline-block text-sm font-bold">Full course details →</Link>
              </CardContent>
            </Card>
          </TimelineContent>
        ))}
      </div>
      {note && <p className="relative mx-auto max-w-3xl text-center text-sm text-muted">{note}</p>}
    </section>
  );
}
