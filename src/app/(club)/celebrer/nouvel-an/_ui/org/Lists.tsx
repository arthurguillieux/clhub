"use client";

import { useState } from "react";
import { Button } from "@/core/ui/components/Button";
import { Card } from "@/core/ui/components/Card";
import { Input, Select } from "@/core/ui/components/Field";
import { centsForInput, euros } from "@/core/money";
import type { EditionView, ItemRow } from "@/modules/nouvel-an/data";
import { RULES, ruleSentence } from "@/modules/nouvel-an/domain/plan";
import { TEMPLATE_LISTS } from "@/modules/nouvel-an/domain/template";
import { packs } from "../GuestScreen";
import { MyShopping, ShoppingOf } from "../Meals";
import { ShoppingLines, shoppingOf } from "../Menus";
import { Window } from "../Window";
import { Avatar } from "../fete";
import { Remove } from "../kit";
import { More, Opener, Pill, Row, SPLIT_LABEL, Suggestions, field, first, rows, s, settings, type P } from "./bits";

type List = EditionView["lists"][number];

/** The shopping: a line per list, then each one's own. */
export function Lists({ view, run, pending }: P) {
  const [opened, setOpened] = useState<string | null>(null);
  const [whose, setWhose] = useState<string | null>(null);
  const lists = view.lists.filter((l) => (l.kind === "menus" ? l.items.length > 0 : view.modules.includes("lists")));
  const list = lists.find((l) => l.id === opened);
  const me = view.me?.guestId;
  const own = view.courses.find((c) => c.guestId === me);
  const others = view.courses.filter((c) => c.guestId !== me && c.items.length);
  const other = others.find((c) => c.guestId === whose);
  const things = (n: number) => (n ? `${n} chose${s(n)}` : "rien pour l'instant");
  return (
    <section className="flex flex-col gap-2.5">
      {view.modules.includes("lists") && <People view={view} run={run} pending={pending} />}
      {lists.length > 0 && (
        <Card className={rows}>
          {lists.map((l) => {
            const lines = l.kind === "menus" ? shoppingOf(view, l) : l.items;
            const bought = lines.filter((i) => i.bought).length;
            return (
              <Row
                key={l.id}
                lead={
                  <span aria-hidden="true" className="fete-icon">
                    {iconOf(l)}
                  </span>
                }
                title={l.name}
                sub={[lines.length ? `${lines.length} article${s(lines.length)}` : "vide pour l'instant", bought ? `${bought} acheté${s(bought)}` : ""].filter(Boolean).join(" · ")}
                end={l.totalCents > 0 ? <strong className="text-sm text-ink tabular-nums">{euros(l.totalCents)}</strong> : undefined}
                onClick={() => setOpened(l.id)}
              />
            );
          })}
        </Card>
      )}
      {(me || others.length > 0) && (
        <>
          <h2 className="px-1 text-sm font-extrabold text-ink">Les courses de chacun</h2>
          <Card className={rows}>
            {me && <Row lead={<Avatar name="Toi" label="TOI" />} title="Mes courses" sub={things(own?.items.length ?? 0)} onClick={() => setWhose(me)} />}
            {others.map((c) => (
              <Row key={c.guestId} lead={<Avatar name={c.name} />} title={first(c.name)} sub={things(c.items.length)} onClick={() => setWhose(c.guestId)} />
            ))}
          </Card>
        </>
      )}
      {view.modules.includes("lists") && (
        <Opener look="solid" icon="🛒" title="＋ Une liste">
          <NewList view={view} run={run} pending={pending} />
        </Opener>
      )}
      {list && (
        <Window key={list.id} title={list.name} icon={iconOf(list)} onClose={() => setOpened(null)}>
          {list.kind === "menus" ? (
            <div className="flex flex-col gap-3">
              <p className="text-sm text-muted">Ce qu&apos;il faut pour les repas&nbsp;: les mêmes ingrédients sont additionnés.</p>
              <div className="-mx-4">
                <ShoppingLines view={view} run={run} pending={pending} lines={shoppingOf(view, list)} />
              </div>
            </div>
          ) : (
            <ListSheet view={view} run={run} pending={pending} list={list} />
          )}
        </Window>
      )}
      {whose && whose === me && (
        <Window title="Mes courses" icon="🧺" onClose={() => setWhose(null)}>
          <MyShopping view={view} run={run} pending={pending} />
        </Window>
      )}
      {other && (
        <Window key={other.guestId} title={`Les courses de ${first(other.name)}`} icon="🧺" onClose={() => setWhose(null)}>
          <ShoppingOf items={other.items} />
        </Window>
      )}
    </section>
  );
}

const iconOf = (l: List) => (l.kind === "menus" ? "🍽️" : /boisson|boire|bar\b/i.test(l.name) ? "🍾" : /d[ée]co|matos|mat[ée]riel/i.test(l.name) ? "🎈" : /d[ée]j/i.test(l.name) ? "🥐" : "🛍️");

