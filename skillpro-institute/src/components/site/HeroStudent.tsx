/** Original flat illustration: a smiling student at a laptop, hand on chin, on a gold shape. Decorative. */
export function HeroStudent() {
  return (
    <div className="relative mx-auto w-full max-w-md" role="img" aria-label="Illustration of a smiling student sitting at a laptop">
      <svg viewBox="0 0 440 470" className="h-auto w-full" aria-hidden="true">
        {/* gold shape */}
        <path d="M52 262 C28 150 128 62 232 80 C338 98 412 170 390 284 C378 348 300 396 198 396 C104 396 62 340 52 262Z" fill="#F5B313" />
        <path d="M80 120 q-26 6 -34 30" stroke="#1674D1" strokeWidth="4" fill="none" strokeLinecap="round" />
        <g fill="#1674D1"><circle cx="50" cy="196" r="4" /><circle cx="66" cy="214" r="3" /><circle cx="42" cy="220" r="3" /></g>
        <g stroke="#0B2F6B" strokeWidth="4" strokeLinecap="round"><path d="M352 74 l10 -16" /><path d="M370 84 l18 -8" /><path d="M342 58 l2 -16" /></g>
        <g className="student">
          {/* torso */}
          <path d="M96 470 C96 352 148 312 220 312 C292 312 344 352 344 470Z" fill="#ffffff" />
          <path d="M190 312 q30 44 60 0" fill="#e0a982" />
          <path d="M190 312 q30 44 60 0" fill="none" stroke="#e5e7eb" strokeWidth="3" />
          {/* neck + head */}
          <rect x="203" y="262" width="34" height="54" rx="14" fill="#d79c75" />
          <ellipse cx="220" cy="206" rx="54" ry="62" fill="#e0a982" />
          {/* hair + bun */}
          <circle cx="232" cy="118" r="28" fill="#2b2118" />
          <path d="M164 206 C158 120 196 96 224 96 C258 96 288 124 280 206 C272 168 252 150 222 150 C192 150 172 168 164 206Z" fill="#2b2118" />
          {/* face */}
          <ellipse cx="200" cy="208" rx="5" ry="6" fill="#2b2118" /><ellipse cx="242" cy="208" rx="5" ry="6" fill="#2b2118" />
          <path d="M184 194 q16 -10 32 0 M228 194 q16 -10 30 0" stroke="#2b2118" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M198 240 q24 24 48 0" stroke="#fff" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M198 240 q24 24 48 0" stroke="#b3563c" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="184" cy="232" r="9" fill="#e8806a" opacity="0.35" /><circle cx="258" cy="232" r="9" fill="#e8806a" opacity="0.35" />
          {/* arm, hand on chin */}
          <path d="M316 380 C346 330 322 286 276 268" stroke="#ffffff" strokeWidth="40" fill="none" strokeLinecap="round" />
          <path d="M316 380 C346 330 322 286 276 268" stroke="#e5e7eb" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.0" />
          <ellipse cx="268" cy="258" rx="22" ry="18" fill="#e0a982" />
          <path d="M254 252 q8 -10 24 -4" stroke="#d79c75" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
        {/* laptop (lid toward viewer) */}
        <g>
          <path d="M112 470 L124 372 a14 14 0 0 1 14 -12 H302 a14 14 0 0 1 14 12 L328 470Z" fill="#cbd5e1" />
          <path d="M112 470 L124 372 a14 14 0 0 1 14 -12 H302 a14 14 0 0 1 14 12 L328 470Z" fill="url(#lid)" />
          <circle cx="220" cy="420" r="11" fill="#e2e8f0" />
          <rect x="88" y="462" width="264" height="8" rx="4" fill="#94a3b8" />
        </g>
        <defs><linearGradient id="lid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e2e8f0" /><stop offset="1" stopColor="#b6c2d2" /></linearGradient></defs>
        {/* mug */}
        <g><rect x="14" y="384" width="56" height="62" rx="10" fill="#ffffff" stroke="#e5e7eb" strokeWidth="2" /><path d="M70 398 q22 2 18 24 q-4 16 -18 14" stroke="#ffffff" strokeWidth="8" fill="none" /><rect x="26" y="404" width="30" height="5" rx="2.5" fill="#1674D1" /><rect x="26" y="416" width="22" height="5" rx="2.5" fill="#F5B313" /></g>
        {/* floating card */}
        <g className="float-y">
          <rect x="296" y="100" width="136" height="76" rx="16" fill="#ffffff" />
          <circle cx="408" cy="100" r="16" fill="#1674D1" /><path d="M408 109 l-7 -7 a4.5 4.5 0 0 1 7 -6 a4.5 4.5 0 0 1 7 6z" fill="#fff" />
          <text x="314" y="134" fontFamily="Inter,Arial,sans-serif" fontSize="22" fontWeight="800" fill="#0B2F6B">Practical</text>
          <text x="314" y="158" fontFamily="Inter,Arial,sans-serif" fontSize="12.5" fontWeight="600" fill="#263449">hands-on training</text>
        </g>
      </svg>
    </div>
  );
}
