"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Input, Label, Textarea } from "@/core/ui/components/Field";
import { AnnouncementEmail } from "@/core/mail/templates/AnnouncementEmail";
import { announceAction, type AnnounceState } from "./actions";

/** The Bibliothèque's presentation, ready to send or to rewrite (with a screenshot of one's shelves). */
const BIBLIOTHEQUE = {
  subject: "Nouveau au CLHUB : ta bibliothèque 📚",
  heading: "La Bibliothèque du CLHUB est ouverte",
  body:
    "Tout ce que tu lis, regardes, écoutes et joues, rangé sur de vraies étagères : chaque livre de dos, à la couleur de sa couverture, et ce que tu lis en ce moment posé de face.\n\n" +
    "Ajoute un livre en scannant son code-barres, ou importe d'un coup ta bibliothèque Babelio : tes statuts, tes étoiles, et les couvertures qui arrivent toutes seules. Ce que tu as chez toi file dans la Prêtothèque en un geste, et tu peux aller fouiner sur les étagères des autres pour savoir qui a quoi.\n\n" +
    "Ce que tu finis passe dans les actus du club, sauf si tu coches « Discret ».",
  path: "/bibliotheque",
  cta: "Ouvrir ma bibliothèque",
};

/** La borne d'arcade again: the games not announced yet, and above all those that nod to the members' jobs. */
const ARCADE: typeof BIBLIOTHEQUE = {
  subject: "La borne d'arcade s'est mise au travail 🕹️",
  heading: "Vos métiers ont envahi la borne",
  body:
    "La borne d'arcade a bien grandi, et surtout : plusieurs jeux parlent maintenant de nos métiers. À vous de trouver le vôtre.\n\n" +
    "Elle a aussi fait peau neuve : tous les jeux tiennent sur un seul écran, une couronne marque ceux où vous êtes n°1, et « Au hasard » choisit pour les indécis. Posez un score sur chacun d'eux et vous débloquerez des habillages, dont un façon Game Boy.\n\n" +
    "Shoot'Em Up ! Un mariage dans un jardin à la française. Photographie les invités au plus vite, jamais les serveurs, et feuillette l'album de la noce à la fin.\n\n" +
    "Beat Your Dindon. Le dindon a trouvé les clés d'une voiture électrique : trois voies, une batterie à recharger et un traiteur dans le rétroviseur.\n\n" +
    "Une journée à l'hôpital. Ça sonne de partout : le bon matériel, le bon lit, et le café quand il faut.\n\n" +
    "À l'antenne ! Cinq programmes à livrer avant le direct, à travers les couloirs et un plateau qu'il ne faut surtout pas fouler.\n\n" +
    "Ça sent le Pathé (l'ancien Glouton) : du pop-corn plein les allées, des spectateurs au téléphone et une lampe torche.\n\n" +
    "Snake in a boot (l'ancien serpent) : un flash qui s'allonge à chaque goutte d'encre.\n\n" +
    "Fin de mois difficile (l'ancien Déménagement) : des lignes de paie à caser avant le 31.\n\n" +
    "Un service à l'Espiègle : des clients grognons à dérider avant qu'ils ne laissent un mauvais avis.\n\n" +
    "Noël s'est invité : Le Pigeon file entre des cheminées enguirlandées de houx, de sapin et d'ampoules, et dans Saute-nuages un lutin rebondit de nuage de neige en nuage de neige.\n\n" +
    "Et aussi : La Tonte (le démineur, version taupes), La Course du Dindon de Noël, le 2048, Saute-nuages et Le Pigeon (en mode Noël). Les records d'avant sont toujours là.\n\n" +
    "Et si vous voulez ajouter un détail du vôtre à votre jeu (une réplique, un personnage, une galère du quotidien), dites-le : on personnalise.",
  path: "/jeux/arcade",
  cta: "Trouver mon jeu",
};

/** Les quiz: write one, play alone or at a soirée, the grand mélange. */
const QUIZ: typeof BIBLIOTHEQUE = {
  subject: "Écris ton quiz, fais jouer le club 🎯",
  heading: "Les quiz du CLHUB",
  body:
    "Tout le monde peut écrire un quiz : questions à choix, vrai ou faux, estimation, réponse libre (les fautes de frappe sont tolérées), remise en ordre, avec une image ou un petit extrait audio de ton cru, un chrono et des points si tu veux.\n\n" +
    "Tu peux jouer seul chez toi, ou en soirée : un écran de télé, les téléphones en manette, un code ou un QR code pour rejoindre, et un podium à la fin. Le classement de chaque quiz ne garde que ta première partie : ne grille pas tes essais !\n\n" +
    "Pas d'idée ? « Le grand mélange » pioche au hasard dans les questions des autres, celles que tu n'as pas encore vues.",
  path: "/jeux/quiz",
  cta: "Voir les quiz",
};

