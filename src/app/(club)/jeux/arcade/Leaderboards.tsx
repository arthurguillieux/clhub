import { boardsFor, type BoardRow } from "@/modules/arcade/data";
import { scoreLabel, type ArcadeGame } from "@/modules/arcade/domain/games";

const MEDALS = ["🥇", "🥈", "🥉"];

function Table({ title, rows, game, me }: { title: string; rows: BoardRow[]; game: ArcadeGame; me: string }) {
  return (
    <div data-own-theme="" className="rounded-2xl border-2 border-[#23233d] bg-[#07070e] p-4 font-[family-name:var(--arcade-font)]">
      <h2 className="text-2xl uppercase tracking-[0.15em]" style={{ color: game.color, textShadow: `0 0 10px ${game.color}` }}>
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-lg text-[#8a8aa8]">Personne pour l&apos;instant. À toi de poser le premier score !</p>
      ) : (
        <ol className="mt-2 flex flex-col gap-0.5 text-xl">
          {rows.map((r, i) => (
            <li key={r.memberId} className={`flex items-baseline justify-between gap-3 ${r.memberId === me ? "text-[#ffcc29]" : "text-[#e8e8f4]"}`}>
              <span className="min-w-0 truncate">
                <span className="mr-2 inline-block w-7 text-[#8a8aa8]">{MEDALS[i] ?? `${i + 1}.`}</span>
                {r.name}
              </span>
              <span className="tabular-nums">{scoreLabel(game, r.score)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** The two boards of a game: its best of all time, and its best this week (reset each Monday). */
export async function Leaderboards({ game, viewerId }: { game: ArcadeGame; viewerId: string }) {
  const b = await boardsFor(game, viewerId);
  return (
    <div className="mx-auto mt-6 grid w-full max-w-[540px] gap-4 md:max-w-3xl md:grid-cols-2">
      <Table title="Meilleurs scores" rows={b.allTime} game={game} me={viewerId} />
      <Table title="Cette semaine" rows={b.week} game={game} me={viewerId} />
      {b.mine.allTime !== null && (
        <p className="text-center text-sm text-muted md:col-span-2">
          Ton record : {scoreLabel(game, b.mine.allTime)}
          {b.mine.week !== null ? ` · cette semaine : ${scoreLabel(game, b.mine.week)}` : ""}
        </p>
      )}
    </div>
  );
}
