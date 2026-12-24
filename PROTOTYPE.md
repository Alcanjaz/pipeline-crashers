# Prototype: the look

## Question

What does the game look like as full cyberpunk instead of comic?

## Answer

A rooftop in the rain over a black and dark red city. The heroes wear black armour, and only their eyes and weapons glow. Everything that glitches is made of terminal symbols, and the scene tells the story of the last runner. The heroes keep their tiny proportions and the gothic titles stay.

This replaces the comic look: no ink outlines, no halftone dots, no stepped light.

How the owner got there:

1. Three looks were built: the red room with neon only on the heroes, a neon server hall, and a full neon city.
2. The owner picked the city "with red dark style" of the red room, and asked for less neon on the characters.
3. Of black armour and painted armour, the owner picked black.
4. The owner asked for terminal symbols in the glitches and the scene, "revealing more of the world", and loved the result.

## The story

You are runner 04, the last one still working. Runners 01 to 03 are lost, nobody reviews the code any more, and the last green build was 2191 days ago.

## Values

Light, in linear colour, is in `LOOK` in `web/looks.js`:

| What | Value |
|---|---|
| Sky / ground light | 0.085, 0.024, 0.027 / 0.006, 0.0015, 0.002 |
| Key light | 0.60, 0.47, 0.46 |
| What metal mirrors: above / left / right | 0.5, 0.42, 0.42 / 0.42, 0.03, 0.04 / 0.6, 0.03, 0.05 |
| Lamps (place, colour) | −8.5, 3.2, −2: 6, 0.35, 0.4 · 8, 3, −1: 7, 0.25, 0.35 · 0.8, 1.6, −4.6: 4, 1.5, 0.9 |
| Fog, colour and density | 0.026, 0.0028, 0.0045 at 0.055 |
| Wet floor / bloom | 0.85 / 0.55 |
| Hero light on the room / on their own edge | 1.4 / 0.4 |

| Part | Colour |
|---|---|
| Hero armour / under-suit | `3f434c` bare metal / `17191e` matte |
| Hero painted lines | Lin `ff7a1a`, Enforce `2f6fe0`, Looker `d8328f` |
| Hero lights, brightness 1.5 | Lin `ff8a1a`, Enforce `2fd8ff`, Looker `ff4fc8` |
| What glows | Lin's visor and blade; Enforce's visor, reactor and muzzles; Looker's eye and staff gem |
| City neon, at 42% | `b80f1a`, `7a0a12`, `ffb48c` |
| Signs | `d41a26`, `8a1019`, `ffc9ae` |
| Enemy edge light | 2.6, 0.03, 0.08; code smells 0.4, 1.5, 0.04 |

## Symbols

- Enemies: symbols flicker across the body, two in three of their falling streaks are characters, and each types its name for its first 1.3 s: `typo`, `NaN`, `TS2322`, `TODO`.
- Breach: three in four falling streaks are characters. The label `/dev/null` keeps losing letters.
- Picture tears show text underneath, and red light runs down the picture as symbols.
- City: a log scrolls along the roof edge (`LOG` in `src/scene.blood`), every third tower scrolls a build log, one billboard shows `$ ci status`.
- Deploy door: `exit 1`, then `exit 0` once the wave is clear.
- Floor paint: `RUNNER 04`, `$ git blame`, `> no humans found`, `lint > types > lookup > deploy`.

## How it is drawn

- The floor mirrors the room: the scene is drawn a second time upside down at half size, without the floor and its blocks.
- Characters come from one picture made at start (`paintGlyphs`), drawn with the same square as the wall screen.
- The instance limit went from 3200 to 4400.

## Left for the final build

- Try it on a real phone. In headless Chrome on a computer it held 60 fps at 1280 × 640 and at 1688 × 780.
- Take a new link preview, because `web/preview.jpg` still shows the comic heroes.

# Prototype: the intro

## Question

Which opening makes a new player understand what they have to do before the first wave?

## Answer

A 29-second trailer called "Last rebuild", made with the game's own room, heroes and camera. Four shots say who you are and why it matters, then ten say what to do: hard cuts, giant words, one idea per shot, slow enough to read. A deep, gruff robot general mumbles the mission over it. The swap is shown the way the player will do it: the wrong hero fails, the real Swap button is pressed, the right hero drops in. It ends by handing over control in wave 1.

How the owner got there:

1. Three versions were built: a cinematic with captions (17 s), a playable intro (30 s) and a fast trailer (8 s).
2. The owner picked the trailer with the cinematic's pace, and asked for a robotic voice "mumbling seriously, like a general" and for the swap to be shown.
3. Of three voices (deep and gruff, bad radio line, flat machine), the owner picked deep and gruff, and wants him to stay mumbling, not clearer.
4. After seeing the new look, the owner asked to add its story to the intro and call the intro "Last rebuild". The game is still called Pipe Crashers. The owner kept the full 29 seconds.

