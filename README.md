# Storybound

A cozy storybook adventure for your to-dos, habits and big goals: a forest camp, a quest board, a potion cabinet, a map of journeys, an evening campfire and guardian spirits that come down from the stars.

## Play it
- Web (installable on PC, Mac, Linux and phones): https://bastion797.github.io/storybound/
- Android: the latest `Storybound.apk` under [Releases](https://github.com/bastion797/storybound/releases), built by `.github/workflows/android.yml`.

## Run it locally
No build step. Serve this folder with any static server and open it:

    python3 -m http.server 8000   # then open http://localhost:8000

Opening `index.html` straight from disk mostly works, but offline mode and installing need a server (or the hosted copy).

## Files
- `index.html` — page shell and base styles; `css/sticker.css` — the Cartoon Stickers theme and Camp screen styles.
- `js/` — engine (`core.js`, `day.js`), screens (`ui-*.js`; Camp is `ui-camp.js`), avatar, debug panel (tap the version label 5 times).
- `js/backup.js` — backup file, restore, and optional encrypted sync between devices (a private GitHub repo the player owns). `js/remind.js` — morning and evening reminders (Android notifications, web notifications, calendar file).
- `content.json`, `messages.json`, `quiz.json`, `research.json` — all numbers, names and lines, editable without code.
- `art/` — images. Any file listed in `js/art.js` replaces its placeholder automatically.
- `sw.js` — offline cache, generated. After changing files run `python3 tools/build-sw.py`.
- `native/` — the Android shell (Capacitor); see `native/README.md`.
