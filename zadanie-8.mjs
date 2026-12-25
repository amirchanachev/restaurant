// zadanie-8.mjs - проверка предикатов задания 8 (zadanie-8.md).
//
//   node zadanie-8.mjs index.html
//
// 1) в тёмном режиме устройства все 9 страниц тёмные, текст читается
//    (4.5 : 1, крупный 3 : 1), рамка при Tab видна; на 4 главных между
//    «About us» и меню галерея из 6 новых фото с alt, авторы в подвале и на
//    правилах; на телефоне 390 px галерея листается пальцем вбок, а страница - нет;
// 2) у каждого фото есть WebP, браузер берёт WebP, JPG остаётся запасным;
//    все WebP вместе легче половины JPG до задания 8; оценка Lighthouse
//    Performance (телефон) не ниже 90 записана в README; check.sh запускает
//    ssylki.mjs, он зелёный и краснеет на копии сайта со сломанной ссылкой;
// 3) в README раздел «How it was made» с примером задания; настоящего номера
//    +996 нет ни в одной ветке, ни в копиях веток с GitHub (origin/...).
// Печатает "ДА" или "НЕТ" по каждому. Возвращает 0, если все три ДА, иначе 1.
// Если браузер не запустился - возвращает 2.

import { existsSync, readFileSync, statSync, mkdtempSync, mkdirSync, copyFileSync, symlinkSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirname, resolve, join } from 'node:path';
import { tmpdir } from 'node:os';

const file = process.argv[2] || 'index.html';
const path = file.startsWith('/') ? file : process.cwd() + '/' + file;
const root = dirname(path);
const LANGS = ['en', 'ru', 'fr', 'es'];
const mainOf = (c) => (c === 'en' ? path : resolve(root, c, 'index.html'));
const legalOf = (c) => (c === 'en' ? resolve(root, 'legal.html') : resolve(root, c, 'legal.html'));
const PAGES = [...LANGS.map(mainOf), ...LANGS.map(legalOf), resolve(root, '404.html')];
const nameOf = (f) => f.slice(root.length + 1);

// Фото, которые были на сайте до задания 8: новые фото галереи не должны их повторять
const OLD_PHOTOS = ['hero', 'hero-phone', 'omelette', 'soup', 'pasta', 'pie', 'about', 'room', 'preview'];
// Авторы шести фото галереи (Unsplash)
const NEW_AUTHORS = ['Nathan Dumlao', 'Kavita Joshi Rai', 'Devin Avery', 'Calum Lewis', 'Clifford', 'Stephanie McCabe'];
// Сколько весили все JPG сайта до задания 8 (коммит «docs: новые идеи в potom.md»), в байтах
const JPG_BEFORE = 1571987;
// Настоящий номер архитектора (код страны 996), записанный с любыми пробелами,
// дефисами и скобками между цифрами. Сами цифры здесь не пишем: иначе номер
// снова попадёт в историю. Шаблон собирается из списка цифр по одной.
const REAL_PHONE = new RegExp([9, 9, 6, 5, 0, 5, 0, 0, 5, 5, 5, 8].join('[\\s().+-]{0,3}'));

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
const names = { 1: 'тёмная тема и галерея', 2: 'лёгкие фото, скорость и проверка ссылок', 3: 'README «How it was made» и чистая история' };
const say = (n, ok, why) => {
  result.push(ok);
  console.log(`${ok ? 'ДА: ' : 'НЕТ:'} Предикат ${n}, ${names[n]}${ok ? '' : ' - ' + why}`);
};
const few = (list) => list.slice(0, 3).join(', ') + (list.length > 3 ? ` и ещё ${list.length - 3}` : '');

async function open(f, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light', ...opts });
  const page = await ctx.newPage();
  await page.goto('file://' + f);
  // Прокрутить до конца, чтобы загрузились фото с loading="lazy"
  await page.evaluate(async () => {
    document.documentElement.style.scrollBehavior = 'auto';
    for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(150);
  page.done = () => ctx.close();
  return page;
}

// Цвета, контраст и фон под элементом - тем же способом, что в задании 4
const COLOR_TOOLS = () => {
  const rgba = (s) => { const m = s.match(/[\d.]+/g) || []; return m.map(Number).concat(m.length === 3 ? [1] : []); };
  const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const mix = (top, bottom) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bottom[i] * (1 - a)).concat([1]); };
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
  return { rgba, lum, ratio, mix, bgOf };
};

