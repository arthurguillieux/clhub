import type { Metadata } from "next";
import Link from "next/link";
import { Hanging, MiniCards, MiniCube, MiniFlasks, MiniMouse, MiniSudoku, Plant, WoolBall } from "./Decor";
import { DECORS } from "@/core/decor/decors";
import { P, SERIF } from "./palette";
import { Room } from "./Room";

export const metadata: Metadata = { title: "Le salon du Clhub" };

const GAMES = [
  { href: "/jeux/salon/pelote", name: "La pelote de laine", text: "Dégage les fils un par un : un fil ne sort que si rien ne gêne son bout.", border: P.blush, chevron: P.blushD, art: <WoolBall /> },
  { href: "/jeux/salon/rubik", name: "Rubik’s Clhub", text: "Un tutoriel tout doux pour apprendre à le résoudre, puis le cube du jour.", border: P.sky, chevron: P.skyD, art: <MiniCube /> },
  { href: "/jeux/salon/souris", name: "La souris", text: "Fais glisser les pelotes pour dégager le chemin : la souris doit franchir la porte. Une grande grille attend les plus tordus.", border: P.peach, chevron: P.peachD, art: <MiniMouse /> },
  { href: "/jeux/salon/flacons", name: "Les flacons", text: "Verse les couleurs d’un flacon à l’autre jusqu’à ce que chacun n’ait plus qu’une teinte. Les niveaux ajoutent des étagères.", border: P.lilac, chevron: P.lilacD, art: <MiniFlasks /> },
  { href: "/jeux/salon/solitaire", name: "Le solitaire", text: "Le classique : monte les quatre piles de l’as au roi. Une ou trois cartes à la fois, et autant de coups en arrière que tu veux.", border: P.sage, chevron: P.sageD, art: <MiniCards /> },
  { href: "/jeux/salon/sudoku", name: "Le sudoku", text: "Les chiffres de 1 à 9, une fois par ligne, colonne et carré. Quatre niveaux, un crayon pour les notes, et un coup de pouce si tu bloques.", border: P.lilac, chevron: P.lilacD, art: <MiniSudoku /> },
];

