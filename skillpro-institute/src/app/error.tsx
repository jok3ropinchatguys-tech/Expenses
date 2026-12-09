"use client";

export default function GlobalError({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  const detail = [error?.name, error?.message].filter(Boolean).join(": ").slice(0, 240);
  return (
    <div className="wrap py-24">
      <h1 className="max-w-[20ch]">Something went wrong</h1>
      <p className="mt-4 max-w-[50ch] text-lg">We could not load this page. Reloading usually fixes it.</p>
      <button type="button" onClick={() => window.location.reload()} className="btn btn-primary mt-8">Reload page</button>
      {detail && <p className="mt-8 max-w-[70ch] break-words text-xs text-muted">Details: {detail}</p>}
    </div>
  );
}
