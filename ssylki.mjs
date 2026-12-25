// ssylki.mjs - проверяет, что ни одна ссылка и картинка сайта не ведёт в никуда.
//
//   node ssylki.mjs            (проверяет сайт рядом с этим файлом)
//   node ssylki.mjs папка      (проверяет копию сайта в другой папке)
//
// Читает все 11 страниц: index.html, legal.html, 404.html и ru/, fr/, es/
// (index.html и legal.html в каждой). В каждой берёт href, src и srcset и
// проверяет внутренние адреса:
//   - файл есть ("images/hero.jpg", "../legal.html", "ru/" -> ru/index.html);
//   - якорь есть на той странице ("#menu" -> элемент с id="menu");
//   - полные адреса самого сайта (https://.../thursdaycafe/...) и пути от
//     корня (/thursdaycafe/...) тоже ведут на файл из репозитория.
// Внешние ссылки (другие сайты, tel:, mailto:) не открывает: без интернета
// их не проверить, а сайт от них не ломается.
// Печатает каждую битую ссылку. Возвращает 0, если битых нет, 1 - если есть,
// 2 - если не нашлась какая-то из 11 страниц.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = process.argv[2] ? resolve(process.argv[2]) : HERE;
const PAGES = ['index.html', 'legal.html', '404.html'];
for (const c of ['ru', 'fr', 'es']) PAGES.push(`${c}/index.html`, `${c}/legal.html`);

// Адрес сайта и имя репозитория берём из адреса на GitHub
let site = null, base = null;
try {
  const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: HERE, encoding: 'utf8' }).trim();
  const m = url.match(/github\.com[:/]([^/]+)\/([^/]+?)(\.git)?$/);
  if (m) { site = `https://${m[1].toLowerCase()}.github.io/${m[2]}/`; base = `/${m[2]}/`; }
} catch { /* без адреса на GitHub полные адреса не сверяем */ }

const ids = new Map(); // страница -> набор id на ней
const idsOf = (file) => {
  if (!ids.has(file)) {
    const html = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    ids.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return ids.get(file);
};

// Адрес -> файл в репозитории (или null, если адрес внешний)
function target(page, url) {
  let u = url.replace(/&amp;/g, '&');
  if (site && u.startsWith(site)) u = base + u.slice(site.length);
  else if (/^[a-z][a-z0-9+.-]*:/i.test(u) || u.startsWith('//')) return null; // другой сайт, tel:, mailto:
  const [pathPart, hash = null] = u.split('#');
  const clean = pathPart.split('?')[0];
  let file;
  if (clean === '') file = page;
  else if (clean.startsWith('/')) {
    if (!base || !clean.startsWith(base)) return { file: resolve(ROOT, '.' + clean), hash, outside: true };
    file = resolve(ROOT, clean.slice(base.length));
  } else file = resolve(dirname(page), clean);
  if (existsSync(file) && statSync(file).isDirectory()) file = resolve(file, 'index.html');
  else if (clean.endsWith('/')) file = resolve(file, 'index.html');
  return { file, hash };
}

const bad = [];
for (const name of PAGES) {
  const page = resolve(ROOT, name);
  if (!existsSync(page)) {
    console.log(`нет страницы ${name}`);
    process.exit(2);
  }
  const html = readFileSync(page, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const urls = [];
  for (const m of html.matchAll(/\s(href|src|srcset|content)="([^"]*)"/g)) {
    const [, attr, val] = m;
    if (attr === 'srcset') urls.push(...val.split(',').map((s) => s.trim().split(/\s+/)[0]).filter(Boolean));
    else if (attr === 'content') { if (site && val.startsWith(site)) urls.push(val); }
    else urls.push(val);
  }
  for (const url of urls) {
    if (url === '') { bad.push(`${name}: пустая ссылка`); continue; }
    const t = target(page, url);
    if (!t) continue;
    const where = relative(ROOT, t.file);
    if (t.outside) bad.push(`${name}: «${url}» ведёт за пределы сайта`);
    else if (!t.file.startsWith(ROOT) || !existsSync(t.file)) bad.push(`${name}: «${url}» - нет файла ${where}`);
    else if (t.hash && t.file.endsWith('.html') && !idsOf(t.file).has(decodeURIComponent(t.hash)))
      bad.push(`${name}: «${url}» - на странице ${where} нет места id="${t.hash}"`);
  }
}

if (bad.length) {
  console.log(`битых ссылок и картинок: ${bad.length}`);
  for (const b of bad) console.log('  ' + b);
  process.exit(1);
}
console.log(`ссылки и картинки на ${PAGES.length} страницах ведут куда надо`);
process.exit(0);
