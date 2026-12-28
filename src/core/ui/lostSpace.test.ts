import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * The compiler of the site drops the space at the start of a text of a page when that text holds an « &apos; » and runs to
 * the end of its line: « {name} t&apos;invite » was read « Lout'invite ». Such a space is written {" "}.
 */
function lost(source: string): string[] {
  const out: string[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isJsxText(node) && /^[ \t]+\S/.test(node.text) && /&#?\w+;/.test(node.text) && node.text.includes("\n")) out.push(node.text.trim().slice(0, 80));
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile("page.tsx", source, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX));
  return out;
}

describe("the texts of the pages", () => {
  it("knows one that loses its space", () => {
    expect(lost("<p>\n  {name} t&apos;invite\n</p>")).toHaveLength(1);
    expect(lost('<p>\n  {name}{" "}\n  t&apos;invite\n</p>')).toHaveLength(0);
    expect(lost("<p>{name} t&apos;invite</p>")).toHaveLength(0);
  });
  it("never lose it", { timeout: 60_000 }, () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx"));
    expect(files.length).toBeGreaterThan(300);
    const source = (f: string) => readFileSync(join("src", f), "utf8");
    expect(files.flatMap((f) => (/&\w+;/.test(source(f)) ? lost(source(f)).map((text) => `${f}: ${text}`) : []))).toEqual([]);
  });
});
