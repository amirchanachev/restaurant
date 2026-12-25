# Thursday — a cafe website

A one-page website for Thursday, a neighbourhood cafe in Portland, built as a portfolio project.

**Live site:** https://amirchanachev.github.io/thursdaycafe/

> **Thursday is a fictional cafe.** The address, phone number, email, menu and prices are made up. The site says so at the top and bottom of every page.

| Phone | Desktop |
| :---: | :---: |
| <img src="docs/phone.jpg" alt="The site on a phone: food photo, the name Thursday, address, hours, Menu and Call buttons" width="260"> | <img src="docs/desktop.jpg" alt="The site on a desktop screen: full-width food photo with the name Thursday and a language switcher" width="520"> |

## What the site does

- **Four languages.** English, Russian, French and Spanish, switched with a frosted-glass switcher in the top right corner. Every page, including Privacy & Terms, exists in all four.
- **Day and night.** If the phone or computer is set to dark mode, every page switches to a dark theme on its own, with the same contrast and focus rings.
- **A photo gallery.** Six photos of a day at the cafe: a strip you swipe sideways on a phone, a single row on a computer.
- **Made for phones first.** Large readable text (16 px and up), buttons at least 44 px tall, nothing scrolls sideways, and the full menu is a quick list with section shortcuts that stay on screen.
- **Secure by default.** A Content-Security-Policy forbids any script and anything loaded from other websites. No forms, no cookies, no analytics, no keys in the repository.
- **Accessible.** Every image has a description, text contrast is at least 4.5 : 1, and every link shows a clear focus ring when you move with the Tab key.
- **Fast.** Every photo is also saved as WebP, which is less than half the size of the JPG; old browsers still get the JPG. Lighthouse 12.8, mobile (simulated slow 4G): Performance 97 (median of three runs), Accessibility 100, Best Practices 100, SEO 100. Measured on a local copy of the site in December 2026.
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
| [`webp.mjs`](webp.mjs) | Makes a WebP copy of every photo |
| [`ssylki.mjs`](ssylki.mjs) | Checks that no link or image on any page leads nowhere |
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

## How it was made

The site was built by an architect and an AI assistant working in turns. The architect decided what to build and accepted or rejected the result; the AI wrote the code. Every change went through the same five steps:

1. **A goal.** The architect described the feature in one sentence, starting with "I want…". Vague wishes like "make it nice" were turned into two concrete options to choose from.
2. **Three predicates.** Before any code, the goal got exactly three conditions, each answered only with yes or no by looking at the site. They were written down in `zadanie-N.md` (*zadanie* is Russian for "task"), and code was written only after the architect said "go".
3. **A check for every predicate.** Each task got its own script, `zadanie-N.mjs`, that opens the pages in a real browser at phone size and prints YES or NO for each predicate. Each check was tested by breaking the page on purpose and making sure it turned red.
4. **All checks, every time.** [`check.sh`](check.sh) runs the checks of every task so far, so a new feature cannot quietly break an old one. Old checks are never weakened or deleted without the architect's decision.
5. **Release only when green.** [`deploy.sh`](deploy.sh) publishes the site only if `check.sh` ends with ЗЕЛЁНОЕ (green). After each task the result was written down in `zapis-N.md`, where the architect marked it accepted or sent it back.

Ideas that came up along the way but did not fit the current task went to [`potom.md`](potom.md) (*potom* means "later").

### Example: task 6, the language switcher

The architect sent a picture of a row of language buttons and asked for a see-through one in the top right corner. The written task ([`zadanie-6.md`](zadanie-6.md), in Russian) said:

> **I want:** a frosted-glass switcher EN · RU · FR · ES in the top right corner, and pressing a button opens the whole main page in that language.
>
> 1. All four versions of the main page have the switcher with four buttons in the top right corner; the current language is dark; it stays in place while scrolling and does not cover the first screen on a 390 px phone.
> 2. The switcher has no solid background: it is at least 40 % transparent and blurs what is under it by at least 8 px.
> 3. The Russian, French and Spanish pages are translated completely, with the same dishes and prices, and nothing sticks out on a phone.

[`zadanie-6.mjs`](zadanie-6.mjs) checks all three on every language, and the result is recorded in [`zapis-6.md`](zapis-6.md).

## Credits

Photos from [Unsplash](https://unsplash.com/), used under the [Unsplash License](https://unsplash.com/license): Stefan Vladimirov, Amin Zabardast, Cala, Eaters Collective, Mila, Dmitrii Filatov, Phước Sang, Nathan Dumlao, Kavita Joshi Rai, Devin Avery, Calum Lewis, Clifford, Stephanie McCabe.

The page design takes its approach from [District Café](https://districtcafe.ca/): a full-screen food photo, a large name and no more than two buttons. No photos, text or code were copied from it.
