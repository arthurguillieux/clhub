# LE CLHUB — Feuille de route

Le club a choisi de construire les lots 0 à 3 avant d'ouvrir l'accès aux membres. Cette
feuille de route est donc un **ordre de construction**, pas un plan de livraisons
successives.

Chaque lot se termine par une **condition de sortie vérifiable**. On ne passe pas au
suivant tant qu'elle n'est pas remplie.

---

## Lot 0 — Le tuyau

L'objectif n'est pas de coder des fonctionnalités, c'est de prouver que la chaîne complète
fonctionne sur le matériel réel. Découvrir un blocage d'infrastructure après trois mois de
développement serait le pire scénario possible.

**Avant d'écrire une ligne de code**

- [ ] Vérifier le CGNAT : comparer l'IP WAN affichée par DSM et l'IP publique réelle. Si
      elles diffèrent, basculer sur Cloudflare Tunnel avant de continuer.
- [ ] Vérifier la RAM du DS720+ et ce qui tourne déjà dans Container Manager.
- [ ] Container Manager installé, dossier partagé `/volume1/docker/Clhub` créé.
- [ ] Ports 80 et 443 redirigés vers le NAS. **Jamais 5000 ni 5001.**
- [ ] Durcissement DSM : pare-feu actif, administration restreinte au LAN, blocage
      automatique, protection de compte, 2FA sur tous les comptes, compte `admin` par
      défaut désactivé.
- [ ] `CNAME clhub.<domaine>` → `<ddns>.synology.me`, certificat Let's Encrypt émis par DSM.
- [ ] Compte Resend, domaine vérifié, SPF et DKIM publiés.

**Développement**

- [ ] Squelette Next.js 15 + TypeScript strict + Tailwind v4 + shadcn/ui
- [ ] Drizzle branché sur Postgres, première migration, script de seed
- [ ] `Dockerfile` multi-étapes, `compose.yaml`, workflow GitHub Actions → GHCR
- [ ] Route `/api/health` qui vérifie la base
- [ ] Une page qui envoie un mail de test via Resend

**Condition de sortie** — `https://clhub.<domaine>` répond en HTTPS valide depuis un
téléphone en 4G, hors du réseau local, et un mail de test arrive dans la boîte de
réception (pas dans les indésirables).

---

## Lot 1 — Le socle du club

- [x] Module `core/date` (`CalendarDate`) et sa suite de tests
- [x] Better Auth avec magic link, sur invitation exclusivement
- [x] `member`, numéro de membre attribué à la première connexion, parrainage enregistré
- [x] Parcours d'invitation : un admin invite par mail, le filleul clique et entre
- [x] Envoi et stockage des avatars (`sharp`, vignettes pré-générées)
- [x] Design system : jetons de couleur, Bricolage Grotesque + Inter, mode sombre,
      composants de base
- [x] Coquille applicative : navigation, sélecteur de section, en-tête, navigation
      mobile
- [x] **La carte de membre** — la page profil, objet graphique signature
- [x] `core/notifications` : création, préférences, `action_token`, page de validation
      publique
- [x] `core/mail` : mise en page commune des courriers du club
- [x] `core/activity` : écriture et lecture du flux
- [x] Page d'accueil du club affichant le flux
- [x] Réglages du membre : nom, avatar, bio, téléphone, préférences de notification

**Condition de sortie** — deux membres invités peuvent se connecter par magic link,
personnaliser leur carte, et voir leurs actions apparaître dans le flux commun.

---

## Lot 2 — La Prêtothèque

C'est le gros morceau, dans un ordre volontairement contre-intuitif : **la logique de
disponibilité d'abord, l'interface ensuite.**

### 2a — Le domaine

- [x] `modules/pretotheque/domain/` : `overlaps`, `mergeRanges`, `busyRanges`,
      `applyBuffer`, `freeSlots`, `canBook`, `suggestAlternatives`
- [x] Tests exhaustifs : bornes inclusives, plages adjacentes, chevauchement d'un jour,
      jours tampon, durée maximale, objet indisponible
