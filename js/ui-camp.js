"use strict";
/* =====================================================================
   Camp home screen — Cartoon Stickers style (Sebastian's mockup, Dec 20 2026)
   A fixed 390×844 artboard scaled to cover the screen, with parallax planes:
   valley 3px, pine ridge 7px, campsite + firelight 14px, framing branches 34px.
   HUD and actions are ordinary DOM over the scene and never move.
   ===================================================================== */
const CAMP_W = 390, CAMP_H = 844;
let campSheet = null;          // which sheet is open: "plan" | "tools" | "bear" | "stars" | "energy" | "spirits" | null
let planDraft = null;          // picks being edited in the plan sheet (Set of board keys)
const campMotion = () => S.settings.campMotion ?? !REDUCE; // off by default when the device asks for reduced motion

const CAMP_EDGE = "M0 465L64 630 102 550 120 580 135 504 175 590 155 585 191 636 164 629 194 670 218 592 251 651 239 646 268 695 247 690 292 736 344 672 338 693 379 628 401 665 440 578 470 643 493 614 518 646 577 516 611 589 649 535 671 584 700 536 716 554 729 540 717 500 749 485 770 508 794 485 830 501 809 546 831 573 941 590V1672H0Z";
const PINE = '<g id="pine" stroke="#020f30" stroke-width="4" stroke-linejoin="round"><path fill="#034c74" d="M0 0Q31 83 97 113L63 112 76 136 39 112Q42 161 96 203L63 194 74 211 33 187Q48 238 76 268L38 251 0 273Z"/><path fill="#078a9b" stroke="none" d="M0 8Q30 77 80 105L53 98 60 114 30 94Q33 149 80 192L43 172 30 148 0 189Z"/></g>';
function ridgeTrees() { let s = ""; for (let i = 0; i < 27; i++) s += `<path fill="#06367a" transform="translate(${i * 18} ${(55 + 65 * Math.sin(i / 8) + 17 * Math.sin(i * 5)).toFixed(1)})" d="M0 0L16 35 9 32 23 58 14 55 29 85H-29L-14 55 -23 58 -9 32 -16 35Z"/>`; return s; }
const CAMP_RIDGE = ridgeTrees();
const CLEARING = { campfire: "camp-clearing", sapling: "camp-clearing-sapling", tree: "camp-clearing-tree", village: "camp-clearing-village" };

