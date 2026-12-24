# Prototype: the intro

## Question

Which opening makes a new player understand what they have to do before the first wave?

## Answer

A 20-second trailer made with the game's own room, heroes and camera: hard cuts, giant words, one idea per shot, slow enough to read. A deep, gruff robot general mumbles the mission over it. The swap is shown the way the player will do it: the wrong hero fails, the real Swap button is pressed, the right hero drops in. It ends by handing over control in wave 1.

How the owner got there:

1. Three versions were built: a cinematic with captions (17 s), a playable intro (30 s) and a fast trailer (8 s).
2. The owner picked the trailer with the cinematic's pace, and asked for a robotic voice "mumbling seriously, like a general" and for the swap to be shown.
3. Of three voices (deep and gruff, bad radio line, flat machine), the owner picked deep and gruff, and wants him to stay mumbling, not clearer.

## Shots

19.9 seconds. Small words sit above the giant words, in the colour given.

| # | Start | Length | Small words | Giant words | The general mumbles | What happens |
|---|---|---|---|---|---|---|
| 1 | 0.0 | 2.0 | Your mission (red) | Defend your CI pipeline | Listen up. Defend the pipeline. | Slow push towards the wall screen: BUILD OK, all checks ok, deploying. Clean room. |
| 2 | 2.0 | 2.0 | | Errors are breaking in | Errors are breaking in. | The breach bursts at 0.0 and 16 errors pour out, 9 a second. The screen turns to BREACH. |
| 3 | 4.0 | 2.3 | Before the CI times out (white) | Smash every error | Smash every error, before time runs out. | From above, the crowd under a huge 0:45 that starts counting. Ticks at 0.0, 1.0 and 2.0. |
| 4 | 6.3 | 1.8 | Lin (orange) | Slash the bugs | Lin. Slash the bugs. | Lin drops in, slashes from 0.32, dashes through the rest at 1.05. |
| 5 | 8.1 | 2.3 | Blocks shrug off Lin (orange) | Swap hero | Blocks. Wrong hero. Swap! | Three slashes from 0.1 do little and the blocks march back. The Swap button pulses at 0.85 and is pressed at 1.35. Enforce drops in. |
| 6 | 10.4 | 1.9 | Enforce (blue) | Break the blocks | Enforce. Break them down. | One shot at 0.2 breaks two blocks, a jump at 0.7 lands on two more. |
| 7 | 12.3 | 1.8 | Code smells shrug off Enforce (blue) | Swap again | Code smells. Swap again! | One shot at 0.1 does little. The Swap button pulses at 0.5 and is pressed at 0.95. Looker drops in. |
| 8 | 14.1 | 1.8 | Looker (pink) | Blast the code smells | Looker. Blast them all. | One blast from 0.3 goes through a line of four. |
| 9 | 15.9 | 2.1 | | A hit costs 5 seconds | Get hit, and you lose five seconds. | A bug winds up at 0.3 and hits Looker about 0.55 later. The clock grows and drops by 5, with a big "−5 seconds". |
| 10 | 18.0 | 1.9 | | Clean hits earn upgrades | Stay clean. Earn upgrades. | Lin cuts through a row of nine. The upgrade bar fills by 1.1 and shows "+1 upgrade". |
| | 19.9 | 1.1 | | Slop wave 1 (the game's own banner) | Move out! | Lin drops in and the camera pulls back to the normal view. The player already has control. |

Exact camera positions, hero marks and error marks are in `SHOTS` in `web/intro.js`.

## The voice

- Generated in code, like every other sound. The letters of each line become rough mouth shapes, so it keeps the rhythm of the words without quite saying them. Settings are in `GENERAL` in `web/voice.js`.
- Each line is spoken fast enough to fit its shot, and a new line cuts off the last one.
- Music and effects drop to 45% while he talks. The Sound setting turns him off.
- The words on screen carry the whole meaning, so the intro also works without sound.

## Behaviour

- Starts from the Start run button. Browsers allow no sound before a tap, so it can't play with sound by itself on load.
- Any tap or key skips it, or the Skip button. Skipping goes straight to wave 1 and stops the voice.
- With "Reduce flashing and shake", every shot is a still camera placed further back, and words and buttons don't jump or pulse.
- The display is hidden except for the piece a shot is about: the Swap button in 5 and 7, the clock in 9, the upgrade bar in 10.
- On a computer the Swap button also shows its keys, "L or Q".

## Left for the final build

- Play it on the first run only, and add a replay button to the title screen. Here it plays on every Start run.
- Remove the white Replay and Calm bar.
- Check the framing again once the new look is in, because the heroes' and errors' sizes decide what fits.
- Not checked: it has not been tried on a real phone. Framing was measured at 812 × 375 and 1280 × 800.
