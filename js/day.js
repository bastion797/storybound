"use strict";
/* =================== The adventure day: plan, journeys, campfire (logic) ===================
   Morning: pick today's quests on the board. Day: tick things for a small spark (optional).
   Evening: tell the fire what you did, write the adventure log, gather the banked rewards. */
const CF = () => C.campfire || {};
const sparkOf = (xp) => Math.max(1, Math.round(xp * (CF().sparkShare || 0.1)));

/* ---------- banked rewards ---------- */
const pendingEntries = () => S.log.filter((e) => e.pend);
const pendingDays = () => [...new Set(pendingEntries().map((e) => e.day))].sort();
const pendingCount = () => pendingEntries().length;
const fireLit = () => clock.now().getHours() >= (CF().fireHour || 17);

/* ---------- quiet mode (opt-in): long stretches away from the app add bonus essence; opening never costs anything ---------- */
function noteOpen() {
  if (!S) return;
  const d = clock.today(), a = (S.opens[d] = S.opens[d] || []), t = clock.ms();
  if (!a.length || t - a[a.length - 1] > 60000) a.push(t);
  for (const k of Object.keys(S.opens)) if (dayDiff(k, d) > 7) delete S.opens[k];
  persist();
}
function quietHours(day = clock.today(), upTo = clock.ms()) {
  const a = (S.opens[day] || []).filter((t) => t <= upTo).sort((x, y) => x - y);
  if (!a.length) return 0;
  a.push(upTo);
  let best = 0; for (let i = 1; i < a.length; i++) best = Math.max(best, a[i] - a[i - 1]);
  return best / 3600000;
}
function quietBonusPct(day = clock.today(), upTo = clock.ms()) {
  if (!S.settings.quietMode) return 0;
  const q = CF().quiet || {};
  return Math.min(q.maxPct || 25, Math.max(0, Math.floor(quietHours(day, upTo)) - (q.freeHours || 2)) * (q.pctPerHour || 5));
}

/* ---------- gathering at the campfire ---------- */
function gather() {
  const p = pendingEntries(); if (!p.length) return null;
  const before = snapshot(), t = clock.ms(), qStart = UI_QUEUE.length;
  const out = { t, day: clock.today(), n: p.length, xp: 0, gold: 0, essence: {}, bonus: {}, spirits: [], arrived: null, days: pendingDays(), pct: 0 };
  const pct = {};
  for (const d of out.days) pct[d] = quietBonusPct(d, d === clock.today() ? t : new Date(d + "T23:59:59").getTime());
  for (const e of p) {
    const f = e.pend, m = 1 + (pct[e.day] || 0) / 100;
    e.xp = f.xp; e.gold = f.gold; e.incense = f.incense; e.essence = Math.round(f.essence * m);
    if (f.splash) e.splash = f.splash;
    if (m > 1 && e.realm && e.essence > f.essence) out.bonus[e.realm] = (out.bonus[e.realm] || 0) + e.essence - f.essence;
    if (f.chest) S.chests += f.chest;
    out.xp += f.xp; out.gold += f.gold;
    if (e.realm) out.essence[e.realm] = (out.essence[e.realm] || 0) + e.essence;
    delete e.pend; e.gathered = t;
  }
  out.pct = Math.max(0, ...Object.values(pct));
  // spirits come to the edge of the firelight
  const had = clone(S.caught);
  for (const e of p) { if (e.encounter) { catchSpirit(e.encounter); delete e.encounter; } catchMoments(e); }
  out.spirits = Object.keys(S.caught).filter((id) => (S.caught[id].n || 0) > ((had[id] || {}).n || 0));
  UI_QUEUE.splice(qStart); // the gathering scene lists them instead of separate toasts
  out.arrived = tryAttract();
  S.gathers.unshift({ ...out }); S.gathers = S.gathers.slice(0, 60);
  const after = snapshot();
  UI_QUEUE.push({ type: "scene", kind: "gather", out });
  if (after.lv > before.lv) UI_QUEUE.push({ type: "toast", text: msg("heart.levelup") + " +1 star shard.", ms: 4500 });
  for (const r of after.buildable) if (!before.buildable.includes(r)) UI_QUEUE.push({ type: "toast", text: msg("nest.ready", realmVars(r)), ms: 4500 });
  for (const m of C.streakChests || []) if (after.streak >= m && !S.streakChests[m]) { S.streakChests[m] = true; S.chests++; UI_QUEUE.push({ type: "toast", text: `${m}-day streak! A chest appeared.` }); }
  if (out.arrived) UI_QUEUE.push({ type: "scene", kind: "arrive", realm: out.arrived });
  for (const r of Object.keys(after.stages)) if (before.stages[r] && after.stages[r] > before.stages[r]) UI_QUEUE.push({ type: "scene", kind: "stage", realm: r });
  checkFeats(); checkBreakthroughHint(); persist();
  return out;
}