/** Le salon du Clhub: the calm side of the games, with no clock and no ranking. */
const SALON: typeof BIBLIOTHEQUE = {
  subject: "Un salon pour chiller, au CLHUB 🌿",
  heading: "Le salon du Clhub",
  body:
    "À côté de la borne d'arcade, il y a maintenant un coin calme : le salon du Clhub. Des couleurs douces, des plantes, et des jeux pour souffler. Pas de chrono, pas de vies, pas de classement : juste le plaisir de jouer.\n\n" +
    "La pelote de laine. Un casse-tête méditatif : des fils de laine emmêlés, chacun terminé par une flèche. Un fil ne sort que si rien ne gêne son bout. Dégage-les un par un, jusqu'à ce qu'il n'en reste plus.\n\n" +
    "Rubik's Clhub. Un Rubik's cube en 3D avec un tutoriel en sept étapes pour apprendre à le résoudre (le mouvement est montré au ralenti), le cube du jour, le même mélange pour tout le club, et un mode libre.\n\n" +
    "D'autres jeux tranquilles arrivent. Si vous avez une idée, dites-la.",
  path: "/jeux/salon",
  cta: "Entrer dans le salon",
};

/** Le salon et l'arène: the two new places of « Jouer », announced together (12/12). */
const SALON_ARENE: typeof BIBLIOTHEQUE = {
  subject: "Deux nouveaux lieux de jeu au CLHUB : le salon et l'arène 🎲",
  heading: "Le salon et l'arène",
  body:
    "« Jouer » a maintenant trois lieux, trois ambiances : la borne d'arcade et ses néons, le salon pour souffler, et l'arène pour jouer ensemble.\n\n" +
    "Le salon du Clhub. Un coin calme, pastel, sans chrono ni classement. La pelote de laine est un casse-tête méditatif : des fils emmêlés, chacun terminé par une flèche, et un fil ne sort que si rien ne gêne son bout. Rubik's Clhub est un vrai Rubik's cube en 3D, avec un tutoriel en sept étapes, le cube du jour (le même mélange pour tout le club) et un mode libre.\n\n" +
    "L'arène. Le lieu des jeux à plusieurs, en deux rayons.\n\n" +
    "Jeux collectifs : les Loups-garous, le Killer, le quiz et le buzzer, comme avant, mais réunis au même endroit.\n\n" +
    "Duel : défiez un membre, chacun sur son téléphone, quand vous voulez, sans être connectés en même temps. Au choix : le morpion, Puissance 4 et la bataille navale. Et le Perudo, le jeu de dés à bluff, de 2 à 4 joueurs : les dés de chacun restent secrets, on annonce, on surenchérit, et on crie « Dudo ! » quand on n'y croit plus.\n\n" +
    "Avant de défier quelqu'un, regardez son bilan : pour chaque jeu, les victoires et les défaites de chacun s'affichent, avec « le plus dangereux » mis en avant. Pratique quand on hésite sur qui défier.\n\n" +
    "Sur la borne aussi, ça bouge : touches de commande plus agréables, joystick au choix, et un peu de Noël dans plusieurs jeux.\n\n" +
    "Si une règle vous semble bizarre ou si quelque chose ne marche pas, dites-le : les duels et l'arène viennent d'ouvrir. Et si vous avez une idée de jeu, dites-la aussi.",
  path: "/jeux",
  cta: "Aller jouer",
};

