# Space Icons

The Herdr sidebar's Spaces list, with a small icon tile on each row: the project's favicon, an
icon picked from its name, or its first letter. Same rows, headers per machine, git tail,
drag-to-reorder and right-click menu as Herdr's shipped `spaces` mod.

![Space Icons](preview.png)

**What you see:** a 31 px "Spaces" header (11.5 px, dim) with a + button, then the rows (13 px
text, 30 px high, 8 px corners). Left of each name is an 18 px tile with 5 px corners, 9 px from
the name. In this order of preference it holds: the project's favicon (18 px, 4 px corners, no
tile color); a white 12 px line icon on the space's color, chosen by keywords in the space name
and repo name; the first letter (10.5 px, bold, white) on that color. A name with a leading emoji
shows the emoji and gets no keyword icon. Colors: `#22a99a`, `#e3814f`, `#5b8def`, `#8b7cf6`,
`#3fae6a`, `#d9649a`, each new space taking the least used one. After the name, only what is
unusual: repo, branch (not main or master), `↑n` ahead, `↓n` behind. A worktree sits under its
checkout, 28 px high, indented 22 px, with a branch glyph instead of a tile. With more than one
machine, rows are grouped under 26 px machine headers. A sidebar narrower than 160 px shows a
rail of space numbers without icons.

**How it behaves:** full rows show no agent status. In the narrow rail each number has a mark:
`●` for blocked or done, `·` for working, idle and the rest, in that status's theme color.
Clicking a row selects the space. Right-click opens its menu. Hovering a row highlights it, and
the active row keeps the selected background and is scrolled into view. Dragging a row onto
another on the same machine reorders it: the dragged row fades to half and a 2 px accent line
marks the drop. + in the header makes a space. Clicking a machine header folds it; its + makes a
space there; it offers Copy for a login command or Connect for a rebuilt machine when needed.
Favicons appear a moment after start (other machines are slower).

**Built from:** one mod, `mods/space-icons/` (`mod.json`: `{ "place": "none", "title": "Spaces" }`),
cloned from Herdr's `spaces` mod; it goes where the layout had `spaces`. It reuses
`mods/workspace-chrome/` glyphs and opens the shipped `menu` and `machine-add` mods. `main.js`
holds the view, `lib.js` the helpers that need no Herdr API. Added to the original:
`fs/promises` (`exists`, `readdir`, `readFile`, `writeFile`, `mkdir`, `unlink`), `image()`,
`svg()`, `appHome()`, `readTextFile`, `writeTextFile`, `exec()`.

- Keyword table `ICONS`, first match wins, each a regex and an SVG in the mod folder, in this
  order: container, database, cloud, shield, network, radio, server, smartphone, globe, bot,
  flask, chart, mail, book, package, rocket, wrench, cpu, git, home, terminal, code. The 22 SVGs
  are white line drawings; the regexes are in `main.js`.
- Settings: `<home>/space-icons.json`, written with the defaults if missing. `paths` (files
  checked first, relative to the repo top), `search` (rules of `{ names, depth }`, `*` and `?`
  wildcards, any case), `skipFolders`, `maxFileKB` (4000). Defaults: `favicon.svg|png|ico` in the
  usual folders, then `favicon.*` of those types 3 folders deep, then `apple-touch-icon*.png`
  4 deep; the full list is `DEFAULT_CFG` in `lib.js`. Bad values fall back to the defaults.
- Search: from the first terminal's folder (else the space's own), repo top (nearest `.git`),
  `paths`, then each rule as a breadth-first walk. An `.ico` holding a PNG is unpacked in JS.
- Other machines: an `sh` script through `exec(..., { on })` finds the file (`git`, `find`),
  `wc` checks its size, `base64` carries it over.
- Cache: images in `<home>/favicons/<folder>-<hash>.<ext>`, their paths in `localStorage`
  (`space-icons.favicons`), cleared when the settings change (`space-icons.cfg`).

**Watch out:** `"transparent"` is not a color value (use `#00000000`) or the row fails to
render. To redraw when a favicon arrives, set a flag and call `cx.notify()` from a timer, not
from the finished promise. Do not write files into the mod's own folder at runtime: it reloads
the mod. On Windows `writeFile` with bytes writes an empty file, so write base64 text and decode
it with PowerShell. Settings are read when the mod loads. A walk stops after 600 entries. A
Windows machine reached from elsewhere gets no favicons. An `.ico` without a PNG inside may not
draw.

**Done when:** `herdr-app check mods/space-icons` passes; `<home>/space-icons.json` appears; a
space named `docker-stuff` with no favicon shows the container icon; a project with
`public/favicon.png` shows it; a space with no favicon and no keyword match shows its letter;
clicking a row selects that space.