/** For how many it is all counted, and how. */
function People({ view, run, pending }: P) {
  const hc = view.headcount;
  const [n, setN] = useState(view.headcountOverride ? String(view.headcountOverride) : "");
  return (
    <Opener icon="👥" title={`Compté pour ${hc.people} personne${s(hc.people)}`} end={`${hc.days} jour${s(hc.days)}`} heading="Pour combien de personnes ?">
      {(close) => (
        <form
          className="flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run(settings(view, { headcountOverride: n }), "Nombre enregistré")) close();
          }}
        >
          <p className="text-sm text-ink">
            {hc.overridden ? "Le nombre que tu as fixé" : "Ceux qui ont dit oui"}, sur {hc.days} jour{s(hc.days)} et {hc.meals} repas
            {!hc.overridden && hc.personDays !== hc.people * hc.days ? `, soit ${hc.personDays} journées de présence` : ""}.
          </p>
          <p className="text-sm text-muted">Chaque article suit sa règle (par personne, par jour, par repas), moins ce qui reste en stock, arrondi au lot.</p>
          <label className={field}>
            Fixer un nombre toi-même (vide&nbsp;: ceux qui ont dit oui)
            <Input aria-label="Calculer les listes pour" value={n} onChange={(e) => setN(e.target.value)} inputMode="numeric" placeholder={String(view.guests.filter((g) => g.answer === "yes").length)} />
          </label>
          <Button type="submit" disabled={pending || n.trim() === (view.headcountOverride ? String(view.headcountOverride) : "")}>
            Enregistrer ce nombre
          </Button>
        </form>
      )}
    </Opener>
  );
}

function NewList({ view, run, pending }: P) {
  const [name, setName] = useState("");
  return (
    <>
      <form
        className="flex flex-col gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ type: "list", id: null, name, split: "presence" }, "Liste créée")) setName("");
        }}
      >
        <label className={field}>
          Son nom
          <Input aria-label="Nouvelle liste" value={name} onChange={(e) => setName(e.target.value)} placeholder="Petit-déj, déco…" maxLength={60} />
        </label>
        <Button type="submit" disabled={pending || !name.trim()}>
          Créer la liste
        </Button>
      </form>
      <Suggestions
        title="Listes toutes prêtes"
        pending={pending}
        items={TEMPLATE_LISTS.filter((l) => !view.lists.some((x) => x.name === l.name)).map((l) => ({ key: l.name, label: l.name, hint: `${l.items.length} articles` }))}
        onAdd={(key) => void run({ type: "suggestList", name: key }, "Liste ajoutée")}
      />
    </>
  );
}

