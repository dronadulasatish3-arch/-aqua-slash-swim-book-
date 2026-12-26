export function RoleBadge({ role, className = '' }: { role: 'STUDENT' | 'ADMIN'; className?: string }) {
  if (role !== 'ADMIN') return null;
  return (
    <span className={`inline-flex items-center rounded-full bg-fuchsia-600 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.18em] text-white ring-1 ring-fuchsia-400/60 ${className}`} title="Admin account">
      🛠 Admin
    </span>
  );
}

/** Dedicated Book emblem for the Swim Book inner header (replaces duplicate Aqua Slash logo). */
function SwimBookEmblem() {
  return (
    <span
      className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0ea5e9] via-[#0284c7] to-[#06214a] p-1.5 shadow-md ring-2 ring-cyan-200"
      aria-hidden
    >
      <svg viewBox="0 0 48 48" className="h-full w-full" fill="none">
        {/* Open book left & right pages */}
        <path
          d="M6 12 C12 9, 19 9, 24 13 L24 38 C19 34, 12 34, 6 37 Z"
          fill="#f8fafc"
          stroke="#06214a"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M42 12 C36 9, 29 9, 24 13 L24 38 C29 34, 36 34, 42 37 Z"
          fill="#e0f2fe"
          stroke="#06214a"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Water wave lines across pages */}
        <path d="M10 20 Q15 17 20 20" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M10 26 Q15 23 20 26" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M28 20 Q33 17 38 20" stroke="#0284c7" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M28 26 Q33 23 38 26" stroke="#38bdf8" strokeWidth="2.2" strokeLinecap="round" />
        {/* Tiny bookmark ribbon */}
        <path d="M31 10 L35 10 L35 20 L33 18 L31 20 Z" fill="#facc15" stroke="#06214a" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <SwimBookEmblem />
      <div className="leading-none text-left">
        <p className="font-display text-xl font-bold tracking-wide text-[#06214a] sm:text-2xl">
          SWIM <span className="text-sky-500">BOOK</span>
        </p>
        <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-[0.22em] text-sky-600/80">
          Aqua Slash Guide
        </p>
      </div>
    </div>
  );
}
