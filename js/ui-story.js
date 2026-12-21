"use strict";
/* =================== Storybook: the books the Heart reads to you ===================
   Every page lives in story.json and unlocks from something already done in real life
   (camp growth, nests, guardians, ranks, bosses). No page asks for extra play. */
let STORY = { books: [] };
const ST = () => (S.story = S.story || { unlocked: {}, seen: {}, sky: "" });
const storyBooks = () => STORY.books || [];
const storyPages = () => storyBooks().flatMap((b) => b.pages.map((p) => ({ ...p, book: b.id })));
const storyPage = (id) => storyPages().find((p) => p.id === id);
const creatureRealm = (c) => REALM_IDS().find((r) => R(r).creature === c);
const legendaryRealm = () => Object.keys(S.guardians).find((r) => guardianStage(r).n >= 5 || (S.guardians[r].prestige || 0) > 0);
const transcendedRealm = () => Object.keys(S.guardians).find((r) => (S.guardians[r].prestige || 0) > 0);

function storyMet(u) {
  if (!u) return false;
  const gs = Object.keys(S.guardians);
  switch (u.type) {
    case "start": return !!S.introDone;
    case "firstAction": return S.log.some((e) => isActivity(e));
    case "nests": return Object.keys(S.nests).length >= (u.n || 1);
    case "guardians": return gs.length >= (u.n || 1);
    case "camp": { const c = campStage(); return c.stages.findIndex((s) => s.id === u.id) <= c.i && c.stages.some((s) => s.id === u.id); }
    case "bossWon": return Object.values(S.weekly || {}).some((w) => w.result === "won");
    case "grown": return gs.filter((r) => guardianStage(r).n >= 4).length >= (u.n || 1);
    case "rank": return (S.profile.rank || 0) >= u.n;
    case "legendary": return !!legendaryRealm();
    case "transcended": return !!transcendedRealm();
    case "guardianStage": { const r = creatureRealm(u.creature); return !!(r && S.guardians[r] && guardianStage(r).n >= (u.n || 4)); }
    case "page": return !!ST().unlocked[u.id];
    case "all": return (u.of || []).every(storyMet);
    default: return false;
  }
}

/* checks run wherever feats are checked (after every logged action, nest, breakthrough, boss) */
function storyCheck(quiet = false) {
  if (!S || !S.introDone || !storyBooks().length) return;
  const st = ST(); let fresh = [];
  // pages can depend on earlier pages, so loop until nothing new opens
  for (let pass = 0; pass < 30; pass++) {
    const now = storyPages().filter((p) => !st.unlocked[p.id] && storyMet(p.unlock));
    if (!now.length) break;
    for (const p of now) st.unlocked[p.id] = clock.today();
    fresh = fresh.concat(now);
  }
  if (!fresh.length) return;
  persist();
  if (quiet) return;
  const first = fresh[0], more = fresh.length - 1;
  UI_QUEUE.push({ type: "toast", text: `A new page in your storybook: "${first.title}"${more ? ` and ${more} more` : ""}. Find it under You.`, ms: 5500 });
}
const _checkFeatsBeforeStory = checkFeats;
checkFeats = function () { _checkFeatsBeforeStory(); storyCheck(); };

function storyVars(p) {
  const nestR = Object.keys(S.nests).sort((a, b) => S.nests[a] - S.nests[b])[0];
  const won = Object.keys(S.weekly || {}).sort().find((k) => S.weekly[k].result === "won");
  let spiritR = null;
  if (p.unlock && p.unlock.type === "guardianStage") spiritR = creatureRealm(p.unlock.creature);
  else if (p.id === "star-7") spiritR = transcendedRealm();
  else spiritR = legendaryRealm() || Object.keys(S.guardians)[0];
  return { name: S.name || "friend", building: nestR ? buildingName(nestR) : "first nest", boss: won ? S.weekly[won].boss : "the weekly boss", spirit: spiritR && S.guardians[spiritR] ? S.guardians[spiritR].name : "your guardian" };
}
const storyArt = (names) => (names || []).find((n) => hasArt(n)) || null;
const storyText = (p) => md(fill(p.text, storyVars(p)));

