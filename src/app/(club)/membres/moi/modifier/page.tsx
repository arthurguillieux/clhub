import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/core/auth/session";
import { Container } from "@/core/ui/components/Container";
import { SectionTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import { PhotoInput } from "@/core/ui/components/PhotoInput";
import { RemovePhotoButton } from "./RemovePhotoButton";
import { uploadAvatar } from "../../../settings/actions";
import { ProfileForm } from "../../../settings/ProfileForm";

export const metadata: Metadata = { title: "Modifier mon profil" };

/** What others see of me — my photo, my name, my bio, my phone, my household — changed in one place. */
export default async function EditMyProfilePage() {
  const session = await getSession();
  if (!session) return null; // guarded by (club)/layout.tsx
  return (
    <Container size="sm">
      <Link href="/membres/moi" className="text-sm font-medium text-muted hover:text-ink">
        ← Mon profil
      </Link>
      <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-ink">Modifier mon profil</h1>

      <section className="mt-6">
        <SectionTitle>Ma photo</SectionTitle>
        <Card className="mt-3 p-5">
          <form action={uploadAvatar} className="flex flex-wrap items-center gap-3">
            <PhotoInput name="avatar" required />
            <button type="submit" className="min-h-11 rounded-full border border-line bg-transparent px-4 text-sm font-semibold text-ink hover:bg-surface">
              Mettre cette photo
            </button>
          </form>
          {session.user.image && (
            <div className="mt-4">
              <RemovePhotoButton />
            </div>
          )}
        </Card>
      </section>

      <section className="mt-8">
        <SectionTitle>Ce que les autres voient</SectionTitle>
        <Card className="mt-3 p-5">
          <ProfileForm name={session.user.name} bio={session.member.bio} phone={session.member.phone} birthday={session.member.birthday} householdSize={session.member.householdSize} />
        </Card>
      </section>
    </Container>
  );
}