/* ---------- the village: Sebastian's 3200×1672 panorama with one plot per realm ---------- */
let campVillage = false;
const VILLAGE_W = 3200, VILLAGE_H = 1672;
const PLOTS = {"body": {"x": 168, "y": 1030}, "rest": {"x": 454, "y": 1195}, "nourish": {"x": 740, "y": 1030}, "mind": {"x": 1026, "y": 1195}, "order": {"x": 1312, "y": 1054}, "wealth": {"x": 1598, "y": 1195}, "kin": {"x": 1884, "y": 1054}, "craft": {"x": 2170, "y": 1195}, "voices": {"x": 2456, "y": 1030}, "wander": {"x": 2742, "y": 1195}, "inner": {"x": 3028, "y": 1030}};
const DECOR_SLOTS = [[330, 1360], [610, 1395], [890, 1350], [1180, 1390], [2020, 1390], [2310, 1350], [2600, 1395], [2880, 1360]];
function nestArt(r) { const t = villageTier(r) || 1; return artFor(`building-${r}-tier${t}`); }
function guardianArtAt(r) { const g = S.guardians[r]; if (!g || guardianStage(r).n < 2) return null; return artFor(spiritAsset(r)); }
function villageHtml() {
  const pct = (x, w) => (x / w * 100).toFixed(2) + "%";
  const free = villageFree();
  const plots = REALM_IDS().filter((r) => PLOTS[r]).map((r) => {
    const { x, y } = PLOTS[r], isOpen = villageOpen(r); if (!isOpen && !free) return "";
    const built = !!villageTier(r), off = S.realms[r] === false, art = nestArt(r);
    const label = off ? esc(S.scenery[r] || "Garden") : `${esc(R(r).building)}${built ? "" : " · empty plot"}`;
    if (!isOpen) return `<button class="v-lot" style="left:${pct(x, VILLAGE_W)};top:${pct(y, VILLAGE_H)};z-index:${zAt(plotBase(y))}" data-act="villagePlot" data-arg="${r}" aria-label="Open a plot: ${esc(R(r).building)}"><i>+</i></button><span class="v-name empty${S.selPlot === r ? " on" : ""}" aria-hidden="true" style="left:${pct(x, VILLAGE_W)};top:${pct(y + 66, VILLAGE_H)}">${esc(R(r).name)}: ${esc(R(r).building)}</span>`;
    return `<div class="v-ground" style="left:${pct(x - 145, VILLAGE_W)};top:${pct(y - 112, VILLAGE_H)};width:${pct(290, VILLAGE_W)};height:${pct(1348 - y + 112, VILLAGE_H)};background-size:${(VILLAGE_W / 290 * 100).toFixed(2)}% ${(VILLAGE_H / (1460 - y) * 100).toFixed(2)}%;background-position:${((x - 145) / (VILLAGE_W - 290) * 100).toFixed(3)}% ${((y - 112) / (VILLAGE_H - (1460 - y)) * 100).toFixed(3)}%"></div><button class="v-plot ${built ? "built" : "empty"}" style="left:${pct(x, VILLAGE_W)};top:${pct(y, VILLAGE_H)};z-index:${zAt(plotBase(y))}" data-act="villagePlot" data-arg="${r}" aria-label="${label}">
      ${art ? `<img class="v-nest" src="art/${art}.webp" alt="" draggable="false">` : ""}</button><span class="v-name${built ? "" : " empty"}${S.selPlot === r ? " on" : ""}" aria-hidden="true" style="left:${pct(x, VILLAGE_W)};top:${pct(y + 66, VILLAGE_H)}">${label}</span>`;
  }).join("");
  const decor = S.placed.slice(0, DECOR_SLOTS.length).map((d, i) => artFor("decor-" + d) ? `<img class="v-decor" src="art/decor-${d}.webp" alt="${esc(decorName(d))}" title="${esc(decorName(d))}" style="left:${pct(DECOR_SLOTS[i][0], VILLAGE_W)};top:${pct(DECOR_SLOTS[i][1], VILLAGE_H)};z-index:${zAt(DECOR_SLOTS[i][1])}" draggable="false">` : "").join("");
  return `<div class="village" id="village" role="region" aria-label="Your village"><div class="v-board" style="aspect-ratio:${VILLAGE_W} / ${VILLAGE_H}"><img class="v-bg" src="art/village-bare.webp" alt="" draggable="false">${treeHtml()}${decor}${plots}${folkHtml(villageFolk())}</div></div>`;
}
/* ---------- the tree in the middle, drawn at the size it has grown to ----------
   Art: village-tree-1..5 if it exists (one per stage), else the sapling and the great tree at smaller sizes. */
