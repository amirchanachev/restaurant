# Thursday — a cafe website

A one-page website for Thursday, a neighbourhood cafe in Portland, built as a portfolio project.

**Live site:** https://amirchanachev.github.io/thursdaycafe/

> **Thursday is a fictional cafe.** The address, phone number, email, menu and prices are made up. The site says so at the top and bottom of every page.

| Phone | Desktop |
| :---: | :---: |
| <img src="docs/phone.jpg" alt="The site on a phone: food photo, the name Thursday, address, hours, Menu and Call buttons" width="260"> | <img src="docs/desktop.jpg" alt="The site on a desktop screen: full-width food photo with the name Thursday and a language switcher" width="520"> |

## What the site does

- **Four languages.** English, Russian, French and Spanish, switched with a frosted-glass switcher in the top right corner. Every page, including Privacy & Terms, exists in all four.
- **Made for phones first.** Large readable text (16 px and up), buttons at least 44 px tall, nothing scrolls sideways, and the full menu is a quick list with section shortcuts that stay on screen.
- **Secure by default.** A Content-Security-Policy forbids any script and anything loaded from other websites. No forms, no cookies, no analytics, no keys in the repository.
- **Accessible.** Every image has a description, text contrast is at least 4.5 : 1, and every link shows a clear focus ring when you move with the Tab key.
- **Nice to share.** Messengers and social networks show a preview card with a photo, the name and a "Demo site" label.
- **Honest.** A Privacy & Terms page explains that the site collects no data and sells nothing, plus a friendly 404 page in all four languages.

## How it is built

Plain HTML and CSS, no frameworks and no JavaScript on the pages. The site is hosted on GitHub Pages.

| File | What it is |
| --- | --- |
| [`index.html`](index.html) | The main page in English |
| [`ru/`](ru/), [`fr/`](fr/), [`es/`](es/) | The same pages in Russian, French and Spanish |
| [`legal.html`](legal.html) | Privacy & Terms |
| [`404.html`](404.html) | The "page not found" page |
| [`perevod.py`](perevod.py) | Builds the translated pages from the English ones |
| [`check.sh`](check.sh) | Runs every check before release |
| [`deploy.sh`](deploy.sh) | Publishes the site, but only if every check passes |

## Checks and release

Every feature was added as a task with exactly three yes/no conditions (`zadanie-N.md`), and every condition has an automatic check (`zadanie-N.mjs`) that opens the page in a real browser at phone size.

```bash
npm install                       # once: installs Playwright, which the checks use
npx playwright install chromium   # once: downloads the browser it drives
./check.sh                        # runs all checks; the last line says ЗЕЛЁНОЕ (green) or КРАСНОЕ (red)
./deploy.sh                       # publishes the dev branch to the live site, only when the checks are green
```

Work happens on the `dev` branch; GitHub Pages serves `main`, and only `deploy.sh` moves `dev` to `main`.

## Credits

Photos from [Unsplash](https://unsplash.com/), used under the [Unsplash License](https://unsplash.com/license): Stefan Vladimirov, Amin Zabardast, Cala, Eaters Collective, Mila, Dmitrii Filatov, Phước Sang.

The page design takes its approach from [District Café](https://districtcafe.ca/): a full-screen food photo, a large name and no more than two buttons. No photos, text or code were copied from it.