- [x] Schéma `item` et `booking`, contrainte d'exclusion `btree_gist`
- [x] Test d'intégration prouvant qu'une double réservation concurrente échoue en base

### 2b — Les objets

- [x] CRUD complet des objets, avec tous les champs de la fiche — à l'exception des
      **étiquettes libres** et de l'**année d'achat** mentionnées en §5.1 du document
      produit, jamais ajoutées au schéma `item`
- [x] Envoi de plusieurs photos, réordonnancement, photo principale (table `item_photo`,
      galerie avec photo principale)
- [x] Auto-remplissage depuis une URL (métadonnées Open Graph, côté serveur)
- [x] Catalogue : grille, recherche, filtres par section, par propriétaire, par
      disponibilité
- [x] Page de fiche objet

### 2c — Le calendrier

- [x] `core/ui/calendar/layout.ts` : `buildMonthGrid`, `sliceByWeek`, `packLanes` + tests
- [x] Vue mensuelle avec plages multi-jours, coins arrondis aux seules vraies extrémités
- [x] Deux états visuels : confirmé (plein) et en attente (hachuré)
- [x] Sélection de plage — fait en tap-tap (deux clics) partout ; le glisser-déposer sur
      ordinateur n'est pas implémenté pour la *sélection*, le tap-tap fonctionne aussi
      bien à la souris (le glisser existe en revanche pour déplacer/étirer une
      réservation existante, voir plus bas)
- [x] Vue agenda pour mobile
- [x] Navigation clavier et rôles ARIA

### 2d — Le cycle de prêt

