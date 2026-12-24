// zadanie-6.mjs - проверка предикатов задания 6 (zadanie-6.md).
//
//   node zadanie-6.mjs index.html
//
// 1) на index.html, ru/, fr/, es/ справа вверху переключатель EN RU FR ES:
//    свой язык тёмный, остальные ведут на свои страницы, прилипает при прокрутке,
//    не закрывает первый экран и кнопки разделов меню;
// 2) фон переключателя полупрозрачный (не плотнее 60 %) и размывает (от 8 px);
// 3) ru, fr, es переведены целиком, блюд и позиций столько же, цены те же,
//    картинки на месте, на 390 px ничего не вылезает за край.
// Печатает "ДА" или "НЕТ" по каждому. Возвращает 0, если все три ДА, иначе 1.
// Если браузер не запустился - возвращает 2.

import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const file = process.argv[2] || 'index.html';
const path = file.startsWith('/') ? file : process.cwd() + '/' + file;
const root = dirname(path);
const LANGS = ['en', 'ru', 'fr', 'es'];
const fileOf = (code) => (code === 'en' ? path : resolve(root, code, 'index.html'));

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
const names = { 1: 'переключатель языков на всех главных', 2: 'матовое стекло', 3: 'перевод целиком' };
const say = (n, ok, why) => {
  result.push(ok);
  console.log(`${ok ? 'ДА: ' : 'НЕТ:'} Предикат ${n}, ${names[n]}${ok ? '' : ' - ' + why}`);
};

async function open(f, width = 390) {
  const page = await browser.newPage({ viewport: { width, height: 844 } });
  await page.goto('file://' + f);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
  return page;
}

// Всё, что нужно сравнить между языками
const snapshot = (page) => page.evaluate(() => {
  const meta = (k) => { const e = document.querySelector(`meta[name="${k}"], meta[property="${k}"]`); return e ? e.content : ''; };
  const texts = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.textContent.replace(/\s+/g, ' ').trim();
    if (t && !n.parentElement.closest('nav.lang')) texts.push(t);
  }
  return {
    lang: document.documentElement.lang,
    title: document.title,
    description: meta('description'),
    ogTitle: meta('og:title'), ogDescription: meta('og:description'), ogUrl: meta('og:url'), ogAlt: meta('og:image:alt'),
    demo: (document.querySelector('.demo') || {}).textContent || '',
    dishes: document.querySelectorAll('.dish').length,
    groups: [...document.querySelectorAll('.menu-group')].map((g) => g.querySelectorAll('li').length),
    prices: [...document.querySelectorAll('.price')].map((p) => p.textContent.trim()),
    alts: [...document.images].map((i) => i.alt),
    texts,
  };
});

