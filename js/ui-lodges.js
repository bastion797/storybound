"use strict";
/* =================== Lodges: the camp's smaller tools, each a little game of its own ===================
   Speaking tower (Language), Stables (Outings), Shrine garden (Practices), Hearth hall (People), Bestiary.
   Nothing is pre-filled: each lodge starts empty and offers suggestion cards (content.json "ideas"). */

// a lodge's papercraft header: its own art when it exists, else a paper badge; a rank with a bar to the next one
function lodgeHead(tool, title, where, rank, statsHtml = "") {
  const art = hasArt("lodge-" + tool) ? `<img class="art lodge-art" src="art/lodge-${tool}.webp" alt="">` : `<div class="lodge-badge" aria-hidden="true">${rank.icon || "✦"}</div>`;
  return `${back()}<div class="card lodge-head">${art}<div class="grow"><div class="lodge-where">${esc(where)}</div><h2>${esc(title)}</h2>
    <div class="lodge-rank"><b>${esc(rank.name)}</b>${rank.next ? ` <span class="small muted">· ${esc(rank.next)}</span>` : ""}</div>${rank.pct != null ? bar(rank.pct) : ""}${statsHtml}</div></div>`;
}
// steps through a ladder of [threshold, name] pairs: where you are, and how far to the next rung
function ladder(n, rungs, unit) {
  let i = 0; while (i + 1 < rungs.length && n >= rungs[i + 1][0]) i++;
  const nx = rungs[i + 1], cur = rungs[i];
  return { i, name: cur[1], pct: nx ? ((n - cur[0]) / (nx[0] - cur[0])) * 100 : 100, next: nx ? `${nx[0] - n} ${unit} to ${nx[1]}` : "highest rank" };
}
const realmOr = (r) => (S.realms[r] ? r : null);
const seasonOf = (day = clock.today()) => { const m = Number(day.slice(5, 7)), y = Number(day.slice(0, 4)); const s = m === 12 || m <= 2 ? "Winter" : m <= 5 ? "Spring" : m <= 8 ? "Summer" : "Autumn"; return { name: s, key: (m === 12 ? y + 1 : y) + s }; };
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/* =================== Speaking tower (Language) ===================
   Each language you learn raises its own tower: practice minutes light floor after floor.
   Phrases go into a phrasebook you review like flashcards (a five-box Leitner system). */
