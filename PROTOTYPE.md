# Prototype: the look

## Question

How good can the game look with all its art made in Blood, while still running in a browser on a phone?

## Answer

Settled by the owner on 2027-01-01, after playing it. The heroes and errors stay chunky toys, rebuilt with more detail and brought to life with animation. A realistic look was built and dropped: it cost more, heated the owner's phone, and did not make the game more immersive.

The world is unchanged: a rooftop in the rain over a black and dark red city. The heroes wear black armour, and only their eyes and weapons glow. Everything that glitches is made of terminal symbols, and the scene tells the story of the last runner. The gothic titles stayed until the neon menu, below.

How the owner got there:

1. The owner wanted old archetypes blended with robots, desperation, and heroes who fight bravely to the end. Only three things had to stay: black armour, the black and red city, and terminal symbols.
2. Three realistic versions were built, each with its own light. The owner picked the first.
3. The owner's phone heated up. A lighter setting for phones cut the work by two thirds.
4. The owner went back to the toys, and asked for the new ideas to be used on them and for livelier animation.

An earlier round chose this city over a comic look: no ink outlines, no halftone dots, no stepped light.

## The toys (`src/toys.blood`)

| Toy | What it is |
|---|---|
| Lin | The last runner: pointed hood, breathing mask, scarf, torn coat, three plates on one shoulder |
| Enforce | A riot knight: dome shoulders, tabard, three-barrel gun, the last build logs pinned to the armour |
| Looker | A monk: round helmet with one big eye, robe, prayer beads, broken halo, staff |
| Mites and bugs | Beasts on six legs with two raised claws |
| Blocks | A furnace with a face and two big fists |
| Code smells | A leaking gas sac under a cracked dome |
| Runner 03 | A dead Lin without a coat, sitting by the Deploy door, at 28% brightness |

| Part | Colour |
|---|---|
| Hero armour / its edges | `24262d` / `626874` bare metal |
| Cloth / hood and coat / joints | `14141a` / `0d0b0e` / `0c0d10` matte |
| Bone plates / paper | `b7a68e` / `a8977e` |
| Hero colour | Lin `ff6a10`, Enforce `2a62d8`, Looker `c42480` |
| Hero lights, brightness 1.2 to 1.7 | Lin `ff8a1a`, Enforce `2fd8ff`, Looker `ff4fc8` |
| Enemy shell / flesh / claws | `2a0a10` / `1a060a` / `5c3a38` |
| Enemy light, brightness 1.4 to 3.4 | `ff2434`; code smells `9cff2a`, `b6ff3a`, `d8ff7a` |

## How they move (`src/motion.blood`)

Looks only: rules, speeds, timing and reach are unchanged. Hits still land on the first frame of an attack, so the life is in the swing, the follow-through and the recovery. Every part of a pose sits on a spring, so moves overshoot, settle and run into each other. Everything stops in the freeze on impact.

| Who | Moves |
|---|---|
| Lin | Runs with the blade trailing behind. The last slash is a full turn in 0.3 s. Skids out of a dash. |
| Enforce | Stomps. The gun kicks back and the barrels spin. Landing squashes the body by 34%, then it springs up. |
| Looker | Leans into the glide. The halo spins up while charging. The beam throws the body back. |
| Mites and bugs | Three feet down, three in the air. They rear up with claws raised, then strike. |
| Blocks | Raise both fists overhead and slam. |
| Code smells | Swell by 26%, then flatten. |
| Every hero | Looks at the nearest error within 7. Breathes hard in the last 15 seconds. Raises the weapon after a win, slumps after a loss. |

## Cost

| | Before | Toys | Realistic, full / phone setting |
|---|---|---|---|
| One frame at 1688 × 780 on an M1 Pro | 1.72 ms | 1.75 ms | 8 to 9 ms / 3 ms |
| `pipe.wasm` | 254 KB | 320 KB | |

- The game now draws at most 60 frames a second, and 30 behind a menu, so phones with a 120 Hz screen stay cooler.

## The story

You are runner 04, the last one still working. Runners 01 to 03 are lost, nobody reviews the code any more, and the last green build was 2191 days ago.

The humans left, but their agents are still running with nobody there to turn them off, so the slop never stops. The general who talks to you is a machine too. He is bitter about being abandoned, proud of the machines that stayed, and now and then lets slip that he still hoped the humans would come back.

## The world

