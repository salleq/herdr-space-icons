# Space Icons for Herdr

![Space Icons](preview.png)

A [Herdr](https://herdr.dev) mod: the spaces list shows a descriptive icon for each
workspace instead of its first letter.

1. The **project's favicon**, if one is found (`favicon.svg|png|ico` in the usual places,
   else any `favicon.*` up to three folders deep, else an `apple-touch-icon*.png`).
2. Otherwise an **icon picked by keywords** in the space's or repo's name
   (`docker`, `db`, `server`, `web`, `agent`, `test`, ...). Edit the `ICONS` table in
   `main.js` to add your own words.
3. Otherwise the letter, as before. A leading emoji in the name is kept as is.

Favicons also work for spaces on other machines (Herdr core on macOS/Linux): the file
is found there and copied over. Copies live in `<herdr home>/favicons/`.

## Install

Copy `mods/space-icons/` to `~/.config/herdr-app/mods/`. Herdr's own mods are read-only,
so use it from your own layout: clone the layout (`herdr-app do layout.clone
'{"name":"main","as":"my-layout"}'`) and in `layouts/my-layout.json` change the sidebar
block `"mod": "spaces"` to `"mod": "space-icons"`.

## What it runs

It reads files in the folders of your spaces (to find the favicon), runs `git` like the
original mod does, and for spaces on another machine runs `sh`, `git`, `find`, `wc` and
`base64` there through Herdr (`exec`). It never uses the network by itself.

## Platforms

- Local Herdr app: macOS and Windows (tested). Linux uses only Herdr's `fs` API and should
  work. On Windows, `writeFile` of bytes writes an empty file, so icons are saved via base64 + PowerShell.
- Other machines (`hc`): macOS or Linux. A *remote* Windows machine gets no favicons (local Windows works); its spaces get the keyword icon or letter.

Files over 4 MB are ignored. Based on Herdr's `spaces` mod, Apache-2.0 (see `NOTICE`).

## Settings: what is searched

On first run the mod writes `<herdr home>/space-icons.json` (`~/.config/herdr-app/` on
macOS/Linux, `%USERPROFILE%\.config\herdr-app\` on Windows) with every default in it. Edit it
to look for other files:

| Key | Meaning |
| --- | --- |
| `paths` | Files checked first, relative to the repo's top folder, in this order. |
| `search` | Then, per rule in order, files whose name matches one of `names` (`*` and `?` wildcards, any case) up to `depth` folders deep. First match wins. |
| `skipFolders` | Folders never searched. |
| `maxFileKB` | Bigger files are ignored. |

For example, to also use `logo.svg` or `icon.png`, add a rule:
`{ "names": ["logo.svg", "icon.png"], "depth": 2 }` to `search`.
`.svg`, `.png`, `.jpg`, `.webp` and `.ico` (holding a PNG) work. A change applies after the
mod reloads (restart Herdr, or switch layout away and back); the favicon cache clears itself.

## Tests

```
npm test
```

Needs Node 20+ (no dependencies). The tests cover the pure helpers in `mods/space-icons/lib.js`
(settings, wildcards, base64, `.ico` unpacking), run the generated remote search script with a
real `sh` against fixture folders, and check the mod's files (every icon in the `ICONS` table has
its SVG, `mod.json` is valid, imports exist). Put new logic that does not need Herdr's APIs in
`lib.js` so it can be tested.

They run automatically on every push and pull request (GitHub Actions: Linux, macOS and Windows,
Node 20 and 22), and locally before every `git push` once you enable the hook, one time per clone:

```
git config core.hooksPath .githooks
```
