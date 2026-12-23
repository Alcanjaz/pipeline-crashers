# Pipe Crashers

A 3D hack and slash for the browser. Smash endless slop waves before the CI times out, and land hits without getting hurt to earn upgrades.
The game is written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. A small WebGL2 page in `web/` draws it, and makes every sound in code (`web/sounds.js`).

    node serve.mjs            # build and serve; prints an address for phones on the same Wi-Fi
    node serve.mjs --build    # build only
    blood test
    node --test               # touch input

Needs Blood and `wasm-ld` (`brew install lld`). Add `?stats` to the address to see the frame rate.

## Deploy

    node serve.mjs --build && npx wrangler@4.177.0 deploy

Publishes `web/` to https://pipecrashers.alexisch.dev as static files on Cloudflare (`wrangler.jsonc`). The build comes first because `web/pipe.wasm` is not in git.