/* ---------- the day's plan ---------- */
const DISTANCES = () => CF().distances || [];
const distOf = (id) => DISTANCES().find((d) => d.id === id) || null;
function validPick(k) {
  const [t, id] = [k.slice(0, 1), k.slice(2)];
  if (t === "p") return !!S.rituals.find((r) => r.id === id);
  if (t === "q") { const q = S.quests.find((x) => x.id === id); return !!q && !q.entry; }
  if (t === "j") { const j = S.journeys.find((x) => x.id === id); return !!j && !j.done; }
  return false;
}
function planFor(day = clock.today()) {
  if (S.plans[day]) return S.plans[day];
  const prev = Object.keys(S.plans).filter((d) => d < day).sort().pop();
  const carry = prev ? S.plans[prev].picks.filter(validPick) : [];
  S.plans[day] = { dist: "", picks: carry, carried: carry.filter((k) => !k.startsWith("p:")), setOut: false };
  for (const k of Object.keys(S.plans)) if (dayDiff(k, day) > 30) delete S.plans[k];
  return S.plans[day];
}
const isPicked = (k) => planFor().picks.includes(k);
function togglePick(k) { const p = planFor(); if (p.picks.includes(k)) p.picks = p.picks.filter((x) => x !== k); else p.picks.push(k); persist(); }
function setDistance(id) { const d = distOf(id); if (!d) return; planFor().dist = id; S.energyByDay[clock.today()] = d.energy; persist(); }

/* one row for anything on the board: potion (habit), quest (task) or journey step (project) */
function itemOf(k) {
  const t = k.slice(0, 1), id = k.slice(2), today = clock.today();
  if (t === "p") { const r = S.rituals.find((x) => x.id === id); if (!r) return null; return { k, type: "potion", label: r.label, sub: r.cue || "", realm: r.realm, xp: r.xp, done: !!ritualEntry(id), act: "ritual", arg: id }; }
  if (t === "q") { const q = S.quests.find((x) => x.id === id); if (!q) return null; return { k, type: "quest", label: q.label, sub: q.size, realm: q.realm, xp: C.economy.questSizes[q.size] || 10, done: !!q.entry, act: "toggleQuest", arg: id, encounter: q.encounter }; }
  if (t === "j") {
    const j = S.journeys.find((x) => x.id === id); if (!j) return null;
    const doneToday = [...j.steps].reverse().find((s) => s.day === today), nx = nextStep(j);
    const s = doneToday || nx; if (!s) return null;
    return { k, type: "step", label: s.text, sub: j.name, realm: j.realm, xp: CF().stepXp || 20, done: !!doneToday, act: doneToday ? "stepUndo" : "stepDo", arg: id };
  }
  return null;
}