- [x] Demande de réservation avec message
- [x] Validation automatique par objet
- [x] Mail au propriétaire avec les deux boutons signés, fonctionnant sans connexion
- [x] Page de confirmation de validation ou de refus
- [x] Transitions d'état, annulation par l'emprunteur (`booking_event` dédié non créé —
      l'historique passe par `core/activity`)
- [x] Récupération et retour, avec état constaté
- [x] Tableaux de bord : « mes objets », « mes emprunts », « à valider »

**Condition de sortie** — un membre réserve un objet appartenant à un autre, le
propriétaire valide depuis son téléphone en cliquant dans le mail sans se connecter, et le
prêt se déroule jusqu'au retour. ✅ Vérifié de bout en bout dans le navigateur le
2026-07-26.

---

## Lot 3 — Ergonomie et confiance

- [x] **Vue planning** : lignes = objets, colonnes = jours
- [x] Suggestion de créneaux libres en cas de conflit
- [x] Liste d'attente (« préviens-moi si ça se libère »)
- [x] Déplacer et étirer sa réservation directement sur la grille
- [x] Conteneur `worker` + tâches planifiées : rappels, relances, expiration —
      en `POST /api/cron` déclenché par le Planificateur DSM plutôt qu'un vrai conteneur
      `worker` (voir docs/04-exploitation.md §7). Relances en cas de dépassement faites :
      emprunteur à J+1, propriétaire à J+3 (docs/01-produit.md §5.3), chacune une seule
      fois (vérifié : relancer le job le même jour n'envoie rien de plus), notification
      in-app systématique + mail optionnel selon les préférences de chacun. Le résumé
      périodique reste à faire
- [x] Préférences de notification par membre (member.notifPrefs, en base depuis le
      Lot 1 mais jamais honoré jusqu'ici) — gate l'envoi du mail, jamais la notification
      in-app elle-même
- [x] **Chantiers** : réserver plusieurs objets pour un même projet — un mail par
      *réservation* est envoyé, pas encore consolidé par propriétaire quand il possède
      plusieurs objets du même chantier
- [x] Commentaires et astuces sur les fiches
- [x] Signalements et journal d'entretien
- [x] Flux iCal par membre
- [x] Recherche d'objet + déclenchement d'achat groupé — la **copropriété** sur l'objet
      créé (§5.5 du document produit) n'est en revanche pas modélisée : un achat groupé se
      termine par une notification aux intéressés, pas par un objet à plusieurs
      propriétaires en base. Nécessite une décision produit (répartition, qui gère l'objet)
      avant d'être construite
- [ ] Lots (« kit soirée »)
- [x] `item_unit` : la disponibilité par exemplaire (ADR-004)
- [x] PWA installable, manifeste, icônes, lecture hors ligne de ses emprunts
- [x] QR codes par objet + planche d'étiquettes imprimable
- [x] Sauvegardes automatiques (`docker/backup.sh`) + **procédure de restauration
      testée** (`docker/restore.sh`) — dry-run réel en local le 26/07/2026 (voir
      docs/04-exploitation.md §7) ; reste un vrai passage sur le NAS une fois `db`
      déployé, seule chose qu'un test local ne peut pas couvrir (chemins `/volume1/...`,
      permissions DSM)

**Condition de sortie** — les rappels tombent tout seuls, un chantier de trois objets chez
deux propriétaires se réserve d'un geste, et une restauration de sauvegarde a été
effectuée pour de vrai au moins une fois.

---

## Lot 4 — La vie du club

- [x] Moteur d'écussons : règles en code (core/achievements/catalog.ts), catalogue en base
      (table `achievement`), évaluation par recalcul complet (cron nocturne + à la
      consultation de la fiche membre) plutôt que par événement fin — largement suffisant
      à l'échelle du club, et bien plus simple à maintenir
- [x] Le catalogue d'écussons du lancement (8 publics + 3 secrets : Oiseau de nuit,
      Increvable, Vide-grenier)
- [x] Écussons affichés comme des patches sur la carte de membre
- [x] Jauge prêteur / emprunteur en jours-objets
- [ ] Page statistiques : économies réalisées, valeur du club, objet le plus convoité — la
      version "rétrospective annuelle" existe (`/wrapped`, voir plus bas) ; une page dédiée
      aux statistiques courantes (indépendante de l'année) reste à faire
- [ ] Arbre du club (parrainages)
- [ ] Webhook vers la conversation de groupe
- [ ] Playwright sur les parcours critiques
- [ ] Pages d'administration : membres, invitations, modération

**Condition de sortie** — on ouvre l'accès à la bande.

---

## Après

- [x] **CLHUB Wrapped** — la rétrospective annuelle (`/wrapped`, sélecteur d'année) : objet
      le plus convoité, mois le plus chargé, duo prêteur/emprunteur, jours-objets partagés
      et économies réalisées. Construite maintenant plutôt qu'en décembre — reste
      pertinente consultée en cours d'année, pas seulement en rétrospective de fin d'année
- [x] **Deuxième section : les menus du club** (`/menus`) — première version : proposer un
      repas pour une date donnée, chaque membre répond présent/absent, ce qu'il apporte,
      ses allergies. Notification au propriétaire du repas quand quelqu'un vient. Pas de
      tirage au sort de qui cuisine pour l'instant (mentionné comme optionnel dans le
      document produit). Exactement aussi léger que prévu : aucun moteur de calendrier,
      juste le socle (membres, notifications, flux)
- [x] **Troisième section : l'agenda en commun** (`/agenda`) — chaque membre colle dans ses
      réglages l'adresse secrète iCal de son agenda perso (Google/Outlook/Apple) ; l'app
      lit uniquement les plages occupées (jamais le titre, le lieu ni le contenu — ces
      champs ne sont même pas extraits du fichier) et affiche une vue mensuelle commune
      mettant en avant les jours où tout le monde est libre. Parsing RFC 5545 maison
      (`core/ical/parse.ts`, unfolding des lignes, `VALUE=DATE`, `TZID`, temps flottants)
      avec expansion de récurrence (`RRULE`/`EXDATE`) via la bibliothèque `rrule` — seule
      dépendance ajoutée pour cette fonctionnalité, la logique de récurrence étant risquée
      à réécrire à la main. Fetch protégé contre le SSRF comme l'auto-remplissage Open
      Graph (`core/net/urlSafety.ts`, mutualisé entre les deux). Aucune synchronisation ni
      cache : lecture à la volée à chaque consultation, au plus simple comme demandé
- [x] **Quatrième section : la caisse commune** (`/caisse`) — première version : un
      journal de mouvements (contribution ou dépense, montant, description), le solde
      couramment affiché n'étant jamais qu'une somme recalculée depuis ce journal. Pas de
      répartition ni de remboursement entre membres (ce n'est pas un Splitwise) — le strict
      nécessaire pour savoir combien reste dans le pot
- [x] **Cinquième section : nos recettes** (`/recettes`) — première version : un membre
      ajoute une recette (titre, ingrédients, préparation), le carnet est commun et lu par
      tous. Pas de notation ni de commentaires pour l'instant
- **Prêt de livres et de jeux** — le même moteur, une catégorie de plus
- [x] **Sixième section : jeux** (`/jeux`) — deux outils indépendants pour les soirées du
      club : un compteur de points (joueurs, couleurs, +/-, persistant en local) et un
      lanceur de dés (d4 à d100, plusieurs dés, animation) — première version, aucune donnée
      persistée en base
- [x] **Scénarios spéciaux des Loups-garous** (`/jeux/loups/scenarios`, 22/11/2026) — moteur générique
  (un scénario = des données : plan, portes, terminaux, médias, événements, failles), un mot de passe
  par scénario (empreinte seulement dans le code), la soirée = un journal d'actions rejoué
  (« Annuler » fiable), console du meneur sur téléphone + projection 16:9 par lien secret, synchro par
  long-polling. Premier scénario : **Antarctica : Sang-froid** (soirée APE du 06/02/2027) — boucles,
  contagion paramétrable, panic room, objets, failles, intrusion, enregistrement de la salle gardé en
  mémoire de la projection, médias gardés sur l'ordinateur de projection (IndexedDB), jamais envoyés.
- [x] **Loups-garous** (`/jeux/loups`, 22/11/2026) — l'aide du meneur : deck proposé selon le
  nombre de joueurs (ordre d'Arthur, peste noire en option), vraies cartes ou tirage par le CLHUB
  (QR code par joueur, ou téléphone qu'on fait passer), appels de la nuit réordonnables, morts
  proposées puis confirmées (amoureux, ancien, barbier, idiot, servante…), victoire devinée,
  « Annuler », relancer la même partie, règles réécrivables, stats du meneur et carnet des joueurs
  (ordre alphabétique, sans podium). Règles pures dans `modules/loups/domain`.
- [x] **Ma lettre au Père Noël** (`/jeux/lettre`, 15/11/2026) — la liste de Noël d'un enfant
      pour la famille, sur le thème « Noël blanc » du Secret Santa. Un seul lien secret, sans
      compte : une enveloppe à ouvrir, la lettre et la photo de l'enfant, puis la liste. Chacun
      réserve un cadeau à son prénom (une clé aléatoire en cookie lui permet de se désister), ou
      promet une part d'une cagnotte dont la jauge s'arrête au montant ; l'argent ne passe
      jamais par le CLHUB (Wero hors application, case « reçu » pour l'organisation). Photos en
      base (`letter_image`), servies seulement derrière le lien. Verrou `FOR UPDATE` sur le
      cadeau contre deux réservations simultanées. À cette occasion, le garde SSRF
      (`core/net/urlSafety.ts`) vérifie aussi les adresses résolues et chaque redirection
- [x] **Le village, passe A** (`/village` et bande en haut de l'accueil, 26/12/2026) — le club en 3D
      (`three` épinglé en 0.128 : le rendu validé sur la maquette) : une maison par foyer ou par
      membre, l'Agora au centre, qui est là se promène, les autres dorment. Bouton « Nouveauté »,
      révélation une fois par membre, puis bande animée. Moteur en JavaScript dans
      `modules/village/engine`, chargé seulement quand on en a besoin ; règles pures dans `domain`.
      Interrupteur dans Admin › Le village (entre admins au départ). Qualité réglée selon l'appareil,
      liste en toutes lettres sans 3D.
- [x] **Le village, passe B : décorer** (26/12/2026) — chez soi et sur son terrain, tout se pose, se
      glisse où l'on veut (au quart de case, au huitième de tour dehors), se tourne, se retire et
      s'annule ; la maison aussi se déplace et se tourne. Gestes purs dans `domain/edit.ts`,
      enregistrés tout seuls (`village_home`, le serveur refuse une maison qui casse les règles).
      Déco de Noël (1er décembre → 1er janvier) et d'Halloween (1er octobre → 2 novembre) dedans,
      dehors, dans les rues et à l'Agora : elle se range seule et revient à sa place l'année d'après
      (`domain/seasonal.ts`). Objets à gagner à la borne et avec les badges (`domain/prizes.ts`).
- [x] **Le village : terrains agrandis et grille** (26/12/2026) — 16 cases de côté au lieu de 12 (migration
      0223 : chacun garde sa maison au milieu), maison à prendre et à poser n'importe où, à une case de la
      clôture, sa terrasse la suit ; grille au sol ou placement libre, flèches, « Le même en plus » ;
      une maison préparée dans un fichier se charge dans Admin › Le village
- [x] **Le village : coffres, couleurs, vie à la maison** (26/12/2026) — une maison neuve est nue ; un coffre
      attend devant la porte (`domain/chests.ts`) : bienvenue, fêtes, et ceux envoyés depuis Admin › Le
      village (`village_chest`, `village_chest_opened`, migration 0224) avec notification. « Tout installer »,
      « Tout ranger », réserve « À placer ». Presque tout se repeint (`t`, `b` : couleur et bois). À la maison,
      on marche, on s'assoit, on cuisine, on lit (`engine/life.js`) ; des repères flottent au-dessus de ce qui
      s'ouvre. Panneau de liège et petits mots (`village_note`, migration 0225). Pour offrir un nouvel objet :
      le dessiner dans `engine/gifts.js`, le nommer dans `domain/catalog.ts` avec `gift: true`
- [x] **Le village vivant** (26/12/2026) — chaque objet ouvre un aperçu qui lui ressemble (`ui/Preview.tsx`,
      `ui/RecipeBook.tsx`) ; hauteurs réelles des objets, on passe sous une arche et on pose sur une terrasse
      (`domain/heights.ts`, vérifié contre les dessins par `engine/heights.test.ts`) ; appui long pour soulever ;
      chiens et enfants répondent (`engine/friends.js`) ; jour et nuit au vrai soleil (`engine/sun.js`)
- [x] **Le village : styles, nature, surprises** (26/12/2026) — quatre styles de meubles, déco murale, nouveau
      « Personnaliser » ; forêt, mare et colline, animaux, album de souvenirs (`village_souvenir`, migration
      0226), bonhomme de neige à plusieurs, moments rares du ciel, clins d'œil
- [x] **Le village : plantes et compatibilité** (26/12/2026) — 14 plantes d'intérieur à arroser sans pression
      (`domain/plants.ts`, `village_watering`, migration 0227) ; l'allée contourne ce qui est posé
      (`domain/path.ts`), clôture et boîte aux lettres hors du terrain, chaque dessin tient dans ses cases
- [x] **Minuit dans l'Agora** (26/12/2026) — le 31 à 23 h 30 : notification à tous (minuterie du serveur,
      `data/midnight.ts`, pas la tâche DSM), bouton sur l'accueil, compte à rebours à l'heure du serveur (`/api/heure`),
      foule, feux d'artifice et musique (`engine/party.js`) ; écran de la télé `/village?tele=1` ; confettis des
      téléphones (`/api/village/fete`). Essais dans Admin › Le village. Aussi : « Qui est là ? » au village.
- [x] **Le village : patinoire, bulles, mots pour tous** (26/12/2026) — la mare agrandie devient une patinoire quand il
      neige (`domain/ice.ts`, `engine/skating.js`) ; les chiens suivent leur maître (`heel`, `engine/friends.js`) ; une
      phrase au-dessus de sa tête, cinq minutes, en mémoire (`data/voices.ts`, `/api/village/paroles`), et plus aucune
      phrase automatique ; panneau de l'Agora à tous (`village_note.home_id` vide, migration 0229) ; un mot se laisse
      aussi à la boîte aux lettres, panneau de liège ou pas.
- [x] **Le village : à pied, au doigt, et de très loin** (26/12/2026) — plus de téléportation : `walkTo` va jusqu'à la porte
      et la passe ; un doigt qui glisse mène son personnage (`lead`, `engine/village.js`), deux doigts déplacent la vue ;
      en reculant, le sol s'enroule en petite planète (`domain/planet.ts`, `engine/planet.js`, `ROUND` dans `bricks.js`).
- [x] **Le musée du CLHUB** (27/12/2026) — une porte au fond de l'Agora, une salle par année plus les expositions
      (`EXHIBITIONS`, `domain/museum.ts`), 7 cadres par salle ; photos en base (`museum_work`, jamais dans `/uploads`,
      qui est public), servies par `/api/village/musee/[id]` aux seuls membres ; mots sous les cadres (`museum_word`)
- [x] **L'aile des fondateurs** (27/12/2026) — l'entrée du musée (`engine/wing.js`, scène `musee` numéro -1) : les membres
      choisis dans Admin › Le village (`club_setting` `village.founders`), peints d'après leur avatar (`engine/oil.js`) ;
      sans fondateur choisi, on entre directement dans les salles
- [x] **Les terrains réservés** (27/12/2026) — une maison n'apparaît (`village_member.raised_at`) qu'à la première visite de quelqu'un
      du foyer, qui la fait sortir de terre (`engine/village.js` › `conjure`) ; avant, un terrain vide et une pancarte.
      Admin › Le village dit qui est venu. Rétroactif : ceux qui avaient déjà découvert le village ont gardé leur maison
      Depuis, plus de boutons « Village / Chez moi / L'Agora » : on se déplace à pied et par les portes
      Et on traverse les décorations, les plantes et les arbres : seuls les meubles, les murs et l'eau arrêtent (`stopsOne`, domain/catalog.ts)
      Murs intérieurs à la main (`House.walls`/`gaps`, domain/edit.ts › `setWalls`). La maison s'enregistre par une adresse fixe
      (`/api/village/maison`), avec un brouillon sur l'appareil et la réunion des changements de deux personnes (`mergeHouses`)
      Sols et murs peints à la main (`domain/paint.ts`) : une pièce jusqu'à ses murs, un mur, ou case par case
- [x] **La grande Agora** (27/12/2026) — un octogone de 26 cases façon cathédrale (`engine/greathall.js`, `domain/hall.ts`) :
      coupole, vitraux, verdure ; on lève les yeux en entrant ; le musée pile en face de la porte, par l'aile des fondateurs.
      Deux ailes à gauche, deux à droite, une par fondateur (`domain/wings.ts`, `engine/portals.js`), « en construction » : on
      regarde par la serrure (`ui/Wing.tsx`). L'animal totem de chaque fondateur (`club_setting` `village.founders`, choisi dans
      Admin › Le village) fait son portrait et le blason de son aile ; sans totem, un point d'interrogation.
- [ ] Les quatre ailes : chaque fondateur décide de ce qu'on y trouve ; créer les animaux totems demandés
- [ ] Le village, suite : trophées au choix et boîte aux lettres (C), positions en direct (D)
- [x] **Easter eggs** — code Konami (bannière + écusson secret « L'œuf caché », référence
      Ready Player One), page 404 sur le thème Star Wars, message caché dans la console
      (ASCII), bannière du 4 mai, et deux écussons secrets liés au lanceur de dés (20 et 1
      naturels sur un d20)

---

## Ordre de construction, en une phrase

Prouver le tuyau, poser le socle, écrire la logique de disponibilité avant toute
interface, construire le calendrier à la main, boucler le cycle de prêt, puis seulement
enrichir.
