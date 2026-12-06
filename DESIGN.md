# Some Me-Time: design (approved by the owner, 6 Dec 2026)

Full doc: https://claude.ai/artifact/ChXxAzu4XJJwnwzqdgkUCe. Change this summary when the rules change.
Replaces Self-Care Speedrun, whose 5-second timer made it unreadable.

## Pitch
Unwindr now plans your week. Each level is one jammed week; Unwindr hands you a tray of self-care to fit into the gaps.
Fit it in, press Done, and the week plays out while Bloop cheers. The wellness list keeps growing (water and an early
night in week 1; cold plunges, sound baths, mouth taping and a digital detox retreat later). The target is the wellness
industry, never the player.

## How a week plays
- Calendar: days across, hours down; each week shows only the days and hours it needs.
- Fixed blocks (work, chores, plans, meetings, wedding things, moving jobs) can't move.
- Tray: that week's self-care blocks, each with a length. Tap a block, tap a slot; tap a placed block to send it back;
  drag also works; keyboard too. Undo and Reset always there. No timers.
- Rules: short plain-English cards, 0-6 per week, stacking within a chapter. A breaking block is marked and the reason
  shown in one line.
- Done works once nothing placed breaks a rule. Leaving self-care out is allowed.
- Stars: 1 finished, 2 every block placed, 3 every block placed and one day (evening / morning) completely empty.
- The week plays out (~1 s per day, tap to skip): blocks pop with Bloop's line; an empty day gets "Unwindr couldn't
  find you. Concerning."

## Weeks
20 hand-made weeks in 4 chapters of 5: a normal week (evenings 6-11pm), new job (mornings 6-9am), wedding season
(a Fri-Mon long weekend, 9am-7pm), moving flat (evenings 5-11pm). Week 20, Unwindr Premium, can't all fit: the only
way to finish is to leave things out, and Bloop accepts that you rested. Each week 1-19 is checked by tools/solve.js to
have a 3-star answer. Stars saved in the browser; any reached week can be replayed.

## Look and sound
Frame = studio brand (play bar, menus, results, week list, share card). Play area = Unwindr's pastel calendar:
colour-coded blocks (work lavender, chores butter, plans peach, meetings sky, wedding rose, moving grey, self-care
mint), soft shapes, no outlines; Bloop beside it. It must read as a calendar (day headers, hour labels, named events of
different lengths), never a field of same-size tiles (Click-o-Mania). Sound: slow spa loop at a fixed tempo, a pop to
place, a soft bonk when a rule breaks, chimes during playback.

## Share
Text: "Some Me-Time, week 7 (title): fitted in 9 of 9 self-care tasks and kept Thursday free. ★★★" + link.
1080 share card with the week's calendar. 1200x630 link preview, 1200x675 home card.
Home page line: "Fit some me-time into a week that doesn't want you to."