## Shots

29.5 seconds. Small words sit above the giant words, in the colour given.

| # | Start | Length | Small words | Giant words | The general mumbles | What happens |
|---|---|---|---|---|---|---|
| 1 | 0.0 | 2.4 | Last green build: 2191 days ago (red) | Nobody reviews code | Nobody reviews the code anymore. | Flight past the roof edge, over the city. No hero. |
| 2 | 2.4 | 2.3 | Humans online: 0 (red) | Three runners are gone | Three runners. All gone. | Close on the `$ ci status` billboard. Ticks at 0.0, 0.55 and 1.1, the last one lower. |
| 3 | 4.7 | 2.1 | Runner 04 (orange) | You are the last one | Runner four. You are the last. | From above, Lin drops in next to the `RUNNER 04` floor paint. |
| 4 | 6.8 | 2.8 | | Last rebuild (title, at the top, with a slice knocked sideways) | This is the last rebuild. | Lin from behind, facing the city. |
| 5 | 9.6 | 2.0 | Your mission (red) | Defend your CI pipeline | Listen up. Defend the pipeline. | Slow push towards the wall screen: LAST REBUILD, all checks ok, attempt 1 of 1. Clean room. |
| 6 | 11.6 | 2.0 | | Errors are breaking in | Errors are breaking in. | The breach bursts at 0.0 and 16 errors pour out, 9 a second. The screen turns to BREACH. |
| 7 | 13.6 | 2.3 | Before the CI times out (white) | Smash every error | Smash every error, before time runs out. | From above, the crowd under a huge 0:45 that starts counting. Ticks at 0.0, 1.0 and 2.0. |
| 8 | 15.9 | 1.8 | Lin (orange) | Slash the bugs | Lin. Slash the bugs. | Lin drops in, slashes from 0.32, dashes through the rest at 1.05. |
| 9 | 17.7 | 2.3 | Blocks shrug off Lin (orange) | Swap hero | Blocks. Wrong hero. Swap! | Three slashes from 0.1 do little and the blocks march back. The Swap button pulses at 0.85 and is pressed at 1.35. Enforce drops in. |
| 10 | 20.0 | 1.9 | Enforce (blue) | Break the blocks | Enforce. Break them down. | One shot at 0.2 breaks two blocks, a jump at 0.7 lands on two more. |
| 11 | 21.9 | 1.8 | Code smells shrug off Enforce (blue) | Swap again | Code smells. Swap again! | One shot at 0.1 does little. The Swap button pulses at 0.5 and is pressed at 0.95. Looker drops in. |
| 12 | 23.7 | 1.8 | Looker (pink) | Blast the code smells | Looker. Blast them all. | One blast from 0.3 goes through a line of four. |
| 13 | 25.5 | 2.1 | | A hit costs 5 seconds | Get hit, and you lose five seconds. | A bug winds up at 0.3 and hits Looker about 0.55 later. The clock grows and drops by 5, with a big "−5 seconds". |
| 14 | 27.6 | 1.9 | | Clean hits earn upgrades | Stay clean. Earn upgrades. | Lin cuts through a row of nine. The upgrade bar fills by 1.1 and shows "+1 upgrade". |
| | 29.5 | 1.1 | | Slop wave 1 (the game's own banner) | Move out! | Lin drops in and the camera pulls back to the normal view. The player already has control. |

Exact camera positions, hero marks and error marks are in `SHOTS` in `web/intro.js`.

## The voice

- Generated in code, like every other sound. The letters of each line become rough mouth shapes, so it keeps the rhythm of the words without quite saying them. Settings are in `GENERAL` in `web/voice.js`.
- Each line is spoken fast enough to fit its shot, and a new line cuts off the last one.
- Music and effects drop to 45% while he talks. The Sound setting turns him off.
- The words on screen carry the whole meaning, so the intro also works without sound.

## Behaviour

- Starts from the Start run button. Browsers allow no sound before a tap, so it can't play with sound by itself on load.
- Any tap or key skips it, or the Skip button. Skipping goes straight to wave 1 and stops the voice.
- With "Reduce flashing and shake", every shot is a still camera, placed further back in shots 5 to 14, and words and buttons don't jump or pulse.
- The display is hidden except for the piece a shot is about: the Swap button in 9 and 11, the clock in 13, the upgrade bar in 14.
- On a computer the Swap button also shows its keys, "L or Q".

## Left for the final build

- Play it on the first run only, and add a replay button to the title screen. Here it plays on every Start run.
- Remove the white Replay and Calm bar.
- Watch the framing of shots 5 to 14 in the new look. They were framed for the old room.
- Not checked: it has not been tried on a real phone. Shots 1 to 4 were framed by calculation at 812 × 375 and 1280 × 640.
