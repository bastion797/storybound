"use strict";
/* =====================================================================
   Storybound 1.0 — core engine
   Every action is one log entry. XP, essence, gold, incense, streaks,
   moods, stages, stats, feats, bosses and shadows are computed from the
   log plus a little state. Content (numbers, names, lines) lives in
   content.json / messages.json / quiz.json / research.json.
   ===================================================================== */
const VERSION = "2.0 preview";
const KEY = "liferpg.v10";
let C = {}, MSG = {}, QUIZ = {}, RES = { entries: [] }, LOAD_ERR = [];
let S = null;

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const pad = (n) => String(n).padStart(2, "0");
const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayDiff = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
const addDays = (key, n) => { const d = new Date(key + "T12:00:00"); d.setDate(d.getDate() + n); return dayKey(d); };
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sum = (arr, f = (x) => x) => arr.reduce((n, x) => n + (f(x) || 0), 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clone = (o) => JSON.parse(JSON.stringify(o));
function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { let x = seed || 1; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return ((x >>> 0) % 100000) / 100000; }; }
const toMin = (hhmm) => { const [h, m] = String(hhmm || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const fmtMin = (m) => { m = ((m % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${pad(m % 60)} ${h < 12 ? "AM" : "PM"}`; };
const fmtTime = (hhmm) => fmtMin(toMin(hhmm));
function weightedPick(items, wf, rnd = Math.random) { const tot = sum(items, wf); let r = rnd() * tot; for (const it of items) { r -= wf(it); if (r <= 0) return it; } return items[items.length - 1]; }

/* ---------- clock (the ONLY place the app reads time) ---------- */
const clock = {
  offset: 0,
  ms() { return Date.now() + this.offset; },
  now() { return new Date(this.ms()); },
  today() { return dayKey(this.now()); },
  hhmm() { const d = this.now(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; },
  minutes() { const d = this.now(); return d.getHours() * 60 + d.getMinutes(); },
  part() { const h = this.now().getHours(); return h < 5 ? "night" : h < 11 ? "morning" : h < 17 ? "day" : h < 21 ? "evening" : "night"; },
};
function weekKey(day = clock.today()) { const d = new Date(day + "T12:00:00"); const dow = (d.getDay() + 6) % 7; return addDays(day, -dow); } // Monday
const monthKey = (day = clock.today()) => day.slice(0, 7);
const dow = (day = clock.today()) => new Date(day + "T12:00:00").getDay(); // 0 Sun
function moonAge(ms) { const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14); return ((((ms - ref) / 86400000) % syn) + syn) % syn; }
const isFullMoon = (ms = clock.ms()) => Math.abs(moonAge(ms) - 14.77) < 1.2;

/* ---------- storage adapter (this device; swap for sync later) ---------- */
const storage = {
  mem: null,
  load() { try { const v = localStorage.getItem(KEY); if (v) return JSON.parse(v); } catch (e) {} return this.mem; },
  save(o) { this.mem = o; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { LOAD_ERR.push("Couldn't save to this browser (storage full?)."); } },
  wipe() { this.mem = null; try { localStorage.removeItem(KEY); } catch (e) {} },
};
let saveTimer = null;
function persist() { S.clockOffset = clock.offset; clearTimeout(saveTimer); saveTimer = setTimeout(() => storage.save(S), 50); }
function flushSave() { if (saveTimer && S) { clearTimeout(saveTimer); saveTimer = null; storage.save(S); } }
addEventListener("pagehide", flushSave); document.addEventListener("visibilitychange", () => { if (document.hidden) flushSave(); });

/* ---------- content loading ---------- */
async function loadJSON(path, fallback) {
  try { const r = await fetch(path, { cache: "no-store" }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); }
  catch (e) { LOAD_ERR.push(`${path} didn't load (${e.message || e}).`); return fallback; }
}
async function loadAll() {
  [C, MSG, QUIZ, RES] = await Promise.all([loadJSON("content.json", {}), loadJSON("messages.json", {}), loadJSON("quiz.json", {}), loadJSON("research.json", { entries: [] })]);
}

/* ---------- messages ---------- */
const getPath = (path, root = MSG) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), root);
const fill = (text, vars) => String(text).replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
function msg(path, extra = {}) {
  const v = getPath(path);
  const line = Array.isArray(v) ? (v.length ? pick(v) : null) : typeof v === "string" ? v : null;
  if (line == null) return `[missing: ${path}]`;
  return fill(line, { ...baseVars(), ...extra });
}
function baseVars() {
  if (!S) return { name: "friend" };
  const lv = levelOf(totalXP());
  return { name: S.name, streak: streak(), level: lv, title: titleOf(lv), cooks: countRitualSince("cook", weekKey()) };
}
const R = (r) => (C.realms || {})[r] || { name: r, creature: r, scent: r, stat: "?", color: "#888", building: r };
const REALM_IDS = () => Object.keys(C.realms || {});
const buildingName = (r) => R(r).building;
const creatureOf = (r) => R(r).creature;
const defaultSpiritName = (r) => getPath(`spirits.${creatureOf(r)}.default_name`) || creatureOf(r);
function realmVars(r) {
  const g = S.guardians[r];
  return { realm: R(r).name, creature: creatureOf(r), building: buildingName(r), spirit: g ? g.name : defaultSpiritName(r), stage: g ? guardianStage(r).name : "" };
}
const spiritMsg = (r, key, extra = {}) => msg(`spirits.${creatureOf(r)}.${key}`, { ...realmVars(r), ...extra });

/* ---------- capabilities (AI, voice, dictation, downloads) ---------- */
const CAP = { sample: null, tts: null, dictation: null, downloads: null, ready: false };
async function loadCaps() {
  if (!(window.claude && typeof window.claude.use === "function")) { CAP.ready = true; return; }
  const names = ["sample", "tts", "dictation", "downloads"];
  const got = await Promise.all(names.map((n) => window.claude.use(n).catch(() => null)));
  names.forEach((n, i) => (CAP[n] = got[i]));
  CAP.ready = true;
}
function aiErr(e) {
  const c = e && e.code;
  return c === "not_granted" ? "AI is turned off for this page." : c === "rate_limited" ? "Too many requests — try again in a minute." : c === "bad_shape" ? "The answer came back in an odd shape. Try again." : "Something went wrong" + (e && e.message ? ": " + e.message : ".");
}

/* ---------- state ---------- */
function defaultState() {
  const realms = Object.fromEntries(REALM_IDS().map((k) => [k, true]));
  return {
    v: 1, created: clock.ms(), name: "Sebastian", birthday: "",
    mantras: clone(MSG.mantras || { morning: "", main: "", night: "" }),
    introDone: false, intro: null,
    profile: { bigfive: null, chrono: null, focus: [], baseline: {}, chapters: {}, origin: "", rank: 0 },
    realms, scenery: {},
    log: [], quests: [], inbox: [], rituals: clone(C.rituals || []),
    nests: {}, tiers: {}, guardians: {}, incenseUsed: 0, misses: {},
    goldSpent: 0, shardsSpent: 0, featShards: 0, chests: 0, streakChests: {},
    inventory: { decor: [], outfits: clone(C.freeOutfits || ["scholar"]), looks: [], skins: [], titles: [], lore: [] },
    placed: [], title: "", look: { cls: "scholar", skin: "tan", hair: "brown", style: "short", beard: "none" },
    powers: {}, respecWeek: "",
    feats: {},
    shadows: [], shadowEval: "",
    weekly: {}, campaigns: [], monuments: [], beasts: [],
    caught: {}, encDay: {},
    workouts: [], groceries: [], meals: [], deliveries: [],
    library: { courses: [], lessons: {}, reading: [] },
    boards: [], people: [],
    treasury: { cats: [{ name: "Food", limit: 400 }, { name: "Fun", limit: 150 }, { name: "Other", limit: 300 }], expenses: [], goals: [], noSpend: [], rewards: [{ id: uid(), name: "Movie night", price: 300 }, { id: uid(), name: "New game", price: 2000 }], goldenChest: 0, treats: [] },
    screen: { limit: 120, days: {} }, sleep: [], phrases: [], outings: [], journal: [],
    practiceDay: {}, practiceSkips: {}, research: { queue: [], shelf: [], flags: {} },
    settings: { windows: Object.fromEntries((C.windows || []).map((w) => [w.id, { start: w.start, end: w.end, on: true }])), difficulty: "standard", accountability: false,
                pinned: ["capture", "habits", "focus", "library", "chronicle"], night: { checkInAfter: 21, hardLock: 23, wake: 6 }, deliveryAllowance: 1, hidden: {}, quietMode: false },
    energyByDay: {}, sugDone: {}, snoozed: {}, unlocks: {}, tab: "home", sub: null,
    checkins: {}, reflectionsSeen: {}, top3: {},
    clockOffset: 0, escapeUntil: 0, nightLockOff: false, chapterRun: null,
    plans: {}, journeys: [], selJourney: null, opens: {}, gathers: [],
  };
}

/* ---------- log ---------- */
const NON_ACTIVITY = new Set(["debug", "loot", "system"]);
const isActivity = (e) => !NON_ACTIVITY.has(e.kind);
const actLog = () => S.log.filter((e) => isActivity(e) && e.day <= clock.today());
const totalXP = () => (S ? sum(S.log, (e) => e.xp) : 0);
const goldNow = () => sum(S.log, (e) => e.gold) - S.goldSpent;
const xpForLevel = (L) => 50 * (L - 1) * L;
const levelOf = (xp) => { let L = 1; while (xp >= xpForLevel(L + 1)) L++; return L; };
const titleOf = (L) => { const t = MSG.titles || []; return t.length ? t[Math.min(L - 1, t.length - 1)] : "Lv " + L; };
const shardsNow = () => levelOf(totalXP()) - 1 + S.featShards - S.shardsSpent;
function realmEssence(r, since = -Infinity) {
  let n = 0;
  for (const e of S.log) { if (e.t < since) continue; if (e.realm === r) n += e.essence || 0; if (e.splash && e.splash[r]) n += e.splash[r]; }
  return n;
}
function lifetimeEssence(r) { return realmEssence(r); }
function activeDaySet() { return new Set(actLog().map((e) => e.day)); }
const activeDays = () => activeDaySet().size;
function streak() {
  if (!S) return 0;
  const days = activeDaySet(); let d = clock.today();
  if (!days.has(d)) d = addDays(d, -1);
  const shield = hasPower("body3"); let n = 0, lastShield = null;
  for (let i = 0; i < 2000; i++) {
    if (days.has(d)) { n++; d = addDays(d, -1); continue; }
    if (shield && (!lastShield || dayDiff(d, lastShield) >= 7) && days.has(addDays(d, -1))) { lastShield = d; d = addDays(d, -1); continue; }
    break;
  }
  return n;
}
function lastActiveDay(realm) {
  let last = null;
  for (const e of actLog()) if ((!realm || e.realm === realm || e.wakes === realm) && (!last || e.day > last)) last = e.day;
  return last;
}
function moodFor(realm) {
  const last = lastActiveDay(realm); if (!last) return "content";
  const gap = dayDiff(last, clock.today());
  let m = gap >= 14 ? "dormant" : gap >= 5 ? "sleepy" : gap >= 2 ? "content" : "radiant";
  const d = clock.today();
  if (hasPower("order3") && m === "sleepy" && (dow(d) === 1 || d.endsWith("-01"))) m = "content";
  return m;
}
const ritualEntry = (rid, day = clock.today()) => S.log.find((e) => e.kind === "ritual" && e.ref === rid && e.day === day);
const countRitualSince = (rid, sinceDay) => (S ? S.log.filter((e) => e.kind === "ritual" && e.ref === rid && e.day >= sinceDay && e.day <= clock.today()).length : 0);
const entriesOn = (day) => S.log.filter((e) => isActivity(e) && e.day === day);
const energyToday = () => S.energyByDay[clock.today()] || "";
const gentle = () => energyToday() === "low";
const chosenRealms = () => REALM_IDS().filter((r) => S.realms[r]);

/* ---------- powers ---------- */
const POWER = (id) => (C.powers || []).find((p) => p.id === id);
const hasPower = (id) => !!(S && S.powers[id]);
const ownedPowers = () => (C.powers || []).filter((p) => S.powers[p.id]);
const powerFx = (type) => ownedPowers().filter((p) => p.fx.type === type).map((p) => p.fx);
function activeSynergies() {
  return (C.synergies || []).filter((s) => ownedPowers().some((p) => p.realm === s.a) && ownedPowers().some((p) => p.realm === s.b));
}
const ringOpen = (realm, ring) => !!S.guardians[realm] && guardianStage(realm).n >= (C.ringStage || {})[ring];
function buyPower(id) {
  const p = POWER(id); if (!p || S.powers[id]) return false;
  const cost = C.ringCosts[p.ring];
  if (!ringOpen(p.realm, p.ring) || shardsNow() < cost) return false;
  S.powers[id] = true; S.shardsSpent += cost; persist(); return true;
}
function respec() { if (S.respecWeek === weekKey()) return false; let back = 0; for (const id of Object.keys(S.powers)) back += C.ringCosts[POWER(id).ring]; S.powers = {}; S.shardsSpent -= back; S.respecWeek = weekKey(); persist(); return true; }

/* ---------- routine windows ---------- */
function windowsList() { return (C.windows || []).map((w) => ({ ...w, ...(S.settings.windows[w.id] || {}) })).filter((w) => w.on !== false); }
function windowAt(min) { return windowsList().filter((w) => min >= toMin(w.start) && min <= toMin(w.end)); }
function windowForAction(kind, ref, realm, t) {
  const d = new Date(t), min = d.getHours() * 60 + d.getMinutes();
  return windowAt(min).find((w) => (kind === "ritual" && w.rituals.includes(ref)) || (realm && w.realms.includes(realm))) || null;
}

/* ---------- seasons & fresh starts ---------- */
function seasonRealm(day = clock.today()) { const rs = chosenRealms(); if (!rs.length) return null; const m = Number(day.slice(5, 7)) - 1 + Number(day.slice(0, 4)) * 12; return rs[m % rs.length]; }
function freshStart(day = clock.today()) {
  if (dow(day) === 1) return "Monday";
  if (day.endsWith("-01")) return "New month";
  if (S.birthday && day.slice(5) === S.birthday.slice(5)) return "Birthday";
  return null;
}

/* ---------- rewards ---------- */
function computeReward({ kind, realm, base, ref, t, tags = [] }) {
  const E = C.economy || {};
  const day = dayKey(new Date(t)), notes = [];
  let mult = 1, chest = 0;
  const w = windowForAction(kind, ref, realm, t);
  if (w) {
    let wm = E.windowMult || 1.5;
    for (const fx of powerFx("windowRealm")) if (fx.realm === realm) wm = Math.max(wm, fx.mult);
    mult *= wm; notes.push(w.name);
    if (Math.random() < (E.windowChestChance || 0.1)) chest++;
  }
  const st = streak(); if (st > 1) { const b = Math.min(E.streakCap || 0.5, st * (E.streakPerDay || 0.05)); mult *= 1 + b; }
  if (realm) {
    const n = S.log.filter((e) => isActivity(e) && e.day === day && e.realm === realm).length;
    const dim = E.diminishing || [1]; const dm = dim[Math.min(n, dim.length - 1)];
    if (dm < 1) notes.push("diminishing returns"); mult *= dm;
  }
  if (freshStart(day)) mult *= 1 + (E.freshStartBonus || 0.25);
  for (const fx of powerFx("realmXp")) if (fx.realm === realm) mult *= fx.mult;
  for (const fx of powerFx("beforeHour")) if (new Date(t).getHours() < fx.hour) mult *= fx.mult;
  for (const fx of powerFx("weekend")) if ([0, 6].includes(new Date(t).getDay())) mult *= fx.mult;
  for (const fx of powerFx("lowEnergy")) if (S.energyByDay[day] === "low") mult *= fx.mult;
  for (const fx of powerFx("secondWind")) if (realm === fx.realm) { const last = lastActiveDay(realm); if (last && dayDiff(last, day) >= 3) mult *= fx.mult; }
  if (kind === "quest" && hasPower("order2")) { const q = S.log.filter((e) => e.kind === "quest" && e.day === day).length; if ((q + 1) % 3 === 0) { mult *= 2; notes.push("Momentum"); } }
  if (kind === "card" && hasPower("mind2")) base += Math.min(10, st);
  for (const s of activeSynergies()) {
    const fx = s.fx; if (fx.realm !== realm) continue;
    const ok = (fx.ifRitual && ritualEntry(fx.ifRitual, day)) || (fx.ifRealm && S.log.some((e) => e.day === day && e.realm === fx.ifRealm)) || (fx.ifKind && S.log.some((e) => e.day === day && e.kind === fx.ifKind));
    if (ok) { mult *= fx.mult; notes.push(s.name); }
  }
  const verified = S.settings.accountability && (["focus", "lesson"].includes(kind) || !!w);
  if (verified) mult *= 1 + (E.verifiedBonus || 0.1);
  const xp = Math.max(1, Math.round(base * mult));
  let essence = realm ? xp : 0;
  if (realm && realm === seasonRealm(day)) essence *= E.seasonEssenceMult || 2;
  for (const fx of powerFx("kindEssence")) if (fx.kind === kind) essence *= fx.mult;
  if (realm === "rest" && moonwardActive(day)) essence *= 2;
  let gold = Math.round(xp * (E.goldShare || 0.5) * (realm === "wealth" ? 1 + (E.wealthGoldBonus || 0.5) : 1));
  for (const fx of powerFx("goldMult")) gold = Math.round(gold * fx.mult);
  for (const fx of powerFx("realmGold")) if (fx.realm === realm) gold = Math.round(gold * fx.mult);
  for (const fx of powerFx("realmFlatGold")) if (fx.realm === realm) gold += fx.gold;
  const splash = {};
  for (const fx of powerFx("splash")) if (fx.from === realm) splash[fx.to] = Math.round(essence * fx.share);
  for (const fx of powerFx("nthChest")) if (fx.realm === realm && S.log.filter((e) => isActivity(e) && e.day === day && e.realm === realm).length + 1 === fx.n) chest++;
  return { xp, essence: Math.round(essence), gold, incense: xp, window: w ? w.id : null, chest, notes, splash, verified };
}
function moonwardActive(day) {
  if (!hasPower("rest3")) return false;
  for (let back = 1; back <= 7; back++) { // a 5-night run that ended within the last week
    const end = addDays(day, -back); let ok = true;
    for (let i = 0; i < 5; i++) if (!ritualEntry("screens", addDays(end, -i))) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

/* ---------- the one way actions enter the game ---------- */
const UI_QUEUE = []; // scenes to show after render
function snapshot() {
  return { lv: levelOf(totalXP()), stages: Object.fromEntries(Object.keys(S.guardians).map((r) => [r, guardianStage(r).n])),
           buildable: chosenRealms().filter((r) => canBuild(r)), quiet: (() => { const l = lastActiveDay(); return l ? dayDiff(l, clock.today()) : 0; })(), streak: streak() };
}
function logAction({ kind, realm = null, base = 0, ref = null, label = "", tags = [], silent = false, extra = {}, instant = false }) {
  const t = clock.ms();
  const before = snapshot();
  let rw = computeReward({ kind, realm, base, ref, t, tags });
  const e = { id: uid(), t, day: dayKey(new Date(t)), kind, ref, label, realm, xp: rw.xp, essence: rw.essence, gold: rw.gold, incense: rw.incense, window: rw.window, verified: rw.verified, tags, ...extra };
  if (Object.keys(rw.splash).length) e.splash = rw.splash;
  if (isActivity(e) && !instant) { // the day's rewards wait at the campfire; ticking gives a small spark now
    e.pend = { xp: e.xp, essence: e.essence, gold: e.gold, incense: e.incense, splash: e.splash || null, chest: rw.chest };
    e.xp = sparkOf(e.xp); e.essence = 0; e.gold = 0; e.incense = 0; delete e.splash; rw = { ...rw, chest: 0 };
  }
  if (kind === "contact" && hasPower("kin2")) { const sl = Object.keys(S.guardians).filter((g) => ["sleepy", "dormant"].includes(moodFor(g))); if (sl.length) e.wakes = sl[0]; }
  S.log.push(e);
  if (rw.chest) S.chests += rw.chest;
  if (kind === "nospend" && hasPower("wealth3")) S.treasury.goldenChest += powerFx("goldenTouch")[0].gold;
  if (realm === "craft" && hasPower("craft2") && Math.random() < 0.2) { const d = pick(["studioEasel", "rareVase"]); S.inventory.decor.push(d); UI_QUEUE.push({ type: "toast", text: `Muse: a ${decorName(d)} appeared in the Studio.` }); }
  afterAction(e, before, rw, silent);
  persist();
  return e;
}
function afterAction(e, before, rw, silent) {
  const arrived = e.pend ? null : tryAttract();
  if (!e.pend) catchMoments(e);
  const after = snapshot();
  if (e.pend) { if (!silent) UI_QUEUE.push({ type: "toast", text: msg("day.spark", { xp: e.xp }) + (e.realm && S.guardians[e.realm] && guardianStage(e.realm).n > 1 && Math.random() < 0.4 ? " " + spiritMsg(e.realm, "on_log") : "") }); }
  else if (!silent) {
    if (before.quiet >= 5) UI_QUEUE.push({ type: "toast", text: msg("heart.welcome_back") });
    let t = `+${e.xp} XP · +${e.gold} gold` + (e.realm ? ` · ${R(e.realm).name} +${e.essence}` : "");
    if (rw.notes.length) t += ` (${rw.notes.join(", ")})`;
    if (e.realm && S.guardians[e.realm] && guardianStage(e.realm).n > 1 && Math.random() < 0.5) t += " — " + spiritMsg(e.realm, "on_log");
    UI_QUEUE.push({ type: "toast", text: t });
    if (rw.chest) UI_QUEUE.push({ type: "toast", text: "A chest appeared! Open it in the Shop." });
    for (const r of after.buildable) if (!before.buildable.includes(r)) UI_QUEUE.push({ type: "toast", text: msg("nest.ready", realmVars(r)), ms: 4500 });
  }
  if (after.lv > before.lv) UI_QUEUE.push({ type: "toast", text: msg("heart.levelup") + " +1 star shard.", ms: 4500 });
  for (const m of C.streakChests || []) if (after.streak >= m && !S.streakChests[m]) { S.streakChests[m] = true; S.chests++; UI_QUEUE.push({ type: "toast", text: `${m}-day streak! A chest appeared.` }); }
  if (arrived) UI_QUEUE.push({ type: "scene", kind: "arrive", realm: arrived });
  for (const r of Object.keys(after.stages)) if (before.stages[r] && after.stages[r] > before.stages[r]) UI_QUEUE.push({ type: "scene", kind: "stage", realm: r });
  checkFeats();
  checkBreakthroughHint();
}
function undoEntry(id) { S.log = S.log.filter((e) => e.id !== id); persist(); }
function lootEntry(label, gold) { S.log.push({ id: uid(), t: clock.ms(), day: clock.today(), kind: "loot", label, realm: null, xp: 0, essence: 0, gold, incense: 0 }); }

/* ---------- nests, guardians, incense ---------- */
const STAGES = () => C.stages || [{ n: 1, name: "Egg", at: 0 }];
const stageFor = (es) => { let s = STAGES()[0]; for (const st of STAGES()) if (es >= st.at) s = st; return s; };
const nextStageFor = (es) => STAGES().find((st) => st.at > es) || null;
const nestCost = () => (Object.keys(S.nests).length === 0 ? C.nests.first : C.nests.later);
const canBuild = (r) => S.realms[r] && !S.nests[r] && lifetimeEssence(r) >= nestCost();
const guardianEssence = (r) => { const g = S.guardians[r]; return g ? (C.eggHeadStart || 10) + realmEssence(r, g.arrivedAt) + (g.bonus || 0) : 0; };
const guardianStage = (r) => stageFor(guardianEssence(r));
const waitingEgg = () => Object.keys(S.guardians).find((r) => guardianStage(r).n === 1) || null;
const eligibleRealms = () => Object.keys(S.nests).filter((r) => !S.guardians[r] && S.realms[r]);
const incenseCap = () => (Object.keys(S.guardians).length === 0 ? C.incense.first : C.incense.later);
const incenseNow = () => Math.max(0, sum(S.log, (e) => e.incense) - S.incenseUsed);
function scentOdds() {
  const elig = eligibleRealms(); if (!elig.length) return [];
  const since = addDays(clock.today(), -(C.incense.scentDays || 7) + 1);
  const w = Object.fromEntries(elig.map((r) => [r, sum(actLog().filter((e) => e.day >= since && (e.realm === r || (e.splash && e.splash[r]))), (e) => (e.realm === r ? e.xp : e.splash[r]))]));
  const tot = sum(elig, (r) => w[r]);
  return elig.map((r) => ({ realm: r, share: tot ? w[r] / tot : 1 / elig.length })).sort((a, b) => b.share - a.share);
}
function incenseStatus() {
  if (waitingEgg()) return "waiting_egg";
  if (eligibleRealms().length) return "filling";
  if (chosenRealms().every((r) => S.guardians[r])) return "all_found";
  return incenseNow() >= incenseCap() ? "waiting_nest" : "filling";
}
function tryAttract() {
  if (waitingEgg() || incenseNow() < incenseCap()) return null;
  const odds = scentOdds(); if (!odds.length) return null;
  const I = C.incense;
  let chosen = odds.find((o) => (S.misses[o.realm] || 0) >= I.pityMisses);
  if (!chosen) chosen = weightedPick(odds, (o) => o.share || 0.0001);
  for (const o of odds) S.misses[o.realm] = o.realm === chosen.realm ? 0 : o.share >= I.pityShare ? (S.misses[o.realm] || 0) + 1 : S.misses[o.realm] || 0;
  return spawnEgg(chosen.realm);
}
function spawnEgg(r) {
  if (!S.nests[r]) { S.nests[r] = clock.ms(); S.tiers[r] = 1; }
  S.guardians[r] = { name: defaultSpiritName(r), arrivedAt: clock.ms(), bonus: 0, form: null, prestige: 0 };
  S.incenseUsed = sum(S.log, (e) => e.incense);
  return r;
}
function buildNest(r) { if (!canBuild(r)) return false; S.nests[r] = clock.ms(); S.tiers[r] = 1; const a = tryAttract(); persist(); checkFeats(); return { arrived: a }; }
function tierInfo(r) { const tiers = C.buildingTiers || []; const cur = S.tiers[r] || 0; return { cur, curT: tiers.find((t) => t.tier === cur), next: tiers.find((t) => t.tier === cur + 1) }; }
function canUpgrade(r) { const { next } = tierInfo(r); return !!(S.nests[r] && next && lifetimeEssence(r) >= next.essence && goldNow() >= next.gold); }
function upgradeBuilding(r) { const { next } = tierInfo(r); if (!canUpgrade(r)) return false; S.goldSpent += next.gold; S.tiers[r] = next.tier; persist(); return true; }
/* shown to the player as "Transcend" */ function prestige(r) { const g = S.guardians[r]; if (!g || guardianStage(r).n < 5) return false; g.prestige = (g.prestige || 0) + 1; g.arrivedAt = clock.ms(); g.bonus = 0; g.form = null; persist(); return true; }
const sumTiers = () => sum(Object.values(S.tiers));

/* ---------- cultivation ---------- */
const statOf = (r) => Math.floor(Math.sqrt(lifetimeEssence(r) / 2));
function auraOf(days = 10) {
  const since = addDays(clock.today(), -days + 1), per = {};
  for (const e of actLog()) if (e.realm && e.day >= since) per[e.realm] = (per[e.realm] || 0) + (e.essence || 0);
  const tot = sum(Object.values(per)); if (!tot) return null;
  const top = Object.keys(per).sort((a, b) => per[b] - per[a]);
  return { top: top[0], second: top[1] || top[0], mix: top.slice(0, 2), strength: Math.min(1, tot / 300) };
}
const bondOf = (r) => (S.guardians[r] ? Math.min(5, Math.floor(guardianEssence(r) / 400)) : 0);
const marks = () => Object.keys(S.guardians).filter((r) => guardianStage(r).n >= 4).map((r) => ({ realm: r, text: getPath(`marks.${creatureOf(r)}`) || "a mark" }));
function bodyLooks() {
  const t = clock.today();
  let weeks = 0; for (let w = 0; w < 24; w++) { const start = addDays(weekKey(t), -7 * w); const end = addDays(start, 6); if (S.log.filter((e) => isActivity(e) && e.realm === "body" && e.day >= start && e.day <= end).length >= 3) weeks++; }
  const builds = C.bodyBuilds || ["Average"]; const build = builds[Math.min(builds.length - 1, Math.floor(weeks / (C.bodyBuildWeeks || 6)))];
  const since = addDays(t, -6);
  const restN = S.log.filter((e) => e.kind === "ritual" && ["wake", "screens"].includes(e.ref) && e.day >= since).length;
  const cookN = S.log.filter((e) => e.realm === "nourish" && isActivity(e) && e.day >= since).length;
  return { build, eyes: restN >= 8 ? "bright eyes, a soft glow" : restN <= 2 ? "a bit tired" : "rested", color: cookN >= 5 ? "a warm, healthy color" : "normal color", health: Math.min(100, cookN * 14) };
}
function rankReq(n) { return (C.ranks || [])[n] || null; }
function rankEligible(n = (S.profile.rank || 0) + 1) {
  const rq = rankReq(n); if (!rq) return { ok: false, rq: null };
  const need = Math.min(rq.realms, chosenRealms().length);
  const have = chosenRealms().filter((r) => lifetimeEssence(r) >= rq.essence).length;
  const trial = !rq.trial || trialMet();
  return { ok: have >= need && trial, rq, need, have, trial };
}
function trialMet() {
  const since = addDays(clock.today(), -6), focus = S.profile.focus || [];
  if (!focus.length) return false;
  return focus.every((r) => actLog().filter((e) => e.realm === r && e.day >= since).length >= 3);
}
function breakthrough() { const el = rankEligible(); if (!el.ok) return false; S.profile.rank = el.rq.n; persist(); checkFeats(); return el.rq; }
let hintedRank = -1;
function checkBreakthroughHint() { const el = rankEligible(); if (el.ok && hintedRank !== S.profile.rank) { hintedRank = S.profile.rank; UI_QUEUE.push({ type: "toast", text: msg("breakthrough.ready"), ms: 5000 }); } }

/* ---------- feats ---------- */
const FEAT = (id) => (C.feats || []).find((f) => f.id === id);
function featChecks() {
  const t = clock.today(), wk = weekKey(), mo = monthKey(), A = actLog();
  const weekE = A.filter((e) => e.day >= wk), monthE = A.filter((e) => e.day.startsWith(mo));
  const days7 = [...Array(7)].map((_, i) => addDays(t, -i));
  const gaps = (() => { const ds = [...activeDaySet()].sort(); for (let i = 1; i < ds.length; i++) if (dayDiff(ds[i - 1], ds[i]) >= 15) { const after = A.filter((e) => e.day >= ds[i]).length; if (after >= 3) return true; } return false; })();
  const todayRealms = new Set(entriesOn(t).map((e) => e.realm).filter(Boolean));
  const fri = addDays(wk, 4), sat = addDays(wk, 5);
  const winsToday = new Set(entriesOn(t).map((e) => e.window).filter(Boolean));
  return {
    firstLight: days7.every((d) => ritualEntry("wake", d)),
    ironWeek: weekE.filter((e) => (e.kind === "ritual" && e.ref === "gym") || e.kind === "workout").length >= 4,
    hearthMonth: monthE.filter((e) => e.kind === "ritual" && e.ref === "cook").length >= 20,
    cleanExit: !!(ritualEntry("screens", fri) && ritualEntry("screens", sat)),
    scholarsHundred: A.filter((e) => e.kind === "lesson").length >= 100,
    untouchedCoin: S.treasury.noSpend.filter((d) => d.startsWith(mo)).length >= 7,
    bridgeBuilder: new Set(weekE.filter((e) => e.kind === "contact").map((e) => e.ref)).size >= 5,
    comeback: gaps,
    balancedSoul: todayRealms.size >= Math.min(6, chosenRealms().length) && todayRealms.size > 0 && chosenRealms().length > 1,
    firstNest: Object.keys(S.nests).length >= 1,
    firstHatch: Object.keys(S.guardians).some((r) => guardianStage(r).n >= 2),
    rooted: S.rituals.some((r) => A.filter((e) => e.kind === "ritual" && e.ref === r.id).length >= 66),
    deepFocus: A.filter((e) => e.kind === "focus").length >= 10,
    bossSlayer: Object.values(S.weekly).some((w) => w.result === "won"),
    campaignDone: S.campaigns.some((c) => c.defeated),
    purifier: S.shadows.some((s) => s.tamed),
    collector: Object.keys(S.caught).length >= 10,
    allWindows: winsToday.size >= windowsList().length && windowsList().length >= 6,
    seasonDevotion: monthE.filter((e) => e.realm === seasonRealm()).length >= 15,
    breakthrough: (S.profile.rank || 0) >= 1,
    legendary: Object.keys(S.guardians).some((r) => guardianStage(r).n >= 5),
  };
}
function awardFeat(id) {
  const f = FEAT(id); if (!f || S.feats[id]) return;
  S.feats[id] = clock.today();
  const rw = f.reward || {};
  if (rw.shards) S.featShards += rw.shards;
  if (rw.chest) S.chests += rw.chest;
  if (rw.title) S.inventory.titles.push(rw.title);
  if (rw.decor) S.inventory.decor.push(rw.decor);
  UI_QUEUE.push(f.rare ? { type: "scene", kind: "feat", feat: id } : { type: "toast", text: msg("feat.earned", { feat: f.name }) + rewardText(rw), ms: 5000 });
}
const rewardText = (rw) => { const p = []; if (rw.shards) p.push(`${rw.shards} shard${rw.shards > 1 ? "s" : ""}`); if (rw.chest) p.push("a chest"); if (rw.title) p.push(`title "${rw.title}"`); if (rw.decor) p.push(decorName(rw.decor)); return p.length ? " " + p.join(", ") + "." : ""; };
function checkFeats() { const c = featChecks(); for (const [id, ok] of Object.entries(c)) if (ok && !S.feats[id]) awardFeat(id); }

/* ---------- chests, shop, decor ---------- */
const decorName = (id) => (C.decorNames || {})[id] || id;
function openChest() {
  if (S.chests <= 0) return null;
  S.chests--;
  const L = C.chestLoot; const kind = weightedPick(Object.keys(L.weights), (k) => L.weights[k]);
  let res;
  if (kind === "decor") { const d = pick(C.decorDrops); S.inventory.decor.push(d); res = { kind, text: msg("chest.decor", { item: decorName(d) }) }; }
  else if (kind === "lore") { const sp = pick(C.minorSpirits); S.inventory.lore.push(sp.id); res = { kind, text: msg("chest.lore", { lore: sp.lore }) }; }
  else if (kind === "look") { const opts = ["auburn", "blond", "black", "silver"].filter((h) => !S.inventory.looks.includes(h)); if (opts.length) { const h = pick(opts); S.inventory.looks.push(h); res = { kind, text: msg("chest.look", { item: h + " hair dye" }) }; } }
  if (!res) { const g = Math.round(L.gold[0] + Math.random() * (L.gold[1] - L.gold[0])); lootEntry("Chest", g); res = { kind: "gold", text: msg("chest.gold", { gold: g }) }; }
  persist(); return res;
}
const discount = () => sum(powerFx("shopDiscount"), (f) => f.pct);
const priceOf = (it) => Math.round(it.price * (1 - discount()));
const owned = (it) => (it.kind === "decor" ? S.inventory.decor.includes(it.id) : it.kind === "outfit" ? S.inventory.outfits.includes(it.id) : it.kind === "look" ? S.inventory.looks.includes((it.look || {}).hair) : S.inventory.skins.includes(it.id));
function buyItem(id) {
  const it = (C.shop || []).find((x) => x.id === id); if (!it) return false;
  if ((S.tiers.wealth || 0) < it.tier || goldNow() < priceOf(it)) return false;
  if (it.kind !== "decor" && owned(it)) return false;
  S.goldSpent += priceOf(it);
  if (it.kind === "decor") S.inventory.decor.push(it.id); else if (it.kind === "outfit") S.inventory.outfits.push(it.id); else if (it.kind === "look") S.inventory.looks.push(it.look.hair); else S.inventory.skins.push(it.id);
  persist(); return true;
}

/* ---------- minor spirits & encounters ---------- */
const MINOR = (id) => (C.minorSpirits || []).find((m) => m.id === id);
function encountersToday() { return S.encDay[clock.today()] || 0; }
function rollEncounter(realm, rnd = Math.random) {
  if (encountersToday() >= (C.encountersPerDay || 2) || rnd() > (C.encounterChance || 0.15)) return null;
  const pool = (C.minorSpirits || []).filter((m) => m.trigger === "realm" && (!realm || m.realm === realm));
  if (!pool.length) return null;
  const m = weightedPick(pool, (x) => (C.rarityWeights || {})[x.rarity] || 1, rnd);
  S.encDay[clock.today()] = encountersToday() + 1;
  return m.id;
}
function catchSpirit(id, how = "caught") {
  const m = MINOR(id); if (!m) return;
  const c = S.caught[id] || { n: 0, first: clock.today() }; c.n++; S.caught[id] = c;
  UI_QUEUE.push({ type: "toast", text: msg(how === "moment" ? "encounter.moment" : "encounter.caught", { spirit: m.name }), ms: 4500 });
}
function catchMoments(e) {
  const d = new Date(e.t), h = d.getHours(), capped = encountersToday() >= (C.encountersPerDay || 2);
  const once = (id) => !S.caught[id];
  const tryM = (id, chance) => { if (!capped && Math.random() < chance) { S.encDay[clock.today()] = encountersToday() + 1; catchSpirit(id, "moment"); } };
  if (e.kind === "ritual" && e.ref === "wake" && h < 7) tryM("sparrow", 0.35);
  if (e.kind === "ritual" && e.ref === "screens" && e.window === "moonward") tryM("nightwisp", 0.3);
  if (e.kind === "lesson") tryM("mite", 0.4);
  if (e.kind === "focus") tryM("lampfly", 0.3);
  if (e.kind === "practice") tryM(Math.random() < 0.6 ? "lotuskoi" : "candle", 0.35);
  if ([0, 6].includes(d.getDay()) && e.realm === "wander") tryM("pathmoth", 0.4);
  if (e.realm === "rest" && isFullMoon(e.t) && once("moonhare")) tryM("moonhare", 0.5);
  const st = streak();
  if (st >= 7 && once("starfox")) catchSpirit("starfox", "moment");
  if (st >= 30 && once("phoenixchick")) catchSpirit("phoenixchick", "moment");
}
const spiritHome = (id) => { const m = MINOR(id); return m && S.guardians[m.realm] && guardianStage(m.realm).n >= 2 ? buildingName(m.realm) : "Bestiary hub"; };

/* ---------- shadows ---------- */
const SHADOW_T = (id) => (C.shadows || []).find((s) => s.id === id);
function addShadow(tplId, customName) {
  const t = SHADOW_T(tplId) || { id: "custom", vice: customName, name: (customName || "Nameless") + " shade", realm: "inner", tamed: "Companion", allowance: "One planned exception a week", dims: "A grey haze settles" };
  S.shadows.push({ id: uid(), tpl: t.id, vice: t.vice || customName, name: t.name, realm: t.realm, tamedName: t.tamed, allowance: t.allowance, dims: t.dims, level: 0, pending: 0, feeds: [], zeroSince: clock.today(), tamed: false, trial: null });
  persist();
}
function feedShadow(id) {
  const s = S.shadows.find((x) => x.id === id); if (!s) return;
  s.feeds.push(clock.today());
  if (s.trial) { s.trial = null; }
  if (s.tamed) {
    const wk = weekKey(), n = s.feeds.filter((d) => d >= wk).length;
    if (n > 1) { const overWeeks = [0, 1, 2].filter((w) => s.feeds.filter((d) => d >= addDays(wk, -7 * w) && d < addDays(wk, -7 * w + 7)).length > 1).length; if (overWeeks >= (C.shadowRules.wildWeeks || 3)) { s.tamed = false; UI_QUEUE.push({ type: "toast", text: msg("shadow.wild", { tamed: s.tamedName }), ms: 5000 }); } }
    persist(); return;
  }
  s.pending++;
  const per = (C.shadowRules.feedsPerLevel || {})[S.settings.difficulty] || 1;
  if (s.pending >= per) { s.pending = 0; s.level = Math.min(C.shadowRules.maxLevel || 5, s.level + 1); }
  s.zeroSince = s.level === 0 ? s.zeroSince : null;
  UI_QUEUE.push({ type: "toast", text: msg("shadow.fed", { shadow: s.name }) });
  persist();
}
const feedShadowByTpl = (tpl) => { const s = S.shadows.find((x) => x.tpl === tpl); if (s) feedShadow(s.id); };
function evalShadows() {
  const yday = addDays(clock.today(), -1);
  if (!S.shadowEval) { S.shadowEval = yday; return; }
  if (S.shadowEval >= yday) return;
  const push = hasPower("inner3") ? 2 : 1;
  for (let d = addDays(S.shadowEval, 1); d <= yday; d = addDays(d, 1)) {
    const good = entriesOn(d).length >= 2;
    for (const s of S.shadows) {
      if (s.tamed) continue;
      const fedThatDay = s.feeds.includes(d);
      if (good && !fedThatDay && s.level > 0) { s.level = Math.max(0, s.level - push); if (s.level === 0) s.zeroSince = d; }
      if (s.level === 0 && !s.zeroSince) s.zeroSince = d;
    }
  }
  S.shadowEval = yday; persist();
}
const shadowReady = (s) => !s.tamed && !s.trial && s.level === 0 && s.zeroSince && dayDiff(s.zeroSince, clock.today()) >= (C.shadowRules.pureDays || 30);
function startTrial(id) { const s = S.shadows.find((x) => x.id === id); if (s && shadowReady(s)) { s.trial = { start: clock.today() }; persist(); } }
function trialProgress(s) { return s.trial ? Math.min(C.shadowRules.trialDays || 7, dayDiff(s.trial.start, clock.today())) : 0; }
function finishTrial(id) {
  const s = S.shadows.find((x) => x.id === id); if (!s || !s.trial || trialProgress(s) < (C.shadowRules.trialDays || 7)) return false;
  s.trial = null; s.tamed = true; catchSpirit("shadowpup", "moment");
  UI_QUEUE.push({ type: "toast", text: msg("shadow.tamed", { shadow: s.name, tamed: s.tamedName, allowance: s.allowance }), ms: 6000 });
  persist(); checkFeats(); return true;
}
const maxShadow = () => Math.max(0, ...S.shadows.filter((s) => !s.tamed).map((s) => s.level));

/* ---------- weekly boss ---------- */
function weekXP(wk) { const end = addDays(wk, 6); return sum(S.log.filter((e) => e.kind !== "loot" && e.day >= wk && e.day <= end), (e) => e.xp); } // debug XP counts, so the debug panel can test bosses
function bossFor(wk = weekKey()) {
  if (!S.weekly[wk]) {
    const prev = [1, 2, 3].map((i) => weekXP(addDays(wk, -7 * i))).filter((x) => x > 0);
    const avg = prev.length ? sum(prev) / prev.length : 400;
    const diff = ((C.difficulty || {})[S.settings.difficulty] || { bossHp: 1 }).bossHp;
    const names = C.bossNames || ["Boss"];
    S.weekly[wk] = { boss: names[hashStr(wk) % names.length], hp: Math.max(300, Math.round(avg * 0.9 * diff / 10) * 10), result: null };
  }
  return S.weekly[wk];
}
const damageMult = () => 1 + 0.03 * sumTiers() + 0.05 * (S.profile.rank || 0);
const bossDamage = (wk = weekKey()) => Math.round(weekXP(wk) * damageMult());
function resolveBosses() {
  const cur = weekKey();
  for (const [wk, b] of Object.entries(S.weekly)) {
    if (wk >= cur || b.result) continue;
    const dmg = bossDamage(wk); b.dealt = dmg;
    b.result = dmg >= b.hp ? "won" : "lost";
    if (b.result === "won") { S.chests++; UI_QUEUE.push({ type: "toast", text: msg("boss.won", { boss: b.boss }), ms: 5000 }); }
    else if (dmg > 0) UI_QUEUE.push({ type: "toast", text: msg("boss.lost", { boss: b.boss, xp: weekXP(wk) }), ms: 5000 });
  }
  bossFor(cur); checkFeats(); persist();
}

/* ---------- tools & unlocking ---------- */
const TOOL = (id) => (C.tools || []).find((t) => t.id === id);
function toolUnlocked(id) {
  const t = TOOL(id); if (!t) return false;
  const o = S.unlocks[id]; if (o === true) return true; if (o === false) return false;
  if ((t.days || 0) === 0) return true;
  const realm = REALM_IDS().find((r) => R(r).tool === id);
  if (realm && S.nests[realm]) return true;
  return activeDays() >= t.days;
}
const toolHidden = (id) => !!S.settings.hidden[id];

/* ---------- night lock ---------- */
function nightLocked() {
  if (S.nightLockOff || clock.ms() < S.escapeUntil || !S.introDone) return false;
  const N = S.settings.night, h = clock.now().getHours();
  if (h < N.wake || h >= N.hardLock) return true;
  const s = ritualEntry("screens");
  return !!(s && h >= N.checkInAfter && new Date(s.t).getHours() >= N.checkInAfter);
}

/* ---------- capture: suggest where things belong ---------- */
const CAPTURE_HINTS = [
  [/\b(milk|eggs|bread|buy|grocer|onion|rice|chicken|apples?|cheese)\b/i, "groceries"], [/\b(idea|sketch|draw|campaign idea|d&d|npc)\b/i, "idea"],
  [/\b(call|text|message|birthday|visit|mom|dad|friend)\b/i, "kin"], [/\b(gym|run|walk|lift|workout|stretch)\b/i, "body"],
  [/\b(cook|recipe|dinner|meal|lunch)\b/i, "nourish"], [/\b(read|book|course|learn|study|lesson)\b/i, "mind"], [/\b(pay|bill|budget|save|invest|bank)\b/i, "wealth"],
  [/\b(spanish|german|español|vocab)\b/i, "voices"], [/\b(sleep|bed|nap)\b/i, "rest"], [/\b(feel|felt|today was|journal|worried|grateful)\b/i, "journal"],
];
function captureHint(text) { for (const [re, k] of CAPTURE_HINTS) if (re.test(text)) return k; return "order"; }