const TREE_H = [150, 300, 470, 660, 861, 861];
function treeHtml() {
  const t = villageTree(), i = t.i, own = artFor("village-tree-" + t.n), h = TREE_H[i] + (TREE_H[i + 1] - TREE_H[i]) * 0.45 * t.pct;
  const art = own || (i < 2 ? "village-sapling" : "village-tree");
  return `<button class="v-tree" style="left:${(1545 / VILLAGE_W * 100).toFixed(2)}%;top:${(903 / VILLAGE_H * 100).toFixed(2)}%;height:${(h / VILLAGE_H * 100).toFixed(2)}%;z-index:${zAt(903)}" data-act="campSheet" data-arg="tree" aria-label="${esc(t.name)}"><img src="art/${art}.webp" alt="" draggable="false"></button>`;
}
ACT.openPlot = (r) => { if (!openPlot(r)) return; campSheet = "spirits"; S.selPlot = r; render(); toast(msg("village.plot_opened", { building: R(r).building })); };
ACT.village = () => {
  const t = treeStage(), grew = S.treeSeen && t.n > S.treeSeen; if (S.treeSeen !== t.n) { S.treeSeen = t.n; persist(); }
  campVillage = true; campSheet = null; render(); villageLook();
  if (grew) { const v = $("#village"), el = $(".v-tree"); v.scrollLeft = (1545 / VILLAGE_W) * v.scrollWidth - v.clientWidth / 2; if (!REDUCE) el.classList.add("grew"); toast(msg("village.tree_grew", { tree: t.name }), 6000); }
};
// start at the home nearest the middle, so a young village doesn't open on empty plots
function villageLook() {
  const v = $("#village"); if (!v) return;
  const mid = VILLAGE_W / 2, homes = REALM_IDS().filter((r) => PLOTS[r] && villageOpen(r)).map((r) => PLOTS[r].x).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  v.scrollLeft = ((homes.length ? homes[0] : mid) / VILLAGE_W) * v.scrollWidth - v.clientWidth / 2;
}
function villageLine() {
  const n = villageFolk().length, free = villageFree();
  if (free) return msg(free === 1 ? "village.room_one" : "village.room", { count: free });
  return n ? msg(n === 1 ? "village.one" : "village.count", { count: n }) : msg("village.empty");
}
ACT.campBack = () => { campVillage = false; campSheet = null; render(); };
// touch has no mouse-over: the first tap selects a building and shows its name, a second tap opens it
const byTouch = (ev) => (ev && ev.pointerType ? ev.pointerType === "touch" : matchMedia("(hover: none)").matches);
document.addEventListener("click", (ev) => { const p = ev.target.closest(".v-plot, .v-lot"); for (const n of $$(".v-name.on")) if (n !== p?.nextElementSibling) n.classList.remove("on"); });
ACT.villagePlot = (r, el, ev) => {
  const name = el && !el.classList.contains("v-folk") && el.nextElementSibling?.classList.contains("v-name") && ev && ev.detail !== 0 && byTouch(ev) ? el.nextElementSibling : null;
  if (name && !name.classList.contains("on")) { name.classList.add("on"); return; }
  campSheet = "spirits"; S.selPlot = r; render(); };

/* Sebastian's camp layers (941×1672 space, cropped; x y w h). Back to front: tent, flames, logs, egg + glow, bear body, head (blink swaps the whole head). */
const CL = { tent: [412, 483, 529, 614], flames: [364, 787, 254, 356], logs: [287, 1092, 405, 166], egg: [675, 968, 221, 257], glow: [679, 921, 220, 231], body: [8, 889, 366, 323], head: [36, 722, 361, 294] };
const clImg = (file, k, cls = "") => { const [x, y, w, h] = CL[k]; return `<image ${cls ? `class="${cls}" ` : ""}href="art/camp-${file}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`; };
const CAMP_LAYERS = `<g class="cl-tent">${clImg("tent", "tent")}</g><g class="cl-flames">${clImg("flames", "flames")}</g>${clImg("fire-logs", "logs")}
  <g class="cl-egg">${clImg("egg", "egg")}${clImg("egg-glow", "glow", "cl-glow")}</g>
  <g class="cl-bear"><g class="cl-body">${clImg("bear-body", "body")}</g><g class="cl-head">${clImg("bear-head", "head", "cl-open")}${clImg("bear-eyes-closed", "head", "cl-shut")}</g></g>`;

const ICON = {
  gold: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#ffa82c"/><circle cx="10" cy="10" r="6" fill="#ffe867"/></svg>',
  shard: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="#9ff9ff" d="M10 0L19 9 10 20 1 9Z"/><path fill="#6297fb" d="M10 0V20L19 9Z"/></svg>',
  flame: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="#ff7751" d="M9 0Q22 12 16 17C8 25 -1 15 5 7L7 11Q11 7 9 0"/></svg>',
  heart: '<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="#82e3af" d="M10 18L2 10C-3 2 7 0 10 5C15 -1 23 4 18 10Z"/></svg>',
  house: '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10L10 3 18 10V18H12V13H8V18H2Z" fill="#ffce51"/></svg>',
  star: '<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M9 0L11 7 18 9 11 11 9 18 7 11 0 9 7 7Z" fill="#ffda65"/></svg>',
  sliders: '<svg width="23" height="23" stroke="white" stroke-width="2" fill="#162347" aria-hidden="true"><path d="M1 6H22M1 17H22"/><circle cx="7" cy="6" r="3"/><circle cx="16" cy="17" r="3"/></svg>',
};