const TOWER = [[0, "Doorstep"], [60, "First stair"], [180, "Echo hall"], [360, "Word loft"], [600, "Story room"], [900, "Song gallery"], [1500, "Debate deck"], [2400, "Poet's perch"], [3600, "Bell chamber"], [6000, "Spire"]];
const LANG_KIND = { lesson: ["📘", "Lesson"], talk: ["🗣", "Conversation"], read: ["📖", "Reading"], listen: ["🎧", "Listening"], write: ["✍", "Writing"] };
const PHRASE_DAYS = [0, 1, 2, 4, 9, 21]; // days until a phrase in box n comes back
const langMin = (id, since = "") => sum(S.langLog.filter((l) => (!id || l.lang === id) && l.day >= since), (l) => l.min);
function langStreak() {
  const days = new Set(S.langLog.map((l) => l.day)); let d = clock.today(), n = 0;
  if (!days.has(d)) d = addDays(d, -1);
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}
const phraseDue = (p) => (p.due || "") <= clock.today();
function towerHtml(min) {
  const t = ladder(min, TOWER, "min");
  return `<div class="tower" aria-label="Floor ${t.i + 1} of ${TOWER.length}">${TOWER.map((f, i) => `<i class="${i < t.i ? "lit" : i === t.i ? "lit cur" : ""}" style="--w:${100 - i * 6}%" title="${esc(f[1])}"></i>`).reverse().join("")}</div>`;
}
function renderVoices(sub) {
  S.phrases.forEach((p) => { if (!p.id) { p.id = uid(); p.box = p.box || 1; p.due = p.due || clock.today(); } }); // phrases from older saves
  const v = sub.view || "tower", wk = weekKey(), langs = S.langs;
  const sel = langs.find((l) => l.id === S.langSel) || langs[0];
  const total = langMin(null), st = langStreak(), due = S.phrases.filter(phraseDue).length;
  const top = langs.length ? Math.max(...langs.map((l) => langMin(l.id))) : 0;
  const rank = { ...ladder(top, TOWER, "min"), icon: "🗼" };
  let h = lodgeHead("voices", "Speaking tower", "Language practice", rank,
    `<div class="lodge-stats">${chip(`🔥 ${plural(st, "day")} in a row`, st >= 3 ? "hot" : "")}${chip(`${Math.round(total / 60 * 10) / 10} h practiced`)}${chip(`${S.phrases.filter((p) => (p.box || 1) >= 5).length} phrases mastered`)}</div>`)
    + tabsRow([["tower", "Tower"], ["phrases", `Phrasebook${due ? ` · ${due} due` : ""}`]], v);
  if (v === "tower") {
    if (!langs.length) h += `<div class="card"><b>Which language are you learning?</b><p class="small muted">Each one raises its own tower. Every minute you practice lights it floor by floor, from the Doorstep to the Spire.</p></div>`;
    else {
      const m = langMin(sel.id), wm = langMin(sel.id, wk), t = ladder(m, TOWER, "min");
      h += `${langs.length > 1 ? `<div class="seg">${langs.map((l) => `<button class="${l.id === sel.id ? "on" : ""}" data-act="langSel" data-arg="${l.id}">${esc(l.name)}</button>`).join("")}</div>` : ""}
        <div class="card row tower-card">${towerHtml(m)}<div class="grow"><div class="small muted">${esc(sel.name)} · floor ${t.i + 1} of ${TOWER.length}</div><b class="px" style="font-size:18px">${esc(t.name)}</b><div class="small muted">${t.next}</div>
          <div style="margin-top:10px"><b>This week: ${wm} / ${sel.goal} min</b>${bar((wm / sel.goal) * 100, wm >= sel.goal ? "done" : "")}</div>
          <label class="small muted">Weekly goal <select data-chg="langGoal">${[30, 60, 90, 120, 180, 300].map((g) => `<option value="${g}" ${g === sel.goal ? "selected" : ""}>${g} min</option>`).join("")}</select></label>
          <button class="btn ghost sm" data-act="langDel" data-arg="${sel.id}">Remove</button></div></div>
        <form class="card" data-sub="langLog"><b>Log practice</b><input type="hidden" name="lang" value="${sel.id}">
          <div class="pick-row">${Object.entries(LANG_KIND).map(([k, [ic, l]], i) => `<label class="pick"><input type="radio" name="kind" value="${k}" ${i === 0 ? "checked" : ""}><span>${ic} ${esc(l)}</span></label>`).join("")}</div>
          <div class="pick-row">${[5, 10, 15, 30, 45, 60].map((m2) => `<label class="pick"><input type="radio" name="min" value="${m2}" ${m2 === 15 ? "checked" : ""}><span>${m2} min</span></label>`).join("")}</div>
          <button class="btn" style="margin-top:6px">Light the tower</button><div class="small muted">A first real conversation earns the Polyglot's Step feat.</div></form>
        <div class="card list">${S.langLog.filter((l) => l.lang === sel.id).slice(0, 8).map((l) => `<div class="li small row"><span class="grow">${esc(fmtDay(l.day))}</span><span>${(LANG_KIND[l.kind] || ["•", l.kind])[0]} ${esc((LANG_KIND[l.kind] || ["", l.kind])[1])} · ${l.min} min</span></div>`).join("") || `<div class="li small muted">No practice logged yet. Every minute counts.</div>`}</div>`;
    }
    h += `<form class="card row" data-sub="langAdd"><input type="text" name="name" placeholder="Add a language" required><button class="btn sm">Add</button></form>
      ${ideasCard("languages", "Languages", (x) => langs.some((l) => l.name.toLowerCase() === x.toLowerCase()), (x) => x, 8)}
      ${langs.length ? ideasCard("voicesQuests", "Tower challenges for your quest board", (x) => S.quests.some((q) => !q.entry && q.label === x), (x) => x, 4) : ""}`;
  } else {
    const shown = sel ? S.phrases.filter((p) => !p.lang || p.lang === sel.id) : S.phrases;
    h += `${langs.length > 1 ? `<div class="seg">${langs.map((l) => `<button class="${sel && l.id === sel.id ? "on" : ""}" data-act="langSel" data-arg="${l.id}">${esc(l.name)}</button>`).join("")}</div>` : ""}
      <div class="card row"><div class="grow"><b>${shown.filter(phraseDue).length} to review</b><div class="small muted">Got it moves a card to a later box; Again sends it back to box 1. Five boxes and it's mastered.</div></div><button class="btn" data-act="langReview" ${shown.some(phraseDue) ? "" : "disabled"}>Review</button></div>
      <form class="card" data-sub="addPhrase"><input type="hidden" name="lang" value="${sel ? sel.id : ""}"><div class="row wrap"><input type="text" name="a" placeholder="Phrase${sel ? " in " + esc(sel.name) : ""}" required><input type="text" name="b" placeholder="Meaning" required><button class="btn sm">Add</button></div></form>
      <div class="card list">${shown.map((p) => `<div class="li row"><span class="boxes" title="Box ${p.box || 1} of 5">${[1, 2, 3, 4, 5].map((b) => `<i class="${b <= (p.box || 1) ? "on" : ""}"></i>`).join("")}</span><b class="grow">${esc(p.a)}</b><span class="small">${esc(p.b)}</span>${CAP.tts ? `<button class="btn ghost sm" data-act="speak" data-arg="${encodeURIComponent(p.a)}">🔊</button>` : ""}<button class="btn ghost sm" data-act="delPhrase" data-arg="${p.id}">×</button></div>`).join("") || `<div class="li small muted">Your phrasebook is empty. Add words and phrases you want to keep.</div>`}</div>`;
  }
  return h + ver();
}
ACT.langSel = (id) => { S.langSel = id; persist(); render(); };
CHG.langGoal = (v) => { const l = S.langs.find((x) => x.id === S.langSel) || S.langs[0]; if (l) { l.goal = Number(v) || 60; persist(); render(); } };
function addLang(name) { name = String(name || "").trim(); if (!name || S.langs.some((l) => l.name.toLowerCase() === name.toLowerCase())) return; const l = { id: uid(), name, goal: 60, created: clock.today() }; S.langs.push(l); S.langSel = l.id; toast(`A new tower rises: ${name}.`); }
SUB.langAdd = (d) => { addLang(d.name); persist(); render(); };
IDEA_USE.languages = (x) => addLang(x);
IDEA_USE.voicesQuests = (x) => addQuest(x, "small", realmOr("voices"));
ACT.langDel = async (id) => {
  const l = S.langs.find((x) => x.id === id); if (!l) return;
  if (!(await confirmBox(`Remove ${l.name}? Its tower and phrases go too (your XP stays).`, "Remove", "Keep"))) return;
  S.langs = S.langs.filter((x) => x.id !== id); S.langLog = S.langLog.filter((x) => x.lang !== id); S.phrases = S.phrases.filter((p) => p.lang !== id); persist(); render();
};
SUB.langLog = (d) => {
  const l = S.langs.find((x) => x.id === d.lang); if (!l) return;
  const min = Number(d.min) || 15, kind = LANG_KIND[d.kind] ? d.kind : "lesson", before = ladder(langMin(l.id), TOWER, "min").i;
  S.langLog.unshift({ id: uid(), day: clock.today(), lang: l.id, kind, min });
  logAction({ kind: "voices", realm: realmOr("voices"), base: Math.max(5, min) + (kind === "talk" ? 10 : 0), label: `${l.name}: ${LANG_KIND[kind][1].toLowerCase()} ${min} min` });
  const after = ladder(langMin(l.id), TOWER, "min");
  if (after.i > before) UI_QUEUE.push({ type: "toast", text: `🗼 A new floor lights up in your ${l.name} tower: ${after.name}!`, ms: 5000 });
  if (kind === "talk" && !S.feats.polyglotsStep) awardFeat("polyglotsStep");
  persist(); render();
};
SUB.addPhrase = (d) => { S.phrases.unshift({ id: uid(), a: d.a.trim(), b: d.b.trim(), lang: d.lang || "", box: 1, due: clock.today() }); persist(); render(); };
ACT.delPhrase = (id) => { S.phrases = S.phrases.filter((p) => p.id !== id); persist(); render(); };
let REV = null;
ACT.langReview = () => {
  const sel = S.langs.find((l) => l.id === S.langSel) || S.langs[0];
  const q = S.phrases.filter((p) => phraseDue(p) && (!sel || !p.lang || p.lang === sel.id)).map((p) => p.id);
  if (!q.length) return; REV = { q: q.slice(0, 20), i: 0, got: 0, show: false }; revDraw();
};
function revDraw() {
  const p = S.phrases.find((x) => x.id === REV.q[REV.i]);
  if (!p) return revEnd();
  overlay(`<div class="small muted">Card ${REV.i + 1} of ${REV.q.length} · box ${p.box || 1}</div><div class="flash ${REV.show ? "flip" : ""}"><div class="px" style="font-size:22px">${esc(p.a)}</div>${REV.show ? `<div class="flash-b">${esc(p.b)}</div>` : ""}</div>
    ${CAP.tts ? `<button class="btn ghost sm" data-act="speak" data-arg="${encodeURIComponent(p.a)}">🔊 Hear it</button>` : ""}
    <div class="row" style="justify-content:center;margin-top:10px">${REV.show ? `<button class="btn ghost" data-act="revAns" data-arg="0">Again</button><button class="btn" data-act="revAns" data-arg="1">Got it</button>` : `<button class="btn" data-act="revShow">Show meaning</button>`}</div>
    <div style="text-align:center;margin-top:6px"><button class="btn ghost sm" data-act="revStop">Stop here</button></div>`);
}
ACT.revShow = () => { REV.show = true; revDraw(); };
ACT.revAns = (ok) => {
  const p = S.phrases.find((x) => x.id === REV.q[REV.i]);
  if (p) { if (ok === "1") { p.box = Math.min(5, (p.box || 1) + 1); REV.got++; if (p.box === 5) toast(`Mastered: ${p.a}`); } else p.box = 1; p.due = addDays(clock.today(), PHRASE_DAYS[p.box]); }
  REV.i++; REV.show = false; persist(); REV.i < REV.q.length ? revDraw() : revEnd();
};
ACT.revStop = () => revEnd();
function revEnd() {
  const n = REV ? REV.i : 0, got = REV ? REV.got : 0; REV = null; ACT.ovClose();
  if (n) logAction({ kind: "voices", realm: realmOr("voices"), base: Math.max(5, n * 2), label: `Phrase review: ${got}/${n}` });
  persist(); render();
}

