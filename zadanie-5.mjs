// zadanie-5.mjs - проверка предикатов задания 5 (zadanie-5.md).
//
//   node zadanie-5.mjs index.html
//
// 1) в index.html и legal.html есть теги превью (og:*, twitter:card), картинка
//    лежит в images/ и имеет размер 1200 x 630;
// 2) на 320, 390 и 1280 px текст каждой кнопки в одну строку, на 320 px
//    ничего не вылезает за край;
// 3) затемнение первого экрана: не меньше 8 ступеней, тёмность меняется
//    по кривой, а не по прямой.
// Печатает "ДА" или "НЕТ" по каждому. Возвращает 0, если все три ДА, иначе 1.
// Если браузер не запустился - возвращает 2.

import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve, basename } from 'node:path';

const file = process.argv[2] || 'index.html';
const path = file.startsWith('/') ? file : process.cwd() + '/' + file;
const root = dirname(path);
const legal = resolve(root, 'legal.html');
const page404 = resolve(root, '404.html');

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  console.error('playwright не найден - см. glaza.mjs, как его поставить');
  process.exit(2);
}

let browser;
try {
  browser = await chromium.launch();
} catch (e) {
  console.error('браузер не запустился: ' + String(e.message).split('\n')[0]);
  process.exit(2);
}

const result = [];
const names = { 1: 'превью в мессенджерах', 2: 'кнопки в одну строку', 3: 'плавное затемнение' };
const say = (n, ok, why) => {
  result.push(ok);
  console.log(`${ok ? 'ДА: ' : 'НЕТ:'} Предикат ${n}, ${names[n]}${ok ? '' : ' - ' + why}`);
};

// Адрес сайта на GitHub Pages: https://<имя>.github.io/<репозиторий>/
let site = null;
try {
  const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' }).trim();
  const m = url.match(/github\.com[:/]([^/]+)\/([^/]+?)(\.git)?$/);
  if (m) site = `https://${m[1].toLowerCase()}.github.io/${m[2]}/`;
} catch { /* без связи с GitHub адрес не сверяем */ }

try {
  // Предикат 1: теги превью и сама картинка
  const bad1 = [];
  for (const f of [path, legal]) {
    const nm = basename(f);
    if (!existsSync(f)) { bad1.push('нет файла ' + nm); continue; }
    const page = await browser.newPage();
    await page.goto('file://' + f);
    const m = await page.evaluate(() => {
      const get = (k) => { const e = document.querySelector(`meta[property="${k}"], meta[name="${k}"]`); return e ? e.content.trim() : ''; };
      return {
        title: document.title,
        og: Object.fromEntries(['og:title', 'og:description', 'og:image', 'og:url', 'og:type', 'twitter:card'].map((k) => [k, get(k)])),
      };
    });
    await page.close();
    for (const [k, v] of Object.entries(m.og)) if (!v) bad1.push(`${nm}: нет ${k}`);
    if (nm === basename(path) && m.og['og:title'] && m.og['og:title'] !== 'Thursday — cafe in Portland (demo site)') bad1.push(`${nm}: og:title не «Thursday — cafe in Portland (demo site)»`);
    if (m.og['twitter:card'] && m.og['twitter:card'] !== 'summary_large_image') bad1.push(`${nm}: twitter:card не summary_large_image`);
    for (const k of ['og:image', 'og:url']) {
      const v = m.og[k];
      if (!v) continue;
      if (!/^https:\/\//.test(v)) bad1.push(`${nm}: ${k} не полный адрес`);
      else if (site && !v.startsWith(site)) bad1.push(`${nm}: ${k} не на сайте ${site}`);
    }
    const img = m.og['og:image'];
    if (img && site && img.startsWith(site)) {
      const local = resolve(root, img.slice(site.length));
      if (!local.startsWith(resolve(root, 'images') + '/')) bad1.push(`${nm}: картинка превью не в images/`);
      else if (!existsSync(local)) bad1.push(`${nm}: нет файла ${img.slice(site.length)}`);
      else {
        const p = await browser.newPage();
        await p.goto('file://' + local);
        const size = await p.evaluate(() => { const i = document.images[0]; return i ? [i.naturalWidth, i.naturalHeight] : [0, 0]; });
        await p.close();
        if (size[0] !== 1200 || size[1] !== 630) bad1.push(`${nm}: картинка превью ${size[0]} x ${size[1]}, а нужна 1200 x 630`);
      }
    }
  }
  say(1, bad1.length === 0, bad1.join('; '));

  // Предикат 2: текст кнопок в одну строку на трёх ширинах
  const bad2 = [];
  for (const w of [320, 390, 1280]) {
    for (const f of [path, page404, legal]) {
      if (!existsSync(f)) { if (w === 320) bad2.push('нет файла ' + basename(f)); continue; }
      const page = await browser.newPage({ viewport: { width: w, height: 844 } });
      await page.goto('file://' + f);
      const r = await page.evaluate(() => {
        const lines = (el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const tops = new Set([...range.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top)));
          return tops.size;
        };
        const wrapped = [...document.querySelectorAll('.button, .menu-nav a, .back')]
          .filter((e) => e.textContent.trim() && lines(e) > 1)
          .map((e) => e.textContent.trim());
        return { wrapped, wide: document.documentElement.scrollWidth > innerWidth };
      });
      await page.close();
      const nm = basename(f);
      if (r.wrapped.length) bad2.push(`${w} px, ${nm}: в две строки ${r.wrapped.join(', ')}`);
      if (w === 320 && r.wide) bad2.push(`320 px, ${nm}: вылезает за край`);
    }
  }
  say(2, bad2.length === 0, bad2.join('; '));

  // Предикат 3: затемнение на первом экране
  const bad3 = [];
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('file://' + path);
  const bg = await page.evaluate(() => {
    const h = document.querySelector('.hero');
    return h ? getComputedStyle(h, '::after').backgroundImage : '';
  });
  await page.close();
  const stops = [...bg.matchAll(/rgba?\(([^)]*)\)\s*([\d.]+)%/g)].map((m) => {
    const p = m[1].split(',').map(Number);
    return { a: p.length > 3 ? p[3] : 1, at: Number(m[2]) / 100 };
  });
  if (!/linear-gradient/.test(bg)) bad3.push('на первом экране нет градиента');
  else if (stops.length < 8) bad3.push(`ступеней ${stops.length}, нужно не меньше 8`);
  else {
    for (let i = 1; i < stops.length; i++) {
      if (stops[i].at < stops[i - 1].at) bad3.push('ступени идут не по порядку');
      if (stops[i].a > stops[i - 1].a + 1e-6) bad3.push(`ступень ${i + 1} темнее предыдущей`);
    }
    // По прямой: все ступени лежат на линии от первой до последней
    const [f, l] = [stops[0], stops[stops.length - 1]];
    const off = Math.max(...stops.map((s) => Math.abs(s.a - (f.a + (l.a - f.a) * (s.at - f.at) / (l.at - f.at || 1)))));
    if (off < 0.03) bad3.push('тёмность меняется по прямой, а не по кривой');
  }
  say(3, bad3.length === 0, [...new Set(bad3)].join('; '));
} catch (e) {
  console.error('не удалось проверить: ' + String(e.message).split('\n')[0]);
  await browser.close();
  process.exit(2);
}

await browser.close();
process.exit(result.every(Boolean) ? 0 : 1);
