import { redirect } from "next/navigation";
import { getSession } from "@/core/auth/session";

/** « Mon profil » in the menu: one's own member page, whoever one is. */
export default async function MyProfilePage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  redirect(`/membres/${session.member.id}`);
}
