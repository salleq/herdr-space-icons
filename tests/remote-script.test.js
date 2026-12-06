// Runs the generated remote script with a real sh against fixture folders.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DEFAULT_CFG, buildRemoteScript } from "../mods/space-icons/lib.js";

const hasSh = spawnSync("sh", ["-c", "exit 0"]).status === 0;
const opts = { skip: !hasSh && "needs a POSIX sh" };

function project(files) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "space-icons-")));
  for (const f of files) {
    mkdirSync(join(dir, f, ".."), { recursive: true });
    writeFileSync(join(dir, f), "x");
  }
  return dir;
}

function run(dir, cfg = DEFAULT_CFG, cwd = dir) {
  const r = spawnSync("sh", ["-c", buildRemoteScript(cfg), "sh", cwd, ...cfg.paths], { encoding: "utf8" });
  const [top, path] = r.stdout.trim().split("\n").map((p) => p.split("\\").join("/"));
  return { code: r.status, top, path, stderr: r.stderr, stdout: r.stdout };
}

test("generated script is valid sh (sh -n)", opts, () => {
  const r = spawnSync("sh", ["-n", "-c", buildRemoteScript(DEFAULT_CFG)], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("a listed path wins", opts, () => {
  const dir = project(["public/favicon.png", "deep/er/favicon.svg"]);
  try {
    const r = run(dir);
    assert.equal(r.code, 0, r.stderr);
    assert.equal(r.path, join(dir, "public/favicon.png").split("\\").join("/"));
  } finally { rmSync(dir, { recursive: true }); }
});

test("falls back to the depth-limited search", opts, () => {
  const dir = project(["bot/static/web/favicon.png"]);
  try {
    const r = run(dir);
    assert.equal(r.code, 0, r.stderr);
    assert.equal(r.path, join(dir, "bot/static/web/favicon.png").split("\\").join("/"));
  } finally { rmSync(dir, { recursive: true }); }
});

test("search depth is respected", opts, () => {
  const dir = project(["a/b/c/d/favicon.png"]);
  try {
    assert.equal(run(dir).code, 1);
    assert.equal(run(dir, { ...DEFAULT_CFG, search: [{ names: ["favicon.png"], depth: 4 }] }).code, 0);
  } finally { rmSync(dir, { recursive: true }); }
});

test("skipped folders are not searched", opts, () => {
  const dir = project(["node_modules/pkg/favicon.png", ".venv/x/favicon.ico"]);
  try {
    assert.equal(run(dir).code, 1);
  } finally { rmSync(dir, { recursive: true }); }
});

test("second rule: apple-touch-icon", opts, () => {
  const dir = project(["app/static/apple-touch-icon.png"]);
  try {
    assert.equal(run(dir).path, join(dir, "app/static/apple-touch-icon.png").split("\\").join("/"));
  } finally { rmSync(dir, { recursive: true }); }
});

test("custom rule with wildcards and several names, in order", opts, () => {
  const dir = project(["docs/Logo-small.SVG", "docs/readme.md"]);
  try {
    const cfg = { ...DEFAULT_CFG, search: [{ names: ["nothing.png"], depth: 2 }, { names: ["logo*.svg", "x.ico"], depth: 2 }] };
    assert.equal(run(dir, cfg).path, join(dir, "docs/Logo-small.SVG").split("\\").join("/"));
  } finally { rmSync(dir, { recursive: true }); }
});

test("names with spaces and quotes are safe", opts, () => {
  const dir = project(["my icons/it's here.png"]);
  try {
    const cfg = { ...DEFAULT_CFG, paths: [], search: [{ names: ["it's here.png"], depth: 2 }] };
    assert.equal(run(dir, cfg).path, join(dir, "my icons/it's here.png").split("\\").join("/"));
  } finally { rmSync(dir, { recursive: true }); }
});

test("nothing found: exit 1, no output", opts, () => {
  const dir = project(["README.md"]);
  try {
    const r = run(dir);
    assert.equal(r.code, 1);
    assert.equal(r.stdout, "");
  } finally { rmSync(dir, { recursive: true }); }
});

test("an empty search list only checks the listed paths", opts, () => {
  const dir = project(["a/favicon.png"]);
  try {
    assert.equal(run(dir, { ...DEFAULT_CFG, search: [] }).code, 1);
  } finally { rmSync(dir, { recursive: true }); }
});