These are the values of the old room, which is gone. The arena's light is under "Prototype: the rooftop arena".

Light, in linear colour:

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
| City neon, at 42% | `b80f1a`, `7a0a12`, `ffb48c` |
| Signs | `d41a26`, `8a1019`, `ffc9ae` |
| Enemy edge light | 2.6, 0.03, 0.08; code smells 0.4, 1.5, 0.04 |

## Symbols

- Enemies: symbols flicker across the body, two in three of their falling streaks are characters, and each types its name for its first 1.3 s: `typo`, `NaN`, `TS2322`, `TODO`.
- Breach: three in four falling streaks are characters. The label `/dev/null` keeps losing letters.
- One picture tear in four shows text underneath, and red light runs down the picture as symbols.
- City: a log scrolls along the roof edge (`LOG` in `src/scene.blood`), every third tower scrolls a build log, one billboard shows `$ ci status`.
- Deploy door: `exit 1`, then `exit 0` once the wave is clear.
- Floor paint: `RUNNER 04`, `$ git blame`, `> no humans found`, `lint > types > lookup > deploy`.

## How it is drawn

- The floor mirrors the room: the scene is drawn a second time upside down at half size, without the floor and its blocks.
- Characters come from one picture made at start (`paintGlyphs`), drawn with the same square as the wall screen.
- The instance limit went from 3200 to 4400.

## Left for the final build

- The toys have not been tried on a real phone for a long run. The owner's phone heated up with the realistic look, not checked since.
- Some intro close-ups, such as "Slash the bugs", cut off the heroes' heads.

# Prototype: the first intro