function renderStory(sub) {
  if (sub.id) return renderStoryPage(storyPage(sub.id));
  if (sub.book) return renderStoryBook(storyBooks().find((b) => b.id === sub.book));
  const st = ST();
  return `${head2("Storybook", "pages you've earned")}<p class="small muted">Every page opens from something you did in real life. Nothing here asks for extra play.</p>
    ${storyBooks().map((b) => { const open = b.pages.filter((p) => st.unlocked[p.id]).length, unseen = b.pages.filter((p) => st.unlocked[p.id] && !st.seen[p.id]).length, cov = storyArt(b.cover);
      return `<div class="card row story-book" data-act="storyGo" data-arg="book|${b.id}" style="cursor:pointer">${cov ? `<img class="art" src="art/${cov}.webp" alt="" style="width:64px;height:64px;object-fit:contain">` : ""}<div class="grow"><b>${esc(b.title)}</b> <span class="small muted">${esc(b.subtitle || "")}</span>${bar((open / b.pages.length) * 100)}<div class="small muted">${open} of ${b.pages.length} pages${unseen ? ` · ${chip(unseen + " new", "hot")}` : ""}</div></div></div>`; }).join("")}
    ${st.sky ? `<div class="card small">Your constellation in the Upper Grove: <b>${esc(st.sky)}</b></div>` : ""}${ver()}`;
}
function renderStoryBook(b) {
  if (!b) return `${back()}<p>Book not found.</p>`;
  const st = ST();
  return `${back("Storybook")}<h2>${esc(b.title)} <span class="small muted">${esc(b.subtitle || "")}</span></h2>
    <div class="card list">${b.pages.map((p, i) => st.unlocked[p.id]
      ? `<div class="li row" data-act="storyGo" data-arg="page|${p.id}" style="cursor:pointer"><span>${st.seen[p.id] ? "✓" : "✦"}</span><div class="grow">${i + 1}. ${esc(p.title)}</div>${st.seen[p.id] ? "" : chip("new", "hot")}</div>`
      : `<div class="li row muted"><span>○</span><div class="grow">${i + 1}. <i>Not yet written</i><div class="small">${esc(p.hint || "")}</div></div></div>`).join("")}</div>${ver()}`;
}
function renderStoryPage(p) {
  if (!p || !ST().unlocked[p.id]) return `${back()}<p>This page isn't open yet.</p>`;
  const st = ST(); if (!st.seen[p.id]) { st.seen[p.id] = clock.today(); persist(); }
  const b = storyBooks().find((x) => x.id === p.book), open = b.pages.filter((x) => st.unlocked[x.id]), i = open.findIndex((x) => x.id === p.id);
  const art = storyArt(p.art), prev = open[i - 1], next = open[i + 1];
  return `${back(b.title)}<div class="small muted">${esc(b.title)} · page ${b.pages.findIndex((x) => x.id === p.id) + 1} of ${b.pages.length}</div><h2 style="margin-top:2px">${esc(p.title)}</h2>
    ${art ? `<img class="art story-art" src="art/${art}.webp" alt="" style="width:100%;max-height:260px;object-fit:contain">` : ""}
    <div class="card lesson story-text">${storyText(p)}</div>
    ${p.id === "star-6" ? `<form class="card" data-sub="storySky"><label class="small muted">Name your constellation</label><div class="row"><input type="text" name="sky" maxlength="40" value="${esc(st.sky || "")}" placeholder="The Kept Lantern" required><button class="btn sm">Hang it</button></div></form>` : ""}
    <div class="row wrap">${CAP.tts ? `<button class="btn ghost sm" data-act="storyRead" data-arg="${p.id}">🔊 Read aloud</button>` : ""}${prev ? `<button class="btn ghost sm" data-act="storyGo" data-arg="page|${prev.id}">← Prev</button>` : ""}${next ? `<button class="btn ghost sm" data-act="storyGo" data-arg="page|${next.id}">Next →</button>` : ""}</div>${ver()}`;
}
ACT.storyGo = (a) => {
  const [kind, id] = a.split("|");
  if (kind === "book") S.sub = { tool: "story", book: id, parent: { tool: "story" } };
  else { const p = storyPage(id); S.sub = { tool: "story", id, parent: { tool: "story", book: p ? p.book : null, parent: { tool: "story" } } }; }
  persist(); render(); window.scrollTo(0, 0);
};
ACT.storyRead = (id) => { const p = storyPage(id); if (p) speak(fill(p.text, storyVars(p))); };
SUB.storySky = (d) => { const n = String(d.sky || "").trim().slice(0, 40); if (!n) return; ST().sky = n; persist(); render(); toast(`"${n}" now hangs in the Upper Grove.`); };

/* a small entry on the You page */
function storyCardHtml() {
  if (!storyBooks().length) return "";
  const st = ST(), all = storyPages(), open = all.filter((p) => st.unlocked[p.id]).length, unseen = all.filter((p) => st.unlocked[p.id] && !st.seen[p.id]).length;
  return `<h2>Storybook</h2><div class="card row" data-act="open" data-arg="story" style="cursor:pointer"><div class="grow"><b>${open} of ${all.length} pages</b>${unseen ? ` ${chip(unseen + " new", "hot")}` : ""}<div class="small muted">The Ember, the Star Tales and the Star Road. Pages open as your life grows.</div></div><span>→</span></div>`;
}

loadJSON("story.json", { books: [] }).then((d) => { STORY = d && d.books ? d : { books: [] }; if (typeof S !== "undefined" && S) { storyCheck(true); if (S.sub && S.sub.tool === "story" || S.tab === "you") render(); } });
