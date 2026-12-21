"use strict";
/* ---------- UI plumbing: event delegation, toasts, scenes, modals, avatar, capture, nav ---------- */
const ACT = {}, CHG = {}, SUB = {};
document.addEventListener("click", (ev) => {
  const el = ev.target.closest("[data-act]"); if (!el || el.disabled) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  if (el.tagName === "A" || el.tagName === "BUTTON") ev.preventDefault();
  fn(el.dataset.arg, el, ev);
});
document.addEventListener("change", (ev) => { const el = ev.target.closest("[data-chg]"); if (el && CHG[el.dataset.chg]) CHG[el.dataset.chg](el.value, el, ev); });
document.addEventListener("submit", (ev) => { const f = ev.target.closest("form[data-sub]"); if (!f) return; ev.preventDefault(); const fn = SUB[f.dataset.sub]; if (fn) fn(Object.fromEntries(new FormData(f).entries()), f, ev); });

/* real art: drop a file into art/ named after its asset id and list it here; everything else stays a labeled placeholder */
const ART_ALIAS = { "campfire-gathering": "campfire-evening" };
const STAGE_ART = ["", "star-egg", "hatchling", "young", "grown", "legendary"];
const has = (a) => (ART.includes(a) ? a : null);
function artFor(name) {
  if (ART.includes(name)) return name;
  if (ART_ALIAS[name]) return ART_ALIAS[name];
  let m = /^spirit-([a-z]+)-stage(\d)$/.exec(name); // a guardian stage with no form
  if (m) return has(`spirit-${m[1]}-${STAGE_ART[Number(m[2])] || "young"}`);
  if ((m = /^spirit-([a-z]+)-([a-z]+)-stage(\d)$/.exec(name))) { // a form: Young keeps the base look, Grown shows the form, Legendary adds the constellation glow to the base
    const n = Number(m[3]);
    if (n === 3) return (FORM_PREVIEW && has(`spirit-${m[1]}-${m[2]}-grown`)) || has(`spirit-${m[1]}-young`);
    if (n === 4) return has(`spirit-${m[1]}-${m[2]}-grown`) || has(`spirit-${m[1]}-grown`);
    return has(`spirit-${m[1]}-${STAGE_ART[n] || "young"}`);
  }
  if ((m = /^egg-([a-z]+)$/.exec(name))) return has(`spirit-${m[1]}-star-egg`);
  if ((m = /^spirit-([a-z]+)-messenger$/.exec(name))) return has(`spirit-${m[1]}-young`);
  if ((m = /^building-([a-z]+)-tier(\d)$/.exec(name))) { const t = Number(m[2]); return (t >= 5 && has(`nest-${m[1]}-legendary`)) || (t >= 3 && has(`nest-${m[1]}-grand`)) || has(`nest-${m[1]}`); }
  if ((m = /^shadow-([a-z]+)-l(\w+)$/.exec(name))) return has(`shadow-${m[1]}-${m[2] === "tamed" ? "tamed" : Number(m[2]) >= 5 ? "huge" : Number(m[2]) >= 3 ? "strong" : "weak"}`);
  if (/^beast-/.test(name)) return has("beast-generic");
  return null;
}
let FORM_PREVIEW = false; // true only while the form picker is drawing its choices
const artSrc = (name) => { const a = artFor(name); return a ? `art/${a}.webp` : null; };
const ph = (name, w, h, scale = 1, extra = "") => artFor(name) ? `<img class="art" src="${artSrc(name)}" alt="" style="width:${Math.round(w * scale)}px;height:${Math.round(h * scale)}px;${extra}">` : `<div class="ph" style="width:${Math.round(w * scale)}px;height:${Math.round(h * scale)}px;${extra}" title="${esc(name)}">${esc(name)}<br>${w}×${h}</div>`;
/* ---------- suggestions: every area starts empty, with ideas you can tap to add ---------- */
const IDEA_OFF = {}, IDEA_USE = {};
function ideasCard(kind, title, have, label, n = 6, order) {
  let left = ((C.ideas || {})[kind] || []).map((x, i) => [x, i]).filter(([x]) => !have(x));
  if (order) left = left.sort((a, b) => order(a[0]) - order(b[0]));
  if (!left.length) return "";
  const off = (IDEA_OFF[kind] || 0) % left.length, show = [...left.slice(off), ...left.slice(0, off)].slice(0, n);
  return `<div class="card ideas"><div class="row"><b class="grow">${esc(title)}</b>${left.length > n ? `<button class="btn ghost sm" data-act="moreIdeas" data-arg="${kind}">More ideas</button>` : ""}</div>
    <div class="idea-chips">${show.map(([x, i]) => `<button class="idea" data-act="useIdea" data-arg="${kind}|${i}">＋ ${esc(label(x))}</button>`).join("")}</div></div>`;
}
ACT.moreIdeas = (k) => { IDEA_OFF[k] = (IDEA_OFF[k] || 0) + 6; render(); };
ACT.useIdea = (a) => { const [k, i] = a.split("|"), x = ((C.ideas || {})[k] || [])[Number(i)]; if (!x || !IDEA_USE[k]) return; IDEA_USE[k](x); persist(); render(); };
const chip = (t, cls = "") => `<span class="chip ${cls}">${esc(t)}</span>`;
const bar = (pct, cls = "") => `<div class="bar ${cls}"><i style="width:${clamp(Math.round(pct), 0, 100)}%"></i></div>`;
const realmChip = (r) => (r ? `<span class="chip" style="border-color:${R(r).color}88">${esc(R(r).name)}</span>` : chip("tiny step"));
const ver = () => `<div class="ver" data-act="verTap">Storybound ${VERSION}</div>`;
const back = (label = "Back") => `<button class="btn ghost sm" data-act="back">← ${esc(label)}</button>`;
const realmOptions = (sel, includeNone = false) => (includeNone ? `<option value="">No realm</option>` : "") + chosenRealms().map((r) => `<option value="${r}" ${r === sel ? "selected" : ""}>${esc(R(r).name)}</option>`).join("");
const fmtDay = (d) => new Date(d + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

function toast(text, ms = 3200) {
  const el = document.createElement("div"); el.className = "toast"; el.textContent = text;
  const box = $("#toasts"); box.appendChild(el); setTimeout(() => el.remove(), ms);
  while (box.children.length > 3) box.firstElementChild.remove();
}
function flushQueue() {
  while (UI_QUEUE.length && UI_QUEUE[0].type === "toast") { const q = UI_QUEUE.shift(); toast(q.text, q.ms); }
  if (UI_QUEUE.length && !$("#ov")) { const q = UI_QUEUE.shift(); showScene(q, () => flushQueue()); }
}
function overlay(inner, onClose) {
  $("#overlay").innerHTML = `<div class="overlay" id="ov"><div class="card ovcard">${inner}</div></div>`;
  ACT.ovClose = () => { $("#overlay").innerHTML = ""; if (onClose) onClose(); };
}
function showScene(q, then) {
  let title = "", art = "", line = "";
  const r = q.realm;
  if (q.kind === "gather") { overlay(gatherSceneHtml(q.out), then); return; }
  if (q.kind === "arrive") { title = msg("day.descend_title"); art = ph(`descent-${creatureOf(r)}`, 220, 220, 1); line = msg("day.descend", realmVars(r)) + " " + spiritMsg(r, "arrive"); }
  else if (q.kind === "stage") {
    const n = guardianStage(r).n; art = ph(spiritAsset(r), 128, 128, 1.4);
    title = n === 2 ? "It hatched!" : "Evolution!"; line = n === 2 ? spiritMsg(r, "hatch") : spiritMsg(r, "evolve");
    if (n === 3 && !S.guardians[r].form) return formChoice(r, then);
  } else if (q.kind === "feat") { const f = FEAT(q.feat); title = "A rare feat!"; art = ph("feat-" + q.feat, 96, 96, 1.2); line = `${f.name}: ${f.desc}${rewardText(f.reward || {})}`; }
  else if (q.kind === "chest") { title = "Chest opened"; art = ph("chest-open", 96, 96, 1.2); line = q.text; }
  else if (q.kind === "rank") { title = "Breakthrough!"; art = ph(`aura-rank${q.n}`, 128, 128, 1.2); line = msg("breakthrough.done", { rank: q.name }); }
  else if (q.kind === "nest") { title = buildingName(r) + " rebuilt"; art = ph(`building-${r}-tier1`, 256, 160, 1); line = msg("nest.built", realmVars(r)); }
  overlay(`<div class="px" style="font-size:20px;color:var(--brass)">${esc(title)}</div>${art}<p>${esc(line)}</p><button class="btn" data-act="ovClose">Wonderful</button>`, then);
}
function formChoice(r, then) {
  const forms = (C.forms || {})[creatureOf(r)] || [];
  overlay(`<div class="px" style="font-size:20px;color:var(--brass)">${esc(S.guardians[r].name)} is growing up</div>
    <p class="small">At this stage it takes a form. Pick the one that fits how you've been living.</p>
    <div style="display:flex;flex-direction:column;gap:8px">${(FORM_PREVIEW = true, "")}${forms.map((f, i) => `<button class="btn ghost" data-act="pickForm" data-arg="${r}|${i}">${ph(`spirit-${creatureOf(r)}-${f[0].split(" ")[0].toLowerCase()}-stage3`, 64, 64, 0.6, "display:inline-flex;vertical-align:middle;margin-right:8px")}<b>${esc(f[0])}</b> <span class="small muted">${esc(f[1])}</span></button>`).join("")}${(FORM_PREVIEW = false, "")}</div>`, then);
}
ACT.pickForm = (arg) => { const [r, i] = arg.split("|"); S.guardians[r].form = C.forms[creatureOf(r)][Number(i)][0]; persist(); ACT.ovClose(); render(); toast(spiritMsg(r, "evolve")); };
function confirmBox(text, yes = "Yes", no = "No") {
  return new Promise((res) => {
    overlay(`<p>${esc(text)}</p><div class="row" style="justify-content:center"><button class="btn" data-act="cbYes">${esc(yes)}</button><button class="btn ghost" data-act="cbNo">${esc(no)}</button></div>`);
    ACT.cbYes = () => { $("#overlay").innerHTML = ""; res(true); };
    ACT.cbNo = () => { $("#overlay").innerHTML = ""; res(false); };
  });
}
const spiritAsset = (r) => { const g = S.guardians[r], n = guardianStage(r).n; return g && g.form && n >= 3 ? `spirit-${creatureOf(r)}-${g.form.split(" ")[0].toLowerCase()}-stage${n}` : `spirit-${creatureOf(r)}-stage${n}`; };

/* ---------- tiny markdown (lessons, tutor) ---------- */
function md(text) {
  const lines = String(text || "").split("\n"); let out = "", list = false;
  const inline = (s) => esc(s).replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>").replace(/`(.+?)`/g, "<code>$1</code>");
  for (const l of lines) {
    const ol = l.match(/^\s*(\d+)\. (.*)$/);
    if (ol) { if (list !== "ol") { if (list) out += `</${list}>`; out += `<ol start="${ol[1]}">`; list = "ol"; } out += `<li>${inline(ol[2])}</li>`; continue; }
    if (/^\s*[-*] /.test(l)) { if (list !== "ul") { if (list) out += `</${list}>`; out += "<ul>"; list = "ul"; } out += `<li>${inline(l.replace(/^\s*[-*] /, ""))}</li>`; continue; }
    if (list) { out += `</${list}>`; list = false; }
    if (/^### /.test(l)) out += `<h4>${inline(l.slice(4))}</h4>`; else if (/^## /.test(l)) out += `<h3>${inline(l.slice(3))}</h3>`; else if (/^# /.test(l)) out += `<h3>${inline(l.slice(2))}</h3>`;
    else if (l.trim()) out += `<p>${inline(l)}</p>`;
  }
  return out + (list ? `</${list}>` : "");
}
const plain = (text) => String(text || "").replace(/[#*`>_-]/g, "").replace(/\n+/g, " ").trim();

/* ---------- voice ---------- */
async function speak(text) {
  if (!CAP.tts) return toast("Read-aloud isn't available here.");
  try { await CAP.tts.speak(plain(text).slice(0, 2000)); } catch (e) { if (e && e.code !== "viewer_stopped") toast("Read-aloud stopped."); }
}
ACT.speak = (arg) => speak(decodeURIComponent(arg));

/* ---------- avatar (uses avatar-engine.js) ---------- */
function avatarStateFor() {
  const lv = levelOf(totalXP()), st = streak();
  return { look: Object.assign({}, S.look), level: Math.min(10, lv), wis: 10, reviews: 0, perfects: 0, streak: st,
           owl: Object.keys(S.guardians).some((r) => guardianStage(r).n >= 2), medal: Object.keys(S.feats).length >= 5, ember: st >= 3, flame: st >= 7, blue: st >= 30 };
}
const REDUCE = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } })();

/* ---------- tilt: tipping the phone gently leans the pop-up scenes (camp layers, the opening book) ----------
   x / y run from -1 to 1. The angle you normally hold the phone at slowly becomes "level". */
const tilt = { x: 0, y: 0, base: null, on: false, hooks: [], src: "none", n: 0, t: 0, ori: 0 };
function tiltFeed(b, g, src) {
  const now = performance.now(), dt = Math.min(0.2, (now - (tilt.t || now)) / 1000); tilt.t = now; tilt.src = src; tilt.n++;
  if (!tilt.base) tilt.base = { b, g };
  const k = 1 - Math.exp(-dt / 5); // the resting angle drifts to level over a few seconds
  tilt.base.b += (b - tilt.base.b) * k; tilt.base.g += (g - tilt.base.g) * k;
  tilt.x = clamp((g - tilt.base.g) / 14, -1, 1); tilt.y = clamp((b - tilt.base.b) / 14, -1, 1);
  tilt.hooks.forEach((f) => f());
}
function tiltListen() {
  if (tilt.on || REDUCE) return; tilt.on = true;
  window.addEventListener("deviceorientation", (e) => { if (e.beta == null || e.gamma == null) return; tilt.ori = performance.now(); tiltFeed(e.beta, e.gamma, "orientation"); });
  // some Android web views only report motion: work the tilt out from gravity instead
  window.addEventListener("devicemotion", (e) => {
    if (performance.now() - tilt.ori < 600) return;
    const a = e.accelerationIncludingGravity; if (!a || a.x == null || a.y == null || a.z == null) return;
    const deg = 180 / Math.PI; tiltFeed(Math.atan2(a.y, a.z) * deg, Math.asin(clamp(-a.x / 9.81, -1, 1)) * deg, "motion");
  });
}
// listen right away (Android); iPhones also need a tap that asks for permission before readings arrive
tiltListen();
if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
  document.addEventListener("pointerup", function ask() { document.removeEventListener("pointerup", ask); try { Promise.resolve(DeviceOrientationEvent.requestPermission()).catch(() => {}); } catch (e) {} });
}
const OUTFITS = { scholar: "avatar-scholar", alchemist: "avatar-alchemist", knight: "avatar-knight", necro: "avatar-necro" };
function avatarCanvas(px = 4) { // Sebastian's sticker traveler, with the outfit set you wear and your rank's aura behind
  const a = OUTFITS[(S.look || {}).cls] || "avatar-base", rank = (S.profile && S.profile.rank) || 0, w = 32 * px, h = 40 * px;
  if (!has(a)) return typeof drawAvatar === "function" ? `<canvas class="avatar" data-av="1" data-px="${px}" width="${w}" height="${h}"></canvas>` : ph("avatar-base", 128, 160, px / 4);
  return `<span class="avatar-st" style="width:${w}px;height:${h}px">${rank && has("aura-rank" + Math.min(5, rank)) ? `<img class="aura" src="art/aura-rank${Math.min(5, rank)}.webp" alt="">` : ""}<img class="av" src="art/${a}.webp" alt="Your traveler"></span>`;
}
function avatarLoop(t) {
  if (typeof drawAvatar === "function" && S && S.introDone) {
    const st = avatarStateFor();
    for (const c of $$("canvas[data-av]")) { try { drawAvatar(c.getContext("2d"), st, REDUCE ? 0 : t, +c.dataset.px, { still: REDUCE }); } catch (e) {} }
  }
  requestAnimationFrame(avatarLoop);
}
function auraStyle() {
  const a = auraOf(); if (!a) return "";
  const s = a.strength, rank = S.profile.rank || 0, c1 = R(a.top).color, c2 = R(a.second).color;
  const hex2 = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  let glow = `0 0 ${Math.round(12 + 30 * s)}px ${Math.round(2 + 10 * s)}px ${c1}${hex2(60 + 160 * s)}, 0 0 ${Math.round(30 + 40 * s)}px ${c2}66`;
  for (let i = 0; i < rank; i++) glow += `, 0 0 0 ${3 + i * 4}px ${c1}${hex2(120 - i * 18)}`;
  const tint = maxShadow() >= 3 ? "filter:saturate(.6) brightness(.85);" : "";
  return `box-shadow:${glow};${tint}`;
}

