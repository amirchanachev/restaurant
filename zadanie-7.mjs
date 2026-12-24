// zadanie-7.mjs - проверка предикатов задания 7 (zadanie-7.md).
//
//   node zadanie-7.mjs index.html
//
// 1) README.md на английском: название, фраза, ссылка на сайт, «fictional»,
//    снимки телефона и компьютера из docs/, что умеет сайт, check.sh и deploy.sh,
//    фото; все ссылки на файлы и картинки существуют;
// 2) раздел «About us» между блюдами и меню, 2-3 абзаца, новое фото с alt,
//    автор фото в подвале и на legal.html; раздел переведён на ru, fr, es;
// 3) legal.html на 4 языках с переключателем, подвал каждой главной ведёт на
//    legal своего языка, 404 говорит «не найдено» на 4 языках со своими ссылками,
//    а переключатель справа вверху показывает выбранный язык.
// Печатает "ДА" или "НЕТ" по каждому. Возвращает 0, если все три ДА, иначе 1.
// Если браузер не запустился - возвращает 2.

import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve, basename } from 'node:path';

const file = process.argv[2] || 'index.html';
const path = file.startsWith('/') ? file : process.cwd() + '/' + file;
const root = dirname(path);
const LANGS = ['en', 'ru', 'fr', 'es'];
const mainOf = (c) => (c === 'en' ? path : resolve(root, c, 'index.html'));
const legalOf = (c) => (c === 'en' ? resolve(root, 'legal.html') : resolve(root, c, 'legal.html'));
const nameOf = (f) => f.slice(root.length + 1);
const NEW_AUTHOR = 'Phước Sang'; // автор фото раздела «About us»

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
const names = { 1: 'README для портфолио', 2: 'раздел About us', 3: 'legal и 404 на всех языках' };
const say = (n, ok, why) => {
  result.push(ok);
  console.log(`${ok ? 'ДА: ' : 'НЕТ:'} Предикат ${n}, ${names[n]}${ok ? '' : ' - ' + why}`);
};

// Адрес сайта и имя репозитория
let site = null, repo = null;
try {
  const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' }).trim();
  const m = url.match(/github\.com[:/]([^/]+)\/([^/]+?)(\.git)?$/);
  if (m) { repo = m[2]; site = `https://${m[1].toLowerCase()}.github.io/${repo}/`; }
} catch { /* без связи с GitHub адрес не сверяем */ }

async function open(f) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto('file://' + f);
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(200);
  return page;
}