function greeting() { const p = clock.part(); return p === "morning" ? "Good morning." : p === "day" ? "Good afternoon." : p === "evening" ? "Good evening." : "A quiet night."; }
function boardKeys() {
  const qs = S.quests.filter((q) => !q.entry).map((q) => "q:" + q.id), js = S.journeys.filter((j) => !j.done).map((j) => "j:" + j.id);
  return [...qs, ...js].filter((k) => itemOf(k));
}
const questPicks = () => planFor().picks.filter((k) => !k.startsWith("p:"));
function bearName() { const g = S.guardians.body; return g && guardianStage("body").n >= 2 ? g.name : "the Iron Bear"; }
function campMessage() {
  const pend = pendingCount(), picks = questPicks().map(itemOf).filter(Boolean), open = boardKeys().length;
  if (pend && fireLit()) return { text: `${pend} deed${pend > 1 ? "s" : ""} wait${pend > 1 ? "" : "s"} at the campfire. Come sit and gather the day.`, btn: "Go to the campfire", act: "tab", arg: "log" };
  if (picks.length) {
    const next = picks.find((i) => !i.done), done = picks.filter((i) => i.done).length;
    const text = next ? `${picks.length} quest${picks.length > 1 ? "s" : ""} planned for today${done ? `, ${done} done` : ""}. First up: ${next.label.charAt(0).toLowerCase() + next.label.slice(1)}.` : `All ${picks.length} planned quest${picks.length > 1 ? "s" : ""} done. The fire will be warm tonight.`;
    return { text, btn: "Edit today’s quests", act: "campSheet", arg: "plan" };
  }
  const n = open ? `${open === 1 ? "One notice waits" : `${open} notices wait`} on the board` : "The board is empty this morning";
  return { text: `${n}, and ${bearName()} is waiting by the fire.`, btn: "Plan today’s quests", act: "campSheet", arg: "plan" };
}

function campHud() {
  const xp = totalXP(), L = levelOf(xp), lo = xpForLevel(L), hi = xpForLevel(L + 1), e = energyToday();
  return `<header class="camp-hud"><div class="hud-row"><div class="lv-badge" aria-label="Level ${L}">${L}</div>
      <div class="lv"><small>${xp - lo} / ${hi - lo} XP</small><b>${esc(S.title || titleOf(L))}</b><div class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="${hi - lo}" aria-valuenow="${xp - lo}"><div style="width:${clamp(Math.round(((xp - lo) / (hi - lo)) * 100), 0, 100)}%"></div></div></div>
      <button class="round" data-act="campSheet" data-arg="tools" aria-label="Camp tools">${ICON.sliders}</button></div>
    <div class="hud-stats"><button class="hchip" data-act="open" data-arg="shop" aria-label="${goldNow()} gold, open the market">${ICON.gold}${goldNow()}</button><button class="hchip" data-act="tab" data-arg="you" aria-label="${shardsNow()} star shards">${ICON.shard}${shardsNow()}</button><span class="hchip" aria-label="Streak ${streak()} days">${ICON.flame}${streak()} day${streak() === 1 ? "" : "s"}</span>
      <button class="hchip end" data-act="campSheet" data-arg="energy" aria-label="Energy today: ${e || "not set"}">${ICON.heart}${e ? esc(e.charAt(0).toUpperCase() + e.slice(1)) : "Check in"}</button></div></header>`;
}

