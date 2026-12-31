// Bring a page's Google Fonts home, so it asks nobody else for anything.   node tools/fonts.mjs NAME
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const get = async url => {
  const r = await fetch(url, { headers: { 'user-agent': UA } });
  if (!r.ok) throw Error(`${r.status} ${url}`);
  return r;
};

export async function fonts(name) {
  const dir = `${name}/public`, page = `${dir}/index.html`;
  let html = readFileSync(page, 'utf8'), css = '';
  const saved = new Map(), families = new Set();
  for (const [tag] of html.matchAll(/<link\b[^>]*fonts\.googleapis\.com\/css[^>]*>/g)) {
    const sheet = await (await get(tag.match(/href=["']([^"']+)/)[1].replaceAll('&amp;', '&'))).text();
    for (const [, subset, rule] of sheet.matchAll(/\/\* ([\w-]+) \*\/\s*(@font-face \{[^}]+\})/g)) {
      if (subset !== 'latin') continue;
      const url = rule.match(/url\(([^)]+)\)/)[1], family = rule.match(/font-family: '([^']+)'/)[1];
      if (!saved.has(url)) {
        const file = `${family.toLowerCase().replaceAll(' ', '-')}-${saved.size + 1}.woff2`;
        writeFileSync(`${dir}/${file}`, Buffer.from(await (await get(url)).arrayBuffer()));
        saved.set(url, file);
      }
      families.add(family);
      css += rule.replace(url, saved.get(url)) + '\n';
    }
    html = html.replace(tag, '');
  }
  html = html.replace(/<link\b[^>]*rel=["']preconnect["'][^>]*fonts\.g[^>]*>\s*/g, '');
  if (!css) return [];
  writeFileSync(`${dir}/fonts.css`, css);
  writeFileSync(page, html.replace(/<\/title>/, '</title>\n<link rel="stylesheet" href="fonts.css">'));
  return [...families];
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const got = await fonts(process.argv[2]);
  console.log(got.length ? `Home now: ${got.join(', ')} (latin only). Put their licenses in public/FONTS-LICENSE.txt.` : 'No Google Fonts here.');
}
