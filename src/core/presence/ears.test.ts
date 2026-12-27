import { expect, it } from "vitest";
import { isLinked, listen, tellEach, tellMember } from "./ears";

it("tells each page what concerns its member, until its line closes", () => {
  const heard: string[] = [];
  const stops = [
    listen("lea", (e, d) => void heard.push(`lea:${e}:${d}`), true),
    listen("lea", (e, d) => void heard.push(`lea2:${e}:${d}`), true),
    listen("sam", (e, d) => void heard.push(`sam:${e}:${d}`), false),
  ];
  tellMember("lea", "beat");
  tellEach("here", (id) => (id === "sam" ? undefined : id));
  tellEach("line", () => "coucou", true);
  expect(heard).toEqual(["lea:beat:null", "lea2:beat:null", "lea:here:lea", "lea2:here:lea", "lea:line:coucou", "lea2:line:coucou"]);
  stops[0]!();
  expect(isLinked("lea")).toBe(true);
  stops[1]!();
  expect(isLinked("lea")).toBe(false);
  stops[2]!();
});

it("forgets a line that has been cut, without disturbing the others", () => {
  let n = 0;
  listen("a", () => {
    throw new Error("cut");
  }, true);
  const stop = listen("b", () => void n++, true);
  tellEach("line", () => 1);
  expect([n, isLinked("a"), isLinked("b")]).toEqual([1, false, true]);
  stop();
});
