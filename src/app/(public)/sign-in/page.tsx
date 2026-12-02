import { Card } from "@/core/ui/components/Card";
import { SignInForm } from "./SignInForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Connexion" };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  // Prefilled when coming from an old invitation link (see invitations/[token]).
  const defaultEmail = typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length < 200 ? email : "";
  return (
    <Card className="p-6">
      <h1 className="font-display text-xl font-extrabold text-ink">Halte. Qui va là ?</h1>
      <p className="mt-1.5 mb-6 text-sm text-muted">
        File ton adresse mail — t&apos;as intérêt à être sur la liste. Le CLHUB n&apos;est pas ouvert à
        n&apos;importe qui.
      </p>
      <SignInForm defaultEmail={defaultEmail} />
    </Card>
  );
}