/** The opening of the village: an event. To send on the day it opens to everyone (Admin › Le village). */
const VILLAGE: typeof BIBLIOTHEQUE = {
  subject: "🏘️ Le village du CLHUB ouvre ses portes, et ta maison t'attend",
  heading: "Le CLHUB présente : LE VILLAGE",
  body:
    "Roulement de tambour… 🥁\n\n" +
    "Il se tramait quelque chose derrière le CLHUB. Des rues, des lampadaires, des toits, un par un. Aujourd'hui, on enlève la bâche : le CLHUB a son village, et chacun de vous y a sa maison.\n\n" +
    "🎬 D'abord, la surprise. Touchez « Découvrir le village », juste en dessous, montez le son dans votre tête, et regardez. (Le même bouton vous attend aussi sur l'accueil, au cas où.)\n\n" +
    "🧰 Puis, un coffre. Il est posé devant votre porte. Dedans : de quoi meubler la maison, planter le jardin, et des objets rien que pour vous. Installez tout vous-même, ou laissez faire d'un seul geste. Et gardez un œil dessus : d'autres coffres arriveront au fil de l'année.\n\n" +
    "🎨 Votre maison, vraiment à vous. Façade, toit, clôture, pièces, meubles, couleurs, bois : tout se choisit, se déplace, se tourne et se repeint. Et si vous partagez votre foyer, vous la décorez ensemble.\n\n" +
    "🐻 Votre personnage. Humain, ours, renard, grenouille… Habillez-le, coiffez-le, et faites-en votre photo de profil si le cœur vous en dit.\n\n" +
    "🎡 L'Agora. La grande place, au milieu : le salon, l'arène, la médiathèque, la Prêtothèque. On y croise ceux qui sont là.\n\n" +
    "📌 Et passez les uns chez les autres. Dans chaque maison, un panneau de liège attend vos petits mots. Et si une plante a soif, l'arrosoir est à vous.\n\n" +
    "🌲 Une dernière chose : le village ne s'arrête pas aux clôtures. Allez marcher un peu, doucement, et ouvrez l'œil…\n\n" +
    "Les lumières sont allumées. Il ne manque que vous.\n\n" +
    "Arthur",
  path: "/?village=1",
  cta: "Découvrir le village",
};

/** Joyeux Noël: the games unwrapped on 24/12/2026. */
const NOEL: typeof BIBLIOTHEQUE = {
  subject: "🎄 Joyeux Noël du CLHUB, avec quelques jeux dans les chaussons",
  heading: "Joyeux Noël !",
  body:
    "Joyeux Noël à toutes et à tous ! 🎄\n\n" +
    "Pour fêter ça, le CLHUB a préparé quelques cadeaux à déballer, côté Jouer.\n\n" +
    "Le solitaire (dans le Salon). On fait glisser les cartes du bout du doigt, et elles volent jusqu'à leur place. Sur ordinateur, la table prend toute la fenêtre.\n\n" +
    "Le sudoku. Trois niveaux de trente grilles, tout en pastels, avec un crayon pour noter et un coup de pouce si on bloque. Pas de chrono, pas de classement.\n\n" +
    "La souris. Les 100 niveaux ont été refaits, plus variés.\n\n" +
    "Scores. Compte les points d'une partie, manche après manche, et enregistre-les dans le carnet. Tu peux aussi taper un score au clavier. Ça tient sur un seul écran jusqu'à cinq joueurs, même sur téléphone.\n\n" +
    "Combat. Un compteur de dégâts (avec le banc) et des points de vie pour 1 à 4 joueurs. Il y a même une couleur jaune pour les fans de Pikachu.\n\n" +
    "Passez de belles fêtes, mangez trop, jouez beaucoup, et on se retrouve très vite au CLHUB ! 🎁\n\n" +
    "Arthur",
  path: "/jeux",
  cta: "Aller jouer",
};

const TEMPLATES: { id: string; label: string; text: typeof BIBLIOTHEQUE; image?: string }[] = [
  { id: "village", label: "Le village", text: VILLAGE, image: "/mail/le-village.jpg" },
  { id: "noel", label: "Joyeux Noël", text: NOEL },
  { id: "salon-arene", label: "Le salon et l'arène", text: SALON_ARENE },
  { id: "arcade", label: "La borne d'arcade", text: ARCADE },
  { id: "salon", label: "Le salon", text: SALON },
  { id: "quiz", label: "Les quiz", text: QUIZ },
  { id: "bibliotheque", label: "La Bibliothèque", text: BIBLIOTHEQUE },
];

/** A phone's screenshot is several megabytes: made small here (1040 px wide, JPEG) before it goes. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1040 / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.fillStyle = "#08080d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.85));
}

type Channel = "mail" | "notif" | "both";

const CHANNELS: { id: Channel; label: string; hint: string }[] = [
  { id: "mail", label: "Par mail", hint: "Sauf à ceux qui ont coupé « Les annonces du club »" },
  { id: "both", label: "Mail et notification", hint: "Le mail, et une notification avec son titre" },
];

export const pill = (on: boolean) => `flex min-h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary ${on ? "bg-ink text-ground" : "border border-line text-muted hover:text-ink"}`;

/**
 * An announcement: how it goes (mail, notification, both), to whom (everyone, or the members
 * ticked), a preview, a test to oneself first, then the real thing after one more question.
 */
