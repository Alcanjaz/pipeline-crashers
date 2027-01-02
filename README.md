# Pipe Crashers

![Lin, Looker and Enforce in the rain on a roof, under a neon sign that says Pipe Crashers](web/preview.jpg)

A 3D hack and slash for the browser, set inside a CI pipeline that is losing.

The humans stopped reading, and then they left. Their agents are still running with nobody to turn them off, so the slop never stops. You are runner 04, the last one still working. You have a linter with a sword, a type enforcer with a shotgun, an agent lookup with a staff, and 45 seconds before the CI times out.

**[Play it at pipecrashers.alexisch.dev](https://pipecrashers.alexisch.dev)**. It's free, there is nothing to install, and it runs on a phone held sideways or on a computer.

## Trailer

https://github.com/user-attachments/assets/fcd54ad2-3d27-439b-bb47-206cd5032a54

45 seconds, with subtitles, so it works muted too. It is rendered separately from the game, in Blood, with [Bloodshot](https://github.com/anomalyco/bloodshot).

## How to play

Each slop wave has its own 45-second CI clock. Smash every error to clear the wave. If the clock hits zero, the run is over. There is no health bar: getting hit costs you 5 seconds.

You control one hero at a time and swap whenever you like. You'll need to, because each hero is weak against at least one kind of error.

| Hero | Attack | Rapid move | Best against |
|---|---|---|---|
| Lin, the linter | 4 fast slashes, then a short cooldown | Dashes through enemies | Mites and bugs |
| Enforce, the type enforcer | 2 huge shotgun blasts, then a slow reload | Jumps and launches enemies on landing | Blocks |
| Looker, the agent lookup | 1 blast that hits a whole line | Blinks away | Code smells |

### Upgrades

Landing hits without getting hurt fills a meter. Each time it fills, you earn an upgrade to pick when the wave ends: less cooldown, more damage or more hits. It counts for all three heroes. Getting hurt empties the meter, but you keep the upgrades you've earned.

Each upgrade has 4 levels. Max out all three and **slop rampage** starts: every clean hit in a row makes you faster and stronger, up to triple damage. One hit from an error and you build it up again from nothing.

### Shields

From wave 4, some errors carry a shield made of words. They take no damage until the right hero breaks it.

| Shield | Made of | Broken by |
|---|---|---|
| Spaghetti | `goto` | Lin |
| Any | `any` | Enforce |
| Hallucination | `trust me` | Looker |

By wave 20, every error has one.

### Controls

| | Touch | Keyboard |
|---|---|---|
| Move | Left thumb, anywhere on the left side | WASD or arrows |
| Attack | Big button | J or Space |
| Rapid move | Dash, Jump or Blink button | K or Shift |
| Swap hero | Swap button | L or Q |
| Pause | Pause button | Esc |

The game flashes and shakes a lot. "Reduce flashing and shake", on the title and pause screens, calms it down. Sound and music have their own switches there too.

## Run it locally

You need:

- [Blood](https://github.com/anomalyco/blood#get-started) 0.0.30: `blood toolchain install 0.0.30`. `package.blood` asks for exactly that version, because Blood is pre-alpha and others may not compile the game.
- `wasm-ld`, which on macOS comes with `brew install lld`.
- Node.js 20.11 or newer. There are no npm packages to install.

```sh
node serve.mjs            # build, then serve on port 8080
node serve.mjs 3000       # same, on another port
node serve.mjs --build    # build only
```

The server also prints an address for phones on the same Wi-Fi. Add `?stats` to the address to see the frame rate.

## Tests and checks

```sh
blood test      # game rules and scene
node --test     # touch input and the general's lines
blood check
blood lint
```

## How it works

The rules, the models and the camera are written in Blood and compiled to WebAssembly. Every frame, the page sends Blood the player's input and gets back a list of things to draw. Plain JavaScript and WebGL2 do the rest, with no libraries.

There are no model files: Blood builds them from simple shapes. The music and the sound effects are written in Blood too, and rendered ahead of time. The music is three loops that always play together: the fight brings in the second, and a rampage or the last 10 seconds bring in the third. Even the general who mumbles at you between waves is code: `web/voice.js` turns the letters of each line into rough mouth shapes.

| File | What it does |
|---|---|
| `src/sim.blood` | The rules: heroes, errors, waves, upgrades and the clock |
| `src/fx.blood` | Chunks, sparks, camera shake and the short freeze on impact |
| `src/symbols.blood` | The terminal symbols the heroes' moves throw |
| `src/toys.blood`, `src/models.blood`, `src/mesh.blood` | The heroes and errors, the list of every model, and the shapes they are built from |
| `src/motion.blood` | How the heroes and errors move |
| `src/map.blood`, `src/cam.blood`, `src/feel.blood` | The arena's walls and breaches, the camera, and the numbers behind both |
| `src/rooftop.blood`, `src/arena.blood` | What the rooftop and the city look like, and putting them round the fight |
| `src/scene.blood` | Turns the game into one frame to draw |
| `src/browser.blood` | The functions the page calls |
| `web/game.js` | Loads the game, runs the loop and updates the menus and display |
| `web/intro.js`, `web/intro.css` | The intro, one shot after the other |
| `web/lessons.js` | The prompts that teach the controls in the first wave |
| `web/title.js`, `web/neon.js` | The camera behind the title screen, and the neon letters |
| `web/render.js`, `web/shaders.js` | WebGL2 drawing |
| `web/looks.js` | Light, colours and the terminal characters |
| `web/bars.js`, `web/edges.js` | Health bars, and arrows to errors out of view |
| `web/input.js` | Touch and keyboard |
| `web/audio.js` | Playing the music and the sound effects |
| `music/` | What the music and the sound effects are made from |
| `web/general.js`, `web/voice.js` | What the general says between waves, and his voice |

[PROTOTYPE.md](PROTOTYPE.md) has the story, the design choices and what was tried and dropped.

## Change the sound

The rendered files are in git, so you only need this to change them. It runs on macOS and needs a [blood-sound](https://github.com/anomalyco/blood-sound) checkout at the commit named in `music/make.sh`, and Blood 0.0.30, the same version as the game.

```sh
export BLOOD_SOUND=~/blood-sound BLOOD_BIN=~/blood-0.0.30/blood
music/make.sh       # the music, "Last Runner"
music/effects.sh    # the sound effects
```

Both also leave a preview to listen to in `music/out/`.

## Deploy

```sh
node serve.mjs --build && npx wrangler@4.177.0 deploy
```

This publishes `web/` as static files on Cloudflare, using the address in `wrangler.jsonc`. Always build first, because `web/pipe.wasm` is not in git.

## Credits

The title font is Nova Square, under the [SIL Open Font License](web/fonts/OFL.txt).

The game's music and sound effects are made with [blood-sound](https://github.com/anomalyco/blood-sound), under the MIT License. It contains no recordings, but some of its instruments were measured from open ones, [all listed here](https://github.com/anomalyco/blood-sound/blob/08252eeba300ee7f28e071becc84c41cd6fcee59/THIRD-PARTY-NOTICES.md). The ones in this game that ask for credit:

- Strings, French horn and trombone: [TinySOL](https://zenodo.org/records/3685367) by Cella, Ghisi, Lostanlen, Lévy, Fineberg and Maresz, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Taiko: recordings by [kevp888](https://freesound.org/people/kevp888/sounds/475189/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), and [jobro](https://freesound.org/people/jobro/sounds/112248/), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).

The trailer's music plays recordings from [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), which are public domain.