function campScene() {
  const sparks = [...Array(9)].map((_, i) => `<i style="left:${173 + i * 6}px;top:${480 + (i % 3) * 12}px;animation-delay:-${(i * 0.72).toFixed(2)}s"></i>`).join("");
  const paper = hasArt("camp-paper-ground");
  const pl = (n, id, d) => `<img id="${id}" class="plane pp" data-depth="${d}" src="art/camp-paper-${n}.webp" alt="" draggable="false">`;
  const st = campStage().id, grow = st === "sapling" ? "sapling" : st === "tree" || st === "village" ? "hearthtree" : null;
  const camp = `<svg class="plane" id="cCamp" data-depth="14" viewBox="0 0 941 1672" aria-hidden="true">${paper ? "" : `<clipPath id="campEdge"><path d="${CAMP_EDGE}"/></clipPath><image href="art/${CLEARING[st] || "camp-clearing"}.webp" width="941" height="1672" clip-path="url(#campEdge)"/>`}${CAMP_LAYERS}</svg>`;
  const back = paper
    /* papercraft diorama (Round 3): sky, mountains, forest, village row, ground with the clearing, growth piece, camp, framing trees */
    ? `${pl("sky", "pSky", 1)}${pl("mountains", "pMount", 3)}${pl("forest", "pForest", 7)}${st === "village" && hasArt("camp-paper-village") ? pl("village", "pVillage", 7) : ""}
    <div class="plane" id="pFill" data-depth="14"></div>${pl("ground", "pGround", 14)}${grow && hasArt("camp-paper-" + grow) ? pl(grow, "pGrow", 14).replace('class="plane pp"', `class="plane pp p-${grow}"`) : ""}${camp}`
    : `<img id="cValley" class="plane" data-depth="3" src="art/scene-valley.webp" alt="" draggable="false">
    <svg class="plane" data-depth="7" width="460" height="250" style="top:260px;left:-35px" viewBox="0 0 460 250" aria-hidden="true"><path fill="#092766" d="M0 16L36 88 48 76 68 110 100 120 127 149 156 137 182 167 231 134 245 141 300 107 329 95 352 111 460 0V250H0Z"/>${CAMP_RIDGE}</svg>
    ${camp}`;
  const near = paper ? pl("frame", "pFrame", 30) : `<svg class="plane" id="cNear" data-depth="34" viewBox="0 0 470 550" aria-hidden="true"><defs>${PINE}</defs><use href="#pine" transform="translate(0 36) scale(.79 .68)"/><use href="#pine" transform="translate(470 -48) scale(-.83 .78)"/></svg>`;
  return `<div class="camp-board${paper ? " paper" : ""}" id="campBoard">
    ${back}
    <div class="plane" id="cGlow" data-depth="14"></div><div class="plane" id="cSparks" data-depth="14">${sparks}</div>
    ${near}
    <button class="hot" id="cStars" data-act="campSheet" data-arg="stars" aria-label="The Iron Bear constellation"></button>
    <button class="hot" id="cBear" data-act="campSheet" data-arg="bear" aria-label="Talk to ${esc(bearName())}"></button>
    <button class="hot" id="cEgg" data-act="campSheet" data-arg="spirits" aria-label="Spirits and nests"></button>
  </div>`;
}

