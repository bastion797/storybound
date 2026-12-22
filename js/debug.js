"use strict";
/* =================== Debug drawer =================== */
let debugOpen = false, wipeArmed = false, dbgRealm = "body";
function openDebug(on) { debugOpen = on; try { sessionStorage.setItem("liferpg.debug", on ? "1" : ""); } catch (e) {} renderDebug(); }
function dbgPush(o) { S.log.push({ id: uid(), t: clock.ms(), day: clock.today(), kind: "debug", label: "debug", realm: null, xp: 0, essence: 0, gold: 0, incense: 0, ...o }); }
function setClockTo(dateKey, hhmm) { const [h, m] = hhmm.split(":").map(Number), t = new Date(dateKey + "T00:00:00"); t.setHours(h, m, 0, 0); clock.offset = t.getTime() - Date.now(); persist(); render(); }
function fakeDays(from, to, p) {
  const today = clock.today();
  for (let b = from; b >= to; b--) { const day = addDays(today, -b);
    for (const r of S.rituals) if (Math.random() < p) { const [h, m] = r.time.split(":").map(Number), d = new Date(day + "T00:00:00"); d.setHours(h, m + Math.floor(Math.random() * 20)); S.log.push({ id: uid(), t: d.getTime(), day, kind: "ritual", ref: r.id, label: r.label, realm: r.realm, xp: r.xp, essence: r.xp, gold: Math.round(r.xp / 2), incense: r.xp }); } }
  S.log.sort((a, b) => a.t - b.t);
}
function makePreset(kind) {
  const keep = { realms: S.realms, profile: S.profile, introDone: S.introDone, nightLockOff: S.nightLockOff, name: S.name, mantras: S.mantras, rituals: S.rituals, settings: S.settings };
  S = Object.assign(defaultState(), keep); clock.offset = 0; lastDay = null;
  if (kind === "twoweeks") fakeDays(14, 1, 0.75);
  if (kind === "returning") fakeDays(30, 15, 0.6);
  if (kind === "month") { fakeDays(40, 1, 0.8); for (const r of ["body", "rest", "nourish"].filter((x) => S.realms[x])) { S.nests[r] = clock.ms(); S.tiers[r] = 1; spawnEgg(r); S.guardians[r].bonus = 420; } S.chests = 2; }
  persist(); render(); toast({ fresh: "Fresh start, day 1.", twoweeks: "Loaded: two weeks in.", returning: "Loaded: back after 14+ quiet days.", month: "Loaded: a month in, three young guardians." }[kind]);
}
function renderDebug() {
  const root = $("#debugRoot");
  if (!debugOpen || !S) { root.innerHTML = ""; return; }
  const g = S.guardians[dbgRealm], nx = g ? nextStageFor(guardianEssence(dbgRealm)) : null;
  const log = [...S.log].reverse().slice(0, 40).map((e) => { const d = new Date(e.t); return `${e.day} ${pad(d.getHours())}:${pad(d.getMinutes())} ${e.kind.padEnd(8)} ${(e.realm || "-").padEnd(7)} +${e.xp}xp +${e.essence}es +${e.gold}g${e.pend ? " (waiting: +" + e.pend.xp + "xp)" : ""}${e.window ? " [" + e.window + "]" : ""} ${e.label || ""}`; }).join("\n");
  root.innerHTML = `<button class="dbg-pill" data-act="dbgClose">Close debug</button><div id="debug">
    <div class="px" style="font-size:16px;color:#e08a72">Debug · v${VERSION}</div><div class="small muted">Tap the version label 5 times or add #debug to reopen.</div><div class="small muted">Tilt sensor: ${tilt.n ? `${tilt.src}, ${tilt.n} readings, x ${tilt.x.toFixed(2)} y ${tilt.y.toFixed(2)}` : tilt.on ? "listening, no readings yet" : "off"}</div>
    <h3>Clock</h3><div>In-app: <span class="clock">${esc(clock.today())} ${esc(clock.hhmm())}</span> (${esc(clock.part())})${clock.offset ? " · shifted" : ""}</div>
    <div class="row"><input type="time" id="dbgTime" value="${clock.hhmm()}"><button class="btn sm" data-act="dbgSetTime">Set</button><button class="btn sm" data-act="dbgReal">Real time</button></div>
    <div class="row">${[["-86400000", "−1 day"], ["3600000", "+1 h"], ["86400000", "+1 day"], ["432000000", "+5 days"], ["604800000", "+7 days"], ["1209600000", "+14 days"]].map(([ms, l]) => `<button class="btn ghost sm" data-act="dbgShift" data-arg="${ms}">${l}</button>`).join("")}</div>
    <div class="row">${["06:45", "12:30", "15:30", "18:30", "20:30", "21:50", "23:30"].map((t) => `<button class="btn ghost sm" data-act="dbgAt" data-arg="${t}">${t}</button>`).join("")}</div>
    <label class="row"><input type="checkbox" data-chg="dbgNight" ${S.nightLockOff ? "" : "checked"}> Night lock on (${nightLocked() ? "locked" : "open"})</label>
    <h3>Realm</h3><div class="row"><select data-chg="dbgRealm">${REALM_IDS().map((k) => `<option value="${k}" ${k === dbgRealm ? "selected" : ""}>${esc(R(k).name)}</option>`).join("")}</select><span class="muted">${lifetimeEssence(dbgRealm)} es · ${S.nests[dbgRealm] ? "nest t" + (S.tiers[dbgRealm] || 1) : "no nest"} · ${g ? guardianStage(dbgRealm).name : "no guardian"}</span></div>
    <div class="row"><span class="small">Littlespring note:</span><button class="btn ghost sm" data-act="dbgLs" data-arg="workout">workout</button><button class="btn ghost sm" data-act="dbgLs" data-arg="sleep">sleep</button><button class="btn ghost sm" data-act="dbgLs" data-arg="cook">cooked</button></div>
    <div class="row"><button class="btn ghost sm" data-act="dbgEss" data-arg="50">+50 es</button><button class="btn ghost sm" data-act="dbgEss" data-arg="500">+500 es</button><button class="btn ghost sm" data-act="dbgNest" ${S.nests[dbgRealm] ? "disabled" : ""}>Nest</button><button class="btn ghost sm" data-act="dbgEgg" ${g ? "disabled" : ""}>Egg</button><button class="btn sm" data-act="dbgGrow" ${g && nx ? "" : "disabled"}>${g && nx ? "→ " + nx.name : "Grow"}</button></div>
    <div class="row"><button class="btn ghost sm" data-act="dbgIncense">Fill incense</button><span class="muted">${Math.min(incenseNow(), incenseCap())}/${incenseCap()} · ${incenseStatus()}</span></div>
    <h3>Give</h3><div class="row"><button class="btn ghost sm" data-act="dbgXP" data-arg="250">+250 XP</button><button class="btn ghost sm" data-act="dbgLevel">Level up</button><button class="btn ghost sm" data-act="dbgGold">+500 gold</button><button class="btn ghost sm" data-act="dbgShards">+5 shards</button><button class="btn ghost sm" data-act="dbgChest">+1 chest</button></div>
    <div class="row"><select id="dbgFeat">${(C.feats || []).map((f) => `<option value="${f.id}">${esc(f.name)}${S.feats[f.id] ? " ✓" : ""}</option>`).join("")}</select><button class="btn ghost sm" data-act="dbgFeat">Grant feat</button><button class="btn ghost sm" data-act="dbgCatch">Catch random spirit</button></div>
    <h3>Shadows & bosses</h3><div class="row"><button class="btn ghost sm" data-act="dbgShadowUp">All shadows +1</button><button class="btn ghost sm" data-act="dbgShadowPure">Make shadows ready to purify</button><button class="btn ghost sm" data-act="dbgTrial">Finish trials</button><button class="btn ghost sm" data-act="dbgBoss">Win this week's boss</button></div>
    <h3>Campfire day</h3><div class="row"><button class="btn sm" data-act="dbgGather">Gather now (${pendingCount()} waiting)</button><button class="btn ghost sm" data-act="dbgAway">Pretend 6 h away (quiet)</button><button class="btn ghost sm" data-act="dbgNewPlan">Reset today's board</button><label class="row"><input type="checkbox" data-chg="dbgQuiet" ${S.settings.quietMode ? "checked" : ""}> Quiet mode</label></div>
    <div class="row"><button class="btn ghost sm" data-act="dbgCamp" data-arg="300">Camp: sapling</button><button class="btn ghost sm" data-act="dbgCamp" data-arg="1500">Camp: Hearth-Tree</button></div>
    <div class="row"><span class="small">Village preview (not saved):</span>${[[0, "mine"], [1, "sprout"], [2, "sapling"], [3, "young"], [4, "hearth"], [5, "full"]].map(([t, l]) => `<button class="btn ${FOLK_DEMO === t ? "" : "ghost"} sm" data-act="dbgFolk" data-arg="${t}">${l}</button>`).join("")}</div>
    <h3>Energy today</h3><div class="row">${["", "low", "okay", "good"].map((e) => `<button class="btn ${energyToday() === e ? "" : "ghost"} sm" data-act="dbgEnergy" data-arg="${e}">${e || "unset"}</button>`).join("")}</div>
    <h3>Unlocks & intro</h3><div class="row"><button class="btn ghost sm" data-act="dbgUnlockAll">Unlock every tool</button><button class="btn ghost sm" data-act="dbgAutoUnlock">Back to automatic</button><button class="btn ghost sm" data-act="redoIntro">Redo intro</button><button class="btn ghost sm" data-act="dbgSkipIntro">Skip intro (sample)</button></div>
    <h3>Presets</h3><div class="row"><button class="btn ghost sm" data-act="dbgPreset" data-arg="fresh">Day 1</button><button class="btn ghost sm" data-act="dbgPreset" data-arg="twoweeks">Two weeks in</button><button class="btn ghost sm" data-act="dbgPreset" data-arg="month">A month in</button><button class="btn ghost sm" data-act="dbgPreset" data-arg="returning">Back after 14 quiet days</button></div>
    <div class="row"><button class="btn sm" style="background:#b5654f;color:#fff" data-act="dbgWipe">${wipeArmed ? "Tap again to erase everything" : "Reset everything"}</button></div>
    <h3>Log <span class="muted">(${S.log.length} · ${totalXP()} XP · ${goldNow()} gold · streak ${streak()})</span></h3><div class="log">${esc(log) || "(empty)"}</div></div>`;
}
Object.assign(ACT, {
  dbgClose: () => openDebug(false),
  dbgFolk: (t) => { FOLK_DEMO = Number(t); S.tab = "home"; S.sub = null; ACT.village(); },
  dbgSetTime: () => setClockTo(clock.today(), $("#dbgTime").value || "12:00"),
  dbgReal: () => { clock.offset = 0; persist(); render(); },
  dbgShift: (ms) => { clock.offset += Number(ms); persist(); render(); },
  dbgAt: (t) => setClockTo(clock.today(), t),
  dbgEss: (n) => { dbgPush({ realm: dbgRealm, essence: Number(n) }); persist(); render(); },
  dbgNest: () => { S.nests[dbgRealm] = clock.ms(); S.tiers[dbgRealm] = 1; persist(); render(); },
  dbgEgg: () => { spawnEgg(dbgRealm); persist(); render(); UI_QUEUE.push({ type: "scene", kind: "arrive", realm: dbgRealm }); flushQueue(); },
  dbgGrow: () => { const n = nextStageFor(guardianEssence(dbgRealm)); if (!n) return; S.guardians[dbgRealm].bonus += n.at - guardianEssence(dbgRealm); persist(); render(); UI_QUEUE.push({ type: "scene", kind: "stage", realm: dbgRealm }); flushQueue(); },
  dbgIncense: () => { dbgPush({ incense: Math.max(0, incenseCap() - incenseNow()) }); const r = tryAttract(); persist(); render(); if (r) { UI_QUEUE.push({ type: "scene", kind: "arrive", realm: r }); flushQueue(); } else toast("Full. " + msg("incense." + incenseStatus())); },
  dbgXP: (n) => { dbgPush({ xp: Number(n) }); persist(); render(); },
  dbgLevel: () => { const xp = totalXP(); dbgPush({ xp: xpForLevel(levelOf(xp) + 1) - xp }); persist(); render(); },
  dbgGold: () => { dbgPush({ gold: 500 }); persist(); render(); },
  dbgShards: () => { S.featShards += 5; persist(); render(); },
  dbgChest: () => { S.chests++; persist(); render(); },
  dbgFeat: () => { awardFeat($("#dbgFeat").value); persist(); render(); },
  dbgCatch: () => { catchSpirit(pick(C.minorSpirits).id); persist(); render(); },
  dbgShadowUp: () => { S.shadows.forEach((s) => { if (!s.tamed) { s.level = Math.min(5, s.level + 1); s.zeroSince = null; } }); persist(); render(); },
  dbgShadowPure: () => { S.shadows.forEach((s) => { s.level = 0; s.zeroSince = addDays(clock.today(), -31); s.trial = null; }); persist(); render(); },
  dbgTrial: () => { S.shadows.forEach((s) => { if (s.trial) s.trial.start = addDays(clock.today(), -8); }); persist(); render(); },
  dbgBoss: () => { const b = bossFor(); dbgPush({ xp: Math.ceil(b.hp / damageMult()) + 5 }); clock.offset += 7 * 86400000; lastDay = null; persist(); render(); toast("Jumped a week ahead to resolve it."); },
  dbgEnergy: (e) => { if (e) S.energyByDay[clock.today()] = e; else delete S.energyByDay[clock.today()]; persist(); render(); },
  dbgUnlockAll: () => { for (const t of C.tools) S.unlocks[t.id] = true; persist(); render(); },
  dbgAutoUnlock: () => { S.unlocks = {}; persist(); render(); },
  dbgSkipIntro: () => { const st = introState(); st.name = st.name || "Tester"; st.focus = chosenRealms().slice(0, 3); st.sleep = "00:30"; st.wake = "08:30"; finishIntro("okay"); toast("Intro filled with sample answers."); },
  dbgPreset: (k) => makePreset(k),
  dbgGather: () => { const o = gather(); if (!o) return toast("Nothing waiting."); render(); flushQueue(); },
  dbgAway: () => { const d = clock.today(), t = clock.ms(); S.opens[d] = [t - 6 * 3600000, ...(S.opens[d] || []).filter((x) => x < t - 6 * 3600000)]; persist(); render(); toast(`Longest quiet stretch now ${quietHours().toFixed(1)} h.`); },
  dbgNewPlan: () => { delete S.plans[clock.today()]; persist(); render(); },
  dbgCamp: (n) => { const need = Number(n) - sum(REALM_IDS(), (r) => lifetimeEssence(r)); if (need > 0) dbgPush({ realm: chosenRealms()[0], essence: need }); persist(); render(); },
  dbgWipe: () => { if (!wipeArmed) { wipeArmed = true; renderDebug(); setTimeout(() => { wipeArmed = false; renderDebug(); }, 3000); return; } wipeArmed = false; storage.wipe(); S = defaultState(); clock.offset = 0; lastDay = null; render(); toast("Everything erased."); },
});
CHG.dbgNight = (v, el) => { S.nightLockOff = !el.checked; persist(); render(); };
CHG.dbgRealm = (v) => { dbgRealm = v; renderDebug(); };
CHG.dbgQuiet = (v, el) => { S.settings.quietMode = el.checked; persist(); render(); };

/* pretend Littlespring wrote today's note (web only; Android reads the native copy) */
ACT.dbgLs = (k) => {
  let n = null; try { n = JSON.parse(localStorage.getItem(LINK_KEY) || "null"); } catch (e) {}
  if (!n || n.v !== 1) n = { v: 1, at: 0, days: {} };
  const d = clock.today(), f = (n.days[d] = n.days[d] || { workout: [], sleep: null, cook: [] });
  if (k === "workout") f.workout.push({ id: "dbg" + uid(), n: "Test workout", m: 30 });
  if (k === "sleep") f.sleep = { h: 7.5, bed: "23:00", wake: "06:30" };
  if (k === "cook") f.cook.push("Test recipe");
  n.at = Date.now(); localStorage.setItem(LINK_KEY, JSON.stringify(n));
  if (!linkOn()) toast("Saved the note. Turn on the Littlespring link in Settings to read it."); else checkLink();
};
