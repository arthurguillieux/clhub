import type { Metadata } from "next";
import { SantaScene } from "@/app/(santa)/santa/Scene";
import { getOrgView, markOrgOpened } from "@/modules/lettre/data/letters";
import { checkOrganizer } from "@/modules/lettre/host";
import { getMemberProfile } from "@/modules/members/data/members";
import { LetterPanel } from "../../[code]/panneau/LetterPanel";

// The link is the key to the letter: out of search engines, and out of the Referer sent to the shops.
export const metadata: Metadata = { title: "Lettre au Père Noël — organisation", robots: { index: false, follow: false }, referrer: "no-referrer" };

/**
 * A letter entrusted to someone outside the club: they organize it through this link, without an
 * account — that letter only, never the club's members or settings. The creator hears of the first visit.
 */
export default async function EntrustedLetterPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const check = await checkOrganizer(token);
  const entrusted = check.ok && check.role === "guest" ? check.letter : null;
  if (entrusted) await markOrgOpened(entrusted);
  const creator = entrusted ? await getMemberProfile(entrusted.hostMemberId) : null;

  return (
    <SantaScene theme="blanc" className="pb-32">
      <div className="lettre relative mx-auto max-w-2xl">
        {entrusted ? (
          <LetterPanel code={token} initialView={await getOrgView(entrusted)} isCreator={false} members={[]} guest={{ creatorName: creator?.name?.split(" ")[0] || "le CLHUB" }} />
        ) : (
          <div className="santa-panel mt-16 p-6 text-center">
            <h1 className="santa-title text-2xl">Ce lien ne mène nulle part</h1>
            <p className="mt-2 text-sm text-[var(--s-muted)]">Il a peut-être été changé ou retiré. Demande à la personne qui te l&apos;a envoyé.</p>
          </div>
        )}
      </div>
    </SantaScene>
  );
}
