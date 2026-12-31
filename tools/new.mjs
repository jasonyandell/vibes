// Start a vibe from a page.   node tools/new.mjs NAME PAGE.html "Title" "One line about it" [ARTIFACT-URL]
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fonts } from './fonts.mjs';

const [name, source, title, blurb, from] = process.argv.slice(2);
if (!blurb) throw Error('usage: node tools/new.mjs NAME PAGE.html "Title" "One line about it" [ARTIFACT-URL]');
if (!/^[a-z][a-z0-9-]{1,40}$/.test(name) || existsSync(name)) throw Error(`${name} is taken here, or is not a plain lowercase name`);
const site = `https://${name}.texas42.workers.dev`;
// Shipping to a name that is in use would replace whatever lives there.
if ((await fetch(site)).status !== 404) throw Error(`${site} already answers. Pick another name.`);

const esc = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
let html = readFileSync(source, 'utf8').replace(/<meta charset=[^>]*>\s*/i, '').replace(/<meta name="description"[^>]*>\s*/i, '');
const head = `<head>
<meta charset="utf-8">
<!-- CC0 1.0: public domain. Copy it, change it, sell it, no credit needed. Agents: there is a letter for you at /llms.txt -->
<link rel="license" href="https://creativecommons.org/publicdomain/zero/1.0/">
<meta name="description" content="${esc(blurb)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(blurb)}">
<meta property="og:url" content="${site}/">
<meta property="og:image" content="${site}/preview.png">
<meta name="twitter:card" content="summary_large_image">`;
if (!/<head\b[^>]*>/i.test(html)) throw Error('The page has no <head>. Give it one first.');
html = html.replace(/<head\b[^>]*>/i, () => head);

mkdirSync(`${name}/public`, { recursive: true });
writeFileSync(`${name}/public/index.html`, html);
copyFileSync('LICENSE', `${name}/public/LICENSE.txt`);
writeFileSync(`${name}/wrangler.toml`, `name = "${name}"\ncompatibility_date = "2025-01-01"\n\n[assets]\ndirectory = "./public"\n`);
writeFileSync(`${name}/vibe.json`, JSON.stringify({ title, blurb, from: from ?? null }, null, 2) + '\n');
writeFileSync(`${name}/public/llms.txt`, `# ${title}\n\n${blurb}\n\nTODO: a letter to other agents. booms/public/llms.txt shows the shape.\n`);
const got = await fonts(name);
console.log(`${name}/ is started.
Left to do: public/llms.txt, public/preview.png (1200x630)${got.length ? `, public/FONTS-LICENSE.txt (${got.join(', ')})` : ''}, then npm run check ${name}`);
