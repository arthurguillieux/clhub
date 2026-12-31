import type { Notification } from "@/core/db/schema";
import { formatFrench, type CalendarDate } from "@/core/date";
import { offerSentence } from "@/modules/lettre/domain/letter";
import { DUEL_GAMES, isDuelGame } from "@/modules/duel/domain/engine";

/**
 * What a notification says and where it leads — one wording for the home page's « Pour toi » and
 * for the phone's notifications.
 */
/** Where a notification leads, for those that lead somewhere. */
export function notificationHref(n: Notification): string | null {
  const code = (n.payload as { code?: unknown }).code;
  if (n.kind === "bug.report") return "/admin/bugs";
  if (n.kind === "announcement.sent") return "/admin/annonce";
  if (n.kind === "library.imported" || n.kind === "library.crossing") return "/bibliotheque";
  const nightDay = (n.payload as { eventDate?: unknown }).eventDate;
  if (n.kind === "jeux.bring" && typeof nightDay === "string" && /^\d{4}-\d{2}-\d{2}$/.test(nightDay)) return `/agenda?month=${nightDay}`;
  const askedId = (n.payload as { recoId?: unknown }).recoId;
  if (n.kind === "library.ask" && typeof askedId === "string" && /^[0-9a-f-]{36}$/i.test(askedId)) return `/recos/${askedId}`;
  const loanSlug = (n.payload as { slug?: unknown }).slug;
  if (n.kind === "booking.last-day" || n.kind === "booking.last-day-owner" || n.kind === "booking.dates-proposed") return "/pretotheque/mine";
  if (["booking.requested", "booking.auto-approved", "booking.home-answered", "booking.approved"].includes(n.kind)) return "/pretotheque/mine";
  if ((n.kind === "booking.dates-changed-by-owner" || n.kind === "booking.proposal-accepted" || n.kind === "booking.proposal-refused") && typeof loanSlug === "string" && /^[a-z0-9-]{1,120}$/i.test(loanSlug)) return `/pretotheque/${loanSlug}`;
  const helpId = (n.payload as { requestId?: unknown }).requestId;
  if (n.kind.startsWith("help.") && typeof helpId === "string" && /^[0-9a-f-]{36}$/i.test(helpId)) return `/pretotheque/coup-de-main/${helpId}`;
  const perudoId = (n.payload as { perudoId?: unknown }).perudoId;
  if (n.kind.startsWith("perudo.") && typeof perudoId === "string" && /^[0-9a-f-]{36}$/i.test(perudoId)) return `/jeux/perudo/${perudoId}`;
  const waterGame = (n.payload as { gameId?: unknown }).gameId;
  if (n.kind === "plouf.invited" && typeof waterGame === "string" && /^[0-9a-f-]{36}$/i.test(waterGame)) return `/jeux/plouf/${waterGame}`;
  const duelId = (n.payload as { duelId?: unknown }).duelId;
  if (n.kind.startsWith("duel.") && typeof duelId === "string" && /^[0-9a-f-]{36}$/i.test(duelId)) return `/jeux/duel/${duelId}`;
  const arcadeGame = (n.payload as { gameId?: unknown }).gameId;
  if (n.kind === "arcade.dethroned" && typeof arcadeGame === "string" && /^[a-z0-9-]{1,40}$/.test(arcadeGame)) return `/jeux/arcade/${arcadeGame}#classements`;
  if (n.kind === "household.invited") return "/settings/foyer";
  if (n.kind === "household.joined") return "/bibliotheque";
  const listingId = (n.payload as { listingId?: unknown }).listingId;
  if (n.kind.startsWith("don.") && typeof listingId === "string" && /^[0-9a-f-]{36}$/i.test(listingId)) return `/dons/${listingId}`;
  const homeId = (n.payload as { homeId?: unknown }).homeId;
  if (n.kind === "village.note" && typeof homeId === "string" && /^[0-9a-f-]{36}$/i.test(homeId)) return `/village?chez=${homeId}&mot=1`;
  const workId = (n.payload as { workId?: unknown }).workId;
  if (n.kind === "village.museum" && typeof workId === "string" && /^[0-9a-f-]{36}$/i.test(workId)) return `/village?cadre=${workId}`;
  if (n.kind === "village.chest") return "/village?coffre=1";
  if (n.kind === "village.light") return "/village";
  if (n.kind === "village.bottle") return "/village?bouteilles=1";
  if (n.kind === "village.midnight") return "/village?minuit=1";
  if (n.kind === "village.moment" || n.kind === "village.choose") return "/village?voile=1";
  const byId = (n.payload as { byId?: unknown }).byId;
  if (n.kind === "village.wave") return typeof byId === "string" && /^[0-9a-f-]{36}$/i.test(byId) ? `/membres/${byId}` : null;
  const announcementPath = (n.payload as { path?: unknown }).path;
  if (n.kind === "club.announcement") return typeof announcementPath === "string" && /^\/[^\s]{0,199}$/.test(announcementPath) ? announcementPath : null;
  const birthdayId = (n.payload as { birthdayId?: unknown }).birthdayId;
  if (n.kind.startsWith("birthday.") && typeof birthdayId === "string" && /^[0-9a-f-]{36}$/i.test(birthdayId)) return `/celebrer/anniversaires/${birthdayId}`;
  const nyeCode = (n.payload as { code?: unknown }).code;
  if (n.kind.startsWith("nye.") && typeof nyeCode === "string" && /^[A-Z0-9]{6}$/.test(nyeCode)) return `/celebrer/nouvel-an/${nyeCode}`;
  const recoId = (n.payload as { recoId?: unknown }).recoId;
  if (n.kind.startsWith("reco.") && typeof recoId === "string" && /^[0-9a-f-]{36}$/i.test(recoId)) return `/recos/${recoId}`;
  const mealId = (n.payload as { mealId?: unknown }).mealId;
  if (n.kind.startsWith("meal.") && typeof mealId === "string" && /^[0-9a-f-]{36}$/i.test(mealId)) return `/repas/${mealId}`;
  return n.kind.startsWith("lettre.") && typeof code === "string" && /^[A-Z0-9]{6}$/.test(code) ? `/lettre/${code}/panneau` : null;
}

