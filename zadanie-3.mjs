// zadanie-3.mjs - проверка предикатов задания 3 (zadanie-3.md).
//
//   node zadanie-3.mjs index.html
//
// 1) index.html и 404.html запрещают скрипты и чужие сайты, на странице нет
//    script, form, input, iframe; 2) в репозитории нет ключей, паролей и .env;
// 3) 404.html - своя страница "Page not found" (открывает как телефон 390 x 844).
// Печатает "ДА" или "НЕТ" по каждому. Возвращает 0, если все три ДА, иначе 1.
// Если браузер не запустился - возвращает 2.

import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, resolve, basename } from 'node:path';

const file = process.argv[2] || 'index.html';
const path = file.startsWith('/') ? file : process.cwd() + '/' + file;
const root = dirname(path);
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
const names = { 1: 'чужой код не запустится', 2: 'нет ключей и паролей', 3: 'своя страница «не найдено»' };
const say = (n, ok, why) => {
  result.push(ok);
  console.log(`${ok ? 'ДА: ' : 'НЕТ:'} Предикат ${n}, ${names[n]}${ok ? '' : ' - ' + why}`);
};

// Открыть файл как телефон и собрать нарушения правила безопасности
async function open(f) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const blocked = [];
  page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) blocked.push(m.text()); });
  await page.goto('file://' + f);
  return { page, blocked };
}

// Что не так с защитой одной страницы
async function guard(f) {
  const bad = [];
  const { page } = await open(f);
  const info = await page.evaluate(() => {
    const m = document.querySelector('meta[http-equiv="Content-Security-Policy" i]');
    return {
      csp: m ? m.content : '',
      tags: [...document.querySelectorAll('script, form, input, iframe')].map((e) => e.tagName.toLowerCase()),
    };
  });
  if (!info.csp) bad.push('нет правила Content-Security-Policy');
  else {
    const rules = Object.fromEntries(info.csp.split(';').map((r) => r.trim().split(/\s+/)).filter((r) => r[0]).map((r) => [r[0], r.slice(1)]));
    if ((rules['script-src'] || []).join(' ') !== "'none'") bad.push("нет script-src 'none'");
    if ((rules['default-src'] || []).join(' ') !== "'self'") bad.push("нет default-src 'self'");
  }
  if (info.tags.length) bad.push('на странице есть ' + [...new Set(info.tags)].join(', '));
  // Пробуем подсунуть скрипт, как это сделал бы незнакомец: он не должен сработать
  const ran = await page.evaluate(async () => {
    const s = document.createElement('script');
    s.textContent = 'window.__chuzhoy = 1';
    document.body.append(s);
    await new Promise((r) => setTimeout(r, 100));
    return window.__chuzhoy === 1;
  });
  if (ran) bad.push('подсунутый скрипт сработал');
  await page.close();
  return bad;
}