/* ---------- journeys (projects on the map) ---------- */
const nextStep = (j) => j.steps.find((s) => !s.entry) || null;
function addJourney({ name, realm, dest, steps, tpl = null }) {
  const j = { id: uid(), name, realm: realm || null, dest: dest || "the far side of the map", tpl, created: clock.ms(), done: null, steps: steps.filter(Boolean).map((text) => ({ text, entry: null, day: null })) };
  S.journeys.push(j); S.selJourney = j.id; persist(); return j;
}
function stepDo(jid) {
  const j = S.journeys.find((x) => x.id === jid); if (!j) return;
  const s = nextStep(j); if (!s) return;
  const e = logAction({ kind: "step", realm: j.realm, base: CF().stepXp || 20, ref: j.id, label: `${j.name}: ${s.text}` });
  s.entry = e.id; s.day = e.day;
  if (!nextStep(j)) {
    const f = logAction({ kind: "journey", realm: j.realm, base: CF().journeyXp || 100, ref: j.id, label: `Reached ${j.dest}`, silent: true });
    j.done = f.day; j.doneEntry = f.id;
    UI_QUEUE.push({ type: "toast", text: msg("day.journey_done", { journey: j.name, dest: j.dest }), ms: 5000 });
  }
  persist();
}
function stepUndo(jid) {
  const j = S.journeys.find((x) => x.id === jid); if (!j) return;
  const s = [...j.steps].reverse().find((x) => x.entry); if (!s) return;
  if (j.done && j.doneEntry) { undoEntry(j.doneEntry); j.done = null; j.doneEntry = null; }
  undoEntry(s.entry); s.entry = null; s.day = null; persist();
}

/* ---------- the village tree: it grows with your progress, and each growth makes room for more plots ----------
   You start with the plots of your focus realms. When the tree grows you choose which new plot to open, one at a time. */
function treeStage() {
  const all = CF().tree || [{ n: 1, name: "Sprout", at: 0, plots: 11 }], tot = sum(REALM_IDS(), (r) => lifetimeEssence(r));
  const g = Object.keys(S.guardians).filter((r) => guardianStage(r).n >= 2).length;
  let i = 0; all.forEach((s, k) => { if (tot >= s.at && g >= (s.guardians || 0)) i = k; });
  const next = all[i + 1] || null;
  return { ...all[i], i, tot, g, all, next, pct: next ? clamp((tot - all[i].at) / (next.at - all[i].at), 0, 1) : 1 };
}
function openPlots() { // built nests always stay; then the plots you chose; then your focus realms, while there is room
  const on = chosenRealms(), built = on.filter((r) => S.nests[r]);
  const more = [...new Set([...(S.plots || []), ...(S.profile.focus || [])])].filter((r) => on.includes(r) && !S.nests[r]);
  return [...built, ...more.slice(0, Math.max(0, treeStage().plots - built.length))];
}
const plotOpen = (r) => openPlots().includes(r);
const plotsFree = () => { const n = openPlots().length; return Math.max(0, Math.min(treeStage().plots, chosenRealms().length) - n); };
function openPlot(r) {
  if (!S.realms[r] || plotOpen(r) || plotsFree() < 1) return false;
  S.plots = [...openPlots().filter((x) => !S.nests[x]), r]; // keep what is open now, even if the focus changes later
  S.plotDay = { ...(S.plotDay || {}), [r]: clock.today() }; persist(); return true;
}
const newPlots = () => Object.keys(S.plotDay || {}).filter((r) => plotOpen(r) && dayDiff(S.plotDay[r], clock.today()) < 14);

/* ---------- the camp grows into a village ---------- */
function campStage() {
  const stages = CF().camp || [{ id: "campfire", name: "Campfire", at: 0 }];
  const tot = sum(REALM_IDS(), (r) => lifetimeEssence(r)), g = Object.keys(S.guardians).filter((r) => guardianStage(r).n >= 2).length;
  let i = 0; stages.forEach((s, k) => { if (tot >= s.at && g >= (s.guardians || 0)) i = k; });
  return { ...stages[i], i, tot, g, next: stages[i + 1] || null, stages };
}
