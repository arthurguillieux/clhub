import Link from "next/link";

/** One line of Paramètres: what it is, a few words of what's inside, a chevron. Grouped in a card like a phone's settings. */
export function SettingsRow({ href, label, hint, icon }: { href: string; label: string; hint?: string; icon: string }) {
  return (
    <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:outline-none">
      <span aria-hidden="true" className="w-6 shrink-0 text-center text-lg">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{label}</span>
        {hint && <span className="block truncate text-xs text-muted">{hint}</span>}
      </span>
      <span aria-hidden="true" className="text-muted">
        ›
      </span>
    </Link>
  );
}

export function SettingsGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="mt-6" aria-label={label}>
      <h2 className="px-1 text-xs font-semibold tracking-[0.14em] text-muted uppercase">{label}</h2>
      <div className="mt-2 divide-y divide-line-soft overflow-hidden rounded-card border border-line bg-surface">{children}</div>
    </section>
  );
}

/** A settings sub-page's head: back to Paramètres, then its title. */
export function SettingsHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div>
      <Link href="/settings" className="text-sm font-medium text-muted hover:text-ink">
        ← Paramètres
      </Link>
      <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
      {children && <p className="mt-1 text-sm text-muted">{children}</p>}
    </div>
  );
}