try {
  // Предикат 1: чужой код не запустится, а сама страница при этом не сломана
  const bad1 = [];
  for (const f of [path, page404]) {
    if (!existsSync(f)) { bad1.push('нет файла ' + basename(f)); continue; }
    for (const b of await guard(f)) bad1.push(basename(f) + ': ' + b);
  }
  const { page: p1, blocked } = await open(path);
  await p1.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 50)); }
  });
  await p1.waitForTimeout(500);
  if (blocked.length) bad1.push('правило заблокировало что-то своё: ' + blocked[0]);
  await p1.close();
  say(1, bad1.length === 0, bad1.join('; '));

  // Предикат 2: ни ключей, ни паролей, ни .env в файлах, которые попадут в коммит
  const bad2 = [];
  let files = [];
  try {
    files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean);
  } catch {
    bad2.push('git не ответил - не видно, что попадёт в коммит');
  }
  const keys = [
    [/AKIA[0-9A-Z]{16}/, 'ключ AWS'],
    [/\bsk-[A-Za-z0-9_-]{20,}/, 'ключ вида sk-…'],
    [/\bgh[pousr]_[A-Za-z0-9]{30,}/, 'токен GitHub'],
    [/github_pat_[A-Za-z0-9_]{20,}/, 'токен GitHub'],
    [/AIza[0-9A-Za-z_-]{35}/, 'ключ Google'],
    [/xox[baprs]-[A-Za-z0-9-]{10,}/, 'токен Slack'],
    [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'закрытый ключ'],
    [/(password|passwd|secret|api[_-]?key|token)\s*[:=]\s*["'][^"'\s]{6,}["']/i, 'пароль или ключ в коде'],
  ];
  for (const f of files) {
    if (/(^|\/)\.env(\.|$)/.test(f)) { bad2.push(f + ': файл .env'); continue; }
    const full = resolve(root, f);
    if (!existsSync(full) || !statSync(full).isFile()) continue; // папки и ссылки на папки
    const buf = readFileSync(full);
    if (buf.includes(0)) continue; // картинки и другие не текстовые файлы
    const text = buf.toString('utf8');
    for (const [re, what] of keys) if (re.test(text)) bad2.push(f + ': ' + what);
  }
  const ignore = existsSync(resolve(root, '.gitignore')) ? readFileSync(resolve(root, '.gitignore'), 'utf8').split('\n').map((l) => l.trim()) : [];
  if (!ignore.includes('.env')) bad2.push('.env не записан в .gitignore');
  say(2, bad2.length === 0, bad2.join('; '));

  // Предикат 3: своя страница "не найдено" в цветах кафе
  const bad3 = [];
  if (!existsSync(page404)) bad3.push('нет файла 404.html');
  else {
    const { page: m } = await open(path);
    const demoMain = await m.evaluate(() => { const d = document.querySelector('.demo'); return d && getComputedStyle(d).backgroundColor; });
    await m.close();

    // Адрес главной на GitHub: /<имя репозитория>/
    let home = null;
    try {
      const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' }).trim();
      home = '/' + basename(url).replace(/\.git$/, '') + '/';
    } catch { /* нет связи с GitHub - адрес не сверяем */ }

    const { page } = await open(page404);
    const r = await page.evaluate((home) => {
      const vis = (e) => { if (!e) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.bottom <= innerHeight && b.top >= 0; };
      const h1 = document.querySelector('h1');
      const demo = document.querySelector('.demo');
      const back = [...document.querySelectorAll('a')].find((a) => home ? a.getAttribute('href') === home : /^\//.test(a.getAttribute('href') || ''));
      return {
        h1: h1 ? h1.textContent.trim() : '',
        demo: vis(demo) && /fictional/i.test(demo.textContent),
        demoBg: demo && getComputedStyle(demo).backgroundColor,
        back: vis(back),
        backH: back ? back.getBoundingClientRect().height : 0,
        bodyBg: getComputedStyle(document.body).backgroundColor,
        wide: document.documentElement.scrollWidth > innerWidth,
      };
    }, home);
    await page.close();
    if (!/^page not found$/i.test(r.h1)) bad3.push('заголовок не «Page not found»');
    if (!r.demo) bad3.push('без экрана прокрутки не видно полосы о демо-сайте');
    if (r.demoBg !== demoMain) bad3.push('полоса не того цвета, что на главной');
    if (r.bodyBg !== 'rgb(246, 241, 231)') bad3.push('фон не кремовый, как на главной');
    if (!r.back) bad3.push('без прокрутки не видно кнопки на главную' + (home ? ' (' + home + ')' : ''));
    else if (r.backH < 44) bad3.push('кнопка на главную ниже 44px');
    if (r.wide) bad3.push('на телефоне вылезает за край');
  }
  say(3, bad3.length === 0, bad3.join('; '));
} catch (e) {
  console.error('не удалось проверить: ' + String(e.message).split('\n')[0]);
  await browser.close();
  process.exit(2);
}

await browser.close();
process.exit(result.every(Boolean) ? 0 : 1);