/* ---------- capture ---------- */
let dictating = false;
function openCapture(prefill = "") {
  overlay(`<div class="px" style="font-size:18px">Capture</div>
    <form data-sub="capture"><textarea name="text" id="capText" rows="4" style="width:100%" placeholder="${esc(msg("capture.placeholder"))}">${esc(prefill)}</textarea>
    <div class="row" style="margin-top:8px">${CAP.dictation ? `<button type="button" class="btn ghost sm" data-act="dictate" id="micBtn">🎙 Speak</button>` : ""}<span class="grow"></span><button type="button" class="btn ghost sm" data-act="ovClose">Cancel</button><button class="btn" type="submit">Save</button></div></form>`);
  setTimeout(() => { const t = $("#capText"); if (t) t.focus(); }, 30);
}
ACT.capture = () => openCapture();
SUB.capture = (d) => { const text = (d.text || "").trim(); if (!text) return; S.inbox.unshift({ id: uid(), text, t: clock.ms(), hint: captureHint(text) }); persist(); ACT.ovClose(); render(); toast(msg("capture.saved")); };
ACT.dictate = () => {
  const d = CAP.dictation; if (!d) return;
  if (dictating) { d.stop().catch(() => {}); return; }
  d.onFinal(({ text }) => { const t = $("#capText"); if (t) t.value = (t.value ? t.value + " " : "") + text; });
  d.onState(({ state }) => { dictating = state === "listening"; const b = $("#micBtn"); if (b) b.textContent = dictating ? "■ Stop" : "🎙 Speak"; });
  d.start().catch((e) => toast(e && e.code === "not_granted" ? "Microphone not allowed." : "Couldn't start dictation."));
};