function ListSheet({ view, run, pending, list: l }: P & { list: List }) {
  const [opened, setOpened] = useState<string | null>(null);
  const [name, setName] = useState(l.name);
  const people = new Map(view.guests.map((g) => [g.id, g.name]));
  const item = l.items.find((i) => i.id === opened);
  return (
    <div className="flex flex-col gap-3">
      {l.items.length > 0 ? (
        <Card className={rows}>
          <ul className="divide-y divide-line-soft">
            {l.items.map((it) => (
              <li key={it.id} className="flex items-center gap-1 pl-1.5">
                <button type="button" aria-pressed={it.bought} disabled={pending} data-step={it.bought ? "done" : "todo"} aria-label={`Acheté : ${it.name}`} onClick={() => void run({ type: "itemBought", itemId: it.id, bought: !it.bought })} className="fete-step" />
                <button type="button" aria-haspopup="dialog" onClick={() => setOpened(it.id)} className="fete-item pl-1!">
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[0.92rem] font-bold ${it.bought ? "text-muted line-through" : "text-ink"}`}>{it.name}</span>
                    <span className="block truncate text-xs text-muted">{[packs(it), it.need.costCents === null ? "" : euros(it.need.costCents)].filter(Boolean).join(" · ")}</span>
                  </span>
                  {it.guestId ? (
                    <>
                      <span className="sr-only">{first(people.get(it.guestId) ?? "?")} s&apos;en occupe</span>
                      <Avatar name={people.get(it.guestId) ?? "?"} />
                    </>
                  ) : (
                    !it.bought && <Pill>à qui&nbsp;?</Pill>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <p className="text-sm text-muted">Rien sur cette liste pour l&apos;instant.</p>
      )}
      {l.totalCents > 0 && (
        <p className="flex justify-between px-1 text-sm font-bold text-ink">
          <span>Total</span>
          <span className="tabular-nums">{euros(l.totalCents)}</span>
        </p>
      )}
      <Opener look="solid" icon="🛍️" title="＋ Un article">
        {(close) => <ItemForm run={run} pending={pending} listId={l.id} onDone={close} />}
      </Opener>
      <More title="✏️ Renommer, partager ou retirer la liste">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run({ type: "list", id: l.id, name, split: l.split }, "Liste renommée");
          }}
        >
          <Input aria-label="Nom de la liste" value={name} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1" maxLength={60} />
          <Button type="submit" variant="ghost" disabled={pending || !name.trim() || name === l.name}>
            Renommer
          </Button>
        </form>
        <label className={field}>
          Qui paie quoi&nbsp;?
          <Select aria-label={`Partage : ${l.name}`} value={l.split} disabled={pending} onChange={(e) => void run({ type: "list", id: l.id, name: l.name, split: e.target.value }, "Partage enregistré")}>
            <option value="presence">Payé {SPLIT_LABEL.presence}</option>
            <option value="equal">Payé {SPLIT_LABEL.equal}</option>
          </Select>
        </label>
        <div>
          <Remove label="Retirer la liste" confirmLabel={`Retirer « ${l.name} » et ses articles`} onConfirm={() => run({ type: "removeList", id: l.id })} />
        </div>
      </More>
      {item && (
        <Window key={item.id} title={item.name} icon="🛍️" onClose={() => setOpened(null)}>
          <div className="flex flex-col gap-4">
            <label className={field}>
              Qui s&apos;en occupe&nbsp;?
              <Select aria-label={`Qui s'occupe de : ${item.name}`} value={item.guestId ?? ""} disabled={pending} onChange={(e) => void run({ type: "takeItem", itemId: item.id, guestId: e.target.value || null, on: !!e.target.value })}>
                <option value="">Personne pour l&apos;instant</option>
                {view.guests
                  .filter((g) => g.answer !== "no" || g.id === item.guestId)
                  .map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
              </Select>
            </label>
            <ItemForm run={run} pending={pending} listId={l.id} item={item} onDone={() => setOpened(null)} />
            <div>
              <Remove label="Retirer l'article" confirmLabel={`Retirer « ${item.name} »`} onConfirm={() => run({ type: "removeItem", id: item.id })} />
            </div>
          </div>
        </Window>
      )}
    </div>
  );
}

/** An article: what, how much and for whom; its price, its packs and the stock are folded. */
function ItemForm({ run, pending, listId, item, onDone }: { run: P["run"]; pending: boolean; listId: string; item?: ItemRow; onDone: () => void }) {
  const [f, setF] = useState({
    name: item?.name ?? "",
    rule: item?.rule ?? "person_day",
    ratio: item ? String(item.ratio).replace(".", ",") : "1",
    unit: item?.unit ?? "",
    perPack: String(item?.perPack ?? 1),
    price: item?.packPriceCents != null ? centsForInput(item.packPriceCents) : "",
    stock: item ? String(item.stock).replace(".", ",") : "0",
    override: item?.overridePacks != null ? String(item.overridePacks) : "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const adjusted = !!item && item.overridePacks !== null && item.overridePacks !== item.need.computedPacks;
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run({ type: "item", id: item?.id ?? null, listId, name: f.name, rule: f.rule, ratio: f.ratio, unit: f.unit, perPack: f.perPack, packPriceCents: f.price, stock: f.stock, overridePacks: f.override }, item ? "Article enregistré" : "Article ajouté")) onDone();
      }}
    >
      <label className={field}>
        C&apos;est quoi&nbsp;?
        <Input aria-label="Article" value={f.name} onChange={set("name")} maxLength={60} placeholder="Des bières" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className={field}>
          Combien&nbsp;?
          <Input aria-label="Quantité" value={f.ratio} onChange={set("ratio")} inputMode="decimal" />
        </label>
        <label className={field}>
          De quoi&nbsp;?
          <Input aria-label="Unité" value={f.unit} onChange={set("unit")} maxLength={60} placeholder="canette 25 cl" />
        </label>
      </div>
      <label className={field}>
        Pour
        <Select aria-label="Règle" value={f.rule} onChange={set("rule")}>
          {RULES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </Select>
      </label>
      {item && (
        <p className="text-sm text-ink">
          {ruleSentence(item.rule, item.ratio)}
          {item.rule !== "fixed" ? ` → ${item.need.units.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}${item.unit ? ` ${item.unit}` : ""}` : ""}
          {item.stock > 0 ? `, ${item.stock} en stock` : ""} → <strong>{packs(item)}</strong>
          {adjusted ? ` (ajusté, le calcul dit ${item.need.computedPacks})` : ""}
        </p>
      )}
      <More title="⚙️ Prix, lot, stock, ajuster">
        <div className="grid grid-cols-2 gap-2">
          <label className={field}>
            Unités par lot
            <Input value={f.perPack} onChange={set("perPack")} inputMode="numeric" />
          </label>
          <label className={field}>
            Prix du lot (€)
            <Input value={f.price} onChange={set("price")} inputMode="decimal" placeholder="10,29" />
          </label>
          <label className={field}>
            Déjà en stock
            <Input value={f.stock} onChange={set("stock")} inputMode="decimal" />
          </label>
          <label className={field}>
            Ajuster (lots)
            <Input value={f.override} onChange={set("override")} inputMode="numeric" placeholder="le calcul" />
          </label>
        </div>
        <p className="text-xs text-muted">« Ajuster » garde ton chiffre, quoi que dise le calcul.</p>
      </More>
      <Button type="submit" disabled={pending || !f.name.trim()}>
        {item ? "Enregistrer l'article" : "Ajouter l'article"}
      </Button>
    </form>
  );
}
