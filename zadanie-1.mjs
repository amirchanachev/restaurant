// zadanie-1.mjs - проверка предикатов задания 1 (zadanie-1.md).
//
//   node zadanie-1.mjs index.html
//
// Открывает страницу как телефон (390 x 844) и проверяет три предиката.
// Печатает "ок" или "НЕТ" по каждому. Возвращает 0, если все три ДА, иначе 1.
// Если браузер не запустился - возвращает 2.

const file = process.argv[2] || 'index.html';
const url = 'file://' + (file.startsWith('/') ? file : process.cwd() + '/' + file);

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
await page.goto(url, { waitUntil: 'load' });

// Нижние фото грузятся, только когда до них долистают (loading="lazy").
// Долистываем до конца, ждём все фото и возвращаемся наверх.
await page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 600) {
    window.scrollTo({ top: y, behavior: 'instant' });
    await new Promise((ok) => setTimeout(ok, 50));
  }
  await Promise.all([...document.images].map((i) => i.complete ? null
    : new Promise((ok) => { i.onload = ok; i.onerror = ok; })));
  window.scrollTo({ top: 0, behavior: 'instant' });
});

// Всё меряется внутри браузера.
const r = await page.evaluate(() => {
  const ekran = window.innerHeight;
  const tekst = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

  // Видно без прокрутки: есть размер и низ не ниже экрана.
  const vidno = (el) => {
    if (!el) return false;
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0 && b.top >= 0 && b.bottom <= ekran;
  };
  const sTekstom = (selector, nuzhno) =>
    [...document.querySelectorAll(selector)].find((el) => tekst(el).includes(nuzhno));

  // Предикат 1: первый экран
  const h1 = document.querySelector('h1');
  const foto = document.querySelector('.hero img');
  const fb = foto ? foto.getBoundingClientRect() : null;
  const p1 = {
    'название Thursday в H1': vidno(h1) && tekst(h1) === 'Thursday',
    'фото еды на весь экран': !!fb && foto.complete && foto.naturalWidth > 0
      && fb.width >= window.innerWidth - 1 && fb.height >= ekran * 0.8,
    'фраза Breakfast, mains and coffee, every day': vidno(sTekstom('.hero p', 'Breakfast, mains and coffee, every day')),
    'адрес': vidno(sTekstom('.hero p', 'Linden Street')),
    'часы работы': vidno(sTekstom('.hero p', '9 AM')),
    'кнопка Menu': vidno(sTekstom('.hero a', 'Menu')),
    'кнопка Call': vidno(sTekstom('.hero a', 'Call')),
    'предупреждение, что сайт вымышленный': vidno(sTekstom('body p', 'fictional')),
  };

  // Предикат 2: четыре фирменных блюда и полное меню
  const bluda = [...document.querySelectorAll('.dish')];
  const p2 = {
    'ровно четыре фирменных блюда': bluda.length === 4,
    'у каждого блюда фото, название, состав и цена в $': bluda.length === 4 && bluda.every((d) => {
      const img = d.querySelector('img');
      return img && img.naturalWidth > 0 && tekst(d.querySelector('h3')).match(/\S.*\$\d/)
        && tekst(d.querySelector('p')).length > 0;
    }),
  };
  for (const id of ['breakfast', 'starters', 'mains', 'desserts', 'drinks']) {
    const pozicii = [...document.querySelectorAll('#' + id + ' li')];
    p2['раздел ' + id + ': не меньше 4 позиций с названием и ценой в $'] = pozicii.length >= 4
      && pozicii.every((li) => /[A-Za-z].*\$\d/.test(tekst(li)));
  }
  const fotki = [...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth > 0);
  p2['на странице не меньше шести фото'] = fotki.length >= 6;

  // Предикат 3: простой шрифт не мельче 16 px, ничего не вылезает за край
  let melkiy = '';
  let shrift = '';
  const okno = document.documentElement.clientWidth;
  let zaKraem = '';
  // Единственное исключение (решение архитектора, задание 8): фото внутри
  // галереи .gallery, которую листают вбок, - если сама галерея в экране и обрезает ленту.
  const vLente = (el) => {
    const g = el.parentElement && el.parentElement.closest('.gallery');
    return !!g && g.getBoundingClientRect().right <= okno + 1
      && ['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(g).overflowX);
  };
  for (const el of document.querySelectorAll('body *')) {
    const b = el.getBoundingClientRect();
    if (b.right > okno + 1 && !zaKraem && !vLente(el)) zaKraem = el.tagName + ': ' + tekst(el).slice(0, 30);
    const svoyTekst = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!svoyTekst) continue;
    const s = getComputedStyle(el);
    if (parseFloat(s.fontSize) < 16 && !melkiy) melkiy = el.tagName + ' ' + s.fontSize + ': ' + tekst(el).slice(0, 30);
    const pervyy = s.fontFamily.split(',')[0].trim().toLowerCase();
    const plohoy = /serif|cursive|fantasy|script|times|georgia/.test(s.fontFamily.toLowerCase().replace('sans-serif', ''));
    if (plohoy && !shrift) shrift = el.tagName + ': ' + s.fontFamily + ' (' + pervyy + ')';
  }
  const p3 = {
    ['весь текст не мельче 16 px' + (melkiy ? ' (мелко: ' + melkiy + ')' : '')]: !melkiy,
    ['шрифт без засечек и завитков' + (shrift ? ' (' + shrift + ')' : '')]: !shrift,
    ['ничего не вылезает за край' + (zaKraem ? ' (' + zaKraem + ')' : '')]: !zaKraem,
  };

  return { p1, p2, p3 };
});

await browser.close();

let vse = true;
const nazvaniya = { p1: 'Предикат 1, первый экран', p2: 'Предикат 2, блюда и меню', p3: 'Предикат 3, читается на телефоне' };
for (const [k, punkty] of Object.entries(r)) {
  const da = Object.values(punkty).every(Boolean);
  vse = vse && da;
  console.log((da ? 'ДА:  ' : 'НЕТ: ') + nazvaniya[k]);
  for (const [chto, ok] of Object.entries(punkty)) if (!ok) console.log('      не выполнено: ' + chto);
}
process.exit(vse ? 0 : 1);
