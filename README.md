# Pipe Crashers

![Lin swinging a sword, Enforce raising a shotgun and Looker holding a glowing staff, above the title Pipe Crashers](web/preview.jpg)

A 3D hack and slash for the browser, set inside a CI pipeline that is losing. Smash endless slop waves before the CI times out.

**[Play it at pipecrashers.alexisch.dev](https://pipecrashers.alexisch.dev)**, on a phone held sideways or on a computer.

## Trailer

[![Looker, Lin and Enforce side by side in the rain, in a dark red city. Play the trailer.](media/trailer.jpg)](media/trailer.mp4)

45 seconds, with sound and subtitles. Every frame was rendered in Blood with [Bloodshot](https://github.com/anomalyco/bloodshot).

## How to play

Each slop wave has its own 45-second CI clock. Smash every error to clear the wave. If the clock hits zero, the run is over. There is no health bar: getting hit costs you 5 seconds.

You control one hero at a time and swap whenever you like. You'll need to, because each hero is weak against at least one kind of error.

| Hero | Attack | Rapid move | Best against |
|---|---|---|---|
| Lin, the linter | 4 fast slashes, then a short cooldown | Dashes through enemies | Mites and bugs |
| Enforce, the type enforcer | 2 huge shotgun blasts, then a slow reload | Jumps and launches enemies on landing | Blocks |
| Looker, the agent lookup | 1 blast that hits a whole line | Blinks away | Code smells |

Landing hits without getting hurt fills a meter. Fill it and you pick an upgrade when the wave ends: less cooldown, more damage or more hits. Getting hurt empties the meter, but you keep the upgrades you've earned.

### Controls

| | Touch | Keyboard |
|---|---|---|
| Move | Left thumb, anywhere on the left side | WASD or arrows |
| Attack | Big button | J or Space |
| Rapid move | Dash, Jump or Blink button | K or Shift |
| Swap hero | Swap button | L or Q |
| Pause | Pause button | Esc |

The title screen has a "Reduce flashing and shake" setting.

## Run it locally

You need:

- [Blood](https://github.com/anomalyco/blood#get-started). The game was built with 0.0.20. Blood is pre-alpha, so other versions may not compile it.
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

There are no model or sound files. Blood builds the models from simple shapes, and `web/sounds.js` generates every effect and the music from arithmetic.

| File | What it does |
|---|---|
| `src/sim.blood` | The rules: heroes, errors, waves, upgrades and the clock |
| `src/fx.blood` | Chunks, sparks, camera shake and the short freeze on impact |
| `src/symbols.blood` | The terminal symbols the heroes' moves throw |
| `src/models.blood`, `src/mesh.blood` | The models and the shapes they are built from |
| `src/room.blood` | The room |
| `src/scene.blood` | Turns the game into one frame to draw |
| `src/browser.blood` | The functions the page calls |
| `web/game.js` | Loads the game, runs the loop and updates the menus and display |
| `web/render.js`, `web/shaders.js` | WebGL2 drawing |
| `web/bars.js` | Health bars |
| `web/input.js` | Touch and keyboard |
| `web/audio.js`, `web/sounds.js` | Playing and generating sound |
| `web/general.js`, `web/voice.js` | What the general says between waves, and his voice |

## Deploy

```sh
node serve.mjs --build && npx wrangler@4.177.0 deploy
```

This publishes `web/` as static files on Cloudflare, using the address in `wrangler.jsonc`. Always build first, because `web/pipe.wasm` is not in git.

## Credits

The title font is Grenze Gotisch, under the [SIL Open Font License](web/fonts/OFL.txt).