function campSheetHtml(kind) {
  if (kind === "plan") {
    const keys = boardKeys();
    if (!planDraft) planDraft = new Set(questPicks());
    const rows = keys.map((k) => { const it = itemOf(k); return `<label class="pl-row ${it.done ? "is-done" : ""}"><input type="checkbox" data-chg="planPick" value="${k}" ${planDraft.has(k) ? "checked" : ""}><span class="grow">${esc(it.label)}<small>${it.type === "step" ? esc("Journey: " + it.sub) : it.realm ? esc(R(it.realm).name) : "Quest"}${it.done ? " · done" : ""}</small></span></label>`; }).join("");
    return { title: "Quest board", body: `<p>Choose your quests for today.</p>${rows || `<p class="muted">No notices yet. Post your first one below.</p>`}
      <form class="pl-add" data-sub="campPost"><input type="text" name="label" placeholder="Post a new quest…" maxlength="140" autocomplete="off" aria-label="New quest"><button class="btn ghost sm">Post</button></form>
      <button class="gold wide" data-act="campSavePlan">Save plan</button><button class="linkish" data-act="campToBoard">Open the full board</button>` };
  }
  if (kind === "bear") {
    const g = S.guardians.body, st = g ? guardianStage("body") : null;
    const line = g && st.n >= 2 ? spiritMsg("body", "mood." + moodFor("body")) : "Your guardian pats the ground beside the fire. “One small quest first?”";
    return { title: g && st.n >= 2 ? g.name : "Iron Bear", body: `<p>${esc(line)}</p><button class="gold wide" data-act="campSheet" data-arg="plan">See the notices</button>` };
  }
  if (kind === "stars") {
    const cs = campStage();
    return { title: "The Iron Bear", body: `<p>Look just east of the crescent moon. The stars trace a guardian watching over your camp.</p>
      <p class="muted small">Every constellation is a realm’s guardian. Build its nest down here and it starts calling; when the incense is full, it comes down.</p>
      <div class="stages">${cs.stages.map((s, k) => `<div class="stage ${k <= cs.i ? "on" : ""}"><i></i><div>${esc(s.name)}</div></div>`).join("")}</div>
      <p class="muted small">${cs.next ? esc(msg("day.camp_next", { left: Math.max(0, cs.next.at - cs.tot), next: cs.next.name })) + (cs.next.guardians ? ` Needs ${cs.next.guardians} guardians living here (${cs.g} now).` : "") : "Your village is whole. Keep it lit."}</p>
      <button class="gold wide" data-act="campSheet" data-arg="spirits">Spirits and nests</button>` };
  }
  if (kind === "tree") {
    const t = treeStage(), left = t.next ? Math.max(0, t.next.at - t.tot) : 0;
    return { title: t.name, body: `<p>${esc(msg("village.tree_about"))}</p><div class="stages">${t.all.map((s, k) => `<div class="stage ${k <= t.i ? "on" : ""}"><i></i><div>${esc(s.name)}<br><small>${s.plots} plots</small></div></div>`).join("")}</div>
      ${t.next ? `<div style="margin:12px 0 4px">${bar(t.pct * 100)}</div><p class="muted small">${esc(left ? msg("village.tree_next", { left, next: t.next.name, more: t.next.plots - t.plots }) : "")}${t.next.guardians && t.g < t.next.guardians ? ` Needs ${t.next.guardians} guardians living here (${t.g} now).` : ""}</p>` : `<p class="muted small">${esc(msg("village.tree_full"))}</p>`}` };
  }
  if (kind === "spirits") return { title: "Spirits and nests", body: `<div class="sheet-panel">${S.selPlot ? plotPanel(S.selPlot) : heartPanel()}</div>` };
  if (kind === "energy") {
    const e = energyToday();
    return { title: "How’s your energy?", body: `<p>${esc(msg("energy.prompt"))} It sets how gentle today’s suggestions are.</p><div class="seg3">${["low", "okay", "good"].map((x) => `<button class="${e === x ? "on" : ""}" data-act="campEnergy" data-arg="${x}">${x.charAt(0).toUpperCase() + x.slice(1)}</button>`).join("")}</div>` };
  }
  if (kind === "tools") {
    return { title: "Camp tools", body: `<label class="pl-row"><input type="checkbox" data-chg="campMotion" ${campMotion() ? "checked" : ""}><span class="grow">Parallax and firelight<small>Drag the clearing left or right to explore.</small></span></label>
      <div class="tool-grid">${[["tab", "tools", "Tools"], ["tab", "you", "You"], ["campSheet", "spirits", "Spirits"], ["open", "bestiary", "Bestiary"], ["open", "shop", "Market"], ["open", "settings", "Settings"]].map(([a, g, l]) => `<button class="btn ghost" data-act="${a}" data-arg="${g}">${l}</button>`).join("")}</div>` };
  }
  return null;
}

