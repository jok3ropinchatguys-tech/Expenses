import Link from "next/link";
import { getPublicCategories, getSettings } from "@/lib/data";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { Markdown } from "@/lib/markdown";
import { breadcrumbLd, organizationLd, pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  title: "About the institute",
  description: "About Skill Pro Institute of Technology: what we teach, how the training works and how to reach us.",
  path: "/about",
});

export default async function AboutPage() {
  const [s, cats] = await Promise.all([getSettings(), getPublicCategories()]);
  const blocks = [
    { id: "mission", title: "Our approach", body: s.about.mission },
    { id: "learning", title: s.learningApproach.title, body: s.learningApproach.body },
    { id: "history", title: "History", body: s.about.history },
    { id: "facilities", title: "Facilities", body: s.about.facilities },
  ].filter((b) => b.body.trim());
  return (
    <div className="wrap py-12 sm:py-16">
      <JsonLd data={organizationLd(s)} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "About", path: "/about" }])} />
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "About" }]} />
      <h1 className="mt-6 max-w-[22ch]">About {s.instituteName}</h1>
      <div className="mt-6"><Markdown source={s.about.intro} className="text-lg" /></div>
      {cats.length > 0 && (
        <section className="mt-12" aria-labelledby="teach-h">
          <h2 id="teach-h">What we teach</h2>
          <ul className="mt-5 max-w-3xl divide-y divide-rule border-y border-rule">
            {cats.map((c) => (
              <li key={c.id} className="py-4"><Link href={`/categories/${c.slug}`} className="font-display text-lg font-bold">{c.name}</Link><p className="text-muted">{c.courses.map((x) => x.title).join(", ")}</p></li>
            ))}
          </ul>
        </section>
      )}
      {blocks.map((b) => (
        <section key={b.id} className="mt-12" aria-labelledby={`${b.id}-h`}>
          <h2 id={`${b.id}-h`}>{b.title}</h2>
          <div className="mt-4"><Markdown source={b.body} /></div>
        </section>
      ))}
      <p className="mt-14"><Link href="/contact" className="btn btn-primary">Contact us</Link></p>
    </div>
  );
}
