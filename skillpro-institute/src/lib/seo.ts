import type { Metadata } from "next";
import { siteOrigin } from "./env";
import { mediaUrl } from "./data";
import type { MediaRef, PublicCourse, SiteSettings } from "./types";
import { markdownToPlain, truncate } from "./markdown";

export const absoluteUrl = (path: string) => `${siteOrigin()}${path.startsWith("/") ? path : `/${path}`}`;

function imageFor(ref?: MediaRef, fallback?: MediaRef) {
  const path = ref?.path ?? fallback?.path;
  if (!path) return undefined;
  const url = mediaUrl(path)!;
  return url.startsWith("http") ? url : absoluteUrl(url);
}

export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  canonical?: string;
  image?: MediaRef;
  fallbackImage?: MediaRef;
  noindex?: boolean;
  type?: "website" | "article";
}): Metadata {
  const canonical = opts.canonical || absoluteUrl(opts.path);
  const img = imageFor(opts.image, opts.fallbackImage);
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical },
    robots: opts.noindex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: { title: opts.title, description: opts.description, url: canonical, type: opts.type ?? "website", ...(img ? { images: [img] } : {}) },
    twitter: { card: img ? "summary_large_image" : "summary", title: opts.title, description: opts.description, ...(img ? { images: [img] } : {}) },
  };
}

export function courseMetadata(c: PublicCourse, s: SiteSettings): Metadata {
  const description = c.seo.description || truncate(markdownToPlain(c.summary || c.description), 158);
  const title = c.seo.title || `${c.title} course`;
  return pageMetadata({
    title,
    description,
    path: `/courses/${c.slug}`,
    canonical: c.seo.canonicalUrl,
    image: c.seo.ogImage ?? c.cover,
    fallbackImage: s.seo.ogImage,
    noindex: c.seo.noindex,
  });
}

/* ---------- JSON-LD: only facts that are also visible on the page ---------- */

export function organizationLd(s: SiteSettings) {
  const sameAs = Object.values(s.social).filter(Boolean);
  const hasAddress = s.addressLine && s.city;
  return {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    "@id": absoluteUrl("/#organization"),
    name: s.instituteName,
    description: s.description,
    url: absoluteUrl("/"),
    ...(s.logo?.path ? { logo: imageFor(s.logo) } : { logo: absoluteUrl("/brand/logo-mark.png") }),
    ...(s.email ? { email: s.email } : {}),
    ...(s.phone ? { telephone: s.phone } : {}),
    ...(hasAddress
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: s.addressLine,
            addressLocality: s.city,
            ...(s.state ? { addressRegion: s.state } : {}),
            ...(s.postalCode ? { postalCode: s.postalCode } : {}),
            addressCountry: s.country === "India" ? "IN" : s.country,
          },
        }
      : {}),
    ...(sameAs.length ? { sameAs } : {}),
  };
}

export function websiteLd(s: SiteSettings) {
  return { "@context": "https://schema.org", "@type": "WebSite", "@id": absoluteUrl("/#website"), url: absoluteUrl("/"), name: s.instituteName, publisher: { "@id": absoluteUrl("/#organization") } };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function courseLd(c: PublicCourse, s: SiteSettings) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: c.title,
    description: truncate(markdownToPlain(c.summary || c.description), 300),
    url: absoluteUrl(`/courses/${c.slug}`),
    provider: { "@type": "EducationalOrganization", name: s.instituteName, url: absoluteUrl("/") },
    ...(c.fee.kind === "exact"
      ? {
          offers: {
            "@type": "Offer",
            price: c.fee.amount,
            priceCurrency: c.fee.currency,
            category: "Paid",
          },
        }
      : {}),
  };
}

export function faqLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
  };
}
