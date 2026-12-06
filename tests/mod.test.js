// Checks on the mod's files that Herdr only notices at run time.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = new URL("../mods/space-icons/", import.meta.url);
const file = (n) => join(fileURLToPath(dir), n);
const main = readFileSync(file("main.js"), "utf8");

test("mod.json is valid", () => {
  const m = JSON.parse(readFileSync(file("mod.json"), "utf8"));
  assert.equal(typeof m.title, "string");
});

test("every icon in the ICONS table has its svg", () => {
  const block = main.slice(main.indexOf("const ICONS = ["), main.indexOf("];", main.indexOf("const ICONS = [")));
  const names = [...block.matchAll(/^\s*\["([\w-]+)",/gm)].map((m) => m[1]);
  assert.ok(names.length > 10, "ICONS table not found");
  for (const n of names) assert.ok(existsSync(file(`${n}.svg`)), `missing ${n}.svg`);
});

test("ICONS regexes compile", () => {
  const block = main.slice(main.indexOf("const ICONS = ["), main.indexOf("];", main.indexOf("const ICONS = [")));
  const rows = [...block.matchAll(/^\s*\["([\w-]+)",\s*(\/.*\/[a-z]*)\],?\s*$/gm)];
  assert.ok(rows.length > 10);
  for (const [, , lit] of rows) {
    const i = lit.lastIndexOf("/");
    assert.doesNotThrow(() => new RegExp(lit.slice(1, i), lit.slice(i + 1)), lit);
  }
});

test("svg icons are well-formed", () => {
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".svg"))) {
    const s = readFileSync(file(f), "utf8");
    assert.match(s, /<svg[\s>]/, f);
    assert.match(s, /<\/svg>\s*$/, f);
  }
});

test("main.js imports only what exists", () => {
  for (const [, rel] of main.matchAll(/from "(\.\/[^"]+)"/g)) assert.ok(existsSync(file(rel)), rel);
});

test("the Windows writeFile workaround is still there", () => {
  assert.match(main, /writeBytes/);
  assert.match(main, /WriteAllBytes/);
});

test("debug leftovers are not committed", () => {
  assert.doesNotMatch(main, /__dbg|favdebug/);
});
