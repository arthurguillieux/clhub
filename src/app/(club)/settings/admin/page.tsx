import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";
import { isAdminModeActive } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { Card } from "@/core/ui/components/Card";
import { SettingsHead } from "../SettingsRow";
import { AdminCodeForm } from "./AdminCodeForm";

export const metadata: Metadata = { title: "Mode admin" };

/** The admin mode's door for admins, without the logo's three taps. Members don't know it exists. */
export default async function AdminEntryPage() {
  const session = await getSession();
  if (!session || session.member.role !== "admin") notFound();
  if (await isAdminModeActive()) redirect("/admin");
  return (
    <Container size="sm">
      <SettingsHead title="Mode admin">Le code admin, et tu entres dans la partie admin.</SettingsHead>
      <Card className="mt-6 p-5">
        <AdminCodeForm />
      </Card>
    </Container>
  );
}