function renderCamp() {
  const m = campMessage(), sheet = campSheet ? campSheetHtml(campSheet) : null;
  const banner = messengerBanner();
  return `<div class="camp ${campMotion() ? "" : "still"} ${campVillage ? "in-village" : ""}" id="camp">
    <div class="camp-world" id="campWorld">${campScene()}</div>
    ${campHud()}
    ${banner ? `<div class="camp-banner">${banner}</div>` : ""}
    <div class="camp-hint" id="campHint" ${campMotion() && !S.seenCampHint ? "" : "hidden"}>Drag to explore Camp</div>
    ${campVillage ? villageHtml() : ""}
    ${campVillage ? `<footer class="camp-foot v-foot"><div class="v-words"><h1>${esc(villageTree().name)}</h1><p>${esc(villageLine())}</p></div><div class="foot-row"><button class="gold" data-act="campBack">Back to the fire</button></div></footer>` : `<footer class="camp-foot"><h1>${esc(greeting())}</h1><p id="campMsg">${esc(m.text)}</p>
      <div class="foot-row"><button class="gold" data-act="${m.act}" data-arg="${m.arg}">${esc(m.btn)}</button><button class="look" data-act="village" aria-label="Walk to the village">${ICON.house}Village${S.treeSeen && treeStage().n > S.treeSeen ? `<i class="grew-dot" title="The tree has grown"></i>` : ""}</button><button class="look" data-act="campSheet" data-arg="stars" aria-label="Look up at the stars">${ICON.star}</button></div></footer>`}
    ${sheet ? `<div class="camp-scrim" data-act="campClose"></div><section class="camp-sheet" role="dialog" aria-modal="true" aria-labelledby="campSheetTitle"><button class="sheet-x" data-act="campClose" aria-label="Close">×</button><h2 id="campSheetTitle">${esc(sheet.title)}</h2><div class="sheet-body">${sheet.body}</div></section>` : ""}
  </div>`;
}

/* ---------- actions ---------- */
ACT.campSheet = (k) => { if (k !== "plan") planDraft = null; if (k === "plan" && campSheet !== "plan") planDraft = null; if (k !== "spirits") S.selPlot = null; campSheet = k; render(); };
ACT.campClose = () => { campSheet = null; planDraft = null; S.selPlot = null; render(); };
CHG.planPick = (v, el) => { if (!planDraft) planDraft = new Set(questPicks()); el.checked ? planDraft.add(v) : planDraft.delete(v); };
ACT.campSavePlan = () => {
  const p = planFor(), draft = planDraft || new Set(questPicks());
  p.picks = [...p.picks.filter((k) => k.startsWith("p:")), ...boardKeys().filter((k) => draft.has(k))];
  persist(); campSheet = null; planDraft = null; render();
  toast(p.picks.some((k) => !k.startsWith("p:")) ? "Plan saved. The board remembers it." : "Plan cleared.");
};
ACT.campToBoard = () => { campSheet = null; planDraft = null; ACT.tab("today"); };
SUB.campPost = (d) => { const l = (d.label || "").trim(); if (!l) return; addQuest(l, "medium", null); const q = S.quests[0]; if (!planDraft) planDraft = new Set(questPicks()); if (q) planDraft.add("q:" + q.id); render(); const i = $(".pl-add input"); if (i) i.focus(); };
ACT.campEnergy = (e) => { S.energyByDay[clock.today()] = e; persist(); campSheet = null; render(); toast(msg("energy.reply." + e)); };
CHG.campMotion = (v, el) => { S.settings.campMotion = el.checked; persist(); render(); };
// opening any other tab closes the camp sheet
const _tab = ACT.tab; ACT.tab = (id) => { campSheet = null; planDraft = null; campVillage = false; _tab(id); };
const _open = ACT.open; ACT.open = (id) => { campSheet = null; planDraft = null; _open(id); };

