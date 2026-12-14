# Building an act of "The Nut That Brought Down a Rocket"

The film is one page (`index.html` + `main.js`) rendered frame by frame by the Lemo-Opuscar tools. Act 1 (the
approved pilot) is `acts/act01.js`: read it first, it is the quality bar and shows every engine in use.

## The act contract

Each act is `acts/actNN.js` and exports:

```js
export const act = { name: 'Buying a Rocket', t0, t1, render(t) { ...; return 'flat'; } };
```

- `t0`/`t1`: the act's span on the film clock. Use the voice: `t0 = ls(firstLine) - 0.6`, `t1 = ls(nextActFirstLine) - 0.6` (keep the spans in the placeholder file you replace).
  The last act ends at `DUR`.
- `render(t)` draws the whole frame for any `t` in its span (pure: no state between frames, no `Math.random`, no
  `Date`) and returns `'flat'` (drawn on `fg`, the 2D canvas) or `'gl'` (cel anime drawn on `sc`/`gg` and finished
  with `post.render(sc, gg.canvas, Math.floor(t * 24), null, overrides)`).
- Register sound cues with `cue(t, type)` at module load (types below). They drive the mix.

Imports: copy the header of `acts/act01.js`. Timing helpers from `../core.js`:
- `ls(n)`, `le(n)`: start/end of script line `n` (lines are numbered across the whole film; your lines are given in
  your brief). `w(n, 'word', k = 1)`: start of a spoken word in line `n` (lowercase letters/digits only, k-th
  occurrence). **Every cut, reveal, stamp and title lands on a spoken word.**
- `seg, clamp, lerp, eio, eo, back(x, s)`, `twos(t)` (12 fps stepping for cel/puppet motion), `rnd(i)` (seeded).

## The four styles (engines)

| Engine | Use for | Key functions |
|---|---|---|
| `st_cel.js` (80s Cel Anime on tape) | launches, flight, landings, catches, spectacle | painted plates `SPACE EARTH DUSK REENTRY` (+ `plate(fn)` to paint new ones: colour + emissive pair), `drawShip(g, SHIP.day/dusk/hot, x, y, rot, scale)` (Starship), `stampShip`, `flame`, `drawTower(... which)`, `speedLines`, `blitPlate`, `osd` (camcorder text). Cels on twos, camera on ones. Glow only from `gg`. |
| `st_dossier.js` (Halftone Dossier) | investigations, findings, numbers, verdicts, contracts | paper `pp`, `halftone(g, clipFn, density, col)`, `headline(g, text, x, y, size, t0, t)` (per-letter pop, misregistered shadow), `stamp(g, text, x, y, size, t0, t, col, rot)`, `hud(g, left, right)`, `drawNut`, palette `INK`. Cards are one idea each; everything enters with overshoot; dot wipe or hard cut between pages. |
| `st_blue.js` (Blueprint) | mechanisms, sequences, engineering cause and effect | `sheet(g, cx, cy, z)` (camera over the sheet, returns `{lw}`), `draw(g, pts, p, {w, dash})` (draw-on with glowing nib), `paper`, `hatch`, `note` (hand-lettered), `dim`, `balloon`, `titleBlock`, `redStamp` (one per act), `rectPts`, `circPts`. Blue and white only; drafting order: centre lines, outlines, detail, hatching, dimensions, balloons, notes. |
| `st_spy.js` (60s cut paper) | chapter titles, montages, the ending | `piece(g, key, ptsFn, col, {gap})` (scissor-cut paper piece, cached by key), `circ`, `hexP`, `cutWord(g, text, x, y, size, t0, t, col, ground)`, palette `SPY`, paper texture `spc` (multiply it over). Four inks, silhouettes, brass-stab cuts. |

## Quality bar (from the user's director's bible and Lemo-Opuscar DIRECTOR.md)

- Every technical claim gets a visible cause-and-effect picture. One causal idea per diagram.
- Show only dates and numbers that advance the story; label reconstructions ("simplified reconstruction").
- Camera: slow push, controlled moves; no whip pans, no fake handheld. At least three framing changes per act.
- Something always moves (never a still frame over ~1.5 s): drift, draw-on, a light band, a slow push.
- Subject at least a third of the frame height at key moments; text never covers the subject; nothing below ~60 px
  from the bottom edge. No burned subtitles.
- Humour is in the narration: keep visuals restrained on jokes (a held beat, a scale contrast), never cartoon sounds.
- No real logos or people. Elon Musk is never drawn as a person (a silhouette at most, in cut paper).
- Fonts: system fonts only ('Arial Black', Impact, Consolas, Bahnschrift, 'Ink Free'). No network loads.

## Sound cue types (`cue(t, type)`)

`page` (paper slide), `stamp`, `pop` (a card/letter lands), `flash`, `wipe`, `slap` (cut paper), `stab` (brass stab
for a cut), `title`, `ignite`, `roar_end`, `catch`, `land`, `boom` (failure/explosion, keep it restrained),
`tick` (metal tick on the nut), `draw` (pen on blueprint, start of a draw-on), `silence` (music drops out until the
next cue), `rise` (riser into the next cue), `music:<mood>` (score section change: `wonder`, `tension`, `sneak`,
`blueprint`, `triumph`, `spy`, `reflect`).

## Testing your act

From `C:/Users/munta/lemo-opuscar` (set `PLAYWRIGHT_CHROME` to
`C:/Users/munta/AppData/Local/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-win64/chrome-headless-shell.exe`):

```sh
(main.js already lists every act; never run build-main.mjs or edit shared files)
node core/render/still.mjs "<film>" 210 215 220 --prefix a05_    # stills into <film>/stills/
```

Read your stills and fix what you see before you report. A page error stops the tool: fix it.