/* ---------- navigation ---------- */
const TABS = [{ id: "home", label: "Camp" }, { id: "potions", label: "Potions" }, null, { id: "today", label: "Board" }, { id: "map", label: "Map" }, { id: "log", label: "Campfire" }];
const NAV_ICON = { potions: '<path d="M10 3h4M10 3v5l-5 8a4 4 0 0 0 3.5 6h7a4 4 0 0 0 3.5-6l-5-8V3"/><path d="M7 15h10"/>', home: '<path d="M3 20L12 4l9 16z"/><path d="M12 4v16M9 20l3-6 3 6"/>', today: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>', map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>', log: '<path d="M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-8z"/><path d="M5 21h14"/>' };
const BOOKMARK = { home: "camp", potions: "potions", today: "board", map: "map", log: "campfire" };
function renderNav() {
  const nav = $("#tabs"); nav.hidden = false;
  const pend = pendingCount();
  nav.innerHTML = TABS.map((t) => (t ? `<button data-act="tab" data-arg="${t.id}" class="${S.tab === t.id && !S.sub ? "on" : ""}">${hasArt("bookmark-" + BOOKMARK[t.id]) ? `<img class="bm" src="art/bookmark-${BOOKMARK[t.id]}.webp" alt="" draggable="false">` : `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_ICON[t.id]}</svg>`}<span>${esc(t.label)}</span>${t.id === "log" && pend ? `<b class="dot" aria-label="${pend} waiting"></b>` : ""}</button>` : `<button class="cap" data-act="capture" aria-label="Quick capture"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>`)).join("");
}
ACT.tab = (id) => { S.tab = id; S.sub = null; persist(); render(); window.scrollTo(0, 0); };
ACT.open = (id) => { if (TOOL(id) && !toolUnlocked(id)) { S.sub = { tool: "locked", id }; } else S.sub = { tool: id }; persist(); render(); window.scrollTo(0, 0); };
ACT.back = () => { if (S.sub && S.sub.parent) S.sub = S.sub.parent; else S.sub = null; persist(); render(); window.scrollTo(0, 0); };
ACT.skip = (id) => { S.unlocks[id] = true; S.sub = { tool: id }; persist(); render(); };
let verTaps = 0, verTimer = null;
ACT.verTap = () => { verTaps++; clearTimeout(verTimer); verTimer = setTimeout(() => (verTaps = 0), 1500); if (verTaps >= 5) { verTaps = 0; openDebug(true); } };