export function AnnounceForm({ members, mailable, villageOpen }: { members: { id: string; name: string }[]; mailable: number; villageOpen: boolean }) {
  const [state, action, pending] = useActionState<AnnounceState, FormData>(announceAction, { status: "idle" });
  const [a, setA] = useState<typeof BIBLIOTHEQUE>(VILLAGE);
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null);
  const [imageProblem, setImageProblem] = useState<string | null>(null);
  const [channel, setChannel] = useState<Channel>("mail");
  const [to, setTo] = useState<"all" | "some">("all");
  const [chosen, setChosen] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const load = (src: string) =>
    fetch(src)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => setImage({ blob, url: URL.createObjectURL(blob) }))
      .catch(() => setImageProblem("L'image prête n'a pas pu être chargée : tu peux en choisir une autre."));
  /** A ready text, with its picture when it has one. */
  const pick = (t: (typeof TEMPLATES)[number]) => {
    setA(t.text);
    if (image) URL.revokeObjectURL(image.url);
    setImage(null);
    if (t.image) void load(t.image);
  };
  useEffect(() => {
    if (TEMPLATES[0]!.image) void load(TEMPLATES[0]!.image);
  }, []);
  const set = (k: keyof typeof BIBLIOTHEQUE) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setA({ ...a, [k]: e.target.value });
  const mail = channel !== "notif";
  const count = to === "some" ? chosen.length : channel === "mail" ? mailable : members.length;
  const notifText = (channel === "notif" ? a.body : a.heading).replace(/\s+/g, " ").trim().slice(0, 240);

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2">
      <form
        action={(fd: FormData) => {
          if (image) fd.set("image", image.blob, "annonce.jpg");
          action(fd);
        }}
        className="flex flex-col gap-5"
      >
        <fieldset>
          <legend className="text-sm font-medium text-ink">Texte de départ</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {TEMPLATES.map((t) => (
              <button key={t.id} type="button" onClick={() => pick(t)} className={pill(a === t.text)}>
                {t.label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">Un texte prêt à envoyer ou à réécrire. En choisir un autre remplace ce que tu as écrit.</p>
          {!villageOpen && a.subject === VILLAGE.subject && (
            <p role="note" className="mt-2 rounded-xl border border-line bg-surface p-3 text-sm text-ink">
              Le village n&apos;est pas encore ouvert à tout le club : ouvre-le d&apos;abord dans Admin › Le village, sinon personne ne trouvera le bouton.
            </p>
          )}
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium text-ink">Comment</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {CHANNELS.map((c) => (
              <label key={c.id} className={pill(channel === c.id)} title={c.hint}>
                <input type="radio" name="channel" value={c.id} checked={channel === c.id} onChange={() => setChannel(c.id)} className="sr-only" />
                {c.label}
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">{CHANNELS.find((c) => c.id === channel)?.hint}</p>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-medium text-ink">À qui</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <label className={pill(to === "all")}>
              <input type="radio" name="to" value="all" checked={to === "all"} onChange={() => setTo("all")} className="sr-only" />
              Tout le club
            </label>
            <label className={pill(to === "some")}>
              <input type="radio" name="to" value="some" checked={to === "some"} onChange={() => setTo("some")} className="sr-only" />
              Certains membres
            </label>
          </div>
          {to === "some" && (
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl border border-line p-3 sm:grid-cols-3">
              {members.map((m) => (
                <label key={m.id} className="flex min-h-9 items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    name="member"
                    value={m.id}
                    checked={chosen.includes(m.id)}
                    onChange={(e) => setChosen(e.target.checked ? [...chosen, m.id] : chosen.filter((id) => id !== m.id))}
                    className="h-4 w-4 accent-primary"
                  />
                  {m.name}
                </label>
              ))}
            </div>
          )}
        </fieldset>

        {mail && (
          <>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="subject">Objet du mail</Label>
              <Input id="subject" name="subject" required maxLength={150} value={a.subject} onChange={set("subject")} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="heading">Titre dans le mail</Label>
              <Input id="heading" name="heading" required maxLength={150} value={a.heading} onChange={set("heading")} />
            </div>
          </>
        )}
        {mail && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="image-pick">Une image sous le titre (facultatif)</Label>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-line px-4 text-sm font-semibold text-ink focus-within:ring-2 focus-within:ring-primary hover:bg-surface">
                <input
                  id="image-pick"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    setImageProblem(null);
                    try {
                      const blob = await shrink(file);
                      if (image) URL.revokeObjectURL(image.url);
                      setImage({ blob, url: URL.createObjectURL(blob) });
                    } catch {
                      setImageProblem("Je n'arrive pas à lire cette image : essaie une capture en PNG ou JPEG.");
                    }
                  }}
                />
                {image ? "Changer l'image" : "Choisir une image"}
              </label>
              {image && (
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(image.url);
                    setImage(null);
                  }}
                  className="min-h-11 text-sm font-semibold text-muted hover:text-ink"
                >
                  Retirer l&apos;image
                </button>
              )}
            </div>
            <p className="text-xs text-muted">Une capture d&apos;écran du CLHUB, par exemple. Elle n&apos;apparaît que dans le mail.</p>
            {imageProblem && <p className="text-sm text-red-600 dark:text-red-400">{imageProblem}</p>}
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="body">{mail ? "Le texte" : "Le message"}</Label>
          <Textarea id="body" name="body" required maxLength={mail ? 4000 : 240} rows={mail ? 8 : 3} value={a.body} onChange={set("body")} />
          <p className="text-xs text-muted">{mail ? "Une ligne vide entre deux paragraphes." : `${a.body.length}/240 caractères.`}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="path">Lien vers la page (facultatif)</Label>
            <Input id="path" name="path" maxLength={200} placeholder="/recos" value={a.path} onChange={set("path")} />
          </div>
          {mail && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cta">Texte du bouton</Label>
              <Input id="cta" name="cta" maxLength={60} value={a.cta} onChange={set("cta")} />
            </div>
          )}
        </div>

        {state.status === "error" && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {state.message}
          </p>
        )}
        {state.status === "tested" && (
          <p className="text-sm text-primary">
            Essai envoyé à {state.channel === "notif" ? "toi, en notification" : state.email}. {state.channel === "notif" ? "Regarde ton accueil et ton téléphone." : "Regarde ta boîte mail."}
          </p>
        )}
        {state.status === "started" && (
          <p className="text-sm text-primary">
            Envoi lancé à {state.recipients} membre{state.recipients > 1 ? "s" : ""}.{state.channel !== "notif" ? " Il part un mail toutes les secondes ;" : ""} une notification sur l&apos;accueil te dira quand c&apos;est fini.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" name="mode" value="test" variant="ghost" disabled={pending}>
            {pending && !confirming ? "Envoi…" : "M'envoyer un essai"}
          </Button>
          {!confirming ? (
            <Button type="button" disabled={pending || count === 0 || state.status === "started"} onClick={() => setConfirming(true)}>
              {count === 1 ? "Envoyer à 1 membre" : `Envoyer aux ${count} membres`}
            </Button>
          ) : (
            <span role="group" aria-label="Confirmer l'envoi" className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">Envoyer à {count} membre{count > 1 ? "s" : ""} ? On ne pourra pas le rattraper.</span>
              <Button type="submit" name="mode" value="all" disabled={pending}>
                {pending ? "Envoi en cours…" : "Envoyer l'annonce"}
              </Button>
              <Button type="button" variant="ghost" autoFocus disabled={pending} onClick={() => setConfirming(false)}>
                Pas maintenant
              </Button>
            </span>
          )}
        </div>
      </form>

      <div className="flex flex-col gap-4">
        <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Aperçu</p>
        {channel !== "mail" && (
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-surface p-3 text-sm">
            <span aria-hidden="true" className="text-lg">
              📣
            </span>
            <span className="min-w-0">
              <b className="block text-ink">LE CLHUB</b>
              <span className="text-ink/90">{notifText || "…"}</span>
            </span>
          </div>
        )}
        {mail && (
          <div>
            <p className="text-sm text-ink">
              <span className="text-muted">Objet :</span> {a.subject}
            </p>
            <div className="mt-2 overflow-hidden rounded-xl ring-1 ring-line">
              <AnnouncementEmail heading={a.heading} body={a.body} link={a.path ? a.path : null} cta={a.cta || null} settingsLink="#" image={image?.url ?? null} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