/* =================== Stables (Outings) ===================
   Every new place you visit stamps your traveler's passport. A someday list keeps places you want to go. */
const OUT_T = { nature: ["🌲", "Nature", "#3f9a5a"], museum: ["🏛", "Museum", "#7b6bd6"], concert: ["🎭", "Show", "#d9584d"], food: ["🍜", "Food spot", "#d8773a"], explore: ["🏘", "New neighborhood", "#3a8fd8"], event: ["🎪", "Event", "#c94f9a"], trip: ["🧭", "Trip", "#e0a43a"] };
const STABLE = [[0, "Homebody"], [3, "Stroller"], [8, "Rambler"], [15, "Pathfinder"], [25, "Wayfarer"], [40, "Trailblazer"], [60, "Cartographer"]];
const placeKey = (s) => String(s || "").trim().toLowerCase();
function stamps() {
  const m = new Map();
  for (const o of [...S.outings].reverse()) { const k = placeKey(o.place); if (!k) continue; const s = m.get(k) || { place: o.place, type: o.type, first: o.day, n: 0 }; s.n++; m.set(k, s); }
  return [...m.values()].reverse();
}
function renderOutings(sub) {
  const v = sub.view || "passport", wk = weekKey(), all = stamps(), season = seasonOf();
  const nat = sum(S.outings.filter((o) => o.day >= wk && o.type === "nature"), (o) => o.minutes);
  const seasonKinds = new Set(S.outings.filter((o) => seasonOf(o.day).key === season.key).map((o) => o.type));
  let h = lodgeHead("outings", "Stables", "Outings", { ...ladder(all.length, STABLE, "new places"), icon: "🧭" },
    `<div class="lodge-stats">${chip(`🗺 ${plural(all.length, "stamp")}`)}${chip(`${S.outings.length} outings`)}</div>`)
    + tabsRow([["passport", "Passport"], ["someday", `Someday list${S.wishlist.length ? " · " + S.wishlist.length : ""}`], ["log", "Log"]], v);
  if (v === "passport") {
    h += `<div class="card"><b>Nature this week: ${nat} / 120 min</b>${bar((nat / 120) * 100, nat >= 120 ? "done" : "")}<div class="small muted">About two hours a week in nature is linked to better well-being (an association, not proof). <a href="#" data-act="research" data-arg="white2019">Source</a></div></div>
      <div class="card"><b>${season.name} wander: ${Math.min(4, seasonKinds.size)} / 4 kinds</b><div class="small muted">Try four different kinds of outing this season.</div><div class="kinds">${Object.entries(OUT_T).map(([k, [ic, l]]) => `<span class="kind ${seasonKinds.has(k) ? "on" : ""}" title="${esc(l)}">${ic}</span>`).join("")}</div></div>
      <div class="passport">${all.map((s, i) => { const t = OUT_T[s.type] || ["📍", s.type, "#888"]; return `<div class="stamp" style="--c:${t[2]};--r:${((hashStr(s.place) % 15) - 7)}deg"><div class="stamp-ic">${t[0]}</div><div class="stamp-name">${esc(s.place)}</div><div class="stamp-day">${esc(fmtDay(s.first))}${s.n > 1 ? ` · ×${s.n}` : ""}</div></div>`; }).join("") || `<div class="card small muted">Your passport is empty. Every new place you visit adds a stamp.</div>`}</div>`;
  } else if (v === "someday") {
    h += `<form class="card" data-sub="wishAdd"><b>Somewhere you want to go</b><input type="text" name="text" placeholder="A place or an outing" required><div class="row wrap">${outTypeSelect("nature")}<button class="btn sm">Add</button></div></form>
      <div class="card list">${S.wishlist.map((w) => `<div class="li row"><span>${(OUT_T[w.type] || ["📍"])[0]}</span><b class="grow">${esc(w.text)}</b><button class="btn sm" data-act="wishGo" data-arg="${w.id}">Went!</button><button class="btn ghost sm" data-act="wishDel" data-arg="${w.id}">×</button></div>`).join("") || `<div class="li small muted">Nothing on your someday list yet.</div>`}</div>
      ${ideasCard("outings", "Outing ideas", (x) => S.wishlist.some((w) => w.text.toLowerCase() === x.text.toLowerCase()), (x) => `${(OUT_T[x.type] || ["📍"])[0]} ${x.text}`)}
      <p class="small muted">Going somewhere on your someday list earns extra XP.</p>`;
  } else {
    h += `${outingForm()}<div class="card list">${S.outings.slice(0, 20).map((o) => `<div class="li small row"><span class="grow">${esc(fmtDay(o.day))} · <b>${esc(o.place)}</b></span><span>${(OUT_T[o.type] || ["📍"])[0]} ${o.minutes} min</span></div>`).join("") || `<div class="li small muted">No outings yet.</div>`}</div>`;
  }
  if (v === "passport") h += outingForm();
  return h + ver();
}
const outTypeSelect = (sel) => `<select name="type">${Object.entries(OUT_T).map(([k, [ic, l]]) => `<option value="${k}" ${k === sel ? "selected" : ""}>${ic} ${esc(l)}</option>`).join("")}</select>`;
const outingForm = (place = "", type = "nature", wish = "") => `<form class="card" data-sub="logOuting"><b>Log an outing</b><input type="hidden" name="wish" value="${esc(wish)}"><input type="text" name="place" value="${esc(place)}" placeholder="Where did you go?" list="placeList" required><datalist id="placeList">${stamps().slice(0, 30).map((s) => `<option value="${esc(s.place)}">`).join("")}</datalist><div class="row wrap">${outTypeSelect(type)}<input type="number" name="minutes" value="60" min="5" style="width:80px"> <span class="small">min</span><button class="btn sm">Stamp it</button></div></form>`;
SUB.logOuting = (d) => {
  const place = (d.place || "").trim(); if (!place) return;
  const fresh = !S.outings.some((o) => placeKey(o.place) === placeKey(place)), wish = S.wishlist.find((w) => w.id === d.wish), before = ladder(stamps().length, STABLE, "").i;
  S.outings.unshift({ id: uid(), day: clock.today(), place, type: OUT_T[d.type] ? d.type : "nature", minutes: Number(d.minutes) || 30 });
  if (wish) S.wishlist = S.wishlist.filter((w) => w !== wish);
  logAction({ kind: "outing", realm: realmOr("wander"), base: 30 + (fresh ? 15 : 0) + (wish ? 20 : 0), label: place });
  if (fresh) UI_QUEUE.push({ type: "toast", text: `🗺 New stamp in your passport: ${place}${wish ? " (off your someday list!)" : ""}`, ms: 4500 });
  const r = ladder(stamps().length, STABLE, "");
  if (r.i > before) UI_QUEUE.push({ type: "toast", text: `The stable master calls you ${r.name} now.`, ms: 4500 });
  if ($("#ov")) ACT.ovClose();
  persist(); render();
};
SUB.wishAdd = (d) => { const t = (d.text || "").trim(); if (!t) return; S.wishlist.push({ id: uid(), text: t, type: OUT_T[d.type] ? d.type : "nature" }); persist(); render(); };
IDEA_USE.outings = (x) => S.wishlist.push({ id: uid(), text: x.text, type: x.type });
ACT.wishDel = (id) => { S.wishlist = S.wishlist.filter((w) => w.id !== id); persist(); render(); };
ACT.wishGo = (id) => { const w = S.wishlist.find((x) => x.id === id); if (!w) return; overlay(`<div class="px" style="font-size:18px">You went!</div><p class="small muted">Name the place so it gets its own stamp.</p>${outingForm(w.text, w.type, w.id)}<button class="btn ghost sm" data-act="ovClose">Cancel</button>`); };