/** The Salon: the quiet side of the games, with no clock and no ranking. */
export default function SalonPage() {
  return (
    <Room back={{ href: "/jouer", label: "Quitter le salon" }}>
      <svg viewBox="0 0 378 200" className="-mx-4 -mt-4 block w-[calc(100%+2rem)] sm:-mx-6 sm:-mt-6 sm:w-[calc(100%+3rem)]" role="img" aria-label="Un salon : une fenêtre, des plantes sur le rebord, une suspension">
        <rect width="378" height="200" fill="#efe6d1" />
        <rect x="38" y="28" width="140" height="124" rx="10" fill="#dfeaf2" stroke={P.wood} strokeWidth="7" />
        <line x1="108" y1="28" x2="108" y2="152" stroke={P.wood} strokeWidth="5" />
        <line x1="38" y1="90" x2="178" y2="90" stroke={P.wood} strokeWidth="5" />
        <circle cx="150" cy="62" r="14" fill="#fff3b8" opacity=".9" />
        {/* Christmas: snow behind the window and a wreath on it, both behind the plants. */}
        <g className="noel-only">
          {[[60, 50], [88, 74], [132, 48], [152, 112], [70, 118], [126, 106], [160, 74], [54, 90]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#fff" opacity=".9" />
          ))}
          <circle cx="108" cy="90" r="17" fill="none" stroke={P.sageD} strokeWidth="7" />
          {[[108, 73], [125, 90], [108, 107], [91, 90]].map(([x, y]) => (
            <circle key={`b${x}-${y}`} cx={x} cy={y} r="3.2" fill="#c62f3b" />
          ))}
          <path d="M108 106 l-9 12 l9 -4 l9 4z" fill="#c62f3b" />
        </g>
        {/* Halloween: the night outside, a moon and a bat. */}
        <g className="halloween-only">
          <path d="M42 32 h62 v55 h-62z M112 32 h62 v55 h-62z M42 93 h62 v55 h-62z M112 93 h62 v55 h-62z" fill="#3b2f55" />
          <circle cx="150" cy="60" r="15" fill="#f7e3a1" />
          <path d="M58 58 q8 -8 12 0 l2 -4 l2 4 q4 -8 12 0 q-5 0 -7 6 q-3 -3 -7 2 q-4 -5 -7 -2 q-2 -6 -7 -6z" fill="#17101f" />
        </g>
        <Hanging x={300} />
        <rect x="0" y="168" width="378" height="32" fill={P.wood} />
        <rect x="0" y="168" width="378" height="6" fill="#c8a97f" />
        <Plant x={64} y={150} w={46} pot={P.blush} />
        <Plant x={176} y={156} w={40} pot={P.sky} kind="monstera" />
        <Plant x={352} y={168} w={36} pot={P.butter} kind="grass" s={0.8} />
        {/* Christmas: a little tree on the floor. */}
        <g className="noel-only">
          <rect x="232" y="158" width="9" height="12" fill="#8a6a45" />
          <path d="M212 162 L236 118 L260 162Z" fill={P.sageD} />
          <path d="M218 134 L236 94 L254 134Z" fill="#3b7d58" />
          <path d="M225 108 L236 74 L247 108Z" fill="#4a8d66" />
          <path d="M228 98 q8 -6 16 0 l-3 -8 h-10z M222 128 q14 -8 28 0 l-5 -8 h-18z M216 156 q20 -8 40 0 l-8 -10 h-24z" fill="#fff" opacity=".9" />
          <polygon points="236,64 238.6,70 245,70.6 240.2,74.8 241.6,81 236,77.8 230.4,81 231.8,74.8 227,70.6 233.4,70" fill="#e8b33a" />
          <circle cx="230" cy="112" r="3.2" fill="#c62f3b" />
          <circle cx="242" cy="130" r="3.2" fill="#e8b33a" />
          <circle cx="226" cy="146" r="3.2" fill="#7fb5da" />
          <circle cx="246" cy="152" r="3.2" fill="#c62f3b" />
        </g>
        {/* Halloween: two pumpkins on the floor. */}
        <g className="halloween-only">
          {[[236, 148, 1], [268, 156, 0.62]].map(([x, y, k]) => (
            <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
              <path d="M0 -20 q2 -10 10 -10" stroke="#6b8f3a" strokeWidth="5" fill="none" strokeLinecap="round" />
              <ellipse cx="-13" rx="15" ry="19" fill="#d96a18" />
              <ellipse cx="13" rx="15" ry="19" fill="#d96a18" />
              <ellipse rx="14" ry="21" fill="#f08a24" />
              <path d="M-15 -3 l6 -8 l6 8z M3 -3 l6 -8 l6 8z M-14 5 q14 14 28 0 l-5 1 l-3 4 l-4 -3 l-4 3 l-4 -3 l-4 1z" fill="#3a1a05" />
            </g>
          ))}
        </g>
      </svg>
      <h1 className={`mt-4 text-4xl leading-tight ${SERIF}`} style={{ color: P.sageInk }}>
        Le salon du Clhub
      </h1>
      <p className="mt-1 max-w-prose text-base" style={{ color: P.muted }}>
        Pour chiller mieux. Pas de chrono, pas de vies, pas de classement : juste le plaisir de dénouer, d’apprendre ou de tourner.
      </p>
      {DECORS.map((d) => (
        <p key={d.id} className={`${d.id}-only mt-2 text-base ${SERIF}`} style={{ color: P.sageD }}>
          {d.salon}
        </p>
      ))}
      <ul className="mt-5 grid gap-3.5">
        {GAMES.map((g) => (
          <li key={g.href}>
            <Link
              href={g.href}
              className="flex items-center gap-4 rounded-[1.4rem] border-[1.5px] p-4 shadow-[0_10px_24px_-14px_rgba(90,70,40,.35)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ background: P.paper, borderColor: g.border, outlineColor: P.sageD }}
            >
              <span className="shrink-0">{g.art}</span>
              <span className="min-w-0 flex-1">
                <b className={`block text-xl ${SERIF}`} style={{ color: P.ink }}>
                  {g.name}
                </b>
                <span className="mt-0.5 block text-sm leading-snug" style={{ color: P.muted }}>
                  {g.text}
                </span>
              </span>
              <span aria-hidden className="text-2xl" style={{ color: g.chevron }}>
                ›
              </span>
            </Link>
          </li>
        ))}
        <li className="rounded-[1.4rem] border-2 border-dashed p-4 text-center text-sm font-bold" style={{ borderColor: P.sage, color: P.sageD }}>
          Bientôt d’autres jeux tranquilles 🌱
        </li>
      </ul>
    </Room>
  );
}
