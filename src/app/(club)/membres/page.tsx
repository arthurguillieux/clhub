import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { listMembers } from "@/modules/members/data/members";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { MemberList } from "./MemberList";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Membres" };

export default async function MembresPage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx

  const members = await listMembers();

  return (
    <Container>
      <PageTitle>Membres</PageTitle>
      <p className="mt-2 text-sm text-muted">
        {members.length} {members.length > 1 ? "membres" : "membre"} au club.{" "}
        <Link href="/invite" className="text-primary underline underline-offset-2">
          Inviter quelqu&apos;un
        </Link>
      </p>

      <MemberList members={members} />

      {/* The year in review: a line that says what it is. */}
      <Link href="/wrapped" className="group mt-8 flex items-center justify-between gap-4 py-2">
        <span>
          <span className="glow-text-primary block font-display text-xl font-extrabold tracking-tight text-primary group-hover:underline">CLHUB Wrapped</span>
          <span className="block text-sm text-muted">L&apos;année du club en un coup d&apos;œil.</span>
        </span>
        <span aria-hidden="true" className="text-2xl text-muted">
          →
        </span>
      </Link>
    </Container>
  );
}
