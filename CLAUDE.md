# Some Me-Time

Studio-wide rules (stack, look, palette, tone, git) are in `../CLAUDE.md`. This file adds game-specific detail.
Replaces Self-Care Speedrun (owner, 6 Dec 2026: its 5-second timer made it unreadable; "speedrun is the wrong
approach"). Repo `memoryleakgames/some-me-time` (public, created 6 Dec 2026), served by GitHub Pages from `main` at
https://memoryleakgames.com/some-me-time/, so pushing to `main` publishes: ask first. The old /self-care-speedrun/
page redirects here. The home page card uses `images/home-card.png` (copy it to the site again after re-rendering).
`DESIGN.md` summarises the design the owner approved on 6 Dec 2026
(full doc: https://claude.ai/artifact/ChXxAzu4XJJwnwzqdgkUCe); change it when the rules change.

## What it is
A calm, untimed planning puzzle inside **Unwindr**, a pushy pastel wellness app with a blob coach, **Bloop**. Each of
20 hand-made weeks (4 chapters: a normal week, new job, wedding season, new apartment) is a calendar with fixed blocks
(work, chores, plans). Fit the tray of self-care blocks into the gaps while following Unwindr's rules. The joke: the
wellness list gets longer and stranger every week. Stars: 1 = Done (no placed block breaks a rule), 2 = every block
placed, 3 = and one day in view left completely empty. Week 20 (Unwindr Premium) can't all fit: the point is to
leave things out. Press Done and the week plays out (about a second a day, tap to skip), then results.
Play area: the Unwindr world (pastel calendar drawn in code, no outlines). Menus, the play bar, results, the week
list and the share card: the studio frame.

## Layout
Classic scripts sharing `window.SMT`; load order writing, audio, draw, plan, weeks, board, card, main.
- `js/writing.js` – player-facing writing: screen copy, the self-care catalogue (`items`: name, emoji, Bloop's
  playback line, optional `noun` for rule wording), rule wording (`rule(r, week)`), Bloop's lines, results, share.
- `js/weeks.js` – `SMT.CHAPTERS`, `SMT.WEEKS`: the 20 weeks, their own words included (title, Bloop's intro, labels on
  fixed blocks). Fixed blocks are `[day, hour, length, kind, label]` (day 0 = Mon). `tags` mark days ("drinks" the
  night before).
- `js/plan.js` – the model, no DOM: `SMT.CAT` (block lengths), rule checks (`CHECK`), `SMT.Plan` (fits, fitAround,
  place, remove, undo, reset, check, stars, emptyDays), `SMT.solve` (depth-first search, used by the tool and the
  preview images), hour labels.
- `js/draw.js` – `SMT.D`: the pastel palette and shape helpers, carried over from Self-Care Speedrun (`bloop`, `blob`,
  `face`, `rr`…).
- `js/board.js` – `SMT.Board`: layout (tall / wide / compact), the calendar, tray, rule cards, Bloop's bubble or toast,
  hit testing. `drawCalendar` and `geom` are reused by the share card.
- `js/audio.js` – Web Audio, all synthesized: an ambient music loop (8-second pad chords, random pentatonic bells, a
  generated room reverb), a nature bed per chapter (`scene`: rain, birds, breeze; `SCENES` in main.js), soft effects.
  Music starts on the first tap or key press anywhere. iPhone silent-switch fix in `unlock()` (audioSession
  "playback" plus a silent looping <audio>). Mute in `smt.muted`.
- `js/card.js` – `SMT.drawShare` (1080x1080 per week), `SMT.drawPreview` (1200x630 link preview / 1200x675 home card,
  week 17 solved by `SMT.solve`).
- `js/main.js` – screens (body class `st-*`), pointer (tap, drag) and keyboard input, the week playing out, saving,
  sharing. Console helpers: `SMT.debug.week(n)`, `.solve()` (fills a 3-star answer), `.plan()`, `.unlock()`, `.forget()`.
- `tools/solve.js` – `node tools/solve.js [week] [--show]`: checks every week (fixed blocks overlap or outside the
  hours, unknown items), counts 2-star and 3-star answers per empty day. Weeks 1-19 must each have a 3-star answer.
  Counts treat same-length blocks no rule mentions as interchangeable. Run after changing a week or a rule.
- `tools/make_images.py` – renders `images/social-card.png`, `images/home-card.png` (from `social/card.html`) and
  `icons/` (from `tools/icon.html`) with headless Edge.

## Rules worth knowing
- Tap a chip to select it (Bloop says its name and length), tap a calendar cell to place it: the block goes where it
  covers the tapped hour (`fitAround`). Tap a placed block to send it back (it stays selected). Drag works for both.
  Keyboard: 1-9 pick from the tray, arrows move the cursor, Enter/Space places or picks up, Backspace sends back,
  Z undoes, Esc deselects / opens the menu, M mutes.
- Rules are checked live: a breaking block turns pink with "!", its rule card turns pink, Bloop reads it out and Done
  is disabled. Pair rules (`follows`, `together`, `apart`) only judge once both blocks are placed.
- Saved in localStorage only: `smt.stars` ({ week index: best stars }), `smt.muted`. Week n opens once week n-1 has
  at least one star.
- Layouts: tall (phones upright; Undo/Reset/Done in a bottom bar below 640px wide), wide (calendar left, column right),
  compact (available height under 400px, e.g. 700x260: wider right column, emoji-only chips, Bloop as a toast).
  Every week has been checked to fit at 375x667, 375x812, 700x260, 768x1024, 1024x600 and 1280x800.
- Local server: the `inbox-zero-hero` launch config (port 8180) serves the studio folder, so the game is at
  http://localhost:8180/some-me-time/.