/* =================== Shrine garden (Practices) ===================
   Each practice lights a lantern for the day; the garden grows with every one you do; practices you return to bloom petals. */
const GARDEN = [[0, "Bare stones"], [3, "First moss"], [10, "Little bonsai"], [25, "Blossom path"], [50, "Koi pond"], [100, "Moonlit shrine"]];
const GARDEN_IC = ["🪨", "🌱", "🌳", "🌸", "🎏", "⛩"];
const PETALS = [1, 5, 15, 30];
const pracLog = () => S.log.filter((e) => e.kind === "practice" && e.ref);
function renderPractices() {
  const L = pracLog(), n = L.length, g = ladder(n, GARDEN, "practices"), counts = {};
  for (const e of L) counts[e.ref] = (counts[e.ref] || 0) + 1;
  const days = Array.from({ length: 7 }, (_, i) => addDays(clock.today(), i - 6)), litDays = new Set(L.map((e) => e.day));
  const offer = practiceSuggestions(), pins = S.shrinePins;
  const list = [...(C.practices || [])].sort((a, b) => pins.includes(b.id) - pins.includes(a.id) || (counts[b.id] || 0) - (counts[a.id] || 0));
  const gardenArt = hasArt("shrine-garden-" + (g.i + 1)) ? `<img class="art garden-art" src="art/shrine-garden-${g.i + 1}.webp" alt="">` : `<div class="garden-row" aria-hidden="true">${GARDEN_IC.map((ic, i) => `<span class="${i <= g.i ? "on" : ""}">${ic}</span>`).join("")}</div>`;
  return `${lodgeHead("practices", "Shrine garden", "Practices", { ...g, icon: GARDEN_IC[g.i] }, `<div class="lodge-stats">${chip(`🏮 ${plural(n, "practice")}`)}${chip(`${Object.keys(counts).length} / ${(C.practices || []).length} tried`)}</div>`)}
    <div class="card">${gardenArt}<b>Lantern path</b><div class="lanterns">${days.map((d) => `<div class="lantern ${litDays.has(d) ? "lit" : ""}"><span>🏮</span><small>${esc(new Date(d + "T12:00:00").toLocaleDateString(undefined, { weekday: "narrow" }))}</small></div>`).join("")}</div>
      <div class="small muted">${days.filter((d) => litDays.has(d)).length} of the last 7 days lit. Skipping is free; the lanterns just wait.</div></div>
    <div class="card"><b>The spirits suggest today</b>${offer.map((p) => `<div class="li row"><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${p.minutes} min · ${p.spirit === "heart" ? "the Heart" : "the " + esc(p.spirit)}</div></div><button class="btn sm" data-act="doPractice" data-arg="${p.id}">Do it</button><button class="btn ghost sm" data-act="skipPractice" data-arg="${p.id}">Skip</button></div>`).join("") || `<div class="small muted" style="margin-top:4px">Nothing more today. Pick any practice below whenever you like.</div>`}
      <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="doPractice" data-arg="breathing">🌬 Just breathe</button></div></div>
    <div class="card list">${list.map((p) => { const c = counts[p.id] || 0, pet = PETALS.filter((x) => c >= x).length;
      return `<div class="li row"><button class="pin ${pins.includes(p.id) ? "on" : ""}" data-act="pinPractice" data-arg="${p.id}" aria-label="Pin">★</button><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${p.minutes} min · ${esc(p.evidence)}${c ? ` · done ${c}×` : ""}</div></div><span class="petals" title="${pet} of 4 petals">${[0, 1, 2, 3].map((i) => `<i class="${i < pet ? "on" : ""}">✿</i>`).join("")}</span><button class="btn sm" data-act="doPractice" data-arg="${p.id}">Do it</button></div>`; }).join("")}</div>
    <p class="small muted">Petals bloom on a practice at 1, 5, 15 and 30 times. Pin ★ the ones you love.</p>${ver()}`;
}
ACT.pinPractice = (id) => { S.shrinePins = S.shrinePins.includes(id) ? S.shrinePins.filter((x) => x !== id) : [...S.shrinePins, id]; persist(); render(); };

