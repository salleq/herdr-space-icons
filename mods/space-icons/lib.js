// Pure helpers of the Space Icons mod: no Herdr APIs, so `npm test` can run them in Node.

// Settings: <herdr home>/space-icons.json, created with these defaults on first run.
// Edit it to search for other files; changes apply after the mod reloads (restart Herdr,
// or switch layout away and back) and the favicon cache is then cleared by itself.
//   paths       files checked first, relative to the repo's top folder, in this order
//   search      then, per rule in order: files whose name matches one of `names`
//               (* and ? wildcards, any case) up to `depth` folders deep; first match wins
//   skipFolders folders never searched
//   maxFileKB   bigger files are ignored
// An .svg, .png, .jpg, .webp or .ico (one holding a PNG) works as the icon.
export const DEFAULT_CFG = {
  paths: [
    "favicon.svg", "favicon.png", "favicon.ico",
    "public/favicon.svg", "public/favicon.png", "public/favicon.ico",
    "static/favicon.svg", "static/favicon.png", "static/favicon.ico",
    "src/favicon.svg", "src/favicon.png", "src/favicon.ico",
    "app/icon.svg", "app/icon.png", "app/favicon.ico",
    "src/app/icon.svg", "src/app/icon.png", "src/app/favicon.ico",
    "assets/favicon.svg", "assets/favicon.png", "assets/favicon.ico",
    "web/favicon.ico", "docs/favicon.ico", "www/favicon.ico", "site/favicon.ico",
    "images/favicon.png", "img/favicon.png", "data/favicon.png",
    "frontend/public/favicon.svg", "frontend/public/favicon.png", "frontend/public/favicon.ico",
    "client/public/favicon.svg", "client/public/favicon.png", "client/public/favicon.ico",
    "web/public/favicon.svg", "web/public/favicon.png", "web/public/favicon.ico",
  ],
  search: [
    { names: ["favicon.svg", "favicon.png", "favicon.ico"], depth: 3 },
    { names: ["apple-touch-icon*.png"], depth: 4 },
  ],
  skipFolders: ["node_modules", ".git", ".venv", "venv", "target", "__pycache__", ".next"],
  maxFileKB: 4000,
};

// The user's settings object -> a complete, safe one. Bad parts fall back to the defaults.
export function normalizeConfig(user) {
  user = user && typeof user === "object" ? user : {};
  const strs = (v, d) => Array.isArray(v) && v.every((x) => typeof x === "string") ? v : d;
  const search = Array.isArray(user.search)
    ? user.search
        .filter((r) => r && Array.isArray(r.names) && r.names.length && r.names.every((n) => typeof n === "string"))
        .map((r) => ({ names: r.names, depth: Math.max(0, Math.min(8, Number(r.depth) || 0)) }))
    : DEFAULT_CFG.search;
  return {
    paths: strs(user.paths, DEFAULT_CFG.paths),
    search,
    skipFolders: strs(user.skipFolders, DEFAULT_CFG.skipFolders),
    maxFileKB: Number(user.maxFileKB) > 0 ? Number(user.maxFileKB) : DEFAULT_CFG.maxFileKB,
  };
}

// A file-name pattern with * and ? wildcards -> a case-insensitive RegExp for the whole name.
export const globRe = (g) =>
  new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");

// A string as one sh word.
export const shq = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;

// The sh script that finds the favicon on another machine. Run it as
// `sh -c <script> sh <folder> <...cfg.paths>`: prints the repo top and the file, or exits 1.
export function buildRemoteScript(cfg) {
  const skip = cfg.skipFolders.map((s) => `-not -path ${shq(`*/${s}/*`)}`).join(" ");
  const rules = cfg.search.map((r) => {
    const names = r.names.map((n) => `-iname ${shq(n)}`).join(" -o ");
    return `[ -z "$f" ] && f=$(find "$top" -maxdepth ${r.depth + 1} -type f \\( ${names} \\) ${skip} 2>/dev/null | head -1)`;
  }).join("\n    ");
  return `
    top="$(git -C "$1" rev-parse --show-toplevel 2>/dev/null || echo "$1")"; shift
    for f in "$@"; do
      [ -f "$top/$f" ] && { echo "$top"; echo "$top/$f"; exit 0; }
    done
    f=
    ${rules}
    [ -n "$f" ] && { echo "$top"; echo "$f"; exit 0; }
    exit 1`;
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

export function fromBase64(text) {
  const lookup = new Map([...B64].map((c, i) => [c, i]));
  const out = new Uint8Array(Math.floor(text.length * 3 / 4));
  let bits = 0, acc = 0, n = 0;
  for (const c of text) {
    const v = lookup.get(c);
    if (v === undefined) continue;
    acc = (acc << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out[n++] = (acc >> bits) & 255; }
  }
  return out.slice(0, n);
}

export function toBase64(b) {
  let out = "";
  for (let i = 0; i < b.length; i += 3) {
    const n = (b[i] << 16) | ((b[i + 1] ?? 0) << 8) | (b[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : "=") + (i + 2 < b.length ? B64[n & 63] : "=");
  }
  return out;
}

// An .ico often holds a PNG: take the biggest one out (the loader may not read .ico).
export function pngFromIco(b) {
  const count = b[4] | (b[5] << 8);
  let best = null;
  for (let i = 0; i < count; i++) {
    const o = 6 + i * 16;
    const size = (b[o + 8] | (b[o + 9] << 8) | (b[o + 10] << 16) | (b[o + 11] << 24)) >>> 0;
    const at = (b[o + 12] | (b[o + 13] << 8) | (b[o + 14] << 16) | (b[o + 15] << 24)) >>> 0;
    const png = b[at] === 0x89 && b[at + 1] === 0x50 && b[at + 2] === 0x4e && b[at + 3] === 0x47;
    if (png && (!best || size > best.size)) best = { size, at };
  }
  return best ? b.slice(best.at, best.at + best.size) : null;
}
