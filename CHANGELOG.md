# Storybound — changelog

## 2.0 preview 6.3 — Spirits walk around the village (Dec 21, 2026)
- **The village is alive.** Each building has its own spirits that stroll nearby at an easy pace, stop to rest and now and then visit another neighborhood. They are flat paper characters: they bob as they walk, and flip over like a sheet of paper when they turn. Hares hop, moths and birds fly, the gear snail takes its time.
- **It fills up as you build.** A building's tier is how many spirits live there, from 1 when it's new to 5 when it's Legendary. The Treasury, Speaking tower and Studio stop at 3 for now, because they have only one common kind of spirit. Spirits you have befriended come first, and rare and mythic ones only show up once you have befriended them.
- Guardians walk around too, instead of standing beside their building. Tap one to open its building.
- **The tree grows with you.** The village starts with a sprout, then a sapling, a young tree, the Hearth-Tree and finally the great Hearth-Tree. It also gets a little bigger between stages. Tap it to see what's next. The stages are in content.json under campfire.tree.
- **Plots open as the tree grows.** You start with only the plots of your focus realms (up to 3). Each growth makes room for 2 more (5, 7, 9, then all 11), and you choose which to open and when. Nests you have already built always stay.
- A new plot offers one small way to start: two easy quests and a potion, added only if you tap them. For two weeks its realm also comes first in the daily suggestions.
- They stop to talk: one walks up to another, they face each other and take turns with tiny speech bubbles. The little conversations are in messages.json under "village.chats", some for everyone and some for each building.
- Building names stay hidden until you need them. On PC they show on mouse-over, and a click opens the building. On a phone the first tap shows the name and a second tap opens it.
- Tap a spirit and it hops and says something. Its lines are in messages.json under "village".
- The village's bottom bar is shorter, so the road stays in view. The village opens on a building you have built, and keeps its place when you close a sheet.
- With camp motion off (or reduced motion on the device) the spirits stand still.
- Debug has "Village preview" buttons (one for each size of the tree) that show a busier village without changing your save.
- Ready for optional extra villagers: art/villager-<realm>-1 and -2, facing right.

## 2.0 preview 6.0 — One storybook for every tab (Dec 21, 2026)
- **The tabs share one pop-up book.** Switching tabs turns its page, just like the opening. The pieces fold flat, the page turns, then the new tab's pieces stand up and the menus below change.
- **It turns like a real book.** Going forward (to the right in the tab bar, or deeper into a tool), the page turns from right to left. Going back, it turns from left to right. The tab order is Camp, Potions, Board, Map, Campfire, then Tools and You.
- The whole screen no longer turns over when you switch tabs; the book above the menus does instead. Going to and from the camp still turns the full page.

## 2.0 preview 5.5 — Every tab is a pop-up book (Dec 21, 2026)
- Each tab now opens with its own small pop-up book, like the opening. When the page turns, the pieces lie flat on the pages, then stand up back row first:
  - **Board:** a sunny clearing, a notice banner, the Sprint hare and path stones.
  - **Potions:** the tree house, a shelf of glowing jars, incense and a sprout.
  - **Map:** pines, hills, path stones, a flag and your traveler.
  - **Campfire:** the dusk sky, Owl and Tortoise by the fire.
  - **Tools:** the night camp, an easel, the library owl and a lantern.
  - **You:** the hearth tree, dawn and moon banners, and you in your outfit.
  - **Shop:** the star tent, a vase, a golden statue and an open chest.
- Each tab's backdrop now shows as the room behind the book.
- Built from art already in the app; no new images needed.

