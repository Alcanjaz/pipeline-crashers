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
