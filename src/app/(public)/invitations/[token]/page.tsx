import { notFound, redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { db } from "@/core/db/client";
import { findInvitationByToken } from "@/core/auth/invitations";
import { Card } from "@/core/ui/components/Card";
import { SignInForm } from "../../sign-in/SignInForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Invitation" };

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invitation = await findInvitationByToken(token);

  if (!invitation) notFound();
  // An invitation already accepted is still the link many keep (as an icon, a bookmark): it leads
  // home when signed in, otherwise to the sign-in with the address already filled in.
  if (invitation.acceptedAt) {
    if (await getSession()) redirect("/");
    redirect(`/sign-in?email=${encodeURIComponent(invitation.email)}`);
  }
  if (invitation.expiresAt < new Date()) notFound();

  const inviterMember = await db.query.member.findFirst({
    where: (m, { eq }) => eq(m.id, invitation.invitedById),
  });
  const inviterUser = inviterMember
    ? await db.query.user.findFirst({ where: (u, { eq }) => eq(u.id, inviterMember.userId) })
    : null;

  return (
    <Card className="p-6">
      <h1 className="font-display text-xl font-extrabold text-ink">Bienvenue au club</h1>
      <p className="mt-1.5 mb-6 text-sm text-muted">
        {`${inviterUser?.name ?? "Un membre"} t'a invité·e à rejoindre le club. Confirme ton adresse pour recevoir ton lien de connexion.`}
      </p>
      <SignInForm defaultEmail={invitation.email} />
    </Card>
  );
}