/* ---------- layout, camera and focus (runs after every render) ---------- */
const cam = { x: 0, y: 0, target: 0, ty: 0, start: null, raf: 0, last: 0 };
function campFit() {
  const root = $("#camp"), board = $("#campBoard"); if (!root || !board) return;
  const r = { width: root.offsetWidth, height: root.offsetHeight }, wide = r.width / r.height > 0.8;
  // phones cover the screen, cropping more sky than ground on short screens; wide screens get a centered stage
  const sw = wide ? Math.min(r.width, r.height * 0.52) : r.width, s = Math.max(sw / CAMP_W, r.height / CAMP_H);
  const cut = Math.max(0, (CAMP_W * s - sw) / 2 / s);
  root.classList.toggle("wide", wide);
  board.style.clipPath = wide ? `inset(0 ${cut.toFixed(1)}px)` : "";
  board.style.transform = `translate(${(r.width - CAMP_W * s) / 2}px, ${(r.height - CAMP_H * s) * (wide ? 0.4 : 0.55)}px) scale(${s})`;
  cam.scale = s;
}
function campApply() { for (const p of $$("#campBoard .plane")) p.style.transform = `translateX(${(cam.x * p.dataset.depth).toFixed(2)}px)` + (cam.y ? ` translateY(${(cam.y * p.dataset.depth * 0.5).toFixed(2)}px)` : ""); }
function campTick(t) {
  const dt = Math.min(0.1, (t - (cam.last || t)) / 1000); cam.last = t;
  const k = 1 - Math.exp(-dt * 6); // frame-rate independent damping
  cam.x += (cam.target - cam.x) * k; cam.y += (cam.ty - cam.y) * k;
  if (Math.abs(cam.target - cam.x) < 0.0015) cam.x = cam.target;
  if (Math.abs(cam.ty - cam.y) < 0.0015) cam.y = cam.ty;
  campApply();
  if (cam.x !== cam.target || cam.y !== cam.ty || cam.start !== null) cam.raf = requestAnimationFrame(campTick); else { cam.raf = 0; cam.last = 0; }
}
const campWake = () => { if (!cam.raf && $("#campBoard")) cam.raf = requestAnimationFrame(campTick); };
const campRest = () => { cam.target = campMotion() ? tilt.x * 0.8 : 0; cam.ty = campMotion() ? tilt.y * 0.7 : 0; };
function campRelease() { cam.start = null; campRest(); campWake(); }
tilt.hooks.push(() => { if (cam.start === null && $("#campBoard") && !campSheet) { campRest(); campWake(); } });
AFTER.push(() => {
  const root = $("#camp");
  document.body.classList.toggle("camp-mode", !!root);
  if (!root) { cam.x = cam.target = cam.y = cam.ty = 0; cam.start = null; return; }
  campFit();
  if (!campMotion()) { cam.x = cam.target = cam.y = cam.ty = 0; } else if (cam.start === null) { campRest(); campWake(); }
  campApply();
  const world = $("#campWorld");
  world.onpointerdown = (e) => { if (!campMotion() || e.button > 0) return; cam.start = e.clientX; cam.sy = e.clientY; cam.w = root.offsetWidth; cam.h = root.offsetHeight; cam.captured = false; campWake(); };
  world.onpointermove = (e) => {
    if (cam.start === null) return;
    // capture only once it's really a drag, so taps on the bear, egg and stars still click
    if (!cam.captured && Math.hypot(e.clientX - cam.start, e.clientY - cam.sy) > 6) { cam.captured = true; try { world.setPointerCapture(e.pointerId); } catch (x) {} }
    cam.target = clamp(((e.clientX - cam.start) * 3) / cam.w, -1, 1); cam.ty = clamp(((e.clientY - cam.sy) * 3) / cam.h, -1, 1); if (!S.seenCampHint) { S.seenCampHint = true; persist(); const h = $("#campHint"); if (h) h.classList.add("gone"); } };
  world.onpointerup = world.onpointercancel = world.onlostpointercapture = campRelease;
  if (campMotion() && !S.seenCampHint) setTimeout(() => { const h = $("#campHint"); if (h) h.classList.add("gone"); }, 4500);
  const sheet = $(".camp-sheet");
  if (sheet && !sheet.contains(document.activeElement)) { const f = sheet.querySelector("input[type=checkbox]") || sheet.querySelector("button.gold") || sheet.querySelector(".sheet-x"); if (f) f.focus({ preventScroll: true }); }
});
window.addEventListener("resize", () => { if ($("#camp")) campFit(); });
document.addEventListener("keydown", (e) => {
  const sheet = $(".camp-sheet"); if (!sheet) return;
  if (e.key === "Escape") { e.preventDefault(); ACT.campClose(); return; }
  if (e.key === "Tab") {
    const els = $$("button,input,select,textarea,a[href]", sheet).filter((x) => !x.disabled && x.offsetParent !== null); if (!els.length) return;
    const i = els.indexOf(document.activeElement);
    if (e.shiftKey && (i <= 0)) { e.preventDefault(); els[els.length - 1].focus(); }
    else if (!e.shiftKey && i === els.length - 1) { e.preventDefault(); els[0].focus(); }
  }
});
