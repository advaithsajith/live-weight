# LIVE WEIGHT (Hanging Weight, part two)

**Play it in your browser:** https://advaithsajith.github.io/live-weight/ · Part one: https://advaithsajith.github.io/hanging-weight/

The prequel to Hanging Weight. You are Wes Halloran, foreman and grader at Dunmore Provisions,
in the plant's last week. Same building and engine as part one, played from the other side.

Run it: `python -m http.server 8837 --directory live-weight` (launch config `live-weight`).
About 10 minutes.

## Controls
WASD move, mouse look, Shift hurry, E use (hold where it says HOLD), F torch, 1/2/3 on grading
cards and at the final choice, Esc pause. A crumb trail leads to each objective.

## The three shifts
1. **Monday, day shift.** Clock in, read head office's notice, grade four hogs in Cooler 2
   (the fourth weighs 61.2 kg and is not there), radio it in.
2. **Wednesday, night.** Start the render line alone, check the scale on the kill floor,
   meet the first night cleaner, and become the voice on his radio.
3. **Friday, last night.** Put on the apron and the butcher paper (the view narrows to two
   eye holes), cut the mains, and bring the cleaner to the scale. His torch gives him away;
   he runs, breaks free once, and hides in lockers (listen for breathing).
   At the scale you choose: send him home (the loop that is part one) or feed the line.

## Files
- `js/game.js` is part two's game. `js/gfx.js`, `map.js`, `audio.js`, `grader.js` are copies of part one's engine.
- `tools/make_cleaner.py` builds the cleaner in Blender using part one's asset helpers.
- `tools/make_title.py` + `tools/title_crunch.py` make the LIVE WEIGHT title. `tools/bump.py` bumps script versions.

## Test hooks
`HW.dbg.startShift(1|2|3)`, `HW.dbg.go(step)` (steps 0-11), `HW.step(seconds)`, `HW.dbg.tp(tx, tz, yaw)`, `HW.dbg.state()`.

Credits: see CREDITS.md (same assets as part one, plus the cleaner model made for this game).

Licence: see LICENSE (view and play only; third-party parts keep their own licences, listed in CREDITS.md).
