import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="wrap py-24">
      <p className="folio">404</p>
      <h1 className="max-w-[18ch]">We could not find that page</h1>
      <p className="mt-4 max-w-[50ch] text-lg">The address may have changed, or the course may no longer be listed.</p>
      <p className="mt-8 flex flex-wrap gap-3"><Link href="/courses" className="btn btn-primary">Browse courses</Link><Link href="/contact" className="btn btn-secondary">Contact us</Link></p>
    </div>
  );
}
