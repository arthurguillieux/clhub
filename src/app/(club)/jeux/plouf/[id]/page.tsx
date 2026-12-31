import type { Metadata } from "next";
import { getSession } from "@/core/auth/session";
import { listMembers } from "@/modules/members/data/members";
import { PloufGame } from "./PloufGame";

export const metadata: Metadata = { title: "Plouf !" };

/** A game of « Plouf ! »: the page comes in by itself once it is there (PloufGame), never while it is only being fetched ahead. */
export default async function PloufRoom({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session, members] = await Promise.all([params, getSession(), listMembers()]);
  return <PloufGame key={id} id={id} members={members.filter((m) => m.id !== session!.member.id).map((m) => ({ id: m.id, name: m.name }))} />;
}