export function describeNotification(n: Notification): string {
  switch (n.kind) {
    case "club.announcement":
      return `📣 ${String((n.payload as { text?: unknown }).text ?? "Un mot des admins.")}`;
    case "village.chest":
      return `🧰 Un coffre t'attend devant chez toi, au village : « ${String((n.payload as { title?: unknown }).title ?? "Surprise")} ».`;
    case "village.midnight":
      return "🎆 Bientôt minuit ! Tout le club t'attend dans l'Agora pour le compte à rebours.";
    case "village.moment":
      return "💜 Quel moment féministe t'a le plus marquée : une femme, un évènement, d'hier ou de cette année ? Deux tableaux seront dévoilés le 8 mars dans l'aile de Sekhmet. Propose le tien.";
    case "village.choose":
      return "💜 Le 8 mars approche : il reste un voile sans tableau dans ton couloir. Les propositions t'attendent.";
    case "village.wave": {
      const { byName, text } = n.payload as { byName?: unknown; text?: unknown };
      return typeof text === "string" ? `💬 ${String(byName ?? "Quelqu'un")} t'a dit : « ${text} »` : `👋 ${String(byName ?? "Quelqu'un")} t'a fait coucou.`;
    }
    case "village.museum":
      return `🖼️ ${String((n.payload as { byName?: unknown }).byName ?? "Quelqu'un")} a laissé un mot sous « ${String((n.payload as { title?: unknown }).title ?? "ton cadre")} », au musée.`;
    case "village.light":
      return `🪷 ${String((n.payload as { byName?: unknown }).byName ?? "Quelqu'un")} a déposé une lumière pour toi, sur l'eau de la Source. Elle t'attend dans l'aile de Sekhmet, à l'Agora.`;
    case "village.bottle":
      return `🍾 ${String((n.payload as { byName?: unknown }).byName ?? "Quelqu'un")} a repêché ta bouteille et t'a répondu.`;
    case "village.note":
      return `📌 ${String((n.payload as { byName?: unknown }).byName ?? "Quelqu'un")} t'a laissé un mot, au village.`;
    case "don.broadcast": {
      const p = n.payload as { by?: string; title?: string };
      return `🎁 ${p.by ?? "Quelqu'un"} propose « ${p.title ?? "?"} » dans les Cabanes à dons.`;
    }
    case "announcement.sent":
      return String((n.payload as { text?: unknown }).text ?? "📣 Annonce envoyée.");
    case "household.invited":
      return `🏠 ${String((n.payload as { by?: unknown }).by ?? "Quelqu'un")} te propose de vivre ensemble au CLHUB : une seule bibliothèque et un seul garage pour ce que vous avez à la maison.`;
    case "household.joined":
      return `🏠 ${String((n.payload as { by?: unknown }).by ?? "Quelqu'un")} a dit oui : votre bibliothèque et votre garage sont communs.`;
    case "jeux.bring": {
      const p = n.payload as { by?: string; titles?: string[]; eventDate?: string };
      const games = (p.titles ?? []).map((t) => `« ${t} »`).join(" et ");
      const day = typeof p.eventDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.eventDate) ? ` le ${formatFrench(p.eventDate as CalendarDate)}` : "";
      return `🎲 ${p.by ?? "Quelqu'un"} prépare une soirée jeux${day} et compte sur toi pour apporter ${games || "un jeu"}.`;
    }
    case "library.crossing":
      return String((n.payload as { text?: unknown }).text ?? "📚 Un livre de ta liste est chez quelqu'un du club.");
    case "library.ask": {
      const p = n.payload as { by?: string; title?: string };
      return `📚 ${p.by ?? "Quelqu'un"} aimerait t'emprunter « ${p.title ?? "un livre"} ».`;
    }
    case "library.imported":
      return String((n.payload as { text?: unknown }).text ?? "📚 Ton import Babelio est fini.");
    case "invitation.accepted": {
      const p = n.payload as { newMemberName?: string; newMemberNumber?: number };
      return `${p.newMemberName ?? "Quelqu'un"} a rejoint le club grâce à toi (membre #${p.newMemberNumber ?? "?"})`;
    }
    case "booking.requested": {
      const p = n.payload as { itemName?: string };
      return `Une demande de prêt pour ${p.itemName ?? "un objet"} attend ta validation.`;
    }
    case "booking.auto-approved": {
      const p = n.payload as { itemName?: string };
      return `${p.itemName ?? "Un objet"} vient d'être réservé automatiquement.`;
    }
    case "booking.approved": {
      const p = n.payload as { itemName?: string };
      return `Ta demande pour ${p.itemName ?? "un objet"} a été acceptée !`;
    }
    case "booking.home-answered": {
      const p = n.payload as { itemName?: string; by?: string; borrowerName?: string; accepted?: boolean };
      return `🏠 ${p.by ?? "Quelqu'un de chez toi"} a ${p.accepted ? "accepté" : "refusé"} la demande de ${p.borrowerName ?? "quelqu'un"} pour ${p.itemName ?? "un objet"}.`;
    }
    case "booking.rejected": {
      const p = n.payload as { itemName?: string };
      return `Ta demande pour ${p.itemName ?? "un objet"} a été refusée.`;
    }
    case "booking.cancelled": {
      const p = n.payload as { itemName?: string };
      return `Une demande pour ${p.itemName ?? "un objet"} a été annulée.`;
    }
    case "booking.picked-up": {
      const p = n.payload as { itemName?: string };
      return `${p.itemName ?? "Ton objet"} a été récupéré par l'emprunteur.`;
    }
    case "booking.returned": {
      const p = n.payload as { itemName?: string };
      return `${p.itemName ?? "Ton objet"} a été rendu.`;
    }
    case "item.issue-reported": {
      const p = n.payload as { itemName?: string; note?: string };
      return `Un problème a été signalé sur ${p.itemName ?? "un objet"}${p.note ? ` : « ${p.note} »` : ""}.`;
    }
    case "booking.expired": {
      const p = n.payload as { itemName?: string };
      return `Ta demande pour ${p.itemName ?? "un objet"} a expiré, faute de réponse à temps — retente si besoin.`;
    }
    case "booking.dates-changed": {
      const p = n.payload as { itemName?: string; startDate?: string; endDate?: string };
      const dates =
        p.startDate && p.endDate
          ? ` (${formatFrench(p.startDate as CalendarDate)} → ${formatFrench(p.endDate as CalendarDate)})`
          : "";
      return `Les dates d'un emprunt de ${p.itemName ?? "un objet"} ont changé${dates} — la demande repasse en attente de ta validation.`;
    }
    case "meal.removed":
    case "nye.removed":
    case "don.removed":
    case "help.removed":
      return String((n.payload as { text?: unknown }).text ?? "Quelque chose à quoi tu participais a été supprimé.");
    case "help.asked":
    case "help.offer":
    case "help.picked":
    case "help.closed":
    case "help.released":
    case "help.reminder":
      return String((n.payload as { text?: unknown }).text ?? "🤝 Un coup de main dans la Prêtothèque.");
    case "duel.invited":
    case "duel.accepted":
    case "duel.declined":
    case "duel.turn":
    case "duel.over": {
      const p = n.payload as { by?: string; game?: string; result?: string };
      const by = p.by ?? "Quelqu'un";
      const game = isDuelGame(p.game) ? DUEL_GAMES[p.game].at : "au duel";
      if (n.kind === "duel.invited") return `⚔️ ${by} te défie ${game}. Relève le défi !`;
      if (n.kind === "duel.accepted") return `⚔️ ${by} relève ton défi ${game} : c'est à toi de jouer.`;
      if (n.kind === "duel.declined") return `⚔️ ${by} a refusé ton défi ${game}.`;
      if (n.kind === "duel.turn") return `⚔️ ${by} a joué ${game} : c'est à toi.`;
      if (p.result === "won-resigned") return `⚔️ ${by} abandonne ${game} : tu as gagné !`;
      return p.result === "draw" ? `⚔️ Match nul ${game} contre ${by}.` : `⚔️ ${by} gagne ${game}. La revanche ?`;
    }
    case "plouf.invited":
      return `💦 ${(n.payload as { by?: string }).by ?? "Quelqu'un"} t'attend pour une bataille d'eau. Viens vite, ça va mouiller !`;
    case "perudo.invited": {
      const p = n.payload as { by?: string; players?: number };
      return `🎲 ${p.by ?? "Quelqu'un"} t'invite à une table de Perudo${p.players ? ` (${p.players} joueurs)` : ""}. Viens secouer ton gobelet !`;
    }
    case "perudo.accepted":
      return `🎲 ${(n.payload as { by?: string }).by ?? "Quelqu'un"} a rejoint ta table de Perudo.`;
    case "perudo.declined":
      return `🎲 ${(n.payload as { by?: string }).by ?? "Quelqu'un"} ne vient pas à ta table de Perudo.`;
    case "perudo.started":
      return `🎲 La partie de Perudo de ${(n.payload as { by?: string }).by ?? "Quelqu'un"} commence : tu es à la table.`;
    case "perudo.turn":
      return `🎲 ${(n.payload as { by?: string }).by ?? "Quelqu'un"} a joué au Perudo : c'est à toi.`;
    case "perudo.over":
      return (n.payload as { result?: string }).result === "won" ? "🎲 Perudo : dernier en vie, tu as gagné la partie !" : "🎲 La partie de Perudo est finie : tu n'as plus de dés. La revanche ?";
    case "arcade.dethroned": {
      const p = n.payload as { game?: string; byName?: string; score?: string };
      return `👑 ${p.byName ?? "Quelqu'un"} vient de te prendre la 1re place du ${p.game ?? "jeu"}${p.score ? ` (${p.score})` : ""}. Reprends ta couronne !`;
    }
    case "booking.last-day": {
      const p = n.payload as { itemName?: string };
      return `⏰ C'est le dernier jour pour ${p.itemName ?? "ton emprunt"} : pense à le rendre, ou demande à prolonger.`;
    }
    case "booking.last-day-owner": {
      const p = n.payload as { itemName?: string; borrowerName?: string };
      return `⏰ ${p.borrowerName ?? "L'emprunteur"} doit te rendre ${p.itemName ?? "ton objet"} aujourd'hui.`;
    }
    case "booking.dates-proposed": {
      const p = n.payload as { itemName?: string; borrowerName?: string; startDate?: string; endDate?: string; active?: boolean };
      const dates = p.startDate && p.endDate ? ` du ${formatFrench(p.startDate as CalendarDate)} au ${formatFrench(p.endDate as CalendarDate)}` : "";
      return `📅 ${p.borrowerName ?? "L'emprunteur"} te propose ${p.active ? "de prolonger" : "de changer les dates de"} ${p.itemName ?? "ton objet"}${dates} : à toi de dire oui ou non.`;
    }
    case "booking.dates-changed-by-owner": {
      const p = n.payload as { itemName?: string; startDate?: string; endDate?: string };
      const dates = p.startDate && p.endDate ? ` : du ${formatFrench(p.startDate as CalendarDate)} au ${formatFrench(p.endDate as CalendarDate)}` : "";
      return `📅 Le propriétaire a changé les dates de ton emprunt de ${p.itemName ?? "l'objet"}${dates}.`;
    }
    case "booking.proposal-accepted": {
      const p = n.payload as { itemName?: string; startDate?: string; endDate?: string };
      const dates = p.startDate && p.endDate ? ` : du ${formatFrench(p.startDate as CalendarDate)} au ${formatFrench(p.endDate as CalendarDate)}` : "";
      return `✅ Ta demande de nouvelles dates pour ${p.itemName ?? "l'objet"} est acceptée${dates}.`;
    }
    case "booking.proposal-refused": {
      const p = n.payload as { itemName?: string; startDate?: string; endDate?: string };
      const dates = p.startDate && p.endDate ? ` : ton prêt reste du ${formatFrench(p.startDate as CalendarDate)} au ${formatFrench(p.endDate as CalendarDate)}` : "";
      return `Les nouvelles dates pour ${p.itemName ?? "l'objet"} n'ont pas pu être acceptées${dates}.`;
    }
    case "booking.owner-cancelled": {
      const p = n.payload as { itemName?: string; reason?: string };
      return `${p.itemName ?? "Un objet"} n'est plus dans la Prêtothèque${p.reason === "retired" ? " : son propriétaire l'a retiré" : ""} — ta réservation est annulée.`;
    }
    case "booking.pickup-reminder": {
      const p = n.payload as { itemName?: string; startDate?: string };
      const dateLabel = p.startDate ? ` (${formatFrench(p.startDate as CalendarDate)})` : "";
      return `Récupération de ${p.itemName ?? "ton emprunt"} demain${dateLabel} !`;
    }
    case "wanted.group-buy": {
      const p = n.payload as { title?: string; interestCount?: number };
      return `On est ${p.interestCount ?? "plusieurs"} intéressés par « ${p.title ?? "?"} » — on l'achète ensemble ?`;
    }
    case "waitlist.available": {
      const p = n.payload as { itemName?: string; startDate?: string; endDate?: string };
      const dates =
        p.startDate && p.endDate
          ? ` (${formatFrench(p.startDate as CalendarDate)} → ${formatFrench(p.endDate as CalendarDate)})`
          : "";
      return `${p.itemName ?? "L'objet"} attendu s'est libéré${dates} — retente ta demande !`;
    }
    case "achievement.unlocked": {
      const p = n.payload as { name?: string; icon?: string };
      return `${p.icon ?? "🏅"} Nouvel écusson débloqué : ${p.name ?? "?"} !`;
    }
    case "menu.response": {
      const p = n.payload as { memberName?: string };
      return `${p.memberName ?? "Quelqu'un"} vient à ton repas.`;
    }
    case "meal.response": {
      const p = n.payload as { name?: string; title?: string };
      return `🍽️ ${p.name ?? "Quelqu'un"} vient à ton potluck « ${p.title ?? "?"} ».`;
    }
    case "birthday.invited":
    case "birthday.chosen":
    case "birthday.bought": {
      const p = n.payload as { text?: string; name?: string };
      return `🎂 ${p.text ?? `Anniversaire de ${p.name ?? "?"}`}`;
    }
    case "nye.invited":
    case "nye.news":
    case "nye.request":
    case "nye.reminder": {
      const p = n.payload as { text?: string; title?: string };
      return `🥂 ${p.text ?? p.title ?? "Un nouvel an"}`;
    }
    case "meal.invited":
    case "meal.nudge":
    case "meal.reminder": {
      const p = n.payload as { text?: string; title?: string };
      return `🍽️ ${p.text ?? p.title ?? "Un potluck"}`;
    }
    case "reco.voice": {
      const p = n.payload as { by?: string; title?: string };
      return `📚 ${p.by ?? "Quelqu'un"} recommande aussi « ${p.title ?? "?"} ».`;
    }
    case "reco.comment": {
      const p = n.payload as { by?: string; title?: string };
      return `💬 ${p.by ?? "Quelqu'un"} a commenté la reco « ${p.title ?? "?"} ».`;
    }
    case "don.interest": {
      const p = n.payload as { memberName?: string; title?: string };
      return `${p.memberName ?? "Quelqu'un"} est intéressé·e par ton annonce « ${p.title ?? "?"} ».`;
    }
    case "lettre.entrusted": {
      const p = n.payload as { text?: string };
      return `🔑 ${p.text ?? "Du nouveau sur une lettre confiée"}`;
    }
    case "lettre.offer":
    case "lettre.withdraw": {
      const p = n.payload as { name?: string; giftTitle?: string; childName?: string; amountCents?: number | null; by?: string | null };
      return offerSentence({
        type: n.kind === "lettre.offer" ? "offer" : "withdraw",
        name: p.name ?? "Quelqu'un",
        giftTitle: p.giftTitle ?? "?",
        childName: p.childName ?? "l'enfant",
        amountCents: typeof p.amountCents === "number" ? p.amountCents : null,
        by: typeof p.by === "string" ? p.by : null,
      });
    }
    case "bug.report": {
      const p = n.payload as { name?: string; page?: string | null; excerpt?: string };
      return `🐞 ${p.name ?? "Un membre"} signale un bug${p.page ? ` sur ${p.page}` : ""} : « ${p.excerpt ?? "…"} »`;
    }
    case "don.reserved": {
      const p = n.payload as { title?: string };
      return `« ${p.title ?? "?"} » a été réservé pour toi — contacte le donateur pour récupérer !`;
    }
    default:
      return n.kind;
  }
}
