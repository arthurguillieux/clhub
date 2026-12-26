import Link from "next/link";
import { CLUB_SECTIONS, poleById, type ClubSection, type PoleId, type SectionId } from "@/core/ui/sections";
import { SectionTitle } from "./Heading";
import { Container } from "./Container";
import { SectionTile } from "./SectionIcon";

/** A pole's header: its tile, its verb. What's in it speaks for itself. */
export function PoleHeader({ pole }: { pole: PoleId }) {
  return (
    <header className="flex items-center gap-3">
      <SectionTile id={pole} size={44} />
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink">{poleById(pole).name}</h1>
    </header>
  );
}

/**
 * A pole's page (Partager, Se retrouver): its modules in plain lines, each with a few words, and a « + » for
 * the one thing people come to do there. `groups`: the same lines under titles (the moments, the tools).
 */
export function PolePage({ pole, groups, children }: { pole: PoleId; groups?: { label: string; ids: SectionId[] }[]; children?: React.ReactNode }) {
  const p = poleById(pole);
  const modules = CLUB_SECTIONS.filter((s) => s.pole === pole && s.live && s.href);
  return (
    <Container size="md">
      <PoleHeader pole={pole} />
      {children}
      {groups ? (
        groups.map((g) => (
          <section key={g.label} aria-label={g.label} className="mt-7">
            <SectionTitle>{g.label}</SectionTitle>
            <Cards color={p.color} modules={g.ids.flatMap((id) => modules.filter((m) => m.id === id))} />
          </section>
        ))
      ) : (
        <div className="mt-6">
          <Cards color={p.color} modules={modules} />
        </div>
      )}
    </Container>
  );
}

function Cards({ modules, color }: { modules: ClubSection[]; color: string }) {
  return (
    <ul className="divide-y divide-line-soft">
      {modules.map((m) => (
        <li key={m.id} className="flex items-center gap-2">
          <Link href={m.href!} className="group flex min-w-0 flex-1 items-center gap-3.5 py-3.5">
            <SectionTile id={m.id} size={44} />
            <span className="min-w-0">
              <span className="block font-display text-lg leading-tight font-extrabold text-ink group-hover:underline">{m.name}</span>
              <span className="block text-sm text-muted">{m.line}</span>
            </span>
          </Link>
          {m.action && (
            <Link href={m.action.href} aria-label={m.action.label} title={m.action.label} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface-raised text-2xl leading-none font-semibold hover:brightness-125" style={{ color }}>
              <span aria-hidden="true">+</span>
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}