/* =================== Hearth hall (People) ===================
   Everyone you want to stay close to has an ember on the hearth. Reaching out stokes it; it cools slowly as time passes. */
const CIRCLES = { close: ["Closest", 7], family: ["Family", 14], friends: ["Friends", 21], wider: ["Wider circle", 60] };
const CONTACT = { msg: ["💬", "Message", 10], call: ["📞", "Call", 20], meet: ["☕", "Met up", 35], kind: ["🎁", "Kind deed", 25] };
const HALL = [[0, "Cold hall"], [25, "A few embers"], [50, "Warm hall"], [75, "Bright hearth"], [100, "Roaring hearth"]];
function ember(p) {
  if (!p.last) return { k: "unlit", name: "Not lit yet", ic: "🕯" };
  const r = dayDiff(p.last, clock.today()) / (p.cadence || 14);
  return r <= 0.5 ? { k: "blazing", name: "Blazing", ic: "🔥" } : r <= 1 ? { k: "warm", name: "Warm", ic: "🔥" } : r <= 1.5 ? { k: "cool", name: "Cooling", ic: "🔥" } : { k: "ash", name: "Embers", ic: "🔥" };
}
const emberHtml = (p) => { const e = ember(p); return hasArt("ember-" + e.k) ? `<img class="ember-img" src="art/ember-${e.k}.webp" alt="${esc(e.name)}">` : `<span class="ember ${e.k}" title="${esc(e.name)}">${e.ic}</span>`; };
const nextBday = (p) => { if (!p.birthday) return null; const t = clock.today(); let d = t.slice(0, 4) + "-" + p.birthday; if (d < t) d = (Number(t.slice(0, 4)) + 1) + "-" + p.birthday; return dayDiff(t, d); };
function renderPeople(sub) {
  if (sub.id) return renderPerson(sub);
  const t = clock.today(), wk = weekKey(), P = S.people;
  const warm = P.length ? Math.round((P.filter((p) => ["blazing", "warm"].includes(ember(p).k)).length / P.length) * 100) : 0;
  const weekPeople = new Set(actLog().filter((e) => e.kind === "contact" && e.day >= wk).map((e) => e.ref)).size;
  const soon = P.map((p) => ({ p, n: nextBday(p) })).filter((x) => x.n != null && x.n <= 21).sort((a, b) => a.n - b.n);
  const due = (p) => (p.last ? dayDiff(p.last, t) / (p.cadence || 14) : 9);
  const groups = Object.entries(CIRCLES).map(([c, [name]]) => [name, P.filter((p) => (p.circle || "friends") === c).sort((a, b) => due(b) - due(a))]).filter(([, l]) => l.length);
  return `${lodgeHead("people", "Hearth hall", "People", { ...ladder(warm, HALL, "% warm"), icon: "🔥", next: P.length ? `${warm}% of your embers are warm` : "add the people you want to stay close to" })}
    ${soon.length ? `<div class="banner">🎂 ${soon.map((x) => `${esc(x.p.name)} ${x.n === 0 ? "<b>today!</b>" : `in ${plural(x.n, "day")}`}`).join(" · ")}</div>` : ""}
    <div class="card"><b>Bridges this week: ${Math.min(5, weekPeople)} / 5 people</b>${bar((weekPeople / 5) * 100, weekPeople >= 5 ? "done" : "")}<div class="small muted">Reach 5 different people in a week for the Bridge Builder feat.</div></div>
    ${groups.map(([name, l]) => `<h3 class="circle-h">${esc(name)}</h3><div class="card list">${l.map((p) => `<div class="li row person" data-act="openPerson" data-arg="${p.id}">${emberHtml(p)}<div class="grow"><b>${esc(p.name)}</b><div class="small muted">${p.last ? `${dayDiff(p.last, t) === 0 ? "Today" : plural(dayDiff(p.last, t), "day") + " ago"}` : "Not yet"} · every ${p.cadence} days${due(p) > 1 ? " · <span style='color:var(--brass)'>reach out</span>" : ""}</div></div>${Object.entries(CONTACT).slice(0, 2).map(([k, [ic, l2]]) => `<button class="btn ghost sm" data-act="contact" data-arg="${p.id}|${k}" title="${esc(l2)}">${ic}</button>`).join("")}</div>`).join("")}</div>`).join("") || `<div class="card small muted">The hearth is quiet. Add the people you want to stay close to, and each gets an ember to keep warm.</div>`}
    <form class="card" data-sub="addPerson" style="margin-top:8px"><b>Add someone</b><input type="text" name="name" placeholder="Name" required>
      <div class="pick-row">${Object.entries(CIRCLES).map(([k, [l, d]], i) => `<label class="pick"><input type="radio" name="circle" value="${k}" ${i === 2 ? "checked" : ""}><span>${esc(l)} · ${d}d</span></label>`).join("")}</div>
      <div class="row wrap"><label class="small">Birthday <input type="text" name="birthday" placeholder="MM-DD" pattern="\\d{2}-\\d{2}" style="width:80px"></label><button class="btn sm">Add</button></div></form>
    ${ideasCard("kinQuests", "Ways to reach out (adds a quest)", (x) => S.quests.some((q) => !q.entry && q.label === x), (x) => x, 4)}
    <p class="small muted">Social connection is one of the strongest predictors of health and well-being. <a href="#" data-act="research" data-arg="holtlunstad2010">Source</a></p>${ver()}`;
}
function renderPerson(sub) {
  const p = S.people.find((x) => x.id === sub.id); if (!p) { S.sub = { tool: "people" }; return renderPeople(S.sub); }
  const e = ember(p), n = nextBday(p), t = clock.today();
  return `${back("Hearth hall")}<div class="card lodge-head">${emberHtml(p)}<div class="grow"><h2>${esc(p.name)}</h2><div class="small muted">${esc(e.name)} · ${esc((CIRCLES[p.circle || "friends"] || ["Friends"])[0])}${n != null ? ` · 🎂 ${n === 0 ? "today!" : "in " + plural(n, "day")}` : ""}</div></div></div>
    <div class="card"><b>Reach out</b><div class="pick-row">${Object.entries(CONTACT).map(([k, [ic, l]]) => `<button class="btn ghost" data-act="contact" data-arg="${p.id}|${k}">${ic} ${esc(l)}</button>`).join("")}</div></div>
    <form class="card" data-sub="savePerson"><input type="hidden" name="id" value="${p.id}">
      <label class="small muted">Ask about next time</label><input type="text" name="ask" value="${esc(p.ask || "")}" placeholder="Their new job, the trip, the dog…">
      <label class="small muted">Notes to remember</label><textarea name="notes" rows="3" placeholder="Kids' names, favorite things, what matters to them">${esc(p.notes || "")}</textarea>
      <div class="row wrap"><label class="small">Circle <select name="circle">${Object.entries(CIRCLES).map(([k, [l]]) => `<option value="${k}" ${k === (p.circle || "friends") ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>
      <label class="small">Every <input type="number" name="cadence" value="${p.cadence}" min="1" max="365" style="width:70px"> days</label>
      <label class="small">Birthday <input type="text" name="birthday" value="${esc(p.birthday || "")}" placeholder="MM-DD" pattern="\\d{2}-\\d{2}" style="width:80px"></label></div>
      <div class="row" style="margin-top:6px"><button class="btn sm">Save</button><span class="grow"></span><button type="button" class="btn ghost sm" data-act="delPerson" data-arg="${p.id}">Remove</button></div></form>
    <div class="card list">${(p.log || []).slice(0, 12).map((l) => `<div class="li small row"><span class="grow">${esc(fmtDay(l.day))}</span><span>${(CONTACT[l.type] || ["•", l.type])[0]} ${esc((CONTACT[l.type] || ["", l.type])[1])}</span></div>`).join("") || `<div class="li small muted">${p.last ? "Last talked " + esc(fmtDay(p.last)) : "No contact logged yet."}</div>`}</div>${ver()}`;
}
ACT.openPerson = (id, el, ev) => { if (ev && ev.target.closest("button")) return; S.sub = { tool: "people", id, parent: { tool: "people" } }; persist(); render(); window.scrollTo(0, 0); };
SUB.addPerson = (d) => { const c = CIRCLES[d.circle] ? d.circle : "friends"; S.people.push({ id: uid(), name: d.name.trim(), birthday: d.birthday || "", circle: c, cadence: CIRCLES[c][1], last: "", log: [], notes: "", ask: "" }); persist(); render(); toast(`${d.name.trim()} has an ember on the hearth.`); };
SUB.savePerson = (d) => { const p = S.people.find((x) => x.id === d.id); if (!p) return; Object.assign(p, { ask: d.ask, notes: d.notes, circle: CIRCLES[d.circle] ? d.circle : p.circle, cadence: clamp(Number(d.cadence) || p.cadence, 1, 365), birthday: d.birthday || "" }); persist(); render(); toast("Saved."); };
ACT.delPerson = async (id) => { if (!(await confirmBox("Remove this person from the hearth?", "Remove", "Keep"))) return; S.people = S.people.filter((p) => p.id !== id); S.sub = { tool: "people" }; persist(); render(); };
ACT.contact = (a) => {
  const [id, k] = a.split("|"), p = S.people.find((x) => x.id === id), c = CONTACT[k]; if (!p || !c) return;
  p.log = p.log || [];
  if (p.log.some((l) => l.day === clock.today() && l.type === k)) return toast("Already logged today.");
  const was = ember(p).k; p.last = clock.today(); p.log.unshift({ day: p.last, type: k }); p.log = p.log.slice(0, 40);
  logAction({ kind: "contact", realm: realmOr("kin"), base: c[2], ref: id, label: `${c[1]}: ${p.name}` });
  if (["cool", "ash"].includes(was)) UI_QUEUE.push({ type: "toast", text: `${p.name}'s ember flares back to life.` });
  if (p.ask) UI_QUEUE.push({ type: "toast", text: `Did you ask about: ${p.ask}?`, ms: 4500 });
  persist(); render();
};
ACT.talked = (id) => ACT.contact(id + "|meet"); // older saves and links
IDEA_USE.kinQuests = (x) => addQuest(x, "small", realmOr("kin"));

/* =================== Bestiary =================== */
const SPIRIT_HINT = { dawn: "Sings for people already up before seven.", moonward: "Follows whoever puts the lamps out on time.", lesson: "Hides between the pages of course lessons.", focus: "Circles the lamp during focus sessions.", practice: "Rests in the Shrine garden after a practice.", weekend: "Flutters along on weekend outings.", fullmoon: "Seen only under a full moon, after a good rest.", streak7: "Trails anyone who keeps a 7-day streak.", streak30: "Rises from a 30-day streak.", purify: "Left behind when a shadow is tamed." };
const hintFor = (m) => (m.trigger === "realm" ? `Rides along on ${R(m.realm).name} quests you post.` : SPIRIT_HINT[m.trigger] || "Nobody knows yet.");
const RARITY = { common: "#9fb0d8", uncommon: "#5fe0c8", rare: "#ffce51", mythic: "#f08bd6" };
function renderBestiary(sub) {
  const all = C.minorSpirits || [], got = all.filter((m) => S.caught[m.id]).length, v = sub.view || "all";
  const missing = all.filter((m) => !S.caught[m.id] && m.rarity !== "mythic"), rumor = missing.length ? missing[hashStr(clock.today() + "rumor") % missing.length] : null;
  const realms = [...new Set(all.map((m) => m.realm))];
  const card = (m) => { const c = S.caught[m.id], lore = S.inventory.lore.includes(m.id);
    if (!c) return `<div class="card spirit-card" style="--rc:${RARITY[m.rarity] || "#888"}">${ph("minor-" + m.id, 64, 64, 0.8, "filter:brightness(0) opacity(.45)")}<b>${m.rarity === "mythic" && !lore ? "???" : "?? " + esc(R(m.realm).name)}</b><div class="small muted">${esc(m.rarity)}</div><div class="small hint">${m.rarity === "mythic" && !lore ? "A legend. Keep going." : esc(hintFor(m))}</div></div>`;
    return `<div class="card spirit-card got" style="--rc:${RARITY[m.rarity] || "#888"}" data-act="spiritNote" data-arg="${m.id}">${ph("minor-" + m.id, 64, 64, 0.8)}<b>${esc(m.name)}</b><div class="small muted">${esc(m.rarity)} · ×${c.n}</div></div>`; };
  let h = lodgeHead("bestiary", "Bestiary", "Field guide", { name: `${got} of ${all.length} found`, pct: (got / Math.max(1, all.length)) * 100, next: got < 10 ? `${10 - got} more for the Collector feat` : "", icon: "🦋" })
    + (rumor ? `<div class="card rumor"><b>Rumor at the campfire</b><div class="small">Someone spotted ${/^[aeiou]/i.test(rumor.rarity) ? "an" : "a"} ${esc(rumor.rarity)} ${esc(R(rumor.realm).name)} spirit. ${esc(hintFor(rumor))}</div></div>` : "")
    + tabsRow([["all", "All"], ["realms", "Realm sets"]], v);
  if (v === "all") h += `<div class="grid2">${all.map(card).join("")}</div>`;
  else h += realms.map((r) => { const ms = all.filter((m) => m.realm === r), n = ms.filter((m) => S.caught[m.id]).length, done = n === ms.length, claimed = S.bestiarySets[r];
    return `<div class="card set ${done ? "done" : ""}"><div class="row"><b class="grow">${esc(R(r).name)} set</b><span class="small">${n} / ${ms.length}</span>${done && !claimed ? `<button class="btn sm" data-act="claimSet" data-arg="${r}">Claim chest</button>` : claimed ? chip("✓ complete", "hot") : ""}</div>${bar((n / ms.length) * 100)}
      <div class="set-row">${ms.map((m) => `<span title="${esc(S.caught[m.id] ? m.name : "?")}">${ph("minor-" + m.id, 40, 40, 1, S.caught[m.id] ? "" : "filter:brightness(0) opacity(.45)")}</span>`).join("")}</div></div>`; }).join("") + `<p class="small muted">Complete a realm's set for a chest.</p>`;
  return h + ver();
}
ACT.spiritNote = (id) => {
  const m = MINOR(id), c = S.caught[id]; if (!m || !c) return;
  overlay(`${ph("minor-" + m.id, 64, 64, 2.4)}<div class="px" style="font-size:20px;color:var(--brass)">${esc(m.name)}</div><div class="small muted">${esc(m.rarity)} · ${esc(R(m.realm).name)}</div><p>${esc(m.lore)}</p>
    <div class="small">First met ${esc(fmtDay(c.first))} · seen ${plural(c.n, "time")}</div><div class="small muted">Lives in: ${esc(spiritHome(m.id))}</div><div class="small muted">${esc(hintFor(m))}</div><button class="btn" data-act="ovClose" style="margin-top:8px">Close</button>`);
};
ACT.claimSet = (r) => {
  const ms = (C.minorSpirits || []).filter((m) => m.realm === r);
  if (S.bestiarySets[r] || !ms.every((m) => S.caught[m.id])) return;
  S.bestiarySets[r] = clock.today(); S.chests++; persist(); render(); toast(`${R(r).name} set complete. A chest appeared!`, 5000);
};
