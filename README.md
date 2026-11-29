# Live Weight

Part two of the Hanging Weight series, and the prequel. Five nights as Wes Halloran, foreman at Dunmore Provisions, the week he finds out what is in the render line.

Play in the browser: https://advaithsajith.github.io/live-weight/

## Controls
WASD move, mouse look, Shift run, E use, click or V camcorder night vision, F torch, Esc pause.

## The five nights
1. **Monday.** Nine men are off sick. Read the absence sheet, meet Hans the night cleaner, and record three rooms of the plant.
2. **Tuesday.** Three things are not where you filmed them. Find them. Read the scale.
3. **Wednesday.** The growths only show in night vision. Cut three samples, put them under the glass, and run.
4. **Thursday.** Try to burn it out. Play back your recordings.
5. **Friday.** It asks for 61.2 kg: you, or someone who fits.

## Endings
- **Make Weight** (you give yourself): the good timeline. Continues in Hanging Weight.
- **The Line Is Fed** (you give Hans): the decline timeline. Continues in Dead Weight.

The choice is saved as `hw.live.ending`. The whole series plan is in `SERIES.md`.

## Development
- Engine files (`js/gfx.js`, `map.js`, `audio.js`, `grader.js`) are copies from Hanging Weight. `js/game.js` is this game. `js/game_v1_three_shifts.js` is the first version, kept for reference and not loaded.
- Blender assets: `tools/make_cleaner.py` (Hans), `tools/make_shrink.py` then `tools/crunch_shrink.py` (the Shrink), `tools/make_title.py`.
- Test hooks: `HW.dbg.startNight(1-5)`, `HW.dbg.go(step)`, `HW.dbg.tp(tx, tz, yaw)`, `HW.dbg.setNV(bool)`, `HW.dbg.choose(true|false)`, `HW.dbg.state()`, `HW.step(seconds)`. Set `HW.dbg.S.nolock = true` where pointer lock is unavailable.

## Windows download
`LiveWeight-win64.exe` on the [releases page](https://github.com/advaithsajith/live-weight/releases) runs the same game in its own window. It needs Microsoft Edge or Chrome, installs nothing, and is not code-signed, so Windows SmartScreen will ask before the first run.
