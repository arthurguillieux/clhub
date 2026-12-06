import { scoreLabel, type ArcadeGame } from "@/modules/arcade/domain/games";
import type { MyStats } from "@/modules/arcade/data";

const ordinal = (n: number) => (n === 1 ? "1er" : `${n}e`);

/** « Mes scores »: your own record to beat, your place, and how your last games went. */
export function MyScores({ game, stats }: { game: ArcadeGame; stats: MyStats }) {
  return (
    <div data-own-theme="" className="mx-auto mt-6 w-full max-w-[540px] rounded-2xl border-2 border-[#23233d] bg-[#07070e] p-4 font-[family-name:var(--arcade-font)] md:max-w-3xl">
      <h2 className="text-2xl uppercase tracking-[0.15em]" style={{ color: game.color, textShadow: `0 0 10px ${game.color}` }}>
        Mes scores
      </h2>
      {stats.best === null ? (
        <p className="mt-2 text-lg text-[#8a8aa8]">Tu n&apos;as pas encore joué à {game.name}. Ta première partie pose ton record : à toi de le battre ensuite !</p>
      ) : (
        <div className="mt-2 grid gap-x-6 gap-y-3 text-xl text-[#e8e8f4] sm:grid-cols-4">
          <p className="text-[#8a8aa8]">
            Mon record
            <span className="block text-3xl text-[#ffcc29]">{scoreLabel(game, stats.best)}</span>
          </p>
          <p className="text-[#8a8aa8]">
            Cette semaine
            <span className="block text-3xl text-[#e8e8f4]">{stats.weekBest === null ? "—" : scoreLabel(game, stats.weekBest)}</span>
          </p>
          <p className="text-[#8a8aa8]">
            Ma place au club
            <span className="block text-3xl text-[#e8e8f4]">
              {stats.rank === null ? "—" : ordinal(stats.rank)} <span className="text-lg text-[#8a8aa8]">sur {stats.players}</span>
            </span>
          </p>
          <p className="text-[#8a8aa8]">
            Parties jouées
            <span className="block text-3xl text-[#e8e8f4]">{stats.plays}</span>
          </p>
          {stats.recent.length > 1 && (
            <p className="text-lg text-[#8a8aa8] sm:col-span-4">
              Mes dernières parties :{" "}
              {stats.recent.map((s, i) => (
                <span key={i} className={s === stats.best ? "text-[#ffcc29]" : "text-[#e8e8f4]"}>
                  {i > 0 && " · "}
                  {scoreLabel(game, s)}
                </span>
              ))}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
