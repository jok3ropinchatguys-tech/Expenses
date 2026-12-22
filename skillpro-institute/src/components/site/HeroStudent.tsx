const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Hero photo supplied by the institute owner, with our own caption card laid over the original badge. */
export function HeroStudent() {
  return (
    <div className="relative mx-auto w-full max-w-sm">
      <div aria-hidden="true" className="absolute -inset-3 rounded-[2rem] bg-accent/20 blur-2xl" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${base}/hero/student.webp`} alt="Smiling student resting her chin on her hand beside a laptop" width={410} height={414} fetchPriority="high" decoding="async" className="relative block h-auto w-full rounded-[1.75rem] ring-1 ring-[#d4b483]/60 shadow-[0_24px_60px_-24px_rgba(11,47,107,0.45)]" />
      <div className="float-y absolute left-[64%] top-[33%] flex w-[34%] flex-col justify-center rounded-2xl bg-[#ffffff] px-2.5 py-2 shadow-[0_10px_24px_-10px_rgba(11,47,107,0.4)]" style={{ minHeight: "27%" }}>
        <span aria-hidden="true" className="absolute -right-2 -top-2 grid h-6 w-6 place-content-center rounded-full bg-brand text-[#111827]">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M12 21s-7.5-4.6-9.5-9.2C1.2 8.6 3 5.5 6.2 5.5c2 0 3.2 1.1 3.8 2.2.6-1.1 1.8-2.2 3.8-2.2 3.2 0 5 3.1 3.7 6.3C19.5 16.4 12 21 12 21z" /></svg>
        </span>
        <p className="font-display text-[0.95rem] font-extrabold leading-tight text-[#0b2f6b]">Practical</p>
        <p className="mt-0.5 text-[0.68rem] font-semibold leading-tight text-[#263449]">hands-on training</p>
      </div>
    </div>
  );
}
