import Link from "next/link";
import { requireAdmin } from "@/core/auth/admin";
import { Container } from "@/core/ui/components/Container";
import { PageTitle } from "@/core/ui/components/Heading";
import { Card } from "@/core/ui/components/Card";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  await requireAdmin();

  return (
    <Container>
      <PageTitle>Admin</PageTitle>
      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link href="/admin/membres">
          <Card className="h-full p-5 transition-colors hover:border-primary">
            <h2 className="font-display text-base font-extrabold text-ink">Membres</h2>
            <p className="mt-1 text-sm text-muted">
              Inviter par mail, voir toutes les invitations (qui a invité qui), changer un rôle, supprimer un compte.
            </p>
          </Card>
        </Link>
        <Link href="/admin/objets">
          <Card className="h-full p-5 transition-colors hover:border-primary">
            <h2 className="font-display text-base font-extrabold text-ink">Objets</h2>
            <p className="mt-1 text-sm text-muted">
              Tous les objets du club, tous propriétaires confondus — réattribuer, supprimer.
            </p>
          </Card>
        </Link>
        <Link href="/admin/bugs">
          <Card className="h-full p-5 transition-colors hover:border-primary">
            <h2 className="font-display text-base font-extrabold text-ink">Signalements</h2>
            <p className="mt-1 text-sm text-muted">Les bugs signalés par les membres, les erreurs du serveur, et le résumé à copier pour Claude.</p>
          </Card>
        </Link>
        <Link href="/admin/annonce">
          <Card className="h-full p-5 transition-colors hover:border-primary">
            <h2 className="font-display text-base font-extrabold text-ink">Envoyer une annonce</h2>
            <p className="mt-1 text-sm text-muted">Un mot à tout le club ou à quelques-uns, par mail ou en notification, avec un essai pour toi d&apos;abord.</p>
          </Card>
        </Link>
        <a href="/api/admin/livres" download>
          <Card className="h-full p-5 transition-colors hover:border-primary">
            <h2 className="font-display text-base font-extrabold text-ink">Exporter les livres du club</h2>
            <p className="mt-1 text-sm text-muted">Un fichier (CSV) avec tous les livres, films et séries des bibliothèques : leur rayon, leurs genres. Pour les trier d&apos;un coup avec Claude.</p>
          </Card>
        </a>
        <Link href="/admin/arcade">
          <Card className="h-full p-5 transition-colors hover:border-primary">
            <h2 className="font-display text-base font-extrabold text-ink">La courbe du casse-briques</h2>
            <p className="mt-1 text-sm text-muted">Durée des parties, niveau atteint, où l&apos;on s&apos;arrête : pour régler la difficulté ensemble.</p>
          </Card>
        </Link>
        <Link href="/admin/dons">
          <Card className="h-full p-5 transition-colors hover:border-primary">
            <h2 className="font-display text-base font-extrabold text-ink">Dons</h2>
            <p className="mt-1 text-sm text-muted">Gérer les catégories des Cabanes à dons.</p>
          </Card>
        </Link>
      </div>
    </Container>
  );
}