/* ---------- night lock ---------- */
function renderNight() {
  $("#tabs").hidden = true;
  $("#app").innerHTML = `<div class="lock">${ph("night-moth-sleep", 160, 160, 0.9)}<div class="line">${esc(msg("night.lock"))}</div>
    <div style="color:var(--brass);font-style:italic">${esc(S.mantras.night || msg("mantras.night"))}</div>
    <button class="btn ghost sm" data-act="escape">${esc(msg("night.escape_button"))}</button>
    <div class="small muted">Opens again at ${S.settings.night.wake} AM.</div>${ver()}</div>`;
}
ACT.escape = () => { S.escapeUntil = clock.ms() + 2 * 60000; persist(); render(); toast(msg("night.escape_toast", { minutes: 2 })); };

/* ---------- each tab is its own pop-up page: a papercraft backdrop at the top of the page (Round 3 stage-* art) ---------- */
const STAGE_FOR = { today: "board", potions: "potions", map: "map", log: "campfire", tools: "tools", you: "you", shop: "shop" };
function pageStage() {
  if (S.tab === "home" && !S.sub) return null;
  let n = S.sub ? STAGE_FOR[S.sub.tool] || (S.tab === "home" ? "tools" : STAGE_FOR[S.tab]) : STAGE_FOR[S.tab];
  return n && hasArt("stage-" + n) ? n : null;
}

