# Space Icons

The Herdr sidebar's Spaces list, with a small icon tile on each row. The tile is 18 px, rounded,
left of the space's name. Same rows, headers per machine, git tail, drag-to-reorder and
right-click menu as Herdr's shipped `spaces` mod.

**What you see:** per row, in this order of preference: the project's favicon (no tile
background, 18 px); a white line icon on the space's colored tile (12 px) chosen by keywords
in the space name and repo name; the first letter on the colored tile. A name with a leading
emoji keeps the emoji.

**How it behaves:** favicon search runs once per folder and machine; found paths are cached in
`localStorage` and files under `<home>/favicons/` (outside the mod folder: saving into a mod
folder reloads the mod). Icons appear a moment after start (remote machines are slower).

**Built from:** clone Herdr's `spaces` mod. Add `fs/promises` (`exists`, `readdir`, `readFile`,
`writeFile`, `mkdir`), `image()` and `svg()`, `appHome()`, `exec()`. Keyword table `ICONS`
(first match wins) mapping regexes to 22 SVGs in the mod folder. Favicon search: repo top
(nearest `.git`), a list of common paths, then a depth-limited walk (skip `node_modules`,
`.git`); `.ico` holding a PNG is unpacked in JS. Remote: `sh` script via `exec(..., {on})`,
bytes moved as base64 and decoded in JS.

**Watch out:** `"transparent"` is not a color value (use `#00000000`) or the row fails to
render. Call `cx.notify()` from a timer, not from a finished `spawn`. Do not write files into
the mod's own folder at runtime.

**Done when:** `herdr-app check mods/space-icons` passes; a space named `docker-stuff` shows the
container icon; a project with `public/favicon.png` shows it; a space with no match shows its letter.