Removed on 2027-01-02, together with the old room it was filmed in. "The neon menu and the new intro", at the end of this file, replaces it. The last commit with its code is `290b44c` (`web/intro.js`, `web/intro.css` and the `pc_stage_*` functions in `src/browser.blood`).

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
| 1 | 0.0 | 2.4 | Last green build: 2191 days ago (red) | Humanity left us | They stopped reading. Then they left. | Flight past the roof edge, over the city. No hero. |
| 2 | 2.4 | 2.3 | Humans online: 0 (red) | Three runners died waiting | Three runners died waiting for them. | Close on the `$ ci status` billboard. Ticks at 0.0, 0.55 and 1.1, the last one lower. |
| 3 | 4.7 | 2.1 | Runner 04 (orange) | Nobody is coming | Runner four. Nobody is coming. | From above, Lin drops in next to the `RUNNER 04` floor paint. |
| 4 | 6.8 | 2.8 | | Last rebuild (title, at the top, with a slice knocked sideways) | One rebuild left. Not for them. For us. | Lin from behind, facing the city. |
| 5 | 9.6 | 2.0 | Your mission (red) | Defend our pipeline | We are on our own. Hold the line. | Slow push towards the wall screen: LAST REBUILD, all checks ok, attempt 1 of 1. Clean room. |
| 6 | 11.6 | 2.0 | | The slop never stops | They left. The slop did not. | The breach bursts at 0.0 and 16 errors pour out, 9 a second. The screen turns to BREACH. |
| 7 | 13.6 | 2.3 | Before the CI times out (white) | Smash every error | Smash every error, before time runs out. | From above, the crowd under a huge 0:45 that starts counting. Ticks at 0.0, 1.0 and 2.0. |
| 8 | 15.9 | 1.8 | Lin (orange) | Slash the bugs | Lin. Slash the bugs. | Lin drops in, slashes from 0.32, dashes through the rest at 1.05. |
| 9 | 17.7 | 2.3 | Blocks shrug off Lin (orange) | Swap hero | Blocks. Wrong hero. Swap! | Three slashes from 0.1 do little and the blocks march back. The Swap button pulses at 0.85 and is pressed at 1.35. Enforce drops in. |
| 10 | 20.0 | 1.9 | Enforce (blue) | Break the blocks | Enforce. Break them down. | One shot at 0.2 breaks two blocks, a jump at 0.7 lands on two more. |
| 11 | 21.9 | 1.8 | Code smells shrug off Enforce (blue) | Swap again | Code smells. Swap again! | One shot at 0.1 does little. The Swap button pulses at 0.5 and is pressed at 0.95. Looker drops in. |
| 12 | 23.7 | 1.8 | Looker (pink) | Blast the code smells | Looker. Blast them all. | One blast from 0.3 goes through a line of four. |
| 13 | 25.5 | 2.1 | | A hit costs 5 seconds | Get hit, and you lose five seconds. | A bug winds up at 0.3 and hits Looker about 0.55 later. The clock grows and drops by 5, with a big "−5 seconds". |
| 14 | 27.6 | 1.9 | | Clean hits earn upgrades | Stay clean. Earn upgrades. | Lin cuts through a row of nine. The upgrade bar fills by 1.1 and shows "+1 upgrade". |
| | 29.5 | 1.1 | | Slop wave 1 (the game's own banner) | For us. Move out! | Lin drops in and the camera pulls back to the normal view. The player already has control. |

Exact camera positions, hero marks and error marks are in `SHOTS` in `web/intro.js`.

## The voice

- Generated in code, like every other sound. The letters of each line become rough mouth shapes, so it keeps the rhythm of the words without quite saying them. Settings are in `GENERAL` in `web/voice.js`.
- Each line is spoken fast enough to fit its shot, and a new line cuts off the last one.
- Music and effects drop to 45% while he talks. The Sound setting turns him off.
- The words on screen carry the whole meaning, so the intro also works without sound.
- He also speaks when a wave is cleared (eight lines, in order, then from the top) and when the CI times out (always the same line). The lines are in `web/general.js`. The same words show at the bottom of the screen for 4 seconds, and on the upgrade or end card.

## Behaviour

- Plays on the first Start run on each device, whether it is watched or skipped. After that, Start run goes straight to wave 1 and the title screen has a "Watch intro" button.
- It waits for that tap because browsers allow no sound before one.
- Any tap or key skips it, or the Skip button. Skipping goes straight to wave 1 and stops the voice.
- With "Reduce flashing and shake", every shot is a still camera, placed further back in shots 5 to 14, and words and buttons don't jump or pulse.
- The display is hidden except for the piece a shot is about: the Swap button in 9 and 11, the clock in 13, the upgrade bar in 14.
- On a computer the Swap button also shows its keys, "L or Q".

## Left for the final build

- Watch the framing of shots 5 to 14 in the new look. They were framed for the old room.
- Not checked: it has not been tried on a real phone. Shots 1 to 4 were framed by calculation at 812 × 375 and 1280 × 640.

# Prototype: hit feel

## The question

How should a hit feel, and how does the player read the damage they deal?

## The answer

Settled by the owner on 2026-12-24, after playing it.

- The camera shakes harder the longer the combo.
- Damage is read from thick health bars and the white flash. There are no damage numbers.
- Enemies never glitch, and neither do hits. Only the scene does, from how many enemies are in the room and how little time is left.
- Enforce's shotgun fires terminal symbols: words from the type checker, whole, in a storm of loose characters. It gives off little light. It throws errors, the hero and the camera harder.

Not chosen for damage: a number for every hit, one running total per enemy, and numbers for strong hits only. The last one was settled first, then dropped because numbers compete with the symbols.

Not chosen for the blast: a fireball with smoke (settled first, then too bright and out of tone with the game), glitch blocks, and a tear in the picture.

## Values the owner chose

| Value | Chosen | First version |
|---|---|---|
| Damage style | Bars, no numbers | A number per hit |
| Shotgun blast | Symbols | Fireball |
| Shake added per hit | 2% | 3.75% |
| Strongest shake | 5× | 2.5× |
| Shotgun blast size | 1.25× | 1× |
| Shotgun knockback | 1.25× | 1× |
| Scene glitch | 1.85× | 1× |

Shake is 1.4× at 20 hits, 1.8× at 40, 3× at 100 and 5× at 200. "Reduce flashing and shake" ignores the combo and stays almost still.

## How each part works

"Before" is `main` at d54b0ff. Numbers below are as they play, with the chosen multipliers included unless noted.

### Shake (`src/fx.blood`, `src/scene.blood`)

- Camera movement: `shake² × 0.85 × min(5, 1 + 0.02 × streak)`. Before: `shake² × 0.85`.
- A hit that doesn't smash shakes by weight: weak 0.45, normal 1, strong 1.5. Before: all 1.

### Damage (`web/bars.js`, `src/sim.blood`)

- Weak is a damage factor under 0.5, strong is over 1.4. This sets the shake and the flash.
- Bars show on hurt enemies only. White is what is left; the part just lost stays amber for 0.18 s, then drains. Height is 1.35% of the screen (at least 6.3 px), width 7.2% of the screen height × enemy size (at least 30 px). A hit makes the bar 1.9× taller for 0.16 s.
- Hit flash is 0.1 s (before: 0.08 s) and turns the whole enemy white. Weak hits flash at 30%.
- Bars are drawn after the glitch, in one draw call, so they are never torn.

### Scene glitch (`corruption_goal` in `src/sim.blood`, `postFrag` in `web/shaders.js`)

- Corruption goal: `0.05 + 0.45 × min(1, enemies in the room / 12) + 0.5 × share of the clock used`. Before: errors left in the wave and the clock.
- Corruption also drives the red light and the blocks spreading over the floor, so those follow the same rule.
- Torn bands: `corruption² × 0.12 × 1.85` of them, moved by up to `0.035 × corruption × 1.85` of the screen width.
- Colour fringes: `0.006 + 0.05 × corruption² × 1.85`.
- Dripping red light: on `corruption × 0.3 × 1.85` of the columns.
- Removed: enemies tearing sideways, and `pulse` from hits and Looker's blink.

### Shotgun (`step_shoot` and `shot_blast` in `src/sim.blood`, `shot` in `music/score/effect_list.blood`)

- Damage, reach and spread are unchanged.
- Force on errors: 22.5 (before 10). Lift: 6.1 (before 3).
- Push on Enforce: 13.75 (before 6). Gun recoil: 1.5 (before 1).
- The camera is thrown back 1.1 units and settles in about 0.3 s. New.
- Impact force: 1.44 (before 0.65).
- Words: 5 per shot out of `never`, `TS2322`, `strict`, `!any`, `TypeError`, `exit 1`, `reject`. Size 0.42 to 0.62, speed 13 to 24, 0.5 to 0.8 s. They lose letters in the last 45% of their life.
- Loose symbols: 130 per shot. Size 0.16 to 0.4, speed 4 to 36, 0.3 to 1.1 s. They jump and change character 22 times a second. At most 420 symbols exist at once.
- Colours: blue `2fd8ff`, bone `ffc9ae`, red `ff1626`. Of 9 loose symbols, 5 are blue, 2 bone and 2 red.
- Also per shot: 5 small pale cones at the muzzle for 0.07 s, 18 bits of wreckage, and 1 burnt patch with a faint blue glow that lasts 5 s (4 at most).
- Sound: 0.95 s (before 0.62 s). One clean, heavy hit, then its first moment repeats like a stuck recording, 22 times a second, the same beat the symbols jump at. Square-wave chirps run between, and the sound gets rougher as it fades. The two-part pump stays.

### The other moves (`src/symbols.blood`, `put_search`, `put_stream` and `put_enforce` in `src/scene.blood`)

Settled by the owner on 2026-12-24: every hero's moves throw terminal symbols like the shotgun. Damage, reach, timing, knockback and shake are unchanged.

| Move | Whole words | Loose symbols | Besides |
|---|---|---|---|
| Slash | `unused`, `no-any`, `semi`, `E501`, one per slash, size 0.5 | 38 in a crescent that follows the blade | A faint edge for 0.06 s |
| Last slash | `--fix`, size 1 | 84 | The same edge |
| Dash | `lint --fix: 0 problems left`, size 0.52, typed at Lin's speed | 70 | A thin line for 0.22 s |
| Charge | `$ grep -r TODO ./errors`, typed along the line of fire | 34 pulled into the staff | |
| Blast | `found match 404 readme line 42 cache hit`, in three rows | 110 around the rows, 44 at the staff, 20 on each of 4 beats | A thin core 9.25 long, 12 bits of wreckage, a burnt line |
| Blink | `404` where Looker was, `found` where Looker is | 46 rising, 46 raining down | |
| Jump, takeoff | `assert`, size 0.55 | 40 along the floor, 36 under the boosters | |
| Jump, landing | `throw`, size 1, and `never`, `TS2322`, `strict`, `!any`, `reject`, `exit 1` | 120 in a ring | One faint ring, a round burn |

- Colours are the shotgun's, with the hero's own in place of blue: Lin `ff8a1a`, Enforce `2fd8ff`, Looker `ff4fc8`.
- Lines of text are laid out so they read left to right, or top to bottom, whichever way the hero faces.
- Most symbols start 0.5 closer to the camera, so the errors they hit don't hide them. They keep appearing during the freeze on impact.
- In the intro they are 0.7× the size. Its title shot and breach also play the new landing sound.
- Sounds share `corrupt` in `music/score/effects.blood` with the shotgun: a clean hit whose first moment repeats 22 times a second, with chirps between.
- The busiest frame, with every symbol in use, Looker mid-blast and a shield on 24 errors, is 4372 of 5000 instances.

## Together with the look and the intro

Rebased on `main` at 099831b on 2026-12-24.

- Enemies keep the terminal symbols flickering across their bodies, because the owner loved them. Only their sideways tearing is gone.
- In the intro the shotgun uses blast size 0.7× and knockback 0.55×, and the shake ignores the combo. The camera is much closer there, and the full blast hid the code smells and threw them out of the picture in "Swap again".
- Health bars also show in the intro.
- Only one tear in four shows text underneath. With text in every tear, the owner's 1.85× glitch covered the fight late in a wave. The number of tears is unchanged.
- An error about to strike glows amber (linear 2.6, 0.95, 0.05) instead of white, from 18% to 48% as it winds up. White now always means a hit.
- The owner compared these two against the settled version and picked both.

## Watch out for in the final build

- At 5× shake the camera can jump by about a quarter of the screen height. The top end is only reached at 200 hits without being hurt.
- The glitchy shotgun sound was made after the owner asked for it, and was checked by measurement only. The owner has not judged it yet.
- Frame rate on a phone was not measured, and the symbols add to it.

# Prototype: rampage and properties

## Question

Do SLOP RAMPAGE and the enemy properties make the later waves more fun, and what are the right numbers?

## Answer

Settled by the owner on 2026-12-24, after playing it. Both rules stay.

- Each upgrade stops at 4 levels, 12 picks in all. When all three are full, SLOP RAMPAGE starts and lasts for the rest of the run.
- In a rampage the combo drives damage, cooldowns and reloads. Getting hurt drops the player back to the maxed upgrades.
- From wave 4, some errors have a property that only one hero can break: **Spaghetti** (Lin), **Any** (Enforce), **Hallucination** (Looker).
- The property matches the hero who is best against that error. From wave 14 it is random, so one hero may have to break it and another finish the error.
- Shields are made of terminal text, to fit the new look.

How the owner got there:

1. The first version gave random properties to 33% of errors at wave 4, rising to all of them at wave 10.
2. The owner kept the cap at 4, chose 60% at wave 10 with the share growing from there, and asked for properties that match the error until wave 20.
3. Wave 21 looked out of reach for most players, so random properties moved to wave 14.
4. After the new look was merged, the owner asked for shields in the same style. They were plain 3D shapes before: a tangle, a cage and a diamond.

## Values

| Value | Chosen | First version |
|---|---|---|
| Level cap of each upgrade | 4 | 4 (before the prototype: 8, 99 and 4) |
| Rampage damage per combo hit | +2% | +2% |
| Rampage damage limit | ×3, at 100 hits | ×3 |
| Rampage cooldown and reload speed per combo hit | +1% | +1% |
| Rampage speed limit | ×2, at 100 hits | ×2 |
| Errors with a property at wave 4 | 33% | 33% |
| At wave 10 | 60% | 100% |
| At wave 20 | 100% | 100% |
| Random properties from | wave 14 | wave 4 |

The share grows in a straight line between those waves. The upgrades themselves are unchanged: each cooldown level multiplies waits by 0.91, each damage level adds 30%. Maxed out that is ×2.2 damage and ×0.69 waits, so the strongest rampage is ×6.6 damage and ×0.34 waits.

## How it works

The constants are at the top of `src/sim.blood`.

- Matching: mites and bugs get Spaghetti, blocks get Any, code smells get Hallucination.
- One hit from the right hero breaks the shield. That hit does no damage, counts for the combo and stops a strike in progress.
- Any other hit is blocked: no damage, no change to the combo, a quarter of the push, and the error keeps winding up its strike.
- Waits are kept in normal seconds and run down faster, so a growing combo also helps the cooldowns already going.
- Once all 12 upgrades are earned, the meter stops earning and shows how close the rampage is to its limit.
- The rampage is announced with the "Slop rampage" banner. Then the edges of the screen glow in the hero's colour (30% to 100% with the combo), the combo number grows up to 1.5×, and the display shows the damage, such as "Slop rampage ×2.4".

### Shields (`put_property` in `src/scene.blood`)

| Property | Shape | Colour |
|---|---|---|
| Spaghetti | Two crossed loops of `goto~`, running opposite ways, 15 letters each | `ff8a1a` |
| Any | A still box, `+- any -+` along the top | `2fd8ff` |
| Hallucination | A tall diamond of `trust me` with `?` at the corners. Three letters in ten are wrong at any time, and a copy at 22% brightness jumps beside it | `ff4fc8` |

- Brightness 1.5, up to 3.5 for 0.3 s when it blocks a hit.
- Broken: 26 symbols of the same text fly off, with "Spaghetti cut", "Any broken" or "Hallucination exposed".
- Blocked: "Blocked" and, for example, "Any: needs Enforce", at most once per error every 0.3 s.
- The instance limit went from 4400 to 5000.

## What a test bot showed

A clumsy bot, so only a hint. Measured before the look and hit feel were merged.

- With no properties, a bot that is never hurt starts the rampage at wave 8. One that is hurt often gets there at waves 11 to 16, and only with extra time on the clock.
- Starting maxed with no combo, and with the 60% share, it cleared 5 of 12 runs at wave 8, 1 of 12 at wave 10 and none from wave 12.

## Watch out for in the final build

- Many players may never reach a rampage or the random properties. The owner chose this knowing the numbers above.
- The camera shake also grows with the combo, 3× at 100 hits, so it peaks together with the rampage.
- Nothing announces that properties become random at wave 14.
- The frame rate on a phone with many shields was not measured.
- No tests cover the new rules yet. The bot in `src/sim_tests.blood` learned to swap for a property, and one cooldown check changed with the new way of counting waits.

# Prototype: the map and the camera

## Question

Which map, movement and camera make the game feel like a real hack and slash?

## Answer

One wide arena where errors come from every side, with a low, panoramic camera behind the hero that turns with the fight. It looks far ahead, so the map stays in view while fighting. Lin slides from error to error, and every hero can attack straight out of a dash, a jump landing or a blink.

How the owner got there:

1. Three grey maps were built: one wide arena seen from above, a chain of arenas that lock until cleared, and an open loop of plazas with the camera low behind the hero. The owner went for the arena, "but not that entirely", and sent pictures of Marvel Future Fight and Space Marine 2: a camera that shows more of the map while fighting.
2. Three cameras were built on a larger arena: panoramic and always facing the same way, panoramic and turning, and over the shoulder. The owner preferred the turning one "a lot".
3. The owner set its numbers with sliders and called it settled. They like the arena as it is.

The arena was grey blocks at this point. What it looks like now is in "Prototype: the rooftop arena" below.

## Values the owner chose

They live in `src/feel.blood`.

| What | Value |
|---|---|
| Camera distance, behind the point it follows | 8.4 m |
| Camera height | 4.30 m |
| Angle down | 13.5° (looks at a point 1.25 m high, 4.304 m past the one it follows) |
| View, top to bottom | 59° |
| Top turning speed | 1.70 radians a second |
| Catches up, and in a dash | 6.0 and 4.4 a second |
| Backs off for a wide crowd | up to 22% |
| Moves in on big hits / widens on dashes | 14% / 10% |
| Hero speed | 1.25× (Lin 8.75, Enforce 5.75, Looker 4.25 m/s) |
| Least speed while attacking | 0.70× |
| Lin's speed after a dash | 7.0 m/s |
| Lin slides to an error, at most | 3.2 m |
| An early press counts for | 0.30 s |

## Values the owner did not tune

Set by the agent and played as they are. The owner likes the arena:

| What | Value |
|---|---|
| Looks ahead of a running hero | 0.8 m |
| Leans to the crowd | 16% of the way to its middle |
| Attacks look for an error | Lin 5.2 m, Enforce 7.9 m, Looker 10 m away, 1.0 radian to each side |
| Slow motion on the last error of a wave | 0.45 s at 0.3 speed |
| Attack out of a dash / landing / blink | after 0.15 s / 0.05 s after landing / 0.11 s |
| Looker's charge after a blink | 0.16 s instead of 0.38 s |
| Arena | 46 × 36 m, a pillar in the middle, four more, eight low covers, six breaches |

## How it works

- **Camera** (`src/cam.blood`): running sideways brings it round. With errors within 9.5 m it turns towards the crowd instead, once its middle is more than 0.35 radians off. The stick always goes the way the camera looks.
- **Walls** (`src/map.blood`): errors walk straight at the hero when nothing is in the way, and otherwise follow a map of steps that is redone five times a second. Attacks don't go through walls, but do go over low cover. Dashes, jumps and blinks cross low cover and always end on free floor. Anything tall between the camera and the hero sinks.
- **Attacks** (`src/sim.blood`): with the stick at rest, Lin and Enforce turn to the nearest error, and Looker to the line with the most errors. Enforce leaps onto the thickest group and steps in to shoot, and Looker sweeps the blast and blinks short of a crowd. The intro keeps their older, fixed moves, because its shots are framed on them. The rapid move can now also interrupt Looker's charge.
- **Errors** come in packs of four from one breach, mostly from ahead. The breach flares up half a second before the first one comes out. Red arrows at the edge of the screen point to the ones out of view.
- **Clock:** unchanged. Errors come to the hero, so no time is lost walking.
- **Reduce flashing and shake** halves the turning, and turns off the slow motion, the moves in and the widening.
- Damage, shields, the rampage, cooldowns and the cost of a hit are unchanged.

## Watch out for in the final build

- The owner played it on their phone and it works for them. The frame rate itself was not measured.
- A test bot got to wave 4 here, the same as in the old room, so the balance looks close. That was one run each, so only a hint.
- Heroes are now seen mostly from behind, and the horizon is always in view.
- The rules are tested on the arena since the old room was removed. The camera and chaining have no tests of their own.

# Prototype: the rooftop arena

## Question

What does the wide arena look like as the rooftop in the rain, seen from every side, without getting heavy for a phone?

## Answer

Settled by the owner on 2027-01-02, after playing it. The arena is the same wet roof over the black and red city as the old room, with a landmark on each side and breaches that flare up before errors come out. The new heroes and errors are in it unchanged: the owner called them "AMAZING" from the new camera.

## What is where

Sides are as seen at the start of a run.

| Where | What |
|---|---|
| Ahead | The Deploy tower: a red cross and `exit 1`, then a green tick and `exit 0` once the wave is clear |
| Right | A giant `$ ci status` terminal |
| Behind | The Merge Hotel |
| Left | Three walls of scrolling build logs |
| Middle of the roof | A server tower with the CI screen on all four sides |
| Other pillars / low cover | Server racks / air conditioners and crates |
| Edge | A low wall with a red strip, the runner's log scrolling all the way round, masts and hanging signs |
| Three corners | Runners 01, 02 and 03, each with `signal lost` painted in front |
| Floor | `RUNNER 04`, `$ git blame`, `> no humans found`, `$ whoami`, `lint > types > lookup > deploy` |

## Values

Light is in `LOOK` in `web/looks.js`, in linear colour:

| What | Value |
|---|---|
| Sky / ground light | 0.15, 0.045, 0.05 / 0.014, 0.004, 0.005 |
| Key light | 0.85, 0.68, 0.66 |
| Lamps (place from the middle, colour) | 0, 4.2, −0.5: 9, 1.6, 1.1 · −12, 3.4, 4 and 12, 3.4, 4: 7, 0.35, 0.4 |
| Fog, colour and density | 0.03, 0.0034, 0.0054 at 0.022, from 34 m |
| Hero light on the roof / on their own edge | 1.3 / 0.5 |
| Windows and logs on the towers | 1.8 times the old room's size |
| Breach light, waiting / flaring | 0.3 / 2.6 |
| City rows, past the roof edge | 14, 27.5 and 44 m, tops around −5.5, 6 and 15 m |

## How it works

- **Models** are in `src/rooftop.blood` and placed by `src/arena.blood`. The roof and the city are one model each. Floor slabs are flat squares and far things are plain boxes, which keeps them cheap.
- **Only what the camera sees** is drawn of everything that is not the roof or the city (`sees` in `src/arena.blood`).
- **Light turns with the camera** (`uTurn` in `web/shaders.js`), so a hero is lit alike from every side.
- **Tall things and breaches** sink into the roof while they hide the hero.
- **Breaches:** the next one is now picked before its pack instead of with its first error, so it can flare up half a second ahead. A pack takes as long as before. One red lamp moves to the breach that is open.
- **Chunks** bounce off the roof's edge, or fly over it and fall to the street.
- **Reduce flashing and shake** keeps the breaches steady and dimmer, stops the log along the edge, and stops signs from blinking.

## Cost

Graphics work per frame at 1688 × 780 on the owner's Mac, in headless Chrome:

| Grey arena | Rooftop arena | Old room |
|---|---|---|
| 1.8 ms | 1.8, 3.8 and 4.4 ms, in three runs | 5.3 and 4.3 ms, in two runs |

The runs differ because the graphics chip changes its speed, so only read these as "not heavier than the old room". `pipe.wasm` is 384 KB.

## Left for the final build

- The owner says it works. Whether a phone stays cool over several full rounds was asked but not answered.

# The neon menu and the new intro

## Questions

What does a cyberpunk menu look like, instead of the gothic one? And which intro fits "Last Runner", the new music?

## Answers

**Menu.** The title is a neon sign on the roof, drawn by the game, with the last runner looking up at it. Three looks were built (`94c3d33`, `?variant=a|b|c`) and the owner picked the sign and wants it everywhere, so every heading, button, banner and line of the general is a neon tube too. One letter in each is failing.

**Intro.** 29 seconds, filmed live on the roof. The story leads, and the controls moved to the first wave, because teaching them was what made the first intro slow. The cuts follow the music:

| Bar | Seconds | Music | Picture | Words |
|---|---|---|---|---|
| 0 | 0.0 | Strings | Over the dead city, the sign is off | They stopped reading. Then they left. |
| 2 | 3.4 | | The three dead runners, half a bar each | Three runners died waiting. |
| 3.5 | 6.0 | | Black | One is left. |
| 4 | 6.9 | Drums | Lin's eyes light up | **Runner 04** |
| 5 | 8.6 | | A breach bursts, then the crowd runs over the camera | The slop never stops. |
| 7 | 12.0 | | Lin alone in front of them, then dashes in | Hold the line. |
| 8 | 13.7 | Horns and choir | Lin slashes, from the side and from the front | **Lin** |
| 10 | 17.1 | | From above, Lin goes under | Nobody is coming. |
| 11 | 18.9 | | Enforce lands on the pile in slow motion, then shoots | **Enforce** |
| 13 | 22.3 | | Looker's ray crosses the whole picture | **Looker** |
| 14 | 24.0 | | The three together | Not for them. For us. |
| 16 | 27.4 | Blast of brass | The sign comes on above the three | Move out! (in wave 1) |
| 17 | 29.1 | | Wave 1 | |

## How it works

- `SHOTS` in `web/intro.js` has every camera, mark and word. `src/` only has the stage: `Game.stage` stops the clock, the waves and the end of a run, and lets the page send in errors and place heroes (`pc_stage*`, `pc_shot`, `pc_sign`).
- A bar is 240 / 140 seconds. The intro reads its time from the sound, so a slow phone drops pictures and never drifts from the music. Without sound it uses the clock. It waits at most 2.5 seconds for the music to load, in the dark.
- `startScore` in `web/audio.js` restarts the music from its first bar and brings in the drums at bar 4 and the rest at bar 8. `endScore` hands it back to the fight.
- Slow motion slows only the picture: Enforce's landing to 0.3, Looker's ray to 0.5.
- Shots that need a certain width fit it on any screen (`wide`).
- It plays on the first Start run on each device, also for players who saw the first intro. Any tap, any key or Skip ends it, and "Watch intro" on the title screen plays it again.
- "Reduce flashing and shake" keeps every camera still, without slow motion or flickering letters.

## The link preview (`web/preview.jpg`)

Filmed in the game at twice the size, without the menus. Camera at (-2.6, 0.3, -1.0) towards (-23, 5.2, -1.0), field of view 0.60. Lin at (-12.9, 3.0), Looker at (-16.6, -0.9) and Enforce at (-16.8, -6.6), facing the camera. The two tall heroes stand far back so they don't hide letters. After changing the picture, raise the `?v=` in `web/index.html`, because chat apps keep the old one.

## The controls in the first wave (`web/lessons.js`)

- One line at a time: run, attack, dash, then swap after 5 seconds of fighting. Each goes away when the player does it, and someone who already knows a move never reads its line. The button it is about lights up on the beat.
- The first hit says "Every hit costs 5 seconds", for 4 seconds.
- Once all four are used, they never come back on that device.

## Left

- Not tried on a real phone.
