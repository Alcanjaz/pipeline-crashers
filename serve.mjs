// Builds the game and serves it to this computer and to phones on the same Wi-Fi.
//   node serve.mjs [port]      build, then serve
//   node serve.mjs --build     build only
import { execFileSync } from 'node:child_process';
import { createReadStream, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir, networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';

const root = import.meta.dirname;
const web = join(root, 'web');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.m4a': 'audio/mp4', '.flac': 'audio/flac', '.json': 'application/json',
};

const env = { ...process.env, PATH: ['/opt/homebrew/bin', process.env.PATH, join(homedir(), '.blood/bin')].join(':') };
execFileSync('blood', ['build', '.', '--target', 'wasm32-unknown-unknown', '--emit', 'cdylib', '--lto', 'full', '-o', 'web/pipe.wasm'], { cwd: root, env, stdio: 'inherit' });
if (process.argv.includes('--build')) process.exit();

const port = Number(process.argv[2]) || 8080;
createServer((req, res) => {
  let path;
  try { path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); } catch { return res.writeHead(400).end(); }
  const file = join(web, path.endsWith(sep) ? join(path, 'index.html') : path);
  const info = file.startsWith(web + sep) && statSync(file, { throwIfNoEntry: false });
  if (!info || !info.isFile()) return res.writeHead(404).end('Not found');
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': info.size, 'cache-control': 'no-store' });
  createReadStream(file).pipe(res);
}).listen(port, () => {
  console.log(`This computer: http://localhost:${port}`);
  for (const net of Object.values(networkInterfaces()).flat()) {
    if (net.family === 'IPv4' && !net.internal) console.log(`Phone, same Wi-Fi: http://${net.address}:${port}`);
  }
});
