// zadanie-2.mjs - проверка предикатов задания 2 (zadanie-2.md).
//
//   node zadanie-2.mjs index.html
//
// Открывает страницу как телефон (390 x 844) и проверяет три предиката.
// Печатает "ДА" или "НЕТ" по каждому. Возвращает 0, если все три ДА, иначе 1.
// Если браузер не запустился - возвращает 2.

import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const file = process.argv[2] || 'index.html';
const path = file.startsWith('/') ? file : process.cwd() + '/' + file;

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

const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.goto('file://' + path, { waitUntil: 'load' });

// Предикат 1: каждая ссылка при нажатии меняет вид.
// Браузеру через DevTools говорим «эта ссылка сейчас нажата» (:active)
// и сравниваем цвет текста и фона до и во время нажатия.
const cdp = await page.context().newCDPSession(page);
await cdp.send('DOM.enable');
await cdp.send('CSS.enable');
const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
const { nodeIds } = await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'a' });

const bezOtklika = [];
for (const [i, nodeId] of nodeIds.entries()) {
  const do_ = await page.$$eval('a', (els, i) => {
    const s = getComputedStyle(els[i]);
    return s.color + ' | ' + s.backgroundColor;
  }, i);
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['active'] });
  const vo_vremya = await page.$$eval('a', (els, i) => {
    const s = getComputedStyle(els[i]);
    return s.color + ' | ' + s.backgroundColor;
  }, i);
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
  if (do_ === vo_vremya) {
    bezOtklika.push(await page.$$eval('a', (els, i) => els[i].textContent.trim().slice(0, 30), i));
  }
}

// Предикат 2: между позициями меню нет линий.
const linii = await page.evaluate(() => {
  const naydeno = [];
  for (const el of document.querySelectorAll('.menu-list, .menu-list *')) {
    const s = getComputedStyle(el);
    for (const storona of ['Top', 'Bottom']) {
      if (parseFloat(s['border' + storona + 'Width']) > 0 && s['border' + storona + 'Style'] !== 'none') {
        naydeno.push(el.tagName + ': ' + el.textContent.trim().slice(0, 30));
      }
    }
  }
  if (document.querySelector('.menu-list hr')) naydeno.push('HR внутри меню');
  return naydeno;
});
const pozicii = await page.$$eval('.menu-list li', (li) => li.length);

// Предикат 3: своя иконка-рисунок и тёмно-зелёная полоса браузера.
const golova = await page.evaluate(() => ({
  icon: document.querySelector('link[rel~="icon"]')?.getAttribute('href') || '',
  tema: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
  polosa: getComputedStyle(document.querySelector('.demo')).backgroundColor,
}));
const iconPut = golova.icon ? resolve(dirname(path), golova.icon) : '';
const iconTekst = iconPut && existsSync(iconPut) ? readFileSync(iconPut, 'utf8') : '';
const risunok = iconTekst.includes('<svg') && !/<text\b/i.test(iconTekst);
const vRgb = (hex) => {
  const m = hex.trim().match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  return m ? 'rgb(' + m.slice(1).map((h) => parseInt(h, 16)).join(', ') + ')' : '';
};

await browser.close();

const predikaty = [
  ['Предикат 1, отклик при нажатии', nodeIds.length > 0 && bezOtklika.length === 0,
    bezOtklika.map((t) => 'не меняется при нажатии: ' + t)],
  ['Предикат 2, в меню нет линий', pozicii > 0 && linii.length === 0,
    linii.slice(0, 5).map((t) => 'линия: ' + t)],
  ['Предикат 3, иконка и цвет полосы браузера', risunok && vRgb(golova.tema) === golova.polosa,
    [!golova.icon ? 'нет <link rel="icon">' : !iconTekst ? 'файл иконки не найден: ' + golova.icon
      : !risunok ? 'иконка не рисунок SVG (или в ней буквы)' : '',
     vRgb(golova.tema) !== golova.polosa ? 'theme-color «' + golova.tema + '» не совпадает с полосой ' + golova.polosa : '',
    ].filter(Boolean)],
];

let vse = true;
for (const [nazvanie, da, pochemu] of predikaty) {
  vse = vse && da;
  console.log((da ? 'ДА:  ' : 'НЕТ: ') + nazvanie);
  if (!da) for (const p of pochemu) console.log('      ' + p);
}
process.exit(vse ? 0 : 1);
