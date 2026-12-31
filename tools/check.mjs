// Is each vibe ready for the Internet?   node tools/check.mjs [NAME...]   Pictures land in .shots/
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const all = readdirSync('.').filter(d => existsSync(`${d}/wrangler.toml`));
const names = process.argv.length > 2 ? process.argv.slice(2) : all;
const problems = [];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.txt': 'text/plain',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.wasm': 'application/wasm' };

function files(name) {
  const bad = why => problems.push(`${name}: ${why}`), pub = `${name}/public`;
  const read = f => existsSync(f) ? readFileSync(f, 'utf8') : (bad(`${f} is missing`), '');
  const config = read(`${name}/wrangler.toml`), html = read(`${pub}/index.html`), letter = read(`${pub}/llms.txt`);
  if (config.match(/^name = "(.*)"$/m)?.[1] !== name) bad('the name in wrangler.toml is not the folder name, so it would ship over something else');
  for (const key of ['title', 'blurb']) if (!JSON.parse(read(`${name}/vibe.json`) || '{}')[key]) bad(`vibe.json has no ${key}`);
  if (!read(`${pub}/LICENSE.txt`).includes('CC0 1.0 Universal')) bad('public/LICENSE.txt is not CC0');
  if (!/rel="license" href="https:\/\/creativecommons.org\/publicdomain\/zero/.test(html)) bad('the page does not link to CC0');
  if (!letter.includes('CC0') || letter.includes('TODO')) bad('llms.txt is not written yet, or does not say CC0');
  for (const tag of ['og:title', 'og:description', 'og:url']) if (!html.includes(`property="${tag}"`)) bad(`no ${tag}`);
  const image = html.match(/property="og:image" content="https:\/\/([^/"]+)\/([^"]+)"/);
  if (image?.[1] !== `${name}.texas42.workers.dev` || !existsSync(`${pub}/${image[2]}`)) bad('og:image does not point at a picture of its own');
  if (/window\.claude\b|\bclaude\.(complete|use)\b/.test(html)) bad('it calls something that only exists inside claude.ai');
  const every = readdirSync(pub, { recursive: true }).map(String);
  if (every.some(f => /\.(woff2?|ttf|otf)$/.test(f)) && !every.includes('FONTS-LICENSE.txt')) bad('it ships fonts without public/FONTS-LICENSE.txt');
  for (const f of every) if (statSync(`${pub}/${f}`).size > 25 * 1024 * 1024) bad(`${f} is over Cloudflare's 25 MiB`);
}

async function open(browser, name) {
  const server = createServer((q, r) => {
    const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = join(`${name}/public`, normalize(path.endsWith('/') ? path + 'index.html' : path));
    if (!existsSync(f) || !statSync(f).isFile()) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }).end(readFileSync(f));
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const home = `http://127.0.0.1:${server.address().port}`;
  for (const [size, options] of [['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['desktop', { viewport: { width: 1280, height: 800 } }]]) {
    const bad = why => problems.push(`${name} (${size}): ${why}`);
    const page = await browser.newPage(options);
    page.on('pageerror', e => bad(e.message));
    page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) bad(`${r.status()} for ${r.url()}`); });
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(home) || /^(data|blob):/.test(url)) return route.continue();
      bad(`asks another host for ${url}`);
      return route.abort();
    });
    await page.goto(home, { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) bad('it scrolls sideways');
    await page.screenshot({ path: `.shots/${name}-${size}.png` });
    await page.close();
  }
  server.close();
}

mkdirSync('.shots', { recursive: true });
const browser = await chromium.launch();
for (const name of names) { files(name); if (existsSync(`${name}/public/index.html`)) await open(browser, name); }
await browser.close();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`Ready: ${names.join(', ')}`);
