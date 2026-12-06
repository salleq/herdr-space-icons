import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_CFG, normalizeConfig, globRe, shq, buildRemoteScript, fromBase64, toBase64, pngFromIco } from "../mods/space-icons/lib.js";

test("globRe: * and ? wildcards, any case, whole name", () => {
  const re = globRe("apple-touch-icon*.png");
  assert.ok(re.test("apple-touch-icon.png"));
  assert.ok(re.test("Apple-Touch-Icon-180x180.PNG"));
  assert.ok(!re.test("apple-touch-icon.png.bak"));
  assert.ok(!re.test("my-apple-touch-icon.png"));
  assert.ok(globRe("icon-?.png").test("icon-1.png"));
  assert.ok(!globRe("icon-?.png").test("icon-12.png"));
});

test("globRe: regex characters in a name are literal", () => {
  const re = globRe("fav+icon(1).svg");
  assert.ok(re.test("fav+icon(1).svg"));
  assert.ok(!re.test("favvicon1.svg"));
  assert.ok(!globRe("a.b").test("axb"));
});

test("shq: quotes one sh word, including single quotes", () => {
  assert.equal(shq("favicon.svg"), "'favicon.svg'");
  assert.equal(shq("it's"), `'it'\\''s'`);
});

test("normalizeConfig: defaults for missing, empty or wrong input", () => {
  for (const bad of [undefined, null, {}, [], "x", 5]) {
    assert.deepEqual(normalizeConfig(bad), DEFAULT_CFG);
  }
});

test("normalizeConfig: keeps good parts, replaces bad ones", () => {
  const c = normalizeConfig({
    paths: ["logo.svg"],
    search: [{ names: ["logo.*"], depth: 99 }, { names: [] }, { names: [1] }, null],
    skipFolders: "nope",
    maxFileKB: -3,
  });
  assert.deepEqual(c.paths, ["logo.svg"]);
  assert.deepEqual(c.search, [{ names: ["logo.*"], depth: 8 }]);
  assert.deepEqual(c.skipFolders, DEFAULT_CFG.skipFolders);
  assert.equal(c.maxFileKB, DEFAULT_CFG.maxFileKB);
});

test("normalizeConfig: an empty search list is allowed (turns the walk off)", () => {
  assert.deepEqual(normalizeConfig({ search: [] }).search, []);
});

test("DEFAULT_CFG: sane and JSON round-trips (it is written to space-icons.json)", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(DEFAULT_CFG)), DEFAULT_CFG);
  assert.deepEqual(normalizeConfig(DEFAULT_CFG), DEFAULT_CFG);
  assert.ok(DEFAULT_CFG.paths.every((p) => !p.startsWith("/") && !p.includes("..")));
});

test("base64: round trip for every length and all byte values", () => {
  for (let len = 0; len < 40; len++) {
    const b = Uint8Array.from({ length: len }, (_, i) => (i * 37 + len) & 255);
    assert.deepEqual(fromBase64(toBase64(b)), b);
    assert.equal(toBase64(b), Buffer.from(b).toString("base64"));
  }
  const all = Uint8Array.from({ length: 256 }, (_, i) => i);
  assert.deepEqual(fromBase64(toBase64(all)), all);
});

test("fromBase64: ignores newlines and whitespace", () => {
  assert.deepEqual(fromBase64("aGVs\nbG8=\n"), new Uint8Array(Buffer.from("hello")));
});

// A minimal .ico: header + directory entries + image data.
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let at = head.length;
  images.forEach((img, i) => {
    const o = 6 + i * 16;
    head.writeUInt32LE(img.length, o + 8);
    head.writeUInt32LE(at, o + 12);
    at += img.length;
  });
  return new Uint8Array(Buffer.concat([head, ...images]));
}
const PNG_SIG = [0x89, 0x50, 0x4e, 0x47];

test("pngFromIco: takes the biggest PNG out", () => {
  const small = Buffer.from([...PNG_SIG, 1, 2]);
  const big = Buffer.from([...PNG_SIG, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(pngFromIco(ico([small, big])), new Uint8Array(big));
});

test("pngFromIco: null when the .ico holds only bitmaps", () => {
  assert.equal(pngFromIco(ico([Buffer.from([40, 0, 0, 0, 9, 9])])), null);
});

test("buildRemoteScript: parenthesised find groups are escaped for sh", () => {
  const s = buildRemoteScript(DEFAULT_CFG);
  assert.ok(s.includes("\\( -iname 'favicon.svg' -o -iname 'favicon.png' -o -iname 'favicon.ico' \\)"));
  assert.ok(!/[^\\]\( -iname/.test(s), "an unescaped ( before -iname is a sh syntax error");
});

test("buildRemoteScript: depth, skip folders and quoting come from the settings", () => {
  const s = buildRemoteScript({ ...DEFAULT_CFG, search: [{ names: ["it's.svg"], depth: 2 }], skipFolders: ["dist"] });
  assert.ok(s.includes("-maxdepth 3 "));
  assert.ok(s.includes("-not -path '*/dist/*'"));
  assert.ok(s.includes(`-iname 'it'\\''s.svg'`));
  assert.ok(!s.includes("node_modules"));
});
