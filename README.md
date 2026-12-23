# Pipe Crashers

A 3D hack and slash for the browser. Smash every error before the CI times out.
The game is written in [Blood](https://github.com/anomalyco/blood) and compiled to WebAssembly. A small WebGL2 page in `web/` draws it.

    node serve.mjs            # build and serve; prints an address for phones on the same Wi-Fi
    node serve.mjs --build    # build only
    blood test

Needs Blood and `wasm-ld` (`brew install lld`). Add `?stats` to the address to see the frame rate.
