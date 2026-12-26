# Ahathyan portfolio

Scroll-driven 3D portfolio in three.js, built with Vite.

## Run it

Needs Node.js 20.19+ or 22.12+.

    npm install
    npm run dev

It opens at http://localhost:5173. Edits reload by themselves.

## Test it with Playwright

    npx playwright install chromium
    npm test

Runs on a desktop and a phone size. Screenshots of every scene go to `screenshots/`.
`npm run test:watch` shows the browser while it tests. `npm run test:report` opens the results.
Tests render 3D in software, so they run slower than the real site and can take several minutes.

## Effects and speed

Motion blur and glow switch off by themselves on slow devices, then the resolution drops. Motion blur also stays off
for visitors who ask for reduced motion. Add `?fx=on` or `?fx=off` to the address to force either while testing.

## Build for hosting

    npm run build

The live site is https://ahathyan.github.io. Every push to `main` builds and publishes it by itself.
To host it elsewhere, upload the `dist` folder to any static host. `npm run preview` tests that build locally.

## Link previews

Before hosting, set `VITE_SITE_URL` in `.env` to the live address, with no slash at the end, for example
`VITE_SITE_URL=https://example.com`. LinkedIn and WhatsApp need it to find the preview image, `public/og.jpg`.

## Where to change things

| What | File |
|---|---|
| Text, links, experience, skills | `index.html` |
| Résumé | Replace `public/Ahathyan-Thiruchelvam-Resume.pdf`, keeping the name |
| Colours, fonts, layout | `src/style.css` (colours are at the top) |
| Career stars | `NODES` in `src/main.js` |
| Camera stops | `stops` in `src/main.js` |
| Objects in the room | `src/main.js`, one comment per object |
| Motion blur, glow, vignette | `src/fx.js` (strengths are at the top) |
| Text that lights up, stacking job cards | `src/story.js` |
| Working system models ("Under load") | Behaviour in `src/systems.js`, notes in `index.html` |
| Chat messages on the laptop and phone | `CH` in `src/main.js` |

three.js is pinned to 0.128.0. Newer versions changed lighting and colour, so upgrading will change the look.
