// zadanie-4.mjs - проверка предикатов задания 4 (zadanie-4.md).
//
//   node zadanie-4.mjs index.html
//
// 1) есть legal.html «Privacy & Terms» с нужными разделами;
// 2) на неё ведут ссылки с главной и 404, на ней полоса о демо-сайте, ссылка
//    на главную, правило безопасности, на телефоне ничего не вылезает за край;
// 3) на главной, 404 и legal.html: alt у картинок, контраст текста, рамка при Tab.
// Печатает "ДА" или "НЕТ" по каждому. Возвращает 0, если все три ДА, иначе 1.
// Если браузер не запустился - возвращает 2.

import { existsSync } from 'node:fs';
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
const names = { 1: 'страница Privacy & Terms', 2: 'ссылки на неё и её оформление', 3: 'доступность' };
const say = (n, ok, why) => {
  result.push(ok);
  console.log(`${ok ? 'ДА: ' : 'НЕТ:'} Предикат ${n}, ${names[n]}${ok ? '' : ' - ' + why}`);
};

async function open(f) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('file://' + f);
  // Прокрутить до конца, чтобы загрузились картинки с loading="lazy"
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 30)); }
    scrollTo({ top: 0, behavior: 'instant' });
  });
  return page;
}

try {
  // Предикат 1: что написано на legal.html
  const bad1 = [];
  if (!existsSync(legal)) bad1.push('нет файла legal.html');
  else {
    const page = await open(legal);
    const t = await page.evaluate(() => ({
      h1: (document.querySelector('h1') || {}).textContent || '',
      text: document.body.innerText,
    }));
    await page.close();
    if (!/^\s*privacy\s*&\s*terms\s*$/i.test(t.h1)) bad1.push('заголовок не «Privacy & Terms»');
    const need = [
      [/demo/i, 'что сайт демо'],
      [/fictional/i, 'что кафе вымышленное'],
      [/(does not|doesn't|do not) collect/i, 'что сайт не собирает данные'],
      [/cookies?/i, 'про cookies'],
      [/analytics/i, 'про аналитику'],
      [/forms?\b/i, 'про формы'],
      [/(cookie banner|cookie consent)/i, 'почему не нужен баннер о cookies'],
      [/(nothing|not) (is )?(sold|for sale)|cannot (order|buy)|can't (order|buy)/i, 'что ничего не продаётся'],
      [/github pages/i, 'про GitHub Pages'],
      [/unsplash license/i, 'про Unsplash License'],
    ];
    for (const [re, what] of need) if (!re.test(t.text)) bad1.push('не сказано ' + what);
  }
  say(1, bad1.length === 0, bad1.join('; '));

  // Предикат 2: ссылки на legal.html и её оформление
  const bad2 = [];
  const linkTo = async (f, label) => {
    if (!existsSync(f)) { bad2.push('нет файла ' + basename(f)); return; }
    const page = await open(f);
    const ok = await page.evaluate(() => [...document.querySelectorAll('a')].some((a) =>
      /legal\.html$/.test(a.getAttribute('href') || '') && /privacy\s*&\s*terms/i.test(a.textContent)));
    await page.close();
    if (!ok) bad2.push(label + ': нет ссылки «Privacy & Terms» на legal.html');
  };
  await linkTo(path, 'главная');
  await linkTo(page404, '404.html');
  if (existsSync(legal)) {
    const page = await open(legal);
    const r = await page.evaluate(() => {
      const m = document.querySelector('meta[http-equiv="Content-Security-Policy" i]');
      const demo = document.querySelector('.demo');
      return {
        csp: m ? m.content : '',
        demo: !!demo && /fictional/i.test(demo.textContent),
        demoBg: demo && getComputedStyle(demo).backgroundColor,
        home: [...document.querySelectorAll('a')].some((a) => /^(index\.html|\.\/|\/thursdaycafe\/)$/.test(a.getAttribute('href') || '')),
        scripts: document.querySelectorAll('script, form, input, iframe').length,
        wide: document.documentElement.scrollWidth > innerWidth,
      };
    });
    await page.close();
    const main = await open(path);
    const demoMain = await main.evaluate(() => { const d = document.querySelector('.demo'); return d && getComputedStyle(d).backgroundColor; });
    await main.close();
    if (!r.demo) bad2.push('legal.html: нет полосы о демо-сайте');
    else if (r.demoBg !== demoMain) bad2.push('legal.html: полоса не того цвета, что на главной');
    if (!r.home) bad2.push('legal.html: нет ссылки на главную');
    if (!/script-src 'none'/.test(r.csp) || !/default-src 'self'/.test(r.csp)) bad2.push('legal.html: нет правила безопасности из задания 3');
    if (r.scripts) bad2.push('legal.html: есть script, form, input или iframe');
    if (r.wide) bad2.push('legal.html: на телефоне вылезает за край');
  }
  say(2, bad2.length === 0, bad2.join('; '));

  // Предикат 3: доступность
  const bad3 = [];
  for (const f of [path, page404, legal]) {
    if (!existsSync(f)) { bad3.push('нет файла ' + basename(f)); continue; }
    const page = await open(f);
    const r = await page.evaluate(() => {
      const rgba = (s) => { const m = s.match(/[\d.]+/g) || []; return m.map(Number).concat(m.length === 3 ? [1] : []); };
      const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const mix = (top, bottom) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat([1]); };
      // Фон под элементом: первый непрозрачный предок. Если под текстом фото - фон не однотонный, пропускаем
      const bgOf = (el) => {
        const layers = [];
        for (let e = el; e; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (cs.backgroundImage !== 'none') return null;
          if ([...e.children].some((c) => /^(IMG|PICTURE)$/.test(c.tagName) && getComputedStyle(c).position === 'absolute')) return null;
          const c = rgba(cs.backgroundColor);
          if (c[3] > 0) { layers.push(c); if (c[3] >= 1) break; }
        }
        let bg = [255, 255, 255, 1];
        for (const l of layers.reverse()) bg = mix(l, bg);
        return bg;
      };
      const out = { noAlt: [], low: [] };
      for (const img of document.images) if (!img.hasAttribute('alt')) out.noAlt.push(img.getAttribute('src'));
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set();
      for (let n; (n = walker.nextNode());) {
        const el = n.parentElement;
        if (!n.textContent.trim() || seen.has(el)) continue;
        seen.add(el);
        const cs = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        if (box.width === 0 || cs.visibility === 'hidden') continue;
        const bg = bgOf(el);
        if (!bg) continue;
        const fg = mix(rgba(cs.color), bg);
        const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700;
        const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
        const k = ratio(fg, bg);
        if (k < need) out.low.push(`«${n.textContent.trim().slice(0, 25)}» ${k.toFixed(2)}:1`);
      }
      return out;
    });
    const nm = basename(f);
    if (r.noAlt.length) bad3.push(nm + ': без alt ' + r.noAlt.join(', '));
    if (r.low.length) bad3.push(nm + ': бледный текст ' + r.low.slice(0, 3).join(', ') + (r.low.length > 3 ? ` и ещё ${r.low.length - 3}` : ''));

    // Tab по всем ссылкам: у каждой должна появиться видимая рамка
    const total = await page.evaluate(() => document.querySelectorAll('a[href], button').length);
    const noRing = [];
    for (let i = 0; i < total; i++) {
      await page.keyboard.press('Tab');
      const s = await page.evaluate(() => {
        const a = document.activeElement;
        if (!a || a === document.body) return null;
        const cs = getComputedStyle(a);
        const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2;
        return { ring, name: (a.textContent || a.getAttribute('href') || '').trim().slice(0, 25) };
      });
      if (s && !s.ring) noRing.push(s.name);
    }
    if (noRing.length) bad3.push(nm + ': без рамки при Tab ' + noRing.slice(0, 3).join(', ') + (noRing.length > 3 ? ` и ещё ${noRing.length - 3}` : ''));
    await page.close();
  }
  say(3, bad3.length === 0, bad3.join('; '));
} catch (e) {
  console.error('не удалось проверить: ' + String(e.message).split('\n')[0]);
  await browser.close();
  process.exit(2);
}

await browser.close();
process.exit(result.every(Boolean) ? 0 : 1);
