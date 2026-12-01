import aquaSlashLogo from '../assets/aqua-slash-logo.png';

export function RoleBadge({ role, className = '' }: { role: 'STUDENT' | 'ADMIN'; className?: string }) {
  if (role !== 'ADMIN') return null;
  return (
    <span className={`inline-flex items-center rounded-full bg-fuchsia-600 px-2 py-0.5 text-[9px] font-black uppercase tracking-[0.18em] text-white ring-1 ring-fuchsia-400/60 ${className}`} title="Admin account">
      🛠 Admin
    </span>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src={aquaSlashLogo}
        alt="Aqua Slash Swim Book logo"
        className="h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-full bg-white object-contain p-0.5 shadow-sm ring-1 ring-sky-200"
      />
      <div className="leading-none text-left">
        <p className="font-display text-xl font-bold tracking-wide text-[#06214a] sm:text-2xl">
          AQUA <span className="text-sky-500">SLASH</span>
        </p>
        <p className="mt-0.5 text-[10px] font-extrabold uppercase tracking-[0.25em] text-sky-600/80">Swim Book</p>
      </div>
    </div>
  );
}
