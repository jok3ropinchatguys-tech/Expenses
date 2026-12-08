"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="wrap py-24">
      <h1 className="max-w-[20ch]">Something went wrong</h1>
      <p className="mt-4 max-w-[50ch] text-lg">We could not load this page. Please try again in a moment.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-8">Try again</button>
    </div>
  );
}