try {
  // Предикат 1: переключатель
  const bad1 = [];
  for (const code of LANGS) {
    const f = fileOf(code);
    const nm = code === 'en' ? 'английская' : code + '/';
    if (!existsSync(f)) { bad1.push('нет страницы ' + nm); continue; }
    const page = await open(f);
    const r = await page.evaluate(() => {
      const nav = document.querySelector('nav.lang');
      if (!nav) return null;
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
      const links = [...nav.querySelectorAll('a')].map((a) => ({
        text: a.textContent.trim(), href: a.getAttribute('href'), url: a.href,
        current: a.getAttribute('aria-current') === 'page', bg: getComputedStyle(a).backgroundColor,
      }));
      const first = ['.hero h1', '.tagline', '.where', '.hero .button'].flatMap((s) => [...document.querySelectorAll(s)]).map(box);
      return { nav: box(nav), links, first, vw: innerWidth };
    });
    if (!r) { bad1.push(nm + ': нет переключателя'); await page.close(); continue; }
    if (r.links.map((l) => l.text).join(' ') !== 'EN RU FR ES') bad1.push(nm + ': кнопки не EN RU FR ES');
    const cur = r.links.filter((l) => l.current);
    if (cur.length !== 1 || cur[0].text !== code.toUpperCase()) bad1.push(nm + ': тёмной отмечена не своя кнопка');
    else if (!/rgb\(31, 51, 41\)/.test(cur[0].bg)) bad1.push(nm + ': своя кнопка не тёмно-зелёная');
    for (const l of r.links) {
      const want = 'file://' + fileOf(l.text.toLowerCase());
      const got = decodeURI(l.url).replace(/\/$/, '/index.html');
      if (got !== want) bad1.push(`${nm}: ${l.text} ведёт не на свою страницу (${l.href})`);
    }
    if (r.vw - r.nav.r > 24 || r.nav.t > 120) bad1.push(nm + ': переключатель не в правом верхнем углу');
    const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
    if (r.first.some((b) => hit(r.nav, b))) bad1.push(nm + ': переключатель закрывает первый экран');
    // Прокрутка: прилип к верху и не закрывает кнопки разделов меню
    for (const y of [1500, 3000]) {
      await page.evaluate((y) => scrollTo(0, y), y);
      await page.waitForTimeout(50);
      const s = await page.evaluate(() => {
        const b = document.querySelector('nav.lang').getBoundingClientRect();
        const box = { l: b.left, r: b.right, t: b.top, b: b.bottom };
        const chips = [...document.querySelectorAll('.menu-nav a')].map((e) => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top, b: q.bottom }; });
        return { box, chips };
      });
      if (s.box.t < 0 || s.box.t > 30) bad1.push(`${nm}: при прокрутке на ${y} px переключатель не у верхнего края`);
      if (s.chips.some((c) => hit(s.box, c))) bad1.push(`${nm}: при прокрутке закрывает кнопки разделов меню`);
    }
    await page.close();
  }
  say(1, bad1.length === 0, [...new Set(bad1)].join('; '));

  // Предикат 2: матовое стекло
  const bad2 = [];
  for (const code of LANGS) {
    if (!existsSync(fileOf(code))) continue;
    const page = await open(fileOf(code));
    const g = await page.evaluate(() => {
      const nav = document.querySelector('nav.lang');
      if (!nav) return null;
      const cs = getComputedStyle(nav);
      return { bg: cs.backgroundColor, img: cs.backgroundImage, filter: cs.backdropFilter || cs.webkitBackdropFilter || '' };
    });
    await page.close();
    const nm = code === 'en' ? 'английская' : code + '/';
    if (!g) { bad2.push(nm + ': нет переключателя'); continue; }
    const p = (g.bg.match(/[\d.]+/g) || []).map(Number);
    const alpha = p.length > 3 ? p[3] : 1;
    if (alpha > 0.6) bad2.push(`${nm}: фон плотный (${Math.round(alpha * 100)} %), нужно не больше 60 %`);
    if (g.img !== 'none') bad2.push(nm + ': у фона есть картинка или градиент');
    const blur = g.filter.match(/blur\(([\d.]+)px\)/);
    if (!blur || Number(blur[1]) < 8) bad2.push(nm + ': нет размытия от 8 px');
  }
  say(2, bad2.length === 0, [...new Set(bad2)].join('; '));

  // Предикат 3: перевод целиком
  const bad3 = [];
  const enPage = await open(path);
  const en = await snapshot(enPage);
  await enPage.close();
  // Одинаковые во всех языках: имена, адрес, телефон, почта, цены, слова, которые так и пишутся
  const same = new Set(['Thursday', '221 Linden Street, Portland, OR', '+1 (708) 555-0187', 'thursdaycafe@example.com',
    'Menu', 'Desserts', 'Pancakes', 'Cheesecake', 'Cappuccino',
    'Stefan Vladimirov, Amin Zabardast, Cala, Eaters Collective, Mila, Dmitrii Filatov.']);
  for (const code of ['ru', 'fr', 'es']) {
    const f = fileOf(code);
    if (!existsSync(f)) { bad3.push('нет страницы ' + code + '/'); continue; }
    const page = await open(f);
    const t = await snapshot(page);
    // Картинки на месте и ничего не вылезает за край
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); }
    });
    await page.waitForTimeout(300);
    const v = await page.evaluate(() => ({
      broken: [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')),
      wide: document.documentElement.scrollWidth > innerWidth,
      icon: (document.querySelector('link[rel~="icon"]') || {}).href || '',
      csp: !!document.querySelector('meta[http-equiv="Content-Security-Policy" i]'),
    }));
    await page.close();
    const nm = code + '/';
    if (t.lang !== code) bad3.push(`${nm}: язык страницы «${t.lang}», а нужен «${code}»`);
    for (const k of ['title', 'description', 'ogTitle', 'ogDescription', 'ogAlt', 'demo']) {
      if (!t[k] || t[k] === en[k]) bad3.push(`${nm}: не переведено ${k}`);
    }
    if (!t.ogUrl.endsWith('/' + code + '/')) bad3.push(nm + ': og:url не на свою страницу');
    if (t.dishes !== en.dishes) bad3.push(`${nm}: фирменных блюд ${t.dishes}, а на английской ${en.dishes}`);
    if (t.groups.join() !== en.groups.join()) bad3.push(`${nm}: разделы меню не как на английской (${t.groups.join('/')} против ${en.groups.join('/')})`);
    if (t.prices.join() !== en.prices.join()) bad3.push(nm + ': цены не те же, что на английской');
    const altSame = t.alts.filter((a, i) => a && a === en.alts[i]);
    if (altSame.length) bad3.push(`${nm}: не переведены описания картинок (${altSame.length})`);
    const enTexts = new Set(en.texts);
    const left = [...new Set(t.texts.filter((x) => enTexts.has(x) && /[A-Za-z]{3}/.test(x) && !same.has(x) && !/^\$/.test(x)))];
    if (left.length) bad3.push(`${nm}: осталось по-английски ${left.slice(0, 3).map((x) => '«' + x.slice(0, 30) + '»').join(', ')}${left.length > 3 ? ` и ещё ${left.length - 3}` : ''}`);
    if (v.broken.length) bad3.push(`${nm}: не открылись картинки ${v.broken.join(', ')}`);
    if (!v.icon || !existsSync(decodeURI(v.icon.replace('file://', '')))) bad3.push(nm + ': нет иконки сайта');
    if (!v.csp) bad3.push(nm + ': нет правила безопасности из задания 3');
    if (v.wide) bad3.push(nm + ': на телефоне вылезает за край');
  }
  say(3, bad3.length === 0, bad3.join('; '));
} catch (e) {
  console.error('не удалось проверить: ' + String(e.message).split('\n')[0]);
  await browser.close();
  process.exit(2);
}

await browser.close();
process.exit(result.every(Boolean) ? 0 : 1);