/* ---------- main render ---------- */
let lastDay = null, sessionStart = Date.now(), nudged = false;
function render() {
  if (!S) return;
  if (lastDay !== clock.today()) { lastDay = clock.today(); evalShadows(); resolveBosses(); }
  if ((!S.introDone || nightLocked()) && typeof bookHost === "function") bookHost(null);
  if (!S.introDone) { renderIntro(); renderDebug(); flushQueue(); return; }
  if (nightLocked()) { renderNight(); renderDebug(); return; }
  renderNav();
  let html;
  try {
    if (S.sub) html = renderSub(S.sub);
    else html = S.tab === "home" ? renderCamp() : S.tab === "today" ? renderBoard() : S.tab === "potions" ? renderCabinet() : S.tab === "map" ? renderMap() : S.tab === "log" ? renderCampfire() : S.tab === "tools" ? renderToolsHub() : renderYou();
  } catch (e) { console.error(e); html = `<div class="notice">Something broke on this screen: ${esc(e.message)}</div>${back()}${ver()}`; }
  const notices = LOAD_ERR.length ? `<div class="notice">${esc(LOAD_ERR.join(" "))}</div>` : "";
  const dbg = clock.offset ? `<div class="notice">Debug clock: it's ${esc(fmtDay(clock.today()))} ${esc(fmtTime(clock.hhmm()))} in the app.</div>` : "";
  // tabs share one pop-up book above the page: switching tabs turns its page instead of turning the whole screen
  const stage = pageStage(), samePage = pageKey() === lastPage, hadBook = !!($("#tbHost") && $("#tbHost").dataset.stage);
  const bookTurn = !!stage && hadBook && !samePage;
  const leaf = bookTurn ? null : pageLeaf();
  $("#app").innerHTML = notices + dbg + html;
  if (typeof bookHost === "function") bookHost(stage && typeof TAB_BOOKS !== "undefined" && TAB_BOOKS[stage] ? stage : null, samePage, lastPage === null || turnForward(lastPage, pageKey()));
  $("#app").classList.toggle("booked", !!stage);
  $("#app").classList.toggle("staged", !!stage);
  pageTurn(leaf);
  afterRender();
  renderDebug();
  flushQueue();
  if (!nudged && Date.now() - sessionStart > 10 * 60000) { nudged = true; toast(msg("heart.session_nudge"), 6000); }
}
/* ---------- pop-up book feel: a page turns when the screen changes, then its cards fold up off the page ---------- */
const TAB_ORDER = ["home", "potions", "today", "map", "log", "tools", "you"];
let lastPage = null, turnTimer = 0;
const pageKey = () => S.sub ? [S.tab, S.sub.tool, S.sub.id || ""].join("/") : String(S.tab);
const turnsOn = () => !REDUCE && S.settings.pageTurns !== false;
// forward = deeper into a tool, or a tab further right in the bar (Camp, Potions, Board, Map, Campfire, then Tools and You)
function turnForward(prev, key) {
  const depth = (k) => k.split("/").length, tabAt = (k) => TAB_ORDER.indexOf(k.split("/")[0]);
  return depth(key) !== depth(prev) ? depth(key) > depth(prev) : tabAt(key) >= tabAt(prev);
}
// Before a new screen is drawn, the old one is kept as a real page: it stays on top and turns over to reveal the new one.
function pageLeaf() {
  const key = pageKey(), app = $("#app");
  if (lastPage === null || key === lastPage || !turnsOn() || !app || !app.firstElementChild) return null;
  document.querySelectorAll(".page-leaf").forEach((e) => e.remove());
  const r = app.getBoundingClientRect(), leaf = app;
  leaf.removeAttribute("id"); leaf.classList.add("page-leaf");
  const fresh = document.createElement("div"); fresh.id = "app"; fresh.className = "wrap"; leaf.parentNode.insertBefore(fresh, leaf);
  leaf.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  const top = Math.max(0, r.top), nav = $("#tabs"), navH = nav && !nav.hidden ? nav.offsetHeight : 0;
  Object.assign(leaf.style, { top: `${top}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${innerHeight - top - navH}px` });
  if (r.top < 0) leaf.firstElementChild.style.marginTop = `${r.top}px`;
  leaf.setAttribute("aria-hidden", "true"); leaf.inert = true;
  return leaf;
}
function pageTurn(leaf) {
  const key = pageKey();
  if (lastPage === null || key === lastPage) { lastPage = key; if (leaf) leaf.remove(); return; }
  const prev = lastPage; lastPage = key;
  if (!turnsOn()) { if (leaf) leaf.remove(); return; }
  const fwd = turnForward(prev, key);
  if (leaf) { leaf.classList.add(fwd ? "fwd" : "back"); setTimeout(() => leaf.remove(), 900); }
  // the new page's pieces fold up off the paper once the old page is out of the way
  const app = $("#app"), heroes = [...app.querySelectorAll(".cabinet-art, svg.parchment, .board-head, img.art")].slice(0, 2);
  heroes.forEach((h) => h.classList.add("pop-hero"));
  [...app.querySelectorAll(".card")].filter((c) => !c.classList.contains("pop-hero")).slice(0, 8).forEach((c, i) => { c.classList.add("pop-up"); c.style.setProperty("--pd", `${0.42 + i * 0.06}s`); });
  const camp = $("#camp"); if (camp) { camp.classList.add("camp-unfold"); setTimeout(() => camp.classList.remove("camp-unfold"), 1800); }
}
const AFTER = [];
function afterRender() { for (const f of AFTER) try { f(); } catch (e) { console.error(e); } }
