// webp.mjs - делает лёгкую копию WebP для каждого фото сайта.
//
//   node webp.mjs
//
// Берёт каждый images/*.jpg (кроме preview.jpg: его читают мессенджеры,
// им нужен JPG) и рядом кладёт images/*.webp того же размера.
// Отдельной программы для WebP не нужно: картинку перекодирует
// браузер Chromium из Playwright, который уже стоит для проверок.
// Запускай заново, когда добавил или заменил фото.

import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const IMAGES = resolve(dirname(fileURLToPath(import.meta.url)), 'images');
const SKIP = ['preview.jpg'];
const QUALITY = 0.6; // 0..1: меньше - легче файл, но хуже картинка

const { chromium } = await import('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();

let before = 0, after = 0;
for (const name of readdirSync(IMAGES).filter((n) => n.endsWith('.jpg') && !SKIP.includes(n)).sort()) {
  const jpg = resolve(IMAGES, name);
  const data = readFileSync(jpg).toString('base64');
  const webp = await page.evaluate(async ({ data, q }) => {
    const img = new Image();
    img.src = 'data:image/jpeg;base64,' + data;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    const url = c.toDataURL('image/webp', q);
    if (!url.startsWith('data:image/webp')) throw new Error('браузер не умеет WebP');
    return url.split(',')[1];
  }, { data, q: QUALITY });
  const out = jpg.replace(/\.jpg$/, '.webp');
  writeFileSync(out, Buffer.from(webp, 'base64'));
  const a = statSync(jpg).size, b = statSync(out).size;
  before += a; after += b;
  console.log(`${name}: ${Math.round(a / 1024)} КБ -> ${Math.round(b / 1024)} КБ`);
}
await browser.close();
console.log(`всего: ${Math.round(before / 1024)} КБ в JPG -> ${Math.round(after / 1024)} КБ в WebP`);
