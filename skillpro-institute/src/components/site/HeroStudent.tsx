/** Original flat illustration: a student with a backpack, holding a laptop. Decorative; floats gently. */
export function HeroStudent() {
  return (
    <div className="relative mx-auto w-full max-w-md" role="img" aria-label="Illustration of a smiling student with a backpack holding a laptop">
      <svg viewBox="0 0 440 480" className="h-auto w-full" aria-hidden="true">
        <circle cx="220" cy="250" r="200" fill="#e6f0fd" />
        <circle cx="220" cy="250" r="150" fill="#fff" opacity="0.7" />
        {/* ground shadow */}
        <ellipse cx="220" cy="448" rx="105" ry="12" fill="#0B2F6B" opacity="0.14" />
        <g className="student">
          {/* backpack (behind body) */}
          <rect x="150" y="190" width="140" height="150" rx="38" fill="#F5B313" />
          <rect x="176" y="268" width="88" height="54" rx="16" fill="#DCA00C" />
          <rect x="196" y="282" width="48" height="8" rx="4" fill="#FFF2CC" />
          {/* legs */}
          <rect x="178" y="330" width="40" height="104" rx="14" fill="#0B2F6B" />
          <rect x="222" y="330" width="40" height="104" rx="14" fill="#0B2F6B" />
          <path d="M170 436 h52 a8 8 0 0 1 8 8 v4 h-60z M218 436 h52 a8 8 0 0 1 8 8 v4 h-60z" fill="#263449" />
          {/* torso */}
          <rect x="164" y="188" width="112" height="160" rx="44" fill="#1674D1" />
          <path d="M200 188 q20 26 40 0" fill="#fff" opacity="0.9" />
          {/* backpack straps */}
          <path d="M186 192 q-4 70 6 128" stroke="#DCA00C" stroke-width="12" fill="none" stroke-linecap="round" />
          <path d="M254 192 q4 70 -6 128" stroke="#DCA00C" stroke-width="12" fill="none" stroke-linecap="round" />
          {/* hair back */}
          <path d="M168 96 q-14 80 6 120 q14 -8 22 -30 l8 -80z M272 96 q14 80 -6 120 q-14 -8 -22 -30 l-8 -80z" fill="#1d2733" />
          {/* neck + head */}
          <rect x="204" y="150" width="32" height="40" rx="12" fill="#d9a272" />
          <ellipse cx="220" cy="112" rx="46" ry="52" fill="#e3b088" />
          {/* hair top */}
          <path d="M172 110 q2 -62 48 -62 q48 0 48 62 q-18 -34 -48 -34 q-30 0 -48 34z" fill="#1d2733" />
          {/* face */}
          <circle cx="204" cy="118" r="4.2" fill="#1d2733" /><circle cx="236" cy="118" r="4.2" fill="#1d2733" />
          <path d="M206 136 q14 14 28 0" stroke="#1d2733" stroke-width="4" fill="none" stroke-linecap="round" />
          <circle cx="192" cy="130" r="7" fill="#f2a088" opacity="0.45" /><circle cx="248" cy="130" r="7" fill="#f2a088" opacity="0.45" />
          {/* laptop held at chest */}
          <g transform="rotate(-4 220 262)">
            <rect x="170" y="226" width="100" height="68" rx="8" fill="#263449" />
            <rect x="176" y="232" width="88" height="56" rx="4" fill="#fff" />
            <rect x="184" y="240" width="40" height="6" rx="3" fill="#1674D1" /><rect x="184" y="252" width="64" height="5" rx="2.5" fill="#cfe1fa" /><rect x="184" y="262" width="52" height="5" rx="2.5" fill="#cfe1fa" />
            <rect x="238" y="266" width="18" height="14" rx="3" fill="#F5B313" />
            <rect x="162" y="294" width="116" height="8" rx="4" fill="#94a3b8" />
          </g>
          {/* arms */}
          <path d="M170 214 q-26 44 12 84" stroke="#1674D1" stroke-width="26" fill="none" stroke-linecap="round" />
          <path d="M270 214 q26 44 -12 84" stroke="#1674D1" stroke-width="26" fill="none" stroke-linecap="round" />
          <circle cx="186" cy="296" r="13" fill="#e3b088" /><circle cx="254" cy="296" r="13" fill="#e3b088" />
        </g>
        {/* floating chips */}
        <g className="float-y"><rect x="28" y="120" width="116" height="46" rx="12" fill="#fff" /><circle cx="52" cy="143" r="12" fill="#FFF2CC" /><path d="M46 143 l5 5 l9 -10" stroke="#0B2F6B" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round" /><text x="72" y="149" fontFamily="Inter,Arial,sans-serif" fontSize="15" fontWeight="700" fill="#0B2F6B">Certified</text></g>
        <g className="float-y" style={{ animationDelay: "-1.6s" }}><rect x="300" y="86" width="116" height="46" rx="12" fill="#fff" /><rect x="314" y="108" width="10" height="14" rx="2" fill="#1674D1" /><rect x="330" y="100" width="10" height="22" rx="2" fill="#0B2F6B" /><rect x="346" y="94" width="10" height="28" rx="2" fill="#F5B313" /><text x="362" y="115" fontFamily="Inter,Arial,sans-serif" fontSize="13" fontWeight="700" fill="#0B2F6B">Skills</text></g>
        <g className="float-y" style={{ animationDelay: "-3s" }}><rect x="316" y="330" width="100" height="46" rx="12" fill="#0B2F6B" /><text x="366" y="359" textAnchor="middle" fontFamily="Inter,Arial,sans-serif" fontSize="15" fontWeight="700" fill="#fff">Practical</text></g>
      </svg>
    </div>
  );
}