## 2.0 preview 5.4 — Littlespring link (Dec 21, 2026)
- **Optional link with Littlespring.** Turn it on in Settings › Littlespring link (it's off unless you turn it on, and Storybound works fully without it).
- Pick "Ticks itself from Littlespring" on any potion (Workout, Sleep or Cooking), or tap 🔗 on a quest. When you finish a workout, log sleep or cook a recipe in Littlespring, those potions and quests tick themselves that day. Undo a tick and it stays undone.
- What Littlespring logs also fills Storybound's Training yard, Sleep log and Kitchen, so you get the XP without typing it twice.
- In Littlespring, turn on Me › Your data › Share with Storybound too. Littlespring shares only workout names and minutes, sleep times and the names of recipes you cooked.
- Web and PC: works when both apps are open in, or installed from, the same browser. Android: needs the new Storybound and Littlespring APKs (one install each).
- Debug has buttons to fake a Littlespring workout, sleep or cooked meal.

## 2.0 preview 5.3 — Phone tilt on Android (Dec 21, 2026)
- Fixed phone tilt not working on Android. The app waited for a permission step that only iPhones need, so Android never started reading the sensor. It now starts right away. If a phone only reports motion, the tilt is worked out from gravity.
- The angle you hold the phone at now settles to "level" over about five seconds instead of under two, and a smaller tip has more effect.
- Debug shows what the tilt sensor is reporting.

## 2.0 preview 5.2 — Tilt the pop-ups (Dec 21, 2026)
- **Tip your phone** and the paper layers shift with it: the camp's layers (sky, mountains, forest, camp, framing trees) slide at their own depths, and the opening pop-up book leans a little. The angle you usually hold the phone at counts as level.
- **Hold and drag** works the same way. The camp now follows your finger up and down as well as sideways, and you can drag the opening book to lean it. Let go and it settles back.
- Turned off when the device asks for reduced motion, and in the camp when Camp motion is off in Settings.

## 2.0 preview 5.1 — Opening fix (Dec 21, 2026)
- Fixed the first pop-up page on Android, where the row of paper pines didn't load. It showed a broken image box with dark blocks beside it. The pop-up images now always load fresh with each new version, and a piece that can't load hides itself instead of showing a broken box.
- Removed the old stand-in hedge behind the scenes. Your papercraft backdrops have their own trees.

## 2.0 preview 5.0 — The papercraft book (Dec 21, 2026)
- **All 44 Round 3 papercraft images are in.**
- **Opening:** new book cover, star sky, endpapers and page paper, the Heart's talking face, and every pop-up piece in the four scenes (camp, eggs in the grove, dusk with the moon and Moth, the Iron Bear by the fire).
- **Camp:** now a layered paper diorama. The sky with the Iron Bear constellation, the mountains, the forest, the ground with the clearing and the framing trees each drift at their own depth when you drag. The camp's growth shows as its own paper piece: a sapling, then the hearth tree, then a row of village houses behind the forest.
- **Every tab is a page of the book:**
  - Each tab has its own papercraft backdrop folded up at the top of the page (potion shelf, notice board, map table, dusk sky, workshop, tent, market stall).
  - Pages are night-blue paper, and the tab bar uses bookmark ribbons. The ribbon for the page you're on sticks up.
  - A turning page shows a curling corner. On PC, page stacks line both sides of the book.
  - Camp sheets have a torn paper top.
- **Map:** paper hills and pine pop-ups stand beside each road, and a flag marks the destination.

## 2.0 preview 4.9 — First papercraft pieces (Dec 21, 2026)
- Sebastian's first papercraft intro pieces are in: the two rows of guardian eggs, the moon with the sleepy Moth, and the Iron Bear by the fire. They replace the stand-ins on the question pages.
- On phones, the book sits higher and the Heart's question card stops at about half the screen (it scrolls when longer), so each pop-up scene stays visible above it.

## 2.0 preview 4.8 — Every page is a pop-up page (Dec 21, 2026)
- **Each setup question is its own pop-up page.** When you answer, the scene folds flat, the page turns, and the next scene stands up: the camp, guardian eggs in the grove, dusk with the moon and a sleepy moth, then the Iron Bear by the fire. Back turns the page the other way. Stand-in art until the papercraft pieces arrive (names in the Round 3 brief).
- **Tabs turn like pages.** The old screen stays on top and really turns over to show the new one. The new tab's main art (the cabinet, the board, the map) folds up off the paper and its cards follow. The camp's tent, fire, egg and bear stand up one after another.

## 2.0 preview 4.7 — No more clipping in the pop-up (Dec 21, 2026)
- The pieces no longer cut through the turning page or through each other. The page lands first, and then the folded pieces stand up from both pages together, so they stay parallel and never cross.
- Paper grass is back, now inside the pages: a dark hedge behind the scene and a strip of green grass at the front. Both fold out with the rest.

## 2.0 preview 4.6 — The camp unfolds out of the pages (Dec 21, 2026)
- The pop-up now works like a real one. After the cover turns, a "Chapter one: The Camp" page turns over. The camp was folded flat between that page and the one under it, and it unfolds with the turning page. Each piece is cut at the spine, so half rides up with the turning page and half rises from the page below.
- Everything stays inside the pages: each piece is short enough to fold flat within the page. The background hedge was removed.

## 2.0 preview 4.5 — The book opens like a pop-up book (Dec 21, 2026)
- Reworked the opening to match Sebastian's reference: the closed book drifts toward you and settles flat. Its cover turns over around the spine, and the camp unfolds off the pages as it turns. Then the camera moves in until the camp fills the view and the night sky comes up behind it. The Heart appears over the fire and asks the first question.
- A dark paper hedge stands behind the book like the cut-out bushes on a pop-up stage.

## 2.0 preview 4.4 — Pop-up storybook (Dec 21, 2026)
- **New intro:** a storybook drifts in through the night sky, its cover swings open, the camp folds up off the page in layers, and the Heart floats above the fire and asks the setup questions in a speech bubble. Tap anywhere or **Skip** to jump ahead. It plays once; later steps keep the open book.
- **Page turns:** switching screens now turns the page (forward or back), and each screen's cards fold up off the page one after another.
- Papercraft art from the Round 3 brief drops in by file name and replaces the stand-ins as it arrives.
- Turned off automatically when the device asks for reduced motion.

## 2.0 preview 4.3 — Start over button (Dec 21, 2026)
- **Settings → Your data → Start over** erases this device's save and takes you back to the intro, so you can see the fresh, empty start. It asks first, and you can export a copy before.
- Fixed: Settings opened a "locked" screen instead of the settings page.

## 2.0 preview 4.2 — Ideas in every area (Dec 21, 2026)
- Everything starts empty, but each area now has a suggestions card you can tap to add from. It covers potion ideas (your focus realms first), budget categories, savings goals, treats for the reward shop, campaigns with ready-made milestones, and grocery staples. Tap **More ideas** to see others. The quest board's suggestions and the map's suggested roads were already there.

## 2.0 preview 4.1 — Empty start, Android updates itself (Dec 21, 2026)
- **New players start with an empty camp.** No sample potions, quests, budget categories or treasury rewards. You add your own. Built-in actions such as "I cooked tonight" in the kitchen still work.
- **The Android app now loads its code from the website,** so every update arrives the next time you open it, with no APK to install. It keeps an offline copy after the first launch. If it has never connected, it shows a "Try again" page. An "Update" bar appears only if the Android shell itself ever needs replacing.
- Fixed: the old update check on Android could never see a new version, because the app answered its own request instead of asking the website.

## 2.0 preview 4 — Round 2 art: the camp grows (Dec 20, 2026)
- **The camp grows.** The clearing behind the fire changes as your lifetime essence grows: a glowing sapling, then the Hearth-Tree, then Thornwick village on the hills.
- **New village view.** Tap **Village** at the camp to walk across a wide valley with a plot for every realm. Built nests stand on their plots, showing Rebuilt, Grand or Legendary art as you upgrade. Hatched guardians live beside their nest, and up to 8 placed decor pieces line the path. Tap any plot to build, upgrade or open its tool.
- All 11 guardians now have art at every stage. The six new ones are Koi, Wolves, Kitsune, Parrot, Stag and Heron.
- **Guardian forms:** the form you pick shows from Grown on, and the form picker previews each one.
- New art for: arrival scenes for all 11 guardians, the other 14 minor spirits, 6 new nests with upgrade looks for all 11, 18 decor pieces, weekly and campaign bosses, the four shadows (three sizes plus tamed), the challenge beast, 22 feat badges, chests, incense, the quiet-mode moon, the night screen and 20 locked-tool pictures.
- **Your traveler** is now a sticker character. It wears the outfit set you choose (Scholar, Alchemist, Lore Knight or Bone Mage), with your rank's aura behind it. Silver hair dye no longer shows on the sticker art.

## 2.0 preview 3.2 — Updates arrive on their own (Dec 20, 2026)
- **Website and installed PC/Mac/Linux app:** code is now fetched fresh whenever you're online, with the saved copy kept only for offline use. A new version shows the next time you open the app, or reloads itself straight away if it arrives while the app is open. Before this, an update only appeared on the second launch.
- **Android:** each time the app opens, it checks for a newer build and shows an "Update" bar that downloads it. Android requires you to confirm the install unless the app comes from the Play Store. The Android app also no longer keeps an offline web cache, since its files are inside the APK. That old cache is what kept showing the previous version after an update.

## 2.0 preview 3.1 — Steady intro (Dec 20, 2026)
- Tapping an option in the intro now only updates that card in place. The card no longer redraws, fades or slides in again; it only animates when you move to the next step.

## 2.0 preview 3 — Sebastian's sticker art (Dec 20, 2026)
- **Living camp:** the camp is now built from Sebastian's separate layers. The bear breathes, tilts its head and blinks, the fire flickers, the star-egg rocks with a pulsing glow, and the tent sways a little. All of it stops when motion is off or the device asks for reduced motion.
- **All five guardians in all five stages** (star-egg, hatchling, young, grown, legendary) in the new sticker style, replacing the felt stand-ins.
- New art for the minor spirits (10 so far), the five nests (shown in Spirits and nests), the Heart ember, the quest board header, the potion cabinet, potion bottles (filled with each realm's colour), the map parchment and the evening campfire.
- New app icon from Sebastian's art.
- The intro no longer slides in again on every tap; it only animates when you move to the next step, and keeps your place.
- Still stand-ins: the "a guardian comes down" scenes, the other 14 minor spirits, and nests for the other 6 realms.

## 2.0 preview 2 — No AI, smoother intro (Dec 20, 2026)
- **No AI anywhere.** The AI tutor, course writer, "ask the tutor", AI journey routes, AI quest breakdowns and AI challenge beasts are gone. The Library now has a **Course shelf** of pre-written courses from `content.json` ("courses"), each with its own lessons, trial questions and flashcards, added only after review. Quest breakdown and challenges use their built-in templates.
- **New intro:** four quick taps over the camp scene instead of the long quiz. Your name, up to three things to grow, rough wake and sleep times (skippable), and today's energy, then straight to camp. The 20-statement traits quiz is now optional, under You.
- Your name is asked for instead of being preset.

## 2.0 preview — Cartoon Stickers and a real app (Dec 20, 2026)
- New art direction: **Cartoon Stickers**. Bold dark contours, warm ivory sticker rims, saturated blue paper night, gold candy buttons. The whole app is restyled to match: cards, buttons, bottom bar, toasts and dialogs.
- **Camp home** rebuilt from Sebastian's mockup: full-screen scene from `Camp.png` and `Valley.png`, with drag-to-explore parallax (valley 3 px, pine ridge 7, campsite and firelight 14, framing branches 34), flickering glow and sparks. The HUD and buttons stay still.
  - HUD shows your real level, title, XP, gold, star shards, streak and today's energy (tap to check in).
  - "Plan today's quests" opens a sheet with your real board notices and journey steps; the plan is saved with the same day plan the quest board uses, so it survives closing the app.
  - Tap the bear to talk to your guardian, the egg for spirits and nests, "Look up" for the constellation and camp growth, and the sliders button for the motion switch and links to Tools, You, Bestiary, Market and Settings.
  - Reduced motion turns parallax and firelight off by default. Phones fill the screen; wide screens get a centered stage.
- Quest board, potion cabinet, map and campfire are redrawn in CSS/SVG in the new style (wooden board with ivory notices, sticker bottles on cabinet shelves, ivory map, camp scene banner at the campfire).
- Works as a real app: installable (web manifest, new bear icon), works offline (service worker caches every file; `tools/build-sw.py` regenerates it), and saves flush when the app is closed or hidden. No external fonts, so nothing needs the internet.
- The felt guardian art is kept as a stand-in until the sticker versions are drawn. Art for minor spirits, nests and the Heart shows as labeled placeholders for now.
- Saved progress from 1.x carries over.

## 1.5 — The full art set (Nov 21, 2026)
- All 79 generated assets are in (`art/`, WebP, about 6 MB), plus a cropped board top, cork tile and board legs, and app icons.
- Camp: night sky, paper-star constellations, far hills, fog, treeline and clearing; the hearth-tree seed, sapling, Hearth-Tree and village cottages; real nests for Body, Rest, Nourish, Mind and Order with guardians standing on them.
- Guardians show their real art at every stage: star-egg, hatchling, young, grown, legendary. The guardian-comes-down scene uses each guardian's descent art. Minor spirits, the Heart and the messenger owl use their art too.
- Potion cabinet: bottles stand on the cabinet's real shelves, tinted to each realm's color; a Labels list underneath holds Drink, Edit and the 7-day dots.
- Quest board: the lantern-lit board with notices on parchment cards with pins. Map: journeys drawn on the real parchment map with peak landmarks.
- App icon set as the page icon. Star-egg arrival lines updated.
- Not used yet (no screen for them): adventure-log-page, storybook-cover, bookshelf, the full board-cork image, the constellations layer, the foreground layer and the young back views (they're used in the parallax test).

## 1.4 — First real art (Nov 21, 2026)
- Sebastian's hero art set is in: treeline, clearing, tent, campfire, the Heart, the young Iron Bear and young Moon-Moth, and the evening campfire scene. Files live in `art/` as WebP, named by asset id.
- Placeholders swap to real art automatically when a file is listed in `ART` (ui-base.js). Guardians at Young stage and above use their Young art until later stages are drawn.
- Camp: nests now sit around the fire instead of on top of it.

## 1.3 — Placeholder name: Storybound (Nov 21, 2026)
- The app is called **Storybound** for now (title, loading screen, version label, import message). Saved progress carries over.

## 1.2 — The potion cabinet (Nov 20, 2026)
- Potions (daily habits) have their own tab: a wooden cabinet with a bottle per potion. Tap a bottle to set it out for today, **Drink** when it's done, **Edit** to relabel or pour it out. Dots show the last 7 days.
- The quest board is now only quests and journey steps; it shows how many potions are set out, with a link to the cabinet.
- Trail and campfire list potions and quests separately; the campfire also lists potions you didn't set out, in case you took one anyway.
- Bottom bar: Camp · Potions · + · Board · Map · Campfire.

## 1.1 — The adventure day (Nov 20, 2026)
- New daily loop. Morning: pick today's quests on the **quest board** and choose how far you'll travel (Short trek / Day's journey / Great expedition; this also sets your energy). Day: you're **out on the trail**; ticking is optional. Evening: at the **campfire**, tick what you did, write the **adventure log**, then **gather** the day's rewards.
- Rewards: ticking something gives a small spark (10% of the XP) right away; the full XP, gold, essence and incense wait at the campfire. Skipped campfire? They stay banked until you gather.
- Spirits arrive when you gather: minor spirits at the edge of the firelight, and guardians **come down from their constellations** (replaces "an egg arrived").
- Habits are **potions**, tasks are **quests**, projects are **journeys** on a parchment **map**, with waypoints. 8 suggested roads (Learn Spanish, first 5K, six books, Library skill, emergency fund, ten dishes, clear the home, creative piece). AI can chart a route.
- Unfinished quests and journey steps carry to tomorrow's board with no penalty.
- **Quiet mode** (opt-in, off by default): long stretches away from the app add up to +25% essence. Opening the app never costs anything.
- Home starts as a **campfire and tent**, then grows into a sapling, the Hearth-Tree, and a village once 3 guardians live there. Guardians' constellations fill the sky above the camp.
- Prestige is now **Transcend**. Egg stage is now **Star-egg**.
- New tabs: Camp · Board · Map · Campfire (Tools and You are buttons on Camp). New look: MedievalSharp + Alegreya, wood, parchment and lantern amber.
- Debug: Gather now, Pretend 6 h away, Reset today's board, Quiet mode, camp stages.
- Fixed: a `.wrap` style clash added 96px of empty space under some rows.

## 1.0 · 2026-11-20 · first full draft
Everything in the design doc, at first-draft depth, in one app. Placeholder art throughout (labeled boxes with asset names and sizes); your pixel avatar from avatar-engine.js is real.

**Structure**
- Files: `index.html`, `js/` (core engine, UI, tools, library, debug, avatar engine) and four content files you can edit without code: `content.json` (realms, tools, windows, powers, feats, spirits, practices, shop, origins, balance numbers), `messages.json` (every spoken line), `quiz.json`, `research.json`.
- Navigation: Sanctuary · Today · Tools · You, plus a ＋ Capture button everywhere. Today shows up to 5 pinned tools.
- Fresh saved data (new storage key). Export, import and download are in Settings.

**Home and loop**
- **Sanctuary scene:**
  - 11 plots around the Heart: ruins, nests, tiers 1–5 and scenery for realms you turned off.
  - Sky follows the time of day, with clear skies when every ritual is done, fog after a quiet week, shadow darkness, vines on neglected buildings, visitors, monuments and placed decor.
  - Tap a plot to build, upgrade (essence threshold plus gold), rename or rebirth its spirit, or turn it into scenery.
- **Rewards:**
  - Routine windows (1.5× XP plus a chest chance), a streak bonus capped at +50%, and diminishing returns per realm per day.
  - Fresh-start days (Monday, the 1st, your birthday) pay +25%. The monthly season realm earns double essence.
- **Currencies:** gold (spend in the shop or your real-world reward shop), star shards (1 per level plus feats) and chests (windows, streak milestones, feats, bosses, challenges; never bought).
- **Guardians:** incense attraction and nests, 5 stages, a choice of 3 forms at Young, moods, bonds, marks at Grown, and prestige rebirth at Legendary.
- **Cultivation:** core stats, an aura (plus a ring per rank), body looks (build, eyes, color, a health bar) and breakthrough ranks with a focus-realm trial.
- **Meridians (skill tree):** 33 powers across 3 rings per realm that open with guardian stages, 4 synergies and a weekly re-align. All 33 power effects work.
- **Feats:** 22 (some hidden, rare ones get a full-screen moment) and equippable titles.
- **Minor spirits:** 24 spirits, encounters that ride on quests you chose or suggestions you accepted, moment catches (dawn, Moonward, lessons, focus, practices, weekends, full moon, streaks, purification) and the Bestiary.
- **Weekly boss:** HP from your recent weeks times difficulty. Your damage is multiplied by building tiers and rank. Resolved on Sunday.
- **Shadows (Watchtower):** 4 templates or custom ones, feeding, levels 0–5, a good day pushes them back, purification after 30 quiet days plus a 7-day trial, tamed companions with allowances, and turning wild again after 3 hard weeks.
- **Heart:** daily energy check-in, gentle mode, 1–3 suggestions from focus realms, up to 2 practice suggestions a day (skipped ones show up less), and read-aloud.
- **Guardrails:** night lock with a 2-minute escape, a 10-minute session nudge, a monthly check-in and a Sunday reflection. Rest and sick days count.
- **Settings:** accountability mode (decision 9) and difficulty (Cozy, Standard, Heroic).

**Tools (gradual unlock; Skip ahead always works)**
- **Capture inbox** with voice dictation and a suggested destination for each item.
- **Rituals:** edit and add your own as "After X, I…" cues, a calendar and 66-day "rooted" progress.
- **Focus room:** Pomodoro timer, live-generated ambient sound (rain, brown noise, fire, forest), calm or black full screen, and spirit company.
- **Codex Library:** AI course writer, streamed lessons, trials, spaced-repetition flashcards, ask the tutor, read-aloud, a reading list, and "make it a skill boss".
- **Research Library:** 41 entries (4 verified), search, a personal shelf, flags and a submission queue.
- **Life tools:** Garden kitchen, Workout log (personal records), People (cadence, birthdays), Treasury (budget, no-spend days, savings, reward shop, golden chest) and Idea boards (images).
- **Campaigns:** project and skill bosses with WOOP plans and monuments.
- **Shrine garden:** 19 practices with guided steps, timers, a breathing circle and "Why this works" cards.
- **Chronicle:** journal, weekly reflection, monthly check-in and your year.
- **Smaller logs:** Sleep log, Language practice (phrasebook, Polyglot's Step) and Outings (nature minutes against 120 a week).
- **Personal challenges:** the Heart turns your words into a beast (AI, or a template without it) that you approve and fight with real actions. Includes a care note and a 988 support message if serious words appear.
- **Shop and wardrobe:** chests, decor (tiered by the Treasury), the 4 hero classes as outfit sets, looks, and placing decor.
- **Origins and chapters:** 5 origins suggested from your traits and chapters, with an origin story that unlocks with progress.
- **Platform page:** what waits for a phone or desktop app.

**Debug** (tap the version label 5 times): clock, night lock, per-realm essence, nest, egg and grow, incense, XP, gold, shards, chests, feats, spirits, shadows, bosses, energy, unlock all, intro skip, presets (day 1, two weeks in, a month in, returning) and reset.

**Known limits in this draft:** messengers are in-app banners, not pop-ups. Screen time is entered by hand. Social features, guilds and raids are not built yet. Balance numbers are first guesses.

## 0.3 · 2026-11-19
The Heart introduces itself, asks about you, and starts adjusting to you.

- **The Heart's introduction** replaces the setup screen. It takes about 3 minutes and walks through: energy, then which realms you want, then how each one is going and whether you want to change it, then a 20-question Big Five, then your natural sleep times on free days, then up to 3 suggested focus realms you can swap.
- **Big Five:** the Mini-IPIP (Donnellan and colleagues, 2006), from the public-domain IPIP. The items are word-for-word and checked against the published list. They live in `quiz.json`; keep their wording as is.
- **Chronotype:** mid-sleep on free days, the standard measure, with our own wording. The early/middle/late cut-offs are approximate.
- **Focus realms (max 3)** get the Heart's suggestions. The cap is based on Dalton and Spiller (2012); the number 3 itself is a design choice. You can edit them under You.
- **Daily energy check-in** on the Heart card, with a "change" link.
  - Low switches on **gentle mode**: gentle Heart lines, 2 tiny steps (+5 XP each, no realm), the incense and nests hidden, and quests folded away under "can wait".
  - Okay or good gives 2–3 suggestions from your focus realms. Add one as a quest, or × to skip it for today.
  - Suggestions stay the same all day. Add or × removes one; nothing replaces it.
- **Traits gently shape the app:**
  - High orderliness: 3 suggestions on good days instead of 2.
  - Lower calm: a tiny step first on okay days.
  - High sociability: Kin suggestions even outside your focus.
- **New "You" tab:**
  - Core stats per realm: the square root of half its lifetime essence, never shrinking. Each realm gets a stat label; Wealth uses PRS (prosperity) for now, because "Gold" is already the currency.
  - An aura glow on the avatar placeholder, from your last 10 days. Both unlock with your first guardian.
  - Focus realms, traits with "backed by research" labels, rhythm, and three just-for-fun chapters.
- **Chapters,** written for Life RPG and stored in `quiz.json`: Your type (16-type style, 12 pairs), Your drive (nine-type style, 2 questions) and Your element (Air, Fire or Earth, 5 questions). Results only set looks and story, later.
- **Message file:** new Heart lines for the intro, energy replies, suggestion pools per realm, and core and aura lines.
- **Debug:** energy now sets today's check-in. Added "Redo Heart intro" and "Skip intro (sample answers)". Presets keep your intro answers.
- **Fresh data:** 0.3 starts with fresh saved data (new storage key).

## 0.2 · 2026-11-19
Spirits are now attracted, not handed out. Plus a calendar, gradual unlocking and the night lock.

- **Setup** asks which realms you want. Unchosen realms never appear. There's no starting spirit.
- **Realm essence:** every action feeds its own realm (gym → Body, cooking → Nourish).
- **Nests:** each realm's building can be built once its essence reaches a total. The first nest needs 30, later ones 150. Essence isn't spent. Building names come from `messages.json` (Bedchamber for Rest, Speaking tower for Voices, as suggested in the design doc's Review first section).
- **Incense:** every action fills one burner. It shows the scent mix of the last 7 days as odds, e.g. "Iron 60%". When it's full, an egg arrives at an open nest with no guardian, picked by those odds. A realm with at least 30% share that misses twice is guaranteed the next time. The first egg needs only 40 incense; later ones need 150.
- **Guardians:** several spirits, each grown by its own realm's essence since its egg arrived, with a 10-essence head start. Only one egg waits at a time. Each guardian has its own mood. There are scenes for a nest built, an egg arriving, hatching and evolving.
- **Calendar tab:** 5 weeks, Monday first, shaded by how much you did. You can filter by ritual. It also shows your streak.
- **Gradual unlocking:** Calendar unlocks after 3 active days, Focus after 6, Library after 9. Locked tabs show "unlocks in N days" and a Skip ahead button. Focus and Library are still empty slots.
- **Night lock:** the app shows a calm sleep screen from 11 PM, or from when you check "Screens off" after 9 PM, until 6 AM. "Log one thing" opens it for 2 minutes.
- **Debug additions:** a night lock switch; per-realm essence, a free nest, spawn egg and grow; fill incense; redo realm setup; unlocks back to automatic.
- **Fresh data:** 0.2 starts with fresh saved data (new storage key). XP now goes 100% to the action's realm essence.

Not yet: minor spirits, the Bestiary, encounters and gold. They come after the Sanctuary.

## 0.1 · 2026-11-19
First playable slice: one Today screen.

- **Today screen:** a line from the Heart, your mantra for the time of day, level, XP bar, title and streak.
- **Rituals:** your six routine targets, one tap each (tap again to undo). Each has a realm and an XP value.
- **Quests:** add a task with a size (small 10, medium 20, big 40 XP) and a realm. Check it off or delete it.
- **One spirit:** you pick its realm at setup (Rest is preselected). Every check-off feeds it essence: 50% of the XP for its own realm, 10% for others. Five stages (hatches at 100 essence) and a mood based on days since you last did something. The hatch and evolve scenes use lines from the message file.
- **Message file:** every Heart and spirit line, the mantras and the titles live in `messages.json`, grouped by speaker and situation, with variables. Missing lines show as `[missing: …]`.
- **Placeholder art:** each image is a labeled box with its asset name and size, e.g. `spirit-moth-stage1 · 128×128`, `heart-ember · 64×64`, `egg-bear · 96×96`.
- **Log-based data:** every action is one log entry (what, when, realm, XP, essence). XP, essence, streak and mood are all computed from the log.
- **Debug panel:** tap "Life RPG 0.1" at the bottom 5 times, or add `#debug` to the link. It has a fake clock (set the time, jump hours or days), XP and essence, level up, grow spirit, a preview of any message, an energy override, unlock switches, presets (day 1, two weeks in, back after 14 quiet days), a full reset and a live log.
- **Unlock slots:** the habit calendar, focus room and library appear as tabs when switched on in debug. They are empty slots for now.

Saved in this browser only. Tuning numbers (XP, essence shares, stage thresholds) are at the top of the script under CONFIG.

### Next
- 0.2: streak calendar and the night lock after Moonward.
- 0.3: the Heart's energy check-in and gentle mode.
- 0.4: focus room.
- 0.5: the Codex moves in as the Library.
