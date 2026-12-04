import type { Notification } from "@/core/db/schema";
import { formatFrench, type CalendarDate } from "@/core/date";
import { offerSentence } from "@/modules/lettre/domain/letter";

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
  if (n.kind === "household.invited") return "/settings/foyer";
  if (n.kind === "household.joined") return "/bibliotheque";
  const listingId = (n.payload as { listingId?: unknown }).listingId;
  if (n.kind.startsWith("don.") && typeof listingId === "string" && /^[0-9a-f-]{36}$/i.test(listingId)) return `/dons/${listingId}`;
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
    case "don.broadcast": {
      const p = n.payload as { by?: string; title?: string };
      return `🎁 ${p.by ?? "Quelqu'un"} propose « ${p.title ?? "?"} » dans les Cabanes à dons.`;
    }
    case "announcement.sent":
      return String((n.payload as { text?: unknown }).text ?? "📣 Annonce envoyée.");
    case "household.invited":
      return `🏠 ${String((n.payload as { by?: unknown }).by ?? "Quelqu'un")} te propose de vivre ensemble au CLHUB : une seule bibliothèque pour ce que vous avez à la maison.`;
    case "household.joined":
      return `🏠 ${String((n.payload as { by?: unknown }).by ?? "Quelqu'un")} a dit oui : votre bibliothèque est commune pour ce que vous avez à la maison.`;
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
