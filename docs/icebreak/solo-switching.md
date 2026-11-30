# ICEBREAK Batch 11 — switch skaters and follow a completed pass

Rebased onto current `main` after the integrated game shipped in #538 and the flow fixes in #612. This does not replace that game. It turns on the solo control transfer the live page still lacked.

## What was missing

`switchPlayer()` existed and nothing called it. In a one-human game the player stayed on the skater assigned at the faceoff, even after that skater passed to a teammate.

## What the player can do

Solo play only. Two or more human seats stay fixed. A human goalie stays the goalie. Switching is refused while that human still has the puck, while the whistle is stopped, or while the match is paused.

| Input | Action |
| --- | --- |
| Keyboard 1 | Q |
| Keyboard 2 | . (period) |
| Gamepad | Y, once per press |
| Touch | SWITCH SKATER |

The next skater is a teammate controlled by the computer, preferring the one with the puck and otherwise the closest eligible skater to the puck. Fallen or stunned teammates are skipped. Bodies and the puck stay where they are. Held skating continues. Shoot, pass and check are cleared so the switch itself does not fire them.

Pass follow is on by default. A completed pass that the human intended, and that the named teammate actually catches, moves control to that teammate. Interceptions, saves and loose-puck pickups do not. The HOW TO PLAY panel has a checkbox to turn pass follow off. The chosen skater stays through the next faceoff. A new match restores the seats from the setup screen.

Shift Book still credits the human device and team. Nothing new is stored, and nothing is sent off the computer.

## Checks

`tests/icebreak/switching.cjs` and `tests/icebreak/switching-browser.cjs` are part of `npm run icebreak:test` and `npm run icebreak:browser` through the folder runners, so a later file is not left out of the script by accident.