try {
  // ---------- Предикат 1: тёмная тема и галерея ----------
  const bad1 = [];
  for (const f of PAGES) {
    const nm = nameOf(f);
    if (!existsSync(f)) { bad1.push('нет файла ' + nm); continue; }
    const light = await open(f);
    const lightBg = await light.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await light.done();
    const page = await open(f, { colorScheme: 'dark' });
    const r = await page.evaluate((tools) => {
      const { rgba, lum, ratio, mix, bgOf } = eval('(' + tools + ')')();
      const body = getComputedStyle(document.body);
      const out = { bg: body.backgroundColor, bgLum: lum(rgba(body.backgroundColor)), textLum: lum(rgba(body.color)), low: [] };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const seen = new Set();
      for (let n; (n = walker.nextNode());) {
        const el = n.parentElement;
        if (!n.textContent.trim() || seen.has(el)) continue;
        seen.add(el);
        const cs = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        if (box.width === 0 || cs.visibility === 'hidden' || !el.checkVisibility()) continue;
        const bg = bgOf(el);
        if (!bg) continue;
        const fg = mix(rgba(cs.color), bg);
        const size = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700;
        const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
        const k = ratio(fg, bg);
        if (k < need) out.low.push(`«${n.textContent.trim().slice(0, 25)}» ${k.toFixed(2)}:1`);
      }
      return out;
    }, COLOR_TOOLS.toString());
    if (r.bg === lightBg) bad1.push(`${nm}: в тёмном режиме фон тот же, что днём`);
    else if (r.bgLum > 0.05) bad1.push(`${nm}: в тёмном режиме фон не тёмный (${r.bg})`);
    if (r.textLum < 0.5) bad1.push(`${nm}: в тёмном режиме основной текст не светлый`);
    if (r.low.length) bad1.push(`${nm}: в тёмном режиме бледный текст ${few(r.low)}`);

    // Tab по всему, что можно выбрать: рамка есть и заметна на фоне (3 : 1)
    const total = await page.evaluate(() => document.querySelectorAll('a[href], button, [tabindex="0"]').length);
    const noRing = [];
    for (let i = 0; i < total; i++) {
      await page.keyboard.press('Tab');
      const s = await page.evaluate((tools) => {
        const { rgba, ratio, mix, bgOf } = eval('(' + tools + ')')();
        const a = document.activeElement;
        if (!a || a === document.body) return null;
        const cs = getComputedStyle(a);
        const name = (a.textContent || a.getAttribute('href') || '').trim().slice(0, 25);
        if (cs.outlineStyle === 'none' || parseFloat(cs.outlineWidth) < 2) return { ok: false, name };
        const bg = bgOf(a.parentElement || a);
        if (!bg) return { ok: true, name }; // рамка на фото: цвет не сравнить
        return { ok: ratio(mix(rgba(cs.outlineColor), bg), bg) >= 3, name: name + ' (рамка сливается с фоном)' };
      }, COLOR_TOOLS.toString());
      if (s && !s.ok) noRing.push(s.name);
    }
    if (noRing.length) bad1.push(`${nm}: в тёмном режиме не видно рамки при Tab ${few(noRing)}`);
    await page.done();
  }

  // Галерея на 4 главных
  for (const c of LANGS) {
    const f = mainOf(c), nm = nameOf(f);
    if (!existsSync(f)) continue;
    const page = await open(f, { hasTouch: true }); // телефон с сенсорным экраном
    const g = await page.evaluate((old) => {
      const s = document.querySelector('#gallery');
      if (!s) return null;
      const about = document.querySelector('#about'), menu = document.querySelector('#menu');
      const after = (a, b) => !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      const imgs = [...s.querySelectorAll('img')];
      const base = (i) => (i.getAttribute('src') || '').split('/').pop().replace(/\.\w+$/, '');
      return {
        place: after(about, s) && after(s, menu),
        count: imgs.length,
        noAlt: imgs.filter((i) => i.alt.trim().length < 10).map(base),
        broken: imgs.filter((i) => !(i.complete && i.naturalWidth > 0)).map(base),
        reused: imgs.filter((i) => old.includes(base(i))).map(base),
        distinct: new Set(imgs.map(base)).size,
        footer: (document.querySelector('footer') || {}).textContent || '',
      };
    }, OLD_PHOTOS);
    if (!g) { bad1.push(`${nm}: нет галереи #gallery`); await page.done(); continue; }
    if (!g.place) bad1.push(`${nm}: галерея не между «About us» и меню`);
    if (g.count !== 6 || g.distinct !== 6) bad1.push(`${nm}: в галерее не 6 разных фото (${g.count})`);
    if (g.noAlt.length) bad1.push(`${nm}: у фото галереи нет описания alt: ${few(g.noAlt)}`);
    if (g.broken.length) bad1.push(`${nm}: фото галереи не загрузились: ${few(g.broken)}`);
    if (g.reused.length) bad1.push(`${nm}: в галерее старые фото: ${few(g.reused)}`);
    const noAuthor = NEW_AUTHORS.filter((a) => !g.footer.includes(a));
    if (noAuthor.length) bad1.push(`${nm}: в подвале нет авторов ${few(noAuthor)}`);

    // На телефоне: галерея в экране, листается пальцем вбок, страница вбок не едет
    const before = await page.evaluate(() => {
      const s = document.querySelector('.gallery') || document.querySelector('#gallery ul');
      if (!s) return null;
      s.scrollIntoView({ block: 'center' });
      const b = s.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, right: b.right, more: s.scrollWidth - s.clientWidth };
    });
    if (!before) { bad1.push(`${nm}: нет ленты галереи`); await page.done(); continue; }
    // Палец касается ленты, ведёт влево на 240 px и отпускает
    const cdp = await page.context().newCDPSession(page);
    const finger = (x) => [{ x, y: Math.round(before.y) }];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger(300) });
    for (let x = 290; x >= 60; x -= 10) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: finger(x) });
      await page.waitForTimeout(16);
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.waitForTimeout(600);
    const after = await page.evaluate(() => ({
      left: (document.querySelector('.gallery') || document.querySelector('#gallery ul')).scrollLeft,
      pageX: scrollX, wide: document.documentElement.scrollWidth > innerWidth,
    }));
    if (before.right > 391) bad1.push(`${nm}: на телефоне галерея шире экрана`);
    if (before.more < 100) bad1.push(`${nm}: на телефоне галерею некуда листать вбок`);
    else if (after.left < 50) bad1.push(`${nm}: на телефоне галерея не листается пальцем вбок`);
    if (after.pageX !== 0 || after.wide) bad1.push(`${nm}: на телефоне страница прокручивается вбок`);
    await page.done();
  }
  for (const c of LANGS) {
    const f = legalOf(c);
    if (!existsSync(f)) continue;
    const text = readFileSync(f, 'utf8');
    const noAuthor = NEW_AUTHORS.filter((a) => !text.includes(a));
    if (noAuthor.length) bad1.push(`${nameOf(f)}: не указаны авторы ${few(noAuthor)}`);
  }
  say(1, bad1.length === 0, bad1.join('; '));

  // ---------- Предикат 2: WebP, вес, Lighthouse, проверка ссылок ----------
  const bad2 = [];
  const webps = new Set();
  for (const f of PAGES) {
    if (!existsSync(f)) continue;
    const nm = nameOf(f);
    for (const width of [390, 1280]) {
      const page = await open(f, { viewport: { width, height: 900 } });
      const imgs = await page.evaluate(() => [...document.images].map((i) => {
        const pic = i.parentElement && i.parentElement.tagName === 'PICTURE' ? i.parentElement : null;
        return {
          src: i.getAttribute('src') || '',
          current: i.currentSrc,
          webp: pic ? [...pic.querySelectorAll('source[type="image/webp"]')].map((s) => s.getAttribute('srcset')) : [],
          other: pic ? [...pic.querySelectorAll('source:not([type])')].map((s) => s.getAttribute('srcset')) : [],
        };
      }));
      await page.done();
      for (const im of imgs) {
        if (!/\.(jpe?g|png)$/i.test(im.src)) continue; // рисунки SVG не фото
        const jpg = resolve(dirname(f), im.src);
        if (!existsSync(jpg)) bad2.push(`${nm}: нет запасного файла ${im.src}`);
        if (!im.webp.length) { bad2.push(`${nm}: у ${im.src} нет варианта WebP`); continue; }
        for (const w of im.webp) {
          const wf = resolve(dirname(f), w);
          if (!existsSync(wf)) bad2.push(`${nm}: нет файла ${w}`);
          else webps.add(wf);
        }
        // каждому JPG-варианту для телефона нужен свой WebP
        if (im.other.length > im.webp.length) bad2.push(`${nm}: у ${im.src} не для каждого варианта есть WebP`);
        if (!/\.webp$/i.test(im.current)) bad2.push(`${nm} (${width} px): браузер взял не WebP для ${im.src}`);
      }
    }
  }
  const total = [...webps].reduce((s, w) => s + statSync(w).size, 0);
  if (!webps.size) bad2.push('на сайте нет ни одного WebP');
  else if (total >= JPG_BEFORE / 2)
    bad2.push(`WebP весят ${total} байт, а нужно меньше половины ${JPG_BEFORE} (${JPG_BEFORE / 2})`);

  const readmePath = resolve(root, 'README.md');
  const md = existsSync(readmePath) ? readFileSync(readmePath, 'utf8') : '';
  const lh = md.split('\n').find((l) => /lighthouse/i.test(l) && /performance/i.test(l) && /(mobile|phone)/i.test(l));
  const score = lh && (lh.match(/performance\D{0,30}?(\d{2,3})/i) || [])[1];
  if (!lh || !score) bad2.push('в README нет строки с оценкой Lighthouse Performance для телефона');
  else if (Number(score) < 90 || Number(score) > 100) bad2.push(`в README оценка Lighthouse ${score}, а нужно не ниже 90`);

  const ssylki = resolve(root, 'ssylki.mjs');
  const checkSh = existsSync(resolve(root, 'check.sh')) ? readFileSync(resolve(root, 'check.sh'), 'utf8') : '';
  if (!existsSync(ssylki)) bad2.push('нет проверки ссылок ssylki.mjs');
  else {
    if (!/^\s*node ssylki\.mjs\b/m.test(checkSh)) bad2.push('check.sh не запускает ssylki.mjs');
    const run = (dir) => spawnSync('node', [ssylki, ...(dir ? [dir] : [])], { cwd: root, encoding: 'utf8' }).status;
    if (run() !== 0) bad2.push('ssylki.mjs находит битые ссылки - запусти node ssylki.mjs');
    // Самопроверка: в копии сайта ломаем одну ссылку, потом одну картинку - должно краснеть
    const names = PAGES.map(nameOf);
    for (const [where, from, to] of [['index.html', 'href="legal.html"', 'href="legl.html"'], ['fr/index.html', 'src="../images/room.jpg"', 'src="../images/rom.jpg"'], ['404.html', '<a href="#ru"', '<a href="#rus"']]) {
      const tmp = mkdtempSync(join(tmpdir(), 'ssylki-'));
      try {
        for (const n of names) { mkdirSync(dirname(join(tmp, n)), { recursive: true }); copyFileSync(resolve(root, n), join(tmp, n)); }
        symlinkSync(resolve(root, 'images'), join(tmp, 'images'));
        const t = join(tmp, where), html = readFileSync(t, 'utf8');
        if (!html.includes(from)) { bad2.push(`самопроверка: в ${where} нет ${from}`); continue; }
        writeFileSync(t, html.replace(from, to));
        if (run(tmp) !== 1) bad2.push(`ssylki.mjs не заметил битую ссылку ${to} в ${where}`);
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    }
  }
  say(2, bad2.length === 0, bad2.join('; '));

  // ---------- Предикат 3: README «How it was made» и чистая история ----------
  const bad3 = [];
  const lines = md.split('\n');
  const start = lines.findIndex((l) => /^##\s+How it was made\s*$/i.test(l));
  if (start < 0) bad3.push('в README нет раздела «## How it was made»');
  else {
    let end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
    if (end < 0) end = lines.length;
    const sec = lines.slice(start, end).join('\n');
    const need = [
      [/\bgoal\b/i, 'про цель задания'],
      [/three/i, 'про три предиката'],
      [/yes\s*(\/|or)\s*no/i, 'что ответ «да» или «нет»'],
      [/zadanie-\S*\.md/, 'про файлы zadanie-N.md'],
      [/zadanie-\S*\.mjs/, 'про проверки zadanie-N.mjs'],
      [/check\.sh/, 'про check.sh'],
      [/deploy\.sh/, 'про deploy.sh'],
      [/example/i, 'пример задания'],
    ];
    for (const [re, what] of need) if (!re.test(sec)) bad3.push('в разделе не сказано ' + what);
    // Пример - подраздел «### Example…»: в нём три пункта-предиката 1., 2., 3.
    const ex = sec.split('\n').findIndex((l) => /^###\s.*example/i.test(l));
    if (ex < 0) bad3.push('в разделе нет подраздела «### Example…»');
    else {
      const items = sec.split('\n').slice(ex).map((l) => (l.match(/^\s*(?:>\s*)?([1-9])\.\s+\S/) || [])[1]).filter(Boolean);
      if (!['1', '2', '3'].every((n) => items.includes(n))) bad3.push('в примере нет трёх пунктов-предикатов 1, 2, 3');
    }
    for (const m of sec.matchAll(/\]\(([^)\s#]+)[^)]*\)/g)) {
      const link = m[1];
      if (/^[a-z]+:/i.test(link)) continue;
      if (!existsSync(resolve(root, link))) bad3.push(`в разделе ссылка на несуществующий файл ${link}`);
    }
  }

  // Номер ищем во всех ветках и в копиях веток с GitHub (origin/...): в изменениях файлов и в описаниях коммитов
  try {
    const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
    const refs = git(['for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes', 'refs/tags', 'refs/stash'])
      .split('\n').filter((r) => r && !r.endsWith('/HEAD'));
    if (!refs.some((r) => r.startsWith('refs/remotes/origin/'))) bad3.push('нет копий веток с GitHub (origin/...) - сделай git fetch');
    const found = [];
    for (const ref of refs) {
      const log = git(['log', '-p', '--format=@@@ %h %s%n%b', ref]);
      let commit = '';
      for (const line of log.split('\n')) {
        if (line.startsWith('@@@ ')) commit = line.slice(4, 12);
        if (REAL_PHONE.test(line)) { found.push(`${ref.replace(/^refs\/(heads|remotes)\//, '')} (${commit.trim()})`); break; }
      }
    }
    // и в файлах, которые сейчас на диске
    const tracked = git(['ls-files']).split('\n').filter((n) => n && !/\.(jpe?g|png|webp|gif|ico)$/i.test(n));
    for (const n of tracked) {
      const p = resolve(root, n);
      if (existsSync(p) && statSync(p).isFile() && REAL_PHONE.test(readFileSync(p, 'utf8'))) found.push('файл ' + n);
    }
    if (found.length) bad3.push('настоящий номер +996 ещё есть в истории: ' + few(found));
  } catch (e) {
    bad3.push('не удалось прочитать историю git: ' + String(e.message).split('\n')[0]);
  }
  say(3, bad3.length === 0, bad3.join('; '));
} catch (e) {
  console.error('не удалось проверить: ' + String(e.message).split('\n')[0]);
  await browser.close();
  process.exit(2);
}

await browser.close();
process.exit(result.every(Boolean) ? 0 : 1);