try {
  // Предикат 1: README
  const bad1 = [];
  const readme = resolve(root, 'README.md');
  if (!existsSync(readme)) bad1.push('нет README.md');
  else {
    const md = readFileSync(readme, 'utf8');
    const lines = md.split('\n');
    const h1 = lines.findIndex((l) => /^# \S/.test(l));
    if (h1 < 0) bad1.push('нет названия (# …)');
    else if (!lines.slice(h1 + 1).find((l) => l.trim())) bad1.push('нет фразы о проекте');
    if (site && !md.includes(site)) bad1.push('нет ссылки на сайт ' + site);
    if (!/fictional/i.test(md)) bad1.push('не сказано, что кафе вымышленное');
    const imgs = [...md.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)|<img[^>]*\ssrc="([^"]+)"[^>]*>/g)].map((m) => ({ src: m[1] || m[2], tag: m[0] }));
    const docs = imgs.filter((i) => /^docs\//.test(i.src));
    if (!docs.some((i) => /phone/i.test(i.tag))) bad1.push('нет снимка телефона из docs/');
    if (!docs.some((i) => /desktop|computer/i.test(i.tag))) bad1.push('нет снимка компьютера из docs/');
    if (!/russian/i.test(md) || !/french/i.test(md) || !/spanish/i.test(md)) bad1.push('не сказано про 4 языка');
    if (!/content-security-policy|secur/i.test(md)) bad1.push('не сказано про защиту');
    if (!/accessib/i.test(md)) bad1.push('не сказано про доступность');
    if (!/preview/i.test(md)) bad1.push('не сказано про превью для мессенджеров');
    if (!md.includes('./check.sh')) bad1.push('нет ./check.sh');
    if (!md.includes('./deploy.sh')) bad1.push('нет ./deploy.sh');
    if (!/unsplash/i.test(md)) bad1.push('не сказано, откуда фото');
    // Английский: кириллица только в словах, которые печатает check.sh
    const cyr = md.replace(/ЗЕЛЁНОЕ|КРАСНОЕ/g, '').match(/[А-Яа-яЁё]+/g);
    if (cyr) bad1.push('README не на английском: ' + [...new Set(cyr)].slice(0, 3).join(', '));
    // Все ссылки на файлы и картинки существуют
    const refs = [...md.matchAll(/\]\(([^)\s]+)\)|\ssrc="([^"]+)"/g)].map((m) => m[1] || m[2]);
    for (const r of refs) {
      if (/^(https?:|mailto:|#)/.test(r)) continue;
      if (!existsSync(resolve(root, r.split('#')[0]))) bad1.push('нет файла ' + r);
    }
  }
  say(1, bad1.length === 0, bad1.join('; '));

  // Предикат 2: раздел «About us»
  const bad2 = [];
  const about = async (f) => {
    const page = await open(f);
    const r = await page.evaluate(() => {
      const s = document.querySelector('#about');
      if (!s) return null;
      const sig = document.querySelector('#signature'), menu = document.querySelector('#menu');
      const after = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
      const img = s.querySelector('img');
      const src = img && img.getAttribute('src');
      const elsewhere = src ? [...document.images].filter((i) => i !== img && i.getAttribute('src') === src).length : 0;
      return {
        order: after(sig, s) && after(s, menu),
        h2: (s.querySelector('h2') || {}).textContent || '',
        ps: [...s.querySelectorAll('p')].filter((p) => p.textContent.trim()).length,
        img: !!img, alt: img ? img.alt.trim() : '', loaded: !!img && img.naturalWidth > 0, src, elsewhere,
        footer: (document.querySelector('footer') || {}).textContent || '',
      };
    });
    await page.close();
    return r;
  };
  const en = await about(path);
  if (!en) bad2.push('на главной нет раздела #about');
  else {
    if (!en.order) bad2.push('раздел не между фирменными блюдами и меню');
    if (en.h2.trim() !== 'About us') bad2.push('заголовок не «About us»');
    if (en.ps < 2 || en.ps > 3) bad2.push(`абзацев ${en.ps}, нужно 2–3`);
    if (!en.img) bad2.push('в разделе нет фото');
    else {
      if (!en.alt) bad2.push('у фото нет описания (alt)');
      if (!en.loaded) bad2.push('фото не открывается');
      if (en.elsewhere) bad2.push('фото уже есть в другом месте страницы, а нужно новое');
    }
    if (!en.footer.includes(NEW_AUTHOR)) bad2.push(`в подвале нет автора фото (${NEW_AUTHOR})`);
    const legal = existsSync(legalOf('en')) ? readFileSync(legalOf('en'), 'utf8') : '';
    if (!legal.includes(NEW_AUTHOR)) bad2.push(`на legal.html нет автора фото (${NEW_AUTHOR})`);
    for (const c of ['ru', 'fr', 'es']) {
      if (!existsSync(mainOf(c))) { bad2.push(`нет ${c}/index.html`); continue; }
      const t = await about(mainOf(c));
      if (!t) { bad2.push(`${c}/: нет раздела #about`); continue; }
      if (!t.order) bad2.push(`${c}/: раздел не между блюдами и меню`);
      if (!t.h2.trim() || t.h2 === en.h2) bad2.push(`${c}/: заголовок не переведён`);
      if (t.ps !== en.ps) bad2.push(`${c}/: абзацев ${t.ps}, а на английской ${en.ps}`);
      if (!t.alt || t.alt === en.alt) bad2.push(`${c}/: описание фото не переведено`);
      if (!t.loaded) bad2.push(`${c}/: фото не открывается`);
      if (!t.footer.includes(NEW_AUTHOR)) bad2.push(`${c}/: в подвале нет автора фото`);
    }
  }
  say(2, bad2.length === 0, bad2.join('; '));

  // Предикат 3: legal на 4 языках, подвалы, 404
  const bad3 = [];
  const legalEn = existsSync(legalOf('en')) ? await open(legalOf('en')) : null;
  const snapLegal = (page) => page.evaluate(() => {
    const texts = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const t = n.textContent.replace(/\s+/g, ' ').trim();
      if (t && !n.parentElement.closest('nav.lang')) texts.push(t);
    }
    const nav = document.querySelector('nav.lang');
    return {
      lang: document.documentElement.lang,
      h1: (document.querySelector('h1') || {}).textContent || '',
      title: document.title,
      demo: (document.querySelector('.demo') || {}).textContent || '',
      csp: !!document.querySelector('meta[http-equiv="Content-Security-Policy" i]'),
      links: nav ? [...nav.querySelectorAll('a')].map((a) => ({ text: a.textContent.trim(), url: a.href, current: a.getAttribute('aria-current') === 'page' })) : null,
      back: [...document.querySelectorAll('a')].filter((a) => !a.closest('nav.lang')).map((a) => a.href),
      wide: document.documentElement.scrollWidth > innerWidth,
      texts,
    };
  });
  const enL = legalEn ? await snapLegal(legalEn) : null;
  if (legalEn) await legalEn.close();
  const same = new Set(['Thursday', 'Unsplash License', 'Photos']);
  for (const c of LANGS) {
    const f = legalOf(c);
    const nm = nameOf(f);
    if (!existsSync(f)) { bad3.push('нет ' + nm); continue; }
    const page = await open(f);
    const t = await snapLegal(page);
    await page.close();
    if (t.lang !== c) bad3.push(`${nm}: язык страницы «${t.lang}»`);
    if (!t.links) bad3.push(`${nm}: нет переключателя языков`);
    else {
      if (t.links.map((l) => l.text).join(' ') !== 'EN RU FR ES') bad3.push(`${nm}: кнопки не EN RU FR ES`);
      const cur = t.links.filter((l) => l.current);
      if (cur.length !== 1 || cur[0].text !== c.toUpperCase()) bad3.push(`${nm}: тёмной отмечена не своя кнопка`);
      for (const l of t.links) {
        if (decodeURI(l.url) !== 'file://' + legalOf(l.text.toLowerCase())) bad3.push(`${nm}: ${l.text} ведёт не на правила своего языка`);
      }
    }
    if (!t.back.some((u) => decodeURI(u).replace(/\/$/, '/index.html') === 'file://' + mainOf(c))) bad3.push(`${nm}: нет ссылки на главную своего языка`);
    if (!t.csp) bad3.push(`${nm}: нет правила безопасности`);
    if (t.wide) bad3.push(`${nm}: на телефоне вылезает за край`);
    if (c !== 'en' && enL) {
      for (const k of ['h1', 'title', 'demo']) if (!t[k] || t[k] === enL[k]) bad3.push(`${nm}: не переведено ${k}`);
      const enT = new Set(enL.texts);
      const left = [...new Set(t.texts.filter((x) => enT.has(x) && /[A-Za-z]{3}/.test(x) && !same.has(x)))];
      if (left.length) bad3.push(`${nm}: осталось по-английски ${left.slice(0, 3).map((x) => '«' + x.slice(0, 30) + '»').join(', ')}`);
    }
  }
  // Подвал каждой главной ведёт на правила своего языка
  for (const c of LANGS) {
    if (!existsSync(mainOf(c))) continue;
    const page = await browser.newPage();
    await page.goto('file://' + mainOf(c));
    const urls = await page.evaluate(() => [...document.querySelectorAll('footer a')].map((a) => a.href));
    await page.close();
    if (!urls.some((u) => decodeURI(u) === 'file://' + legalOf(c))) bad3.push(`${nameOf(mainOf(c))}: подвал не ведёт на правила своего языка`);
  }
  // 404 на четырёх языках
  const p404 = resolve(root, '404.html');
  if (!existsSync(p404)) bad3.push('нет 404.html');
  else {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto('file://' + p404);
    const r = await page.evaluate(() => {
      const block = (c) => {
        const e = document.querySelector(`[lang="${c}"]:not(html)`);
        return e ? { text: e.textContent, hrefs: [...e.querySelectorAll('a')].map((a) => a.getAttribute('href')) } : null;
      };
      return {
        en: { text: document.querySelector('h1') ? document.querySelector('h1').textContent : '', hrefs: [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')) },
        ru: block('ru'), fr: block('fr'), es: block('es'),
        wide: document.documentElement.scrollWidth > innerWidth,
      };
    });
    await page.close();
    const words = { en: /page not found/i, ru: /не найден/i, fr: /introuvable/i, es: /no encontrada/i };
    for (const c of LANGS) {
      const b = r[c];
      if (!b) { bad3.push(`404: нет текста на языке ${c}`); continue; }
      if (!words[c].test(b.text)) bad3.push(`404: на языке ${c} не сказано «не найдено»`);
      const want = repo ? `/${repo}/${c === 'en' ? '' : c + '/'}` : null;
      if (want && !b.hrefs.includes(want)) bad3.push(`404: на языке ${c} нет ссылки на ${want}`);
    }
    if (r.wide) bad3.push('404: на телефоне вылезает за край');
    // Переключатель справа вверху: каждая кнопка показывает свой язык и прячет остальные
    for (const c of LANGS) {
      const pg = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await pg.goto('file://' + p404);
      const nav = pg.locator('nav.lang:visible');
      if (await nav.count() !== 1) { bad3.push('404: нет переключателя языков'); await pg.close(); break; }
      await nav.getByRole('link', { name: c.toUpperCase(), exact: true }).click();
      await pg.waitForTimeout(100);
      const v = await pg.evaluate(() => {
        const vis = (e) => e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none';
        const pages = [...document.querySelectorAll('[lang]:not(html)')].filter((e) => !e.closest('nav') && e.tagName !== 'A');
        const shown = pages.filter(vis);
        const nav = [...document.querySelectorAll('nav.lang')].find(vis);
        const b = nav ? nav.getBoundingClientRect() : null;
        const dark = nav ? [...nav.querySelectorAll('a')].filter((a) => getComputedStyle(a).backgroundColor === 'rgb(31, 51, 41)').map((a) => a.textContent.trim()) : [];
        const h1 = shown[0] && shown[0].querySelector('h1');
        return { shown: shown.map((e) => e.getAttribute('lang')), h1: h1 ? h1.textContent : '', right: b ? innerWidth - b.right : 999, top: b ? b.top : 999, dark };
      });
      await pg.close();
      if (v.shown.join() !== c) bad3.push(`404: после ${c.toUpperCase()} видно ${v.shown.join(', ') || 'ничего'}`);
      else if (!words[c].test(v.h1)) bad3.push(`404: после ${c.toUpperCase()} заголовок не на этом языке`);
      if (v.right > 24 || v.top > 160) bad3.push('404: переключатель не справа вверху');
      if (v.dark.join() !== c.toUpperCase()) bad3.push(`404: после ${c.toUpperCase()} тёмная кнопка ${v.dark.join(', ') || 'никакая'}`);
    }
  }
  say(3, bad3.length === 0, [...new Set(bad3)].join('; '));
} catch (e) {
  console.error('не удалось проверить: ' + String(e.message).split('\n')[0]);
  await browser.close();
  process.exit(2);
}

await browser.close();
process.exit(result.every(Boolean) ? 0 : 1);
