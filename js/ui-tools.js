"use strict";
/* =================== tool router =================== */
function renderSub(sub) {
  const f = {
    locked: () => renderLocked(sub.id), settings: renderSettings, platform: renderPlatform,
    capture: renderCapture, habits: renderHabits, focus: renderFocus, kitchen: renderKitchen, workouts: renderWorkouts, people: renderPeople,
    treasury: renderTreasury, studio: renderStudio, campaigns: renderCampaigns, watchtower: renderWatchtower, practices: renderPractices,
    chronicle: renderChronicle, sleep: renderSleep, voices: renderVoices, outings: renderOutings, challenges: renderChallenges, bestiary: renderBestiary,
    skills: renderSkills, shop: renderShop, library: renderLibrary, research: renderResearch,
  }[sub.tool];
  return f ? f(sub) : `${back()}<p>Unknown tool.</p>`;
}
const head2 = (title, sub = "") => `${back()}<h2>${esc(title)}${sub ? ` <span class="small muted">${esc(sub)}</span>` : ""}</h2>`;
const setView = (v) => { S.sub = { ...S.sub, view: v }; persist(); render(); window.scrollTo(0, 0); };
ACT.view = (v) => setView(v);
const tabsRow = (views, cur) => `<div class="seg">${views.map(([id, l]) => `<button class="${cur === id ? "on" : ""}" data-act="view" data-arg="${id}">${esc(l)}</button>`).join("")}</div>`;

/* =================== Capture inbox =================== */
function renderCapture() {
  const hintName = (h) => ({ groceries: "Groceries", idea: "Idea board", journal: "Journal" }[h] || (C.realms[h] ? R(h).name + " quest" : "Quest"));
  return `${head2("Capture inbox", S.inbox.length + " items")}<p class="small muted">Anything you capture with ＋ lands here. Each item shows where it probably belongs.</p>
    <button class="btn" data-act="capture">＋ Capture something</button>
    <div class="card list" style="margin-top:10px">${S.inbox.map((it) => `<div class="li"><div>${esc(it.text)}</div><div class="small muted">Suggested: ${esc(hintName(it.hint))}</div>
      <div class="row wrap" style="margin-top:4px"><button class="btn sm" data-act="inboxTo" data-arg="${it.id}|${it.hint}">→ ${esc(hintName(it.hint))}</button><button class="btn ghost sm" data-act="inboxTo" data-arg="${it.id}|order">Quest</button><button class="btn ghost sm" data-act="inboxTo" data-arg="${it.id}|groceries">Groceries</button><button class="btn ghost sm" data-act="inboxTo" data-arg="${it.id}|journal">Journal</button><button class="btn ghost sm" data-act="inboxTo" data-arg="${it.id}|idea">Idea</button><button class="btn ghost sm" data-act="inboxDel" data-arg="${it.id}">×</button></div></div>`).join("") || `<div class="li small muted">Empty. A clear mind.</div>`}</div>${ver()}`;
}
ACT.inboxDel = (id) => { S.inbox = S.inbox.filter((x) => x.id !== id); persist(); render(); };
ACT.inboxTo = (a) => {
  const [id, dest] = a.split("|"), it = S.inbox.find((x) => x.id === id); if (!it) return;
  S.inbox = S.inbox.filter((x) => x.id !== id);
  if (dest === "groceries") S.groceries.push({ id: uid(), text: it.text, done: false });
  else if (dest === "journal") S.journal.unshift({ id: uid(), t: clock.ms(), kind: "journal", text: it.text });
  else if (dest === "idea") { if (!S.boards.length) S.boards.push({ id: uid(), name: "Ideas", cards: [] }); S.boards[0].cards.unshift({ id: uid(), text: it.text, img: "" }); }
  else { addQuest(it.text, "small", C.realms[dest] ? dest : "order"); return; }
  persist(); render(); toast("Sorted.");
};

/* =================== Rituals & calendar (Clocktower) =================== */
function renderHabits(sub) {
  const v = sub.view || "calendar";
  let h = head2("Clocktower") + tabsRow([["calendar", "Calendar"], ["rituals", "Edit rituals"]], v);
  if (v === "calendar") {
    const f = S.calFilter || "all", today = clock.today(), start = addDays(weekKey(today), -28), counts = {};
    for (const e of actLog()) { if (f === "all" ? !["ritual", "quest"].includes(e.kind) : e.kind !== "ritual" || e.ref !== f) continue; counts[e.day] = (counts[e.day] || 0) + 1; }
    const lvl = (n) => (f === "all" ? (n >= 7 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : n ? 1 : 0) : n ? 4 : 0);
    let cells = "MTWTFSS".split("").map((x) => `<div class="h">${x}</div>`).join("");
    for (let i = 0; i < 35; i++) { const d = addDays(start, i), n = counts[d] || 0; cells += `<div class="d l${lvl(n)} ${d === today ? "today" : ""} ${d > today ? "future" : ""}" title="${d}: ${n}">${Number(d.slice(8))}</div>`; }
    h += `<div class="card"><select data-chg="calFilter" style="width:100%;margin-bottom:10px"><option value="all">Everything</option>${S.rituals.map((r) => `<option value="${r.id}" ${f === r.id ? "selected" : ""}>${esc(r.label)}</option>`).join("")}</select><div class="cal">${cells}</div>
      <div class="small muted" style="margin-top:8px">🔥 ${streak()} days in a row${hasPower("body3") ? " (Iron Will shields one missed day a week)" : ""}. Brighter means more done; a blank day is just a blank day.</div></div>
      <h2>Rooted</h2><div class="card list">${S.rituals.map((r) => { const n = actLog().filter((e) => e.kind === "ritual" && e.ref === r.id).length; return `<div class="li"><div class="row"><b class="grow">${esc(r.label)}</b><span class="small muted">${n}/66 days${n >= 66 ? " · rooted 🌳" : ""}</span></div>${bar((n / 66) * 100)}</div>`; }).join("")}</div>
      <p class="small muted">Habits took a median of about 66 days to feel automatic in one study, with a huge range (about 18–254). Slow is normal. <a href="#" data-act="research" data-arg="lally2010">Source</a></p>`;
  } else {
    h += `<p class="small muted">Write each ritual as a cue: "After X, I do Y". If-then plans reliably improve follow-through. <a href="#" data-act="research" data-arg="gollwitzer2006">Why</a></p>
      <div class="card list">${S.rituals.map((r) => `<form class="li" data-sub="saveRitual"><input type="hidden" name="id" value="${r.id}"><input type="text" name="label" value="${esc(r.label)}"><input type="text" name="cue" value="${esc(r.cue || "")}" placeholder="After…, I…">
        <div class="row wrap"><select name="realm">${realmOptions(r.realm)}</select><input type="number" name="xp" value="${r.xp}" min="5" max="60" style="width:70px"><input type="time" name="time" value="${r.time}"><button class="btn sm">Save</button><button type="button" class="btn ghost sm" data-act="delRitual" data-arg="${r.id}">Delete</button></div></form>`).join("")}</div>
      <form class="card" data-sub="addRitual" style="margin-top:8px"><b>Add a ritual</b><input type="text" name="label" placeholder="e.g. Stretch before bed" required><input type="text" name="cue" placeholder="After I brush my teeth, I stretch for 5 minutes">
        <div class="row wrap"><select name="realm">${realmOptions("order")}</select><input type="number" name="xp" value="15" min="5" max="60" style="width:70px"><input type="time" name="time" value="21:00"><button class="btn sm">Add</button></div></form>`;
  }
  return h + ver();
}
CHG.calFilter = (v) => { S.calFilter = v; persist(); render(); };
SUB.saveRitual = (d) => { const r = S.rituals.find((x) => x.id === d.id); Object.assign(r, { label: d.label, cue: d.cue, realm: d.realm, xp: Number(d.xp) || 15, time: d.time || r.time }); persist(); render(); toast("Saved."); };
SUB.addRitual = (d) => { S.rituals.push({ id: "r" + uid(), label: d.label, cue: d.cue, realm: d.realm, xp: Number(d.xp) || 15, time: d.time || "12:00" }); persist(); render(); };
ACT.delRitual = async (id) => { if (await confirmBox("Delete this ritual? Its history stays in your log.", "Delete", "Keep")) { S.rituals = S.rituals.filter((x) => x.id !== id); persist(); render(); } };

/* =================== Focus room (Observatory) =================== */
const FOCUS = { running: false, phase: "work", endAt: 0, work: 25, brk: 5, realm: "mind", label: "", sound: "none", visual: "none", timer: null, startedAt: 0 };
function renderFocus() {
  const left = FOCUS.running ? Math.max(0, FOCUS.endAt - Date.now()) : FOCUS.work * 60000;
  const mm = (ms) => `${pad(Math.floor(ms / 60000))}:${pad(Math.floor((ms % 60000) / 1000))}`;
  const company = Object.keys(S.guardians).filter((r) => guardianStage(r).n >= 2);
  return `${head2("Focus room", "Observatory")}<div class="card" style="text-align:center"><div class="small muted">${FOCUS.running ? (FOCUS.phase === "work" ? "Focusing" : "Break") : "Ready"}</div><div class="px" id="focusClock" style="font-size:54px">${mm(left)}</div>
    <div class="row wrap" style="justify-content:center">${FOCUS.running ? `<button class="btn" data-act="focusStop">Stop</button>` : `<button class="btn" data-act="focusStart">Start</button>`}<button class="btn ghost" data-act="focusFull" data-arg="calm">Calm screen</button><button class="btn ghost" data-act="focusFull" data-arg="black">Black screen</button></div></div>
    <div class="card"><div class="row wrap"><label class="small">Work <select data-chg="fWork">${[15, 25, 50, 90].map((m) => `<option ${FOCUS.work === m ? "selected" : ""}>${m}</option>`).join("")}</select> min</label><label class="small">Break <select data-chg="fBrk">${[5, 10, 15].map((m) => `<option ${FOCUS.brk === m ? "selected" : ""}>${m}</option>`).join("")}</select></label>
      <label class="small">For <select data-chg="fRealm">${realmOptions(FOCUS.realm)}</select></label></div>
      <input type="text" data-chg="fLabel" placeholder="What are you working on? (optional)" value="${esc(FOCUS.label)}" style="margin-top:6px">
      <div class="small muted" style="margin-top:8px">Ambient sound (made live, no files):</div><div class="row wrap">${["none", "rain", "brown", "fire", "forest"].map((s) => `<button class="btn sm ${FOCUS.sound === s ? "" : "ghost"}" data-act="fSound" data-arg="${s}">${s}</button>`).join("")}</div></div>
    ${company.length ? `<div class="card small">Working alongside you: ${company.map((r) => esc(S.guardians[r].name)).join(", ")}. (Focus with company — your spirits keep you company now; friends come later.)</div>` : ""}
    <p class="small muted">A finished session pays about 0.8 XP per minute to the chosen realm${hasPower("mind3") ? " (Scholar's Focus: double essence)" : ""}, and counts as verified in accountability mode.</p>
    <div class="row"><button class="btn ghost sm" data-act="open" data-arg="skills">Meridians (powers are swapped here)</button></div>${ver()}`;
}
CHG.fWork = (v) => { FOCUS.work = Number(v); render(); }; CHG.fBrk = (v) => { FOCUS.brk = Number(v); }; CHG.fRealm = (v) => { FOCUS.realm = v; }; CHG.fLabel = (v) => { FOCUS.label = v; };
ACT.focusStart = () => { FOCUS.running = true; FOCUS.phase = "work"; FOCUS.startedAt = Date.now(); FOCUS.endAt = Date.now() + FOCUS.work * 60000; startTick(); render(); if (FOCUS.sound !== "none") AMB.play(FOCUS.sound); };
ACT.focusStop = () => { FOCUS.running = false; clearInterval(FOCUS.timer); AMB.stop(); exitFull(); render(); };
ACT.fSound = (s) => { FOCUS.sound = s; if (s === "none") AMB.stop(); else AMB.play(s); render(); };
function startTick() {
  clearInterval(FOCUS.timer);
  FOCUS.timer = setInterval(() => {
    const left = FOCUS.endAt - Date.now(), txt = `${pad(Math.floor(Math.max(0, left) / 60000))}:${pad(Math.floor((Math.max(0, left) % 60000) / 1000))}`;
    for (const el of $$("#focusClock, #fullClock")) el.textContent = txt;
    if (left <= 0) {
      if (FOCUS.phase === "work") {
        const mins = FOCUS.work; FOCUS.phase = "break"; FOCUS.endAt = Date.now() + FOCUS.brk * 60000;
        logAction({ kind: "focus", realm: FOCUS.realm, base: Math.round(mins * 0.8), label: `Focus ${mins} min${FOCUS.label ? ": " + FOCUS.label : ""}` });
        try { chime(); } catch (e) {}
        if (!$("#full")) render(); else flushQueue();
      } else { FOCUS.running = false; clearInterval(FOCUS.timer); exitFull(); toast("Break's over. Another round?"); render(); }
    }
  }, 500);
}
ACT.focusFull = (mode) => {
  const d = document.createElement("div"); d.id = "full"; d.className = "full " + mode;
  d.innerHTML = `<div class="px" id="fullClock" style="font-size:72px">--:--</div><div class="small" style="opacity:.6;margin-top:10px">Tap to leave</div>`;
  d.onclick = exitFull; document.body.appendChild(d);
  if (!FOCUS.running) ACT.focusStart();
};
function exitFull() { const f = $("#full"); if (f) f.remove(); }
/* ambient sound, generated with Web Audio */
const AMB = {
  ctx: null, nodes: [], timers: [],
  stop() { this.nodes.forEach((n) => { try { n.stop ? n.stop() : n.disconnect(); } catch (e) {} }); this.nodes = []; this.timers.forEach(clearInterval); this.timers = []; },
  noise(type) {
    const ctx = this.ctx, len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (type === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; return src;
  },
  play(kind) {
    try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return toast("Sound isn't available here."); }
    this.stop(); const ctx = this.ctx, out = ctx.createGain(); out.gain.value = 0.25; out.connect(ctx.destination); this.nodes.push(out);
    if (kind === "brown") { const s = this.noise("brown"); s.connect(out); s.start(); this.nodes.push(s); }
    if (kind === "rain" || kind === "forest") { const s = this.noise("white"), hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = kind === "rain" ? 400 : 200; lp.type = "lowpass"; lp.frequency.value = kind === "rain" ? 6000 : 1200; const g = ctx.createGain(); g.gain.value = kind === "rain" ? 0.5 : 0.25; s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(out); s.start(); this.nodes.push(s); }
    if (kind === "fire") { const s = this.noise("brown"), lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 500; s.connect(lp); lp.connect(out); s.start(); this.nodes.push(s);
      this.timers.push(setInterval(() => { if (Math.random() < 0.5) return; const b = this.noise("white"), g = ctx.createGain(), t = ctx.currentTime; g.gain.setValueAtTime(0.4 * Math.random(), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); b.connect(g); g.connect(out); b.start(t); b.stop(t + 0.06); }, 140)); }
    if (kind === "forest") this.timers.push(setInterval(() => { if (Math.random() < 0.7) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime, f = 2000 + Math.random() * 1800; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.12); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2); }, 600));
  },
};
function chime() { const ctx = AMB.ctx || new (window.AudioContext || window.webkitAudioContext)(); AMB.ctx = ctx; [660, 880, 1320].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.18; o.frequency.value = f; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.7); }); }

/* =================== Garden kitchen =================== */
function renderKitchen() {
  const wk = countRitualSince("cook", weekKey()), mo = countRitualSince("cook", monthKey() + "-01"), dl = S.deliveries.filter((d) => d >= weekKey()).length;
  return `${head2("Garden kitchen")}<div class="card row"><div class="grow"><div class="px" style="font-size:26px">${wk}</div><div class="small muted">home-cooked this week · ${mo} this month (Hearth Month needs 20)</div></div>
    <button class="btn" data-act="ritual" data-arg="cook">${ritualEntry("cook") ? "✓ Cooked today" : "I cooked tonight"}</button></div>
    <h2>Groceries</h2><form class="addq" data-sub="addGrocery"><input type="text" name="text" placeholder="Add an item" required><button class="btn">Add</button></form>
    <div class="card list">${S.groceries.map((g) => `<label class="li row"><input type="checkbox" data-act="grocery" data-arg="${g.id}" ${g.done ? "checked" : ""}><span class="grow ${g.done ? "done" : ""}">${esc(g.text)}</span></label>`).join("") || `<div class="li small muted">Nothing on the list.</div>`}
      ${S.groceries.some((g) => g.done) ? `<div class="li"><button class="btn ghost sm" data-act="clearGroceries">Clear checked</button></div>` : ""}</div>
    <h2>Meal ideas</h2><form class="addq" data-sub="addMeal"><input type="text" name="text" placeholder="e.g. Lemon chicken with rice" required><button class="btn">Add</button></form>
    <div class="card list">${S.meals.map((m) => `<div class="li row"><span class="grow">${esc(m.text)}</span><button class="btn ghost sm" data-act="mealQuest" data-arg="${m.id}">Cook it → quest</button><button class="btn ghost sm" data-act="delMeal" data-arg="${m.id}">×</button></div>`).join("") || `<div class="li small muted">No ideas saved yet.</div>`}</div>
    <h2>Delivery</h2><div class="card row"><div class="grow small">${dl} this week · allowance ${S.settings.deliveryAllowance}. Over the allowance feeds the goblin (if you've named that shadow). No judgment either way.</div><button class="btn ghost sm" data-act="delivery">Log a delivery</button></div>${ver()}`;
}
SUB.addGrocery = (d) => { S.groceries.push({ id: uid(), text: d.text.trim(), done: false }); persist(); render(); };
ACT.grocery = (id) => { const g = S.groceries.find((x) => x.id === id); g.done = !g.done; persist(); render(); };
ACT.clearGroceries = () => { S.groceries = S.groceries.filter((g) => !g.done); persist(); render(); };
SUB.addMeal = (d) => { S.meals.push({ id: uid(), text: d.text.trim() }); persist(); render(); };
ACT.delMeal = (id) => { S.meals = S.meals.filter((m) => m.id !== id); persist(); render(); };
ACT.mealQuest = (id) => { const m = S.meals.find((x) => x.id === id); addQuest("Cook: " + m.text, "medium", "nourish"); };
ACT.delivery = () => { S.deliveries.push(clock.today()); const n = S.deliveries.filter((d) => d >= weekKey()).length; if (n > S.settings.deliveryAllowance) feedShadowByTpl("goblin"); persist(); render(); toast("Logged."); };

/* =================== Workout log (Training yard) =================== */
function parseSets(s) { const m = String(s).match(/(\d+)\s*[x×]\s*(\d+)(?:\s*@\s*([\d.]+))?/i); return m ? { sets: +m[1], reps: +m[2], weight: m[3] ? +m[3] : 0 } : null; }
function renderWorkouts() {
  const prs = {}; for (const w of S.workouts) if (w.weight && (!prs[w.exercise] || w.weight > prs[w.exercise].weight)) prs[w.exercise] = w;
  const names = [...new Set(S.workouts.map((w) => w.exercise))];
  return `${head2("Workout log", "Training yard")}<form class="card" data-sub="logWorkout"><input type="text" name="exercise" list="exList" placeholder="Exercise (e.g. Squat, Run)" required><datalist id="exList">${names.map((n) => `<option>${esc(n)}</option>`).join("")}</datalist>
    <div class="row wrap"><select name="type"><option value="lift">Lifting</option><option value="cardio">Cardio</option></select><input type="text" name="sets" placeholder="3x8 @ 60  (or minutes for cardio)" style="flex:1"></div>
    <div class="small muted">If you haven't checked "Gym after work" today, this counts as it.</div><button class="btn" style="margin-top:6px">Log it</button></form>
    <h2>Personal records</h2><div class="card list">${Object.values(prs).map((w) => `<div class="li row"><b class="grow">${esc(w.exercise)}</b><span>${w.weight} × ${w.reps}</span></div>`).join("") || `<div class="li small muted">Log a lift with a weight to set your first record.</div>`}</div>
    <h2>Recent</h2><div class="card list">${S.workouts.slice(0, 12).map((w) => `<div class="li small">${esc(fmtDay(w.day))} · <b>${esc(w.exercise)}</b> · ${w.type === "cardio" ? w.minutes + " min" : `${w.sets}×${w.reps}${w.weight ? " @ " + w.weight : ""}`}</div>`).join("") || `<div class="li small muted">Nothing yet.</div>`}</div>${ver()}`;
}
SUB.logWorkout = (d) => {
  const p = parseSets(d.sets), w = { id: uid(), day: clock.today(), exercise: d.exercise.trim(), type: d.type, sets: p ? p.sets : 0, reps: p ? p.reps : 0, weight: p ? p.weight : 0, minutes: d.type === "cardio" ? Number(d.sets) || 20 : 0 };
  const prevPR = Math.max(0, ...S.workouts.filter((x) => x.exercise === w.exercise).map((x) => x.weight));
  S.workouts.unshift(w);
  if (!ritualEntry("gym") && S.rituals.find((r) => r.id === "gym")) logAction({ kind: "ritual", realm: "body", base: S.rituals.find((r) => r.id === "gym").xp, ref: "gym", label: "Gym: " + w.exercise, tags: [w.type] });
  else logAction({ kind: "workout", realm: "body", base: 20, ref: w.id, label: w.exercise, tags: [w.type] });
  if (w.weight && w.weight > prevPR && prevPR > 0) UI_QUEUE.push({ type: "toast", text: `New personal record: ${w.exercise} ${w.weight}!` });
  persist(); render();
};

/* =================== People (Hearth hall) =================== */
function renderPeople() {
  const t = clock.today(), due = (p) => (p.last ? dayDiff(p.last, t) - p.cadence : 999);
  const soon = S.people.filter((p) => p.birthday).map((p) => { let d = t.slice(0, 4) + "-" + p.birthday; if (d < t) d = (Number(t.slice(0, 4)) + 1) + "-" + p.birthday; return { p, d, n: dayDiff(t, d) }; }).filter((x) => x.n <= 21).sort((a, b) => a.n - b.n);
  return `${head2("People", "Hearth hall")}${soon.length ? `<div class="banner">🎂 ${soon.map((x) => `${esc(x.p.name)} in ${x.n} day${x.n === 1 ? "" : "s"}`).join(" · ")}</div>` : ""}
    <div class="card list">${[...S.people].sort((a, b) => due(b) - due(a)).map((p) => `<div class="li row"><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${p.last ? "Last talked " + dayDiff(p.last, t) + " days ago" : "Not logged yet"} · every ${p.cadence} days${due(p) > 0 ? " · <span style='color:var(--brass)'>reach out</span>" : ""}</div></div><button class="btn sm" data-act="talked" data-arg="${p.id}">Talked today</button><button class="btn ghost sm" data-act="delPerson" data-arg="${p.id}">×</button></div>`).join("") || `<div class="li small muted">Add the people you want to stay close to.</div>`}</div>
    <form class="card" data-sub="addPerson" style="margin-top:8px"><b>Add someone</b><input type="text" name="name" placeholder="Name" required><div class="row wrap"><label class="small">Birthday <input type="text" name="birthday" placeholder="MM-DD" pattern="\\d{2}-\\d{2}" style="width:80px"></label><label class="small">Reach out every <input type="number" name="cadence" value="14" min="1" max="365" style="width:70px"> days</label><button class="btn sm">Add</button></div></form>
    <p class="small muted">Social connection is one of the strongest predictors of health and well-being. <a href="#" data-act="research" data-arg="holtlunstad2010">Source</a></p>${ver()}`;
}
SUB.addPerson = (d) => { S.people.push({ id: uid(), name: d.name.trim(), birthday: d.birthday || "", cadence: Number(d.cadence) || 14, last: "" }); persist(); render(); };
ACT.delPerson = (id) => { S.people = S.people.filter((p) => p.id !== id); persist(); render(); };
ACT.talked = (id) => { const p = S.people.find((x) => x.id === id); if (p.last === clock.today()) return toast("Already logged today."); p.last = clock.today(); logAction({ kind: "contact", realm: "kin", base: 20, ref: id, label: "Talked with " + p.name }); render(); };

/* =================== Treasury =================== */
function renderTreasury(sub) {
  const v = sub.view || "budget", T = S.treasury, mo = monthKey();
  let h = head2("Treasury") + tabsRow([["budget", "Budget"], ["goals", "Savings"], ["rewards", "Reward shop"]], v);
  if (v === "budget") {
    const spent = (c) => sum(T.expenses.filter((e) => e.day.startsWith(mo) && e.cat === c), (e) => e.amount);
    const ns = T.noSpend.includes(clock.today());
    h += `<div class="card row"><div class="grow"><b>No-spend day</b><div class="small muted">${T.noSpend.filter((d) => d.startsWith(mo)).length} this month (Untouched Coin needs 7)${hasPower("wealth3") ? ` · golden chest: ${T.goldenChest} gold` : ""}</div></div><button class="btn ${ns ? "ghost" : ""}" data-act="noSpend" ${ns ? "disabled" : ""}>${ns ? "✓ Today" : "Today was no-spend"}</button></div>
      ${hasPower("wealth3") && dow() === 0 && T.goldenChest ? `<button class="btn" data-act="goldenChest">Open the golden chest (${T.goldenChest} gold)</button>` : ""}
      <div class="card list">${T.cats.map((c) => { const s = spent(c.name); return `<div class="li"><div class="row"><b class="grow">${esc(c.name)}</b><span class="small">${s.toFixed(0)} / ${c.limit}</span></div>${bar((s / c.limit) * 100, s > c.limit ? "over" : "")}</div>`; }).join("")}</div>
      <form class="card" data-sub="addExpense" style="margin-top:8px"><b>Add an expense</b><div class="row wrap"><input type="number" name="amount" step="0.01" min="0" placeholder="Amount" required style="width:100px"><select name="cat">${T.cats.map((c) => `<option>${esc(c.name)}</option>`).join("")}</select><input type="text" name="note" placeholder="Note" style="flex:1"></div>
        <label class="row small"><input type="checkbox" name="impulse"> Unplanned purchase (feeds the mimic, if named)</label><button class="btn sm">Add</button></form>
      <form class="card" data-sub="addCat" style="margin-top:8px"><div class="row wrap"><input type="text" name="name" placeholder="New category" required><input type="number" name="limit" placeholder="Monthly limit" required style="width:120px"><button class="btn ghost sm">Add category</button></div></form>
      <div class="card list" style="margin-top:8px">${T.expenses.filter((e) => e.day.startsWith(mo)).slice(0, 15).map((e) => `<div class="li small row"><span class="grow">${esc(fmtDay(e.day))} · ${esc(e.cat)} · ${esc(e.note || "")}</span><b>${e.amount.toFixed(2)}</b></div>`).join("") || `<div class="li small muted">No expenses this month.</div>`}</div>`;
  } else if (v === "goals") {
    h += `<div class="card list">${T.goals.map((g) => `<form class="li" data-sub="deposit"><div class="row"><b class="grow">${esc(g.name)}</b><span class="small">${g.saved} / ${g.target}</span></div>${bar((g.saved / g.target) * 100)}<input type="hidden" name="id" value="${g.id}"><div class="row" style="margin-top:4px"><input type="number" name="amount" min="1" placeholder="Add" style="width:100px"><button class="btn sm">Deposit</button></div></form>`).join("") || `<div class="li small muted">No savings goals yet.</div>`}</div>
      <form class="card" data-sub="addGoal" style="margin-top:8px"><div class="row wrap"><input type="text" name="name" placeholder="Goal (e.g. Europe trip)" required><input type="number" name="target" placeholder="Target" required style="width:110px"><button class="btn sm">Add goal</button></div></form>`;
  } else {
    h += `<p class="small muted">Real treats you buy with game gold. You have 🪙 ${goldNow()}.</p><div class="card list">${T.rewards.map((r) => `<div class="li row"><span class="grow">${esc(r.name)}</span><span class="small">${r.price} gold</span><button class="btn sm" data-act="buyTreat" data-arg="${r.id}" ${goldNow() >= r.price ? "" : "disabled"}>Buy</button><button class="btn ghost sm" data-act="delTreat" data-arg="${r.id}">×</button></div>`).join("")}</div>
      <form class="card" data-sub="addTreat" style="margin-top:8px"><div class="row wrap"><input type="text" name="name" placeholder="Treat (e.g. Movie night)" required><input type="number" name="price" placeholder="Gold" required style="width:90px"><button class="btn sm">Add</button></div></form>
      ${T.treats.length ? `<div class="small muted" style="margin-top:8px">Bought: ${T.treats.slice(0, 8).map((t) => esc(t.name)).join(", ")}</div>` : ""}`;
  }
  return h + ver();
}
ACT.noSpend = () => { S.treasury.noSpend.push(clock.today()); logAction({ kind: "nospend", realm: "wealth", base: 20, label: "No-spend day" }); render(); };
ACT.goldenChest = () => { const g = S.treasury.goldenChest; S.treasury.goldenChest = 0; lootEntry("Golden chest", g); persist(); render(); toast(`${g} gold from the golden chest!`); };
SUB.addExpense = (d) => { S.treasury.expenses.unshift({ id: uid(), day: clock.today(), amount: Number(d.amount) || 0, cat: d.cat, note: d.note, impulse: !!d.impulse }); if (d.impulse) feedShadowByTpl("mimic"); persist(); render(); };
SUB.addCat = (d) => { S.treasury.cats.push({ name: d.name.trim(), limit: Number(d.limit) || 100 }); persist(); render(); };
SUB.addGoal = (d) => { S.treasury.goals.push({ id: uid(), name: d.name.trim(), target: Number(d.target) || 100, saved: 0 }); persist(); render(); };
SUB.deposit = (d) => { const g = S.treasury.goals.find((x) => x.id === d.id), a = Number(d.amount) || 0; if (!a) return; g.saved += a; logAction({ kind: "save", realm: "wealth", base: 15, label: "Saved toward " + g.name }); render(); };
SUB.addTreat = (d) => { S.treasury.rewards.push({ id: uid(), name: d.name.trim(), price: Number(d.price) || 100 }); persist(); render(); };
ACT.delTreat = (id) => { S.treasury.rewards = S.treasury.rewards.filter((r) => r.id !== id); persist(); render(); };
ACT.buyTreat = (id) => { const r = S.treasury.rewards.find((x) => x.id === id); if (goldNow() < r.price) return; S.goldSpent += r.price; S.treasury.treats.unshift({ name: r.name, day: clock.today() }); persist(); render(); toast(`Enjoy: ${r.name}. You earned it.`); };

/* =================== Idea boards (Studio) =================== */
function renderStudio(sub) {
  const b = S.boards.find((x) => x.id === sub.board);
  if (b) return `${back("Boards")}<h2>${esc(b.name)}</h2><form class="card" data-sub="addCard"><input type="hidden" name="board" value="${b.id}"><textarea name="text" rows="2" placeholder="A note, a sketch idea, an NPC…"></textarea><div class="row wrap"><input type="file" accept="image/*" id="cardImg"><button class="btn sm">Pin it</button></div></form>
    <div class="board">${b.cards.map((c) => `<div class="card pincard">${c.img ? `<img src="${c.img}" alt="">` : ""}<div class="small">${esc(c.text)}</div><button class="btn ghost sm" data-act="delCard" data-arg="${b.id}|${c.id}">×</button></div>`).join("") || `<p class="small muted">Nothing pinned yet.</p>`}</div>${ver()}`;
  return `${head2("Idea boards", "Studio")}<div class="card row"><div class="grow"><b>Creative session</b><div class="small muted">Drawing, guitar, D&D prep, coding — log the time.</div></div><select id="craftMin">${[15, 30, 45, 60, 90].map((m) => `<option>${m}</option>`).join("")}</select><button class="btn sm" data-act="craftSession">Log</button></div>
    <div class="grid2" style="margin-top:8px">${S.boards.map((b) => `<div class="card tool" data-act="openBoard" data-arg="${b.id}"><b>${esc(b.name)}</b><div class="small muted">${b.cards.length} pinned</div></div>`).join("")}</div>
    <form class="card" data-sub="addBoard" style="margin-top:8px"><div class="row"><input type="text" name="name" placeholder="New board (e.g. Godhusk NPCs)" required><button class="btn sm">Create</button></div></form>${ver()}`;
}
ACT.openBoard = (id) => { S.sub = { tool: "studio", board: id, parent: { tool: "studio" } }; persist(); render(); };
SUB.addBoard = (d) => { S.boards.push({ id: uid(), name: d.name.trim(), cards: [] }); persist(); render(); };
SUB.addCard = async (d) => {
  const b = S.boards.find((x) => x.id === d.board), f = $("#cardImg") && $("#cardImg").files[0];
  let img = ""; if (f) img = await shrinkImage(f, 480);
  if (!d.text.trim() && !img) return; b.cards.unshift({ id: uid(), text: d.text.trim(), img }); persist(); render();
};
ACT.delCard = (a) => { const [bid, cid] = a.split("|"), b = S.boards.find((x) => x.id === bid); b.cards = b.cards.filter((c) => c.id !== cid); persist(); render(); };
ACT.craftSession = () => { const m = Number($("#craftMin").value) || 30; logAction({ kind: "craft", realm: "craft", base: Math.min(60, Math.round(m)), label: `Creative session ${m} min` }); render(); };
function shrinkImage(file, max) { return new Promise((res) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = im.width * s; c.height = im.height * s; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.75)); }; im.onerror = () => res(""); im.src = r.result; }; r.readAsDataURL(file); }); }

/* =================== Campaigns (Map room) =================== */
function renderCampaigns(sub) {
  const c = S.campaigns.find((x) => x.id === sub.camp);
  if (c) {
    const done = c.milestones.filter((m) => m.done).length, hp = c.milestones.length;
    return `${back("Campaigns")}<h2>${esc(c.name)}</h2><div class="card">${ph("boss-campaign-" + c.id, 128, 96, 0.8)}<div class="small muted">${esc(R(c.realm).name)} · ${c.course ? "skill boss" : "project boss"}${c.defeated ? " · defeated 🏆" : ""}</div><div style="margin:6px 0">${bar((1 - done / hp) * 100, "boss")}</div><div class="small muted">${hp - done} of ${hp} HP segments left</div></div>
      ${c.woop && c.woop.wish ? `<div class="card small"><b>WOOP</b><div>Wish: ${esc(c.woop.wish)}</div><div>Outcome: ${esc(c.woop.outcome)}</div><div>Obstacle: ${esc(c.woop.obstacle)}</div><div>Plan: ${esc(c.woop.plan)}</div></div>` : ""}
      <div class="card list">${c.milestones.map((m, i) => `<div class="li row"><button class="check ${m.done ? "on" : ""}" data-act="milestone" data-arg="${c.id}|${i}" ${c.course ? "disabled title='Completes when the unit's lessons are passed'" : ""}>${m.done ? "✓" : ""}</button><span class="grow ${m.done ? "done" : ""}">${esc(m.text)}</span>${m.done ? "" : `<button class="btn ghost sm" data-act="milestoneQuest" data-arg="${c.id}|${i}">→ quest</button>`}</div>`).join("")}</div>
      <button class="btn ghost sm" style="margin-top:8px" data-act="delCampaign" data-arg="${c.id}">Delete campaign</button>${ver()}`;
  }
  const courses = S.library.courses;
  return `${head2("Campaigns", "Map room")}<p class="small muted">Big plans become bosses. Each milestone is a segment of its HP. Before you start, a WOOP plan helps. <a href="#" data-act="research" data-arg="oettingen2012">Why</a></p>
    <div class="card list">${S.campaigns.map((c) => `<div class="li row" data-act="openCamp" data-arg="${c.id}" style="cursor:pointer"><b class="grow">${esc(c.name)}${c.defeated ? " 🏆" : ""}</b><span class="small muted">${c.milestones.filter((m) => m.done).length}/${c.milestones.length}</span></div>`).join("") || `<div class="li small muted">No campaigns yet.</div>`}</div>
    <form class="card" data-sub="addCampaign" style="margin-top:8px"><b>New campaign</b><input type="text" name="name" placeholder="e.g. Plan the Europe trip" required><select name="realm">${realmOptions("order")}</select>
      <textarea name="milestones" rows="4" placeholder="One milestone per line"></textarea>${courses.length ? `<label class="small">Or a skill boss from a course: <select name="course"><option value="">—</option>${courses.map((c) => `<option value="${c.id}">${esc(c.title)}</option>`).join("")}</select></label>` : ""}
      <details><summary>WOOP plan (optional)</summary><input type="text" name="wish" placeholder="Wish"><input type="text" name="outcome" placeholder="Best outcome"><input type="text" name="obstacle" placeholder="Main inner obstacle"><input type="text" name="plan" placeholder="If (obstacle), then I will…"></details><button class="btn" style="margin-top:6px">Start campaign</button></form>${ver()}`;
}
ACT.openCamp = (id) => { S.sub = { tool: "campaigns", camp: id, parent: { tool: "campaigns" } }; persist(); render(); };
SUB.addCampaign = (d) => {
  let ms = (d.milestones || "").split("\n").map((s) => s.trim()).filter(Boolean).map((t) => ({ text: t, done: false }));
  const course = d.course ? S.library.courses.find((c) => c.id === d.course) : null;
  if (course) ms = course.units.map((u) => ({ text: u.title, done: false }));
  if (!ms.length) return toast("Add at least one milestone.");
  S.campaigns.unshift({ id: uid(), name: d.name.trim(), realm: course ? "mind" : d.realm, milestones: ms, course: course ? course.id : null, woop: { wish: d.wish, outcome: d.outcome, obstacle: d.obstacle, plan: d.plan }, created: clock.today(), defeated: false });
  persist(); render();
};
ACT.milestone = (a) => { const [id, i] = a.split("|"), c = S.campaigns.find((x) => x.id === id), m = c.milestones[i]; if (m.done) return; m.done = true; logAction({ kind: "milestone", realm: c.realm, base: 60, ref: id, label: c.name + ": " + m.text }); checkCampaign(c); persist(); render(); };
ACT.milestoneQuest = (a) => { const [id, i] = a.split("|"), c = S.campaigns.find((x) => x.id === id); addQuest(c.name + ": " + c.milestones[i].text, "big", c.realm); };
ACT.delCampaign = async (id) => { if (await confirmBox("Delete this campaign?", "Delete", "Keep")) { S.campaigns = S.campaigns.filter((c) => c.id !== id); S.sub = { tool: "campaigns" }; persist(); render(); } };
function checkCampaign(c) { if (!c.defeated && c.milestones.every((m) => m.done)) { c.defeated = true; S.monuments.push({ name: c.name, day: clock.today() }); S.chests++; UI_QUEUE.push({ type: "toast", text: `Campaign won: ${c.name}! A monument rises in the Sanctuary, and a chest appears.`, ms: 6000 }); checkFeats(); } }
function syncSkillBosses() {
  for (const c of S.campaigns.filter((x) => x.course && !x.defeated)) {
    const course = S.library.courses.find((k) => k.id === c.course); if (!course) continue;
    let idx = 0; course.units.forEach((u, ui) => { const lessons = u.lessons.map((_, li) => idx + li); idx += u.lessons.length; if (lessons.every((n) => course.passed && course.passed[n]) && !c.milestones[ui].done) { c.milestones[ui].done = true; UI_QUEUE.push({ type: "toast", text: `${c.name}: phase "${u.title}" cleared!` }); } });
    checkCampaign(c);
  }
}

/* =================== Watchtower: screen time + shadows =================== */
function renderWatchtower() {
  const t = clock.today(), sc = S.screen, today = sc.days[t] || 0;
  const week = [...Array(7)].map((_, i) => addDays(t, -6 + i));
  return `${head2("Watchtower")}<div class="card"><b>Screen time</b> <span class="small muted">(logged by hand — automatic tracking needs a phone app)</span>
    <form class="row wrap" data-sub="logScreen" style="margin-top:6px"><input type="number" name="min" min="0" max="1440" value="${today}" style="width:90px"> <span class="small">minutes today · limit</span> <input type="number" name="limit" min="10" max="1000" value="${sc.limit}" style="width:80px"><button class="btn sm">Save</button></form>
    <div class="minibars">${week.map((d) => { const m = sc.days[d] || 0; return `<div title="${d}: ${m} min"><i style="height:${Math.min(100, (m / Math.max(sc.limit * 1.5, 1)) * 100)}%;background:${m > sc.limit ? "#b5654f" : "var(--teal)"}"></i><span>${"MTWTFSS"[(new Date(d + "T12:00:00").getDay() + 6) % 7]}</span></div>`; }).join("")}</div>
    <div class="row wrap" style="margin-top:6px"><button class="btn ghost sm" data-act="lateScreens">Screens after Moonward (feeds the hound)</button></div></div>
    <h2>Shadows</h2><p class="small muted">Your vices, given a body. They grow when fed, dim the Sanctuary, and shrink after any good day. Nothing is ever lost. Externalizing a problem is a technique from narrative therapy. <a href="#" data-act="research" data-arg="white1990">Source</a></p>
    ${S.shadows.map((s) => { const ready = shadowReady(s), tp = trialProgress(s), td = C.shadowRules.trialDays;
      return `<div class="card row">${ph(`shadow-${s.tpl}-l${s.tamed ? "tamed" : s.level}`, 96, 96, 0.7)}<div class="grow"><b>${esc(s.tamed ? s.tamedName : s.name)}</b><div class="small muted">${esc(s.vice)} · ${s.tamed ? "tamed: " + esc(s.allowance) : "level " + s.level + "/5"}</div>
        ${s.tamed ? "" : bar((s.level / 5) * 100, "boss")}<div class="small" style="margin-top:4px">${s.tamed ? "" : s.level ? esc(s.dims) + "." : s.zeroSince ? `Quiet for ${dayDiff(s.zeroSince, clock.today())} days.${ready ? " " + msg("shadow.ready", { shadow: s.name }) : ` Purification after ${C.shadowRules.pureDays}.`}` : ""}</div>
        ${s.trial ? `<div class="small">Purification trial: ${tp}/${td} days without feeding it.</div>${tp >= td ? `<button class="btn sm" data-act="finishTrial" data-arg="${s.id}">Face it</button>` : ""}` : ""}
        <div class="row wrap" style="margin-top:6px"><button class="btn ghost sm" data-act="feedShadow" data-arg="${s.id}">I gave in</button>${ready ? `<button class="btn sm" data-act="startTrial" data-arg="${s.id}">Begin purification</button>` : ""}<button class="btn ghost sm" data-act="delShadow" data-arg="${s.id}">Remove</button></div></div></div>`; }).join("") || `<div class="card small muted">No shadows named. That's fine — add one only if it helps.</div>`}
    <div class="card"><b>Name a shadow</b><div class="row wrap" style="margin-top:6px">${(C.shadows || []).filter((t) => !S.shadows.some((s) => s.tpl === t.id)).map((t) => `<button class="btn ghost sm" data-act="addShadow" data-arg="${t.id}">${esc(t.vice)} → ${esc(t.name)}</button>`).join("")}</div>
      <form class="row" data-sub="addShadowCustom" style="margin-top:6px"><input type="text" name="vice" placeholder="Or name your own vice"><button class="btn sm">Add</button></form></div>${ver()}`;
}
SUB.logScreen = (d) => { const m = Number(d.min) || 0, lim = Number(d.limit) || 120, prev = S.screen.days[clock.today()] || 0; S.screen.days[clock.today()] = m; S.screen.limit = lim; if (m > lim && prev <= lim) feedShadowByTpl("wraith"); persist(); render(); toast("Saved."); };
ACT.lateScreens = () => { feedShadowByTpl("hound"); if (!S.shadows.some((s) => s.tpl === "hound")) toast("Logged. (Name the hound below if you want it tracked.)"); render(); };
ACT.addShadow = (id) => { addShadow(id); render(); };
SUB.addShadowCustom = (d) => { if (d.vice.trim()) { addShadow(null, d.vice.trim()); render(); } };
ACT.feedShadow = (id) => { feedShadow(id); render(); };
ACT.startTrial = (id) => { startTrial(id); render(); toast(`Trial begins: ${C.shadowRules.trialDays} days without feeding it.`); };
ACT.finishTrial = (id) => { finishTrial(id); render(); };
ACT.delShadow = async (id) => { if (await confirmBox("Remove this shadow?", "Remove", "Keep")) { S.shadows = S.shadows.filter((s) => s.id !== id); persist(); render(); } };

/* =================== Practices (Shrine garden) =================== */
const PRACTICE = (id) => (C.practices || []).find((p) => p.id === id);
function practiceSuggestions() {
  const d = clock.today(), pd = S.practiceDay[d] || { done: [], skipped: [] }, h = clock.now().getHours(), e = energyToday();
  const ctx = new Set(["any"]);
  if (h < 11) ctx.add("morning"); if (h >= 11 && h < 15) ctx.add("midday"); if (h >= 18 && h < 20) ctx.add("dinner"); if (h >= 19) ctx.add("evening"); if (h >= 21) ctx.add("winddown");
  if (e === "low") ctx.add("low"); if (S.shadows.some((s) => s.feeds.includes(d))) ctx.add("slip");
  if (dow(d) === 0) ctx.add("sunday"); if ([0, 6].includes(dow(d))) ctx.add("weekend"); if (Number(d.slice(8)) <= 3) ctx.add("monthly"); if (["01", "04", "07", "10"].includes(d.slice(5, 7)) && Number(d.slice(8)) <= 7) ctx.add("season");
  if (h >= 10 && h < 17) ctx.add("sitting"); if (h >= 12 && h < 14) ctx.add("walk");
  const rnd = seeded(hashStr(d + "prac"));
  const pool = (C.practices || []).filter((p) => ctx.has(p.when) && !pd.done.includes(p.id) && !pd.skipped.includes(p.id) && !(p.realm && !S.realms[p.realm]))
    .filter((p) => (S.practiceSkips[p.id] || 0) < 3 || rnd() < 0.25).sort((a, b) => (a.when === "any") - (b.when === "any") || rnd() - 0.5);
  const max = Math.max(0, (C.practicesPerDay || 2) - pd.done.length - pd.skipped.length);
  return gentle() ? pool.filter((p) => ["low", "slip", "winddown", "any"].includes(p.when)).slice(0, Math.min(1, max)) : pool.slice(0, max);
}
ACT.skipPractice = (id) => { const d = clock.today(); const pd = (S.practiceDay[d] = S.practiceDay[d] || { done: [], skipped: [] }); pd.skipped.push(id); S.practiceSkips[id] = (S.practiceSkips[id] || 0) + 1; persist(); render(); };
ACT.doPractice = (id) => {
  const p = PRACTICE(id); if (!p) return;
  const why = (p.research || []).map((rid) => (RES.entries || []).find((x) => x.id === rid)).filter(Boolean);
  overlay(`<div class="px" style="font-size:18px">${esc(p.name)}</div><div class="small muted">${p.minutes} min · suggested by ${p.spirit === "heart" ? "the Heart" : "the " + esc(p.spirit)}</div><p>${esc(p.steps)}</p>
    ${p.id === "mantras" ? `<div class="mantra">${esc(S.mantras.morning)}<br>${esc(S.mantras.main)}<br>${esc(S.mantras.night)}</div>` : ""}
    ${p.breath ? `<div class="breath"><div></div></div>` : ""}${p.timer ? `<div class="px" id="pracTimer" style="font-size:28px">${pad(Math.floor(p.timer / 60))}:00</div><button class="btn ghost sm" data-act="pracTimer" data-arg="${p.timer}">Start timer</button>` : ""}
    <form data-sub="practiceDone"><input type="hidden" name="id" value="${p.id}">${p.fields.map((f, i) => `<label class="small muted">${esc(f)}</label><textarea name="f${i}" rows="2" style="width:100%"></textarea>`).join("")}
    <details style="margin-top:8px"><summary>Why this works · ${esc(p.evidence)}</summary>${why.map((w) => `<p class="small">${esc(w.summary)} <a href="${esc(w.link)}" target="_blank" rel="noopener">${esc(w.authors)} (${w.year})</a> ${w.status === "verified" ? chip("verified") : chip("to verify")}</p>`).join("") || `<p class="small muted">No research source: labeled as practice.</p>`}</details>
    <div class="small muted" style="margin-top:6px">Practices support well-being but aren't therapy. If you're struggling a lot, talking to a professional can help; in the US you can call or text 988.</div>
    <div class="row" style="margin-top:8px"><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Not now</button><button class="btn">Done</button></div></form>`);
};
let pracInt = null;
ACT.pracTimer = (secs) => { let left = Number(secs); clearInterval(pracInt); pracInt = setInterval(() => { left--; const el = $("#pracTimer"); if (!el) return clearInterval(pracInt); el.textContent = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`; if (left <= 0) { clearInterval(pracInt); try { chime(); } catch (e) {} } }, 1000); };
SUB.practiceDone = (d) => {
  const p = PRACTICE(d.id), d0 = clock.today(); const pd = (S.practiceDay[d0] = S.practiceDay[d0] || { done: [], skipped: [] }); pd.done.push(p.id);
  const text = p.fields.map((f, i) => (d["f" + i] ? `${f}: ${d["f" + i]}` : "")).filter(Boolean).join("\n");
  if (text) S.journal.unshift({ id: uid(), t: clock.ms(), kind: p.id, text: `${p.name}\n${text}` });
  ACT.ovClose(); logAction({ kind: "practice", realm: S.realms[p.realm] ? p.realm : null, base: 15, ref: p.id, label: p.name });
  UI_QUEUE.push({ type: "toast", text: msg("practice.done", { spirit: p.spirit === "heart" ? "Heart" : p.spirit }) }); render();
};
function renderPractices() {
  return `${head2("Shrine garden", "Practices")}<p class="small muted">Short, well-studied practices. The spirits suggest at most ${C.practicesPerDay} a day; skipping is free, and ones you skip often show up less.</p>
    <div class="card list">${(C.practices || []).map((p) => `<div class="li row"><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${p.minutes} min · ${esc(p.evidence)} · ${p.spirit === "heart" ? "Heart" : esc(p.spirit)}</div></div><button class="btn sm" data-act="doPractice" data-arg="${p.id}">Do it</button></div>`).join("")}</div>${ver()}`;
}

/* =================== Chronicle =================== */
function renderChronicle(sub) {
  const v = sub.view || "journal";
  let h = head2("Chronicle") + tabsRow([["journal", "Journal"], ["week", "This week"], ["month", "Check-in"], ["year", "Your year"]], v);
  if (v === "journal") {
    h += `<form class="card" data-sub="journal"><select name="kind"><option value="journal">Journal</option><option value="expressive">Expressive writing (15 min)</option><option value="gratitude">Three good things</option></select><textarea name="text" rows="5" placeholder="What's on your mind?" required></textarea><button class="btn sm">Save</button></form>
      <div class="card list" style="margin-top:8px">${S.journal.slice(0, 30).map((j) => `<div class="li"><div class="small muted">${esc(fmtDay(dayKey(new Date(j.t))))} · ${esc(j.kind)}</div><div style="white-space:pre-wrap">${esc(j.text)}</div></div>`).join("") || `<div class="li small muted">Your journal is empty.</div>`}</div>`;
  } else if (v === "week") {
    const wk = weekKey(), E = actLog().filter((e) => e.day >= wk), by = {}; for (const e of E) if (e.realm) by[e.realm] = (by[e.realm] || 0) + 1;
    const b = bossFor(wk);
    h += `<div class="card"><p>${esc(msg("reflection.intro"))}</p><ul>${E.length ? `<li>${E.length} actions, ${sum(E, (e) => e.xp)} XP</li>` : "<li>A quiet week. That's allowed.</li>"}${Object.entries(by).map(([r, n]) => `<li>${esc(R(r).name)}: ${n}</li>`).join("")}<li>Home-cooked dinners: ${countRitualSince("cook", wk)}</li><li>Quests finished: ${E.filter((e) => e.kind === "quest").length}</li>
      ${Object.keys(S.guardians).filter((r) => S.log.some((e) => e.realm === r && e.day >= wk)).map((r) => `<li>${esc(S.guardians[r].name)} grew</li>`).join("")}<li>Boss: ${esc(b.boss)}, ${Math.min(bossDamage(wk), b.hp)}/${b.hp} HP</li></ul><p><i>${esc(msg("reflection.outro"))}</i></p>
      <p class="small muted">${esc(msg("boss.plan"))}</p><button class="btn sm" data-act="doPractice" data-arg="weeklyReview">Weekly review practice</button></div>`;
  } else if (v === "month") {
    const mk = monthKey(), c = S.checkins[mk];
    h += c ? `<div class="card">Checked in for ${esc(mk)}: fun — ${esc(c.fun)}, helping — ${esc(c.help)}. ${c.note ? "Note: " + esc(c.note) : ""}</div>` : `<form class="card" data-sub="checkin"><p>${esc(msg("checkin.q1"))}</p><div class="row">${["Yes", "Sort of", "No"].map((x) => `<label class="small"><input type="radio" name="fun" value="${x}" required> ${x}</label>`).join(" ")}</div>
      <p>${esc(msg("checkin.q2"))}</p><div class="row">${["Yes", "Sort of", "No"].map((x) => `<label class="small"><input type="radio" name="help" value="${x}" required> ${x}</label>`).join(" ")}</div><p>${esc(msg("checkin.q3"))}</p><textarea name="note" rows="2"></textarea>
      <div class="small muted">You can hide any tool in Settings, switch to Cozy difficulty, or turn off accountability mode.</div><button class="btn sm" style="margin-top:6px">Save</button></form>`;
  } else {
    const y = clock.today().slice(0, 4), E = actLog().filter((e) => e.day.startsWith(y));
    h += `<div class="card"><div class="px" style="font-size:18px">Your ${y}</div><ul><li>${E.length} actions on ${new Set(E.map((e) => e.day)).size} days</li><li>${sum(E, (e) => e.xp)} XP · level ${levelOf(totalXP())}</li><li>Feats: ${Object.values(S.feats).filter((d) => d.startsWith(y)).length}</li><li>Guardians: ${Object.keys(S.guardians).map((r) => esc(S.guardians[r].name) + " (" + guardianStage(r).name + ")").join(", ") || "none yet"}</li><li>Bosses won: ${Object.entries(S.weekly).filter(([k, w]) => k.startsWith(y) && w.result === "won").length}</li><li>Campaigns finished: ${S.campaigns.filter((c) => c.defeated).length}</li><li>Minor spirits caught: ${Object.keys(S.caught).length}</li></ul><p class="small muted">An illustrated year-end book comes later.</p></div>`;
  }
  return h + ver();
}
SUB.journal = (d) => {
  S.journal.unshift({ id: uid(), t: clock.ms(), kind: d.kind, text: d.text });
  if (d.kind === "journal" && !ritualEntry("journal") && S.rituals.find((r) => r.id === "journal")) logAction({ kind: "ritual", realm: S.rituals.find((r) => r.id === "journal").realm, base: S.rituals.find((r) => r.id === "journal").xp, ref: "journal", label: "Journal" });
  else logAction({ kind: d.kind === "journal" ? "journal" : "practice", realm: d.kind === "journal" ? "order" : "inner", base: d.kind === "expressive" ? 20 : 10, label: d.kind });
  render();
};
SUB.checkin = (d) => { S.checkins[monthKey()] = { fun: d.fun, help: d.help, note: d.note }; persist(); render(); toast("Thanks. I'll keep this light."); };

/* =================== Small logs: sleep, voices, outings =================== */
function renderSleep() {
  const ch = S.profile.chrono;
  return `${head2("Sleep log", "Bedchamber")}<form class="card" data-sub="logSleep"><div class="row wrap"><label class="small">Asleep <input type="time" name="bed" value="23:00"></label><label class="small">Awake <input type="time" name="wake" value="07:00"></label><button class="btn sm">Log last night</button></div></form>
    ${ch ? `<p class="small muted">Your free-day mid-sleep is about ${fmtMin(ch.mid)} (${esc(QUIZ.chronotype?.types?.[ch.type] || ch.type)}).</p>` : ""}
    <div class="card list">${S.sleep.slice(0, 14).map((s) => { const c = chronoOf(s.bed, s.wake); let dur = toMin(s.wake) - toMin(s.bed); if (dur <= 0) dur += 1440; return `<div class="li small row"><span class="grow">${esc(fmtDay(s.day))}</span><span>${fmtTime(s.bed)} → ${fmtTime(s.wake)} · ${(dur / 60).toFixed(1)} h · mid ${fmtMin(c.mid)}</span></div>`; }).join("") || `<div class="li small muted">No nights logged.</div>`}</div>${ver()}`;
}
SUB.logSleep = (d) => { if (S.sleep.some((s) => s.day === clock.today())) return toast("Already logged today."); S.sleep.unshift({ day: clock.today(), bed: d.bed, wake: d.wake }); logAction({ kind: "sleep", realm: "rest", base: 10, label: "Sleep logged" }); render(); };
function renderVoices() {
  return `${head2("Language practice", "Speaking tower")}<div class="card row"><div class="grow"><b>Practice session</b><div class="small muted">Spanish, German, anything.</div></div><select id="vMin">${[5, 15, 30, 45, 60].map((m) => `<option ${m === 15 ? "selected" : ""}>${m}</option>`).join("")}</select><button class="btn sm" data-act="voicesLog">Log</button></div>
    <div class="card row"><span class="grow small">Had a whole conversation in Spanish?</span><button class="btn ghost sm" data-act="polyglot" ${S.feats.polyglotsStep ? "disabled" : ""}>${S.feats.polyglotsStep ? "✓ Claimed" : "Claim Polyglot's Step"}</button></div>
    <h2>Phrasebook</h2><form class="card" data-sub="addPhrase"><div class="row wrap"><input type="text" name="a" placeholder="Phrase" required><input type="text" name="b" placeholder="Meaning" required><button class="btn sm">Add</button></div></form>
    <div class="card list">${S.phrases.map((p) => `<div class="li row"><b class="grow">${esc(p.a)}</b><span class="small">${esc(p.b)}</span>${CAP.tts ? `<button class="btn ghost sm" data-act="speak" data-arg="${encodeURIComponent(p.a)}">🔊</button>` : ""}</div>`).join("") || `<div class="li small muted">No phrases yet.</div>`}</div>${ver()}`;
}
ACT.voicesLog = () => { const m = Number($("#vMin").value) || 15; logAction({ kind: "voices", realm: "voices", base: Math.max(5, m), label: `Language practice ${m} min` }); render(); };
ACT.polyglot = () => { awardFeat("polyglotsStep"); persist(); render(); };
SUB.addPhrase = (d) => { S.phrases.unshift({ a: d.a, b: d.b }); persist(); render(); };
function renderOutings() {
  const wk = weekKey(), nat = sum(S.outings.filter((o) => o.day >= wk && o.type === "nature"), (o) => o.minutes);
  return `${head2("Outings", "Stables")}<div class="card"><b>Nature this week: ${nat} / 120 min</b>${bar((nat / 120) * 100)}<div class="small muted">About two hours a week in nature is linked to better well-being (an association, not proof). <a href="#" data-act="research" data-arg="white2019">Source</a></div></div>
    <form class="card" data-sub="logOuting"><input type="text" name="place" placeholder="Where? (e.g. Prospect Park, the Met)" required><div class="row wrap"><select name="type"><option value="nature">Nature</option><option value="museum">Museum</option><option value="concert">Concert / show</option><option value="trip">Trip</option></select><input type="number" name="minutes" value="60" min="5" style="width:80px"> <span class="small">min</span><button class="btn sm">Log</button></div></form>
    <div class="card list">${S.outings.slice(0, 12).map((o) => `<div class="li small">${esc(fmtDay(o.day))} · <b>${esc(o.place)}</b> · ${esc(o.type)} · ${o.minutes} min</div>`).join("") || `<div class="li small muted">No outings yet.</div>`}</div>${ver()}`;
}
SUB.logOuting = (d) => { S.outings.unshift({ day: clock.today(), place: d.place, type: d.type, minutes: Number(d.minutes) || 30 }); logAction({ kind: "outing", realm: "wander", base: 30, label: d.place }); render(); };

/* =================== Personal challenges =================== */
const SERIOUS = /\b(suicid|kill myself|end it all|self[- ]?harm|hurt myself|hopeless|can'?t go on)\b/i;
function renderChallenges(sub) {
  const b = S.beasts.find((x) => x.id === sub.beast);
  if (sub.view === "new") return `${back("Challenges")}<h2>A new challenge</h2><div class="card heart">${ph("heart-ember", 64, 64)}<div class="grow small">${esc(msg("challenge.intro"))}</div></div>
    <form class="card" data-sub="beastTalk"><label>${esc(msg("challenge.q1"))}</label><textarea name="q1" rows="2" required></textarea><label>${esc(msg("challenge.q2"))}</label><textarea name="q2" rows="2"></textarea><label>${esc(msg("challenge.q3"))}</label><textarea name="q3" rows="2"></textarea>
    <div class="small muted">${esc(msg("challenge.care"))}</div><button class="btn" style="margin-top:6px">${CAP.sample ? "Show me the beast" : "Shape it (no AI here: a template)"}</button></form>${ver()}`;
  if (b) {
    if (b.status === "draft") return `${back("Challenges")}<h2>Shape it together</h2><form class="card" data-sub="beastSave"><input type="hidden" name="id" value="${b.id}">${ph("beast-" + b.id, 128, 128, 0.8)}
      <label class="small muted">Name</label><input type="text" name="name" value="${esc(b.name)}"><label class="small muted">Look</label><input type="text" name="look" value="${esc(b.look)}"><label class="small muted">Story</label><textarea name="story" rows="3">${esc(b.story)}</textarea>
      ${b.chapters.map((c, i) => `<label class="small muted">Chapter ${i + 1}</label><input type="text" name="ct${i}" value="${esc(c.title)}"><input type="text" name="ca${i}" value="${esc(c.action)}" placeholder="Real action that unlocks it">`).join("")}
      <div class="row wrap" style="margin-top:8px"><button class="btn" name="go" value="approve">Approve and begin</button><button type="button" class="btn ghost" data-act="beastRegen" data-arg="${b.id}">Start over</button></div></form>${ver()}`;
    const done = b.chapters.filter((c) => c.done).length;
    return `${back("Challenges")}<h2>${esc(b.name)}</h2><div class="card">${ph("beast-" + b.id, 128, 128, 0.8)}<div class="small muted">${esc(b.look)}</div><p>${esc(b.story)}</p>${bar((done / b.chapters.length) * 100)}<div class="small muted">${b.status === "won" ? "Overcome 🏆" : b.status === "paused" ? "Paused" : `${done}/${b.chapters.length} chapters`}</div></div>
      <div class="card list">${b.chapters.map((c, i) => `<div class="li row"><button class="check ${c.done ? "on" : ""}" data-act="beastChapter" data-arg="${b.id}|${i}" ${c.done || b.status !== "active" ? "disabled" : ""}>${c.done ? "✓" : ""}</button><div class="grow"><b>${esc(c.title)}</b><div class="small muted">${esc(c.action)}</div></div></div>`).join("")}</div>
      <div class="row wrap" style="margin-top:8px"><button class="btn ghost sm" data-act="beastPause" data-arg="${b.id}">${b.status === "paused" ? "Resume" : "Pause"}</button><button class="btn ghost sm" data-act="beastEdit" data-arg="${b.id}">Edit</button><button class="btn ghost sm" data-act="beastDel" data-arg="${b.id}">Remove</button></div>${ver()}`;
  }
  return `${head2("Personal challenges")}<p class="small muted">Talk about what gets in your way, in your own words. It becomes a beast and a story you fight with real actions. Private, and never a diagnosis.</p>
    <div class="card list">${S.beasts.map((b) => `<div class="li row" data-act="openBeast" data-arg="${b.id}" style="cursor:pointer"><b class="grow">${esc(b.name)}</b><span class="small muted">${b.status}</span></div>`).join("") || `<div class="li small muted">No challenges yet.</div>`}</div>
    <button class="btn" style="margin-top:8px" data-act="view" data-arg="new">Talk to the Heart</button>${ver()}`;
}
ACT.openBeast = (id) => { S.sub = { tool: "challenges", beast: id, parent: { tool: "challenges" } }; persist(); render(); };
SUB.beastTalk = async (d) => {
  if (SERIOUS.test(`${d.q1} ${d.q2} ${d.q3}`)) overlay(`<p>${esc(msg("challenge.support"))}</p><button class="btn" data-act="ovClose">Thank you</button>`);
  const b = { id: uid(), answers: d, status: "draft", created: clock.today(), name: "", look: "", story: "", chapters: [] };
  if (CAP.sample) {
    toast("The Heart is listening…", 4000);
    try {
      const out = await CAP.sample.json(`You design a gentle, encouraging RPG "challenge beast" from a person's own words about a personal struggle. It externalizes the problem (narrative therapy): the beast is the problem, never the person. No diagnosis, no clinical labels, no harshness.
Their words:
- What gets in the way: ${d.q1}
- What would be different: ${d.q2}
- When it shows up: ${d.q3}
Return ONLY JSON: {"name": "evocative creature name, 2-3 words", "look": "one sentence describing it", "story": "2-3 sentences of story arc, hopeful", "chapters": [{"title": "chapter title", "action": "a small concrete real-world action that would unlock it"}]} with exactly 4 chapters, gentle to harder; the last chapter's action is a meaningful real step the person could choose.`, { modelTier: "default" });
      if (!out || !out.name || !Array.isArray(out.chapters)) throw { code: "bad_shape" };
      Object.assign(b, { name: String(out.name), look: String(out.look || ""), story: String(out.story || ""), chapters: out.chapters.slice(0, 5).map((c) => ({ title: String(c.title || "Chapter"), action: String(c.action || ""), done: false })) });
    } catch (e) { toast(aiErr(e)); templateBeast(b, d); }
  } else templateBeast(b, d);
  S.beasts.unshift(b); S.sub = { tool: "challenges", beast: b.id, parent: { tool: "challenges" } }; persist(); render();
};
function templateBeast(b, d) {
  const w = (d.q1 || "it").split(/\s+/).slice(0, 4).join(" ");
  Object.assign(b, { name: "The Hollow Clock", look: "A creature of stopped gears that freezes time around unfinished things.", story: `It feeds on "${w}". Each small step you take sets one of its gears turning again.`,
    chapters: [{ title: "Notice it", action: "Write down when it shows up, once this week." }, { title: "First crack", action: "Do the smallest piece of the thing it guards, for 5 minutes." }, { title: "Turn the gears", action: "Repeat that small step on three different days." }, { title: "Face it", action: "Pick one real step that matters to you, and do it." }].map((c) => ({ ...c, done: false })) });
}
SUB.beastSave = (d) => { const b = S.beasts.find((x) => x.id === d.id); b.name = d.name; b.look = d.look; b.story = d.story; b.chapters.forEach((c, i) => { c.title = d["ct" + i] || c.title; c.action = d["ca" + i] || c.action; }); b.status = "active"; persist(); render(); toast("Your challenge begins."); };
ACT.beastRegen = (id) => { S.beasts = S.beasts.filter((b) => b.id !== id); S.sub = { tool: "challenges", view: "new", parent: { tool: "challenges" } }; persist(); render(); };
ACT.beastEdit = (id) => { S.beasts.find((b) => b.id === id).status = "draft"; persist(); render(); };
ACT.beastPause = (id) => { const b = S.beasts.find((x) => x.id === id); b.status = b.status === "paused" ? "active" : "paused"; persist(); render(); };
ACT.beastDel = async (id) => { if (await confirmBox("Remove this challenge? This can't be undone.", "Remove", "Keep")) { S.beasts = S.beasts.filter((b) => b.id !== id); S.sub = { tool: "challenges" }; persist(); render(); } };
ACT.beastChapter = (a) => { const [id, i] = a.split("|"), b = S.beasts.find((x) => x.id === id); b.chapters[i].done = true; logAction({ kind: "challenge", realm: S.realms.inner ? "inner" : null, base: 40, label: b.name + ": " + b.chapters[i].title }); if (b.chapters.every((c) => c.done)) { b.status = "won"; S.chests++; UI_QUEUE.push({ type: "toast", text: `${b.name} is overcome. A chest appeared.`, ms: 6000 }); } persist(); render(); };

/* =================== Bestiary =================== */
function renderBestiary() {
  const all = C.minorSpirits || [];
  return `${head2("Bestiary", `${Object.keys(S.caught).length}/${all.length} found`)}<p class="small muted">Minor spirits ride on quests you choose and appear in special moments. They live in the Bestiary hub until their realm's guardian hatches, then move in.</p>
    <div class="grid2">${all.map((m) => { const c = S.caught[m.id], lore = S.inventory.lore.includes(m.id);
      if (!c) return `<div class="card feat">${ph("minor-" + m.id, 64, 64, 0.6, "filter:brightness(.3)")}<b>${m.rarity === "mythic" ? "???" : "?? " + esc(R(m.realm).name)}</b><div class="small muted">${esc(m.rarity)}${lore ? " · lore: " + esc(m.lore) : ""}</div></div>`;
      return `<div class="card feat got">${ph("minor-" + m.id, 64, 64, 0.6)}<b>${esc(m.name)}</b><div class="small muted">${esc(m.rarity)} · ${esc(R(m.realm).name)} · ×${c.n}</div><div class="small">${esc(m.lore)}</div><div class="small muted">Lives in: ${esc(spiritHome(m.id))}</div></div>`; }).join("")}</div>${ver()}`;
}

/* =================== Meridians (skill tree) =================== */
function renderSkills() {
  const rs = chosenRealms(), syn = activeSynergies();
  return `${head2("Meridians", "skill tree")}<div class="card row"><div class="grow"><b>✦ ${shardsNow()} star shards</b><div class="small muted">1 per level, plus feats. Rings open as each realm's guardian grows: inner at Hatchling, middle at Young, keystone at Grown.</div></div><button class="btn ghost sm" data-act="respec" ${S.respecWeek === weekKey() ? "disabled" : ""}>Re-align (weekly)</button></div>
    <div class="meridians">${rs.map((r) => { const ps = (C.powers || []).filter((p) => p.realm === r).sort((a, b) => a.ring - b.ring);
      return `<div class="card channel" style="border-left:4px solid ${R(r).color}"><b>${esc(R(r).name)}</b> <span class="small muted">${S.guardians[r] ? esc(S.guardians[r].name) + " · " + guardianStage(r).name : "no guardian yet"}</span>
        ${ps.map((p) => { const own = S.powers[p.id], open = ringOpen(r, p.ring), cost = C.ringCosts[p.ring];
          return `<div class="node ${own ? "own" : open ? "open" : ""}"><div class="grow"><b>${["", "◇", "◈", "✦"][p.ring]} ${esc(p.name)}</b><div class="small muted">${esc(p.desc)}</div></div>${own ? chip("active", "hot") : open ? `<button class="btn sm" data-act="buyPower" data-arg="${p.id}" ${shardsNow() >= cost ? "" : "disabled"}>${cost} ✦</button>` : `<span class="small muted">🔒 ${["", "Hatchling", "Young", "Grown"][p.ring]}</span>`}</div>`; }).join("")}</div>`; }).join("")}</div>
    <h2>Synergies</h2><div class="card list">${(C.synergies || []).map((s) => `<div class="li"><b>${esc(s.name)}</b> ${syn.includes(s) ? chip("active", "hot") : `<span class="small muted">needs a power in ${esc(R(s.a).name)} and ${esc(R(s.b).name)}</span>`}<div class="small muted">${esc(s.desc)}</div></div>`).join("")}</div>${ver()}`;
}
ACT.buyPower = (id) => { if (buyPower(id)) { toast(POWER(id).name + " is active."); render(); } };
ACT.respec = async () => { if (await confirmBox("Refund every power's shards? You can do this once a week.", "Re-align", "Cancel")) { respec(); render(); } };

/* =================== Shop, chests, wardrobe, decor =================== */
function renderShop(sub) {
  const v = sub.view || "chests";
  let h = head2("Shop & wardrobe", `🪙 ${goldNow()}`) + tabsRow([["chests", `Chests (${S.chests})`], ["shop", "Shop"], ["wardrobe", "Wardrobe"], ["decor", "Decor"]], v);
  if (v === "chests") h += `<div class="card" style="text-align:center">${ph("chest-closed", 96, 96, 1)}<p>${S.chests ? `You have ${S.chests} chest${S.chests > 1 ? "s" : ""}.` : "No chests right now. They come from routine windows, streaks, feats, bosses and challenges — never from opening the app, and never for money."}</p><button class="btn" data-act="openChest" ${S.chests ? "" : "disabled"}>Open a chest</button></div>`;
  else if (v === "shop") { const tier = S.tiers.wealth || 0;
    h += `<p class="small muted">${esc(C.shopTierNote)} Your Treasury is tier ${tier}.${discount() ? ` Merchant's Eye: −${Math.round(discount() * 100)}%.` : ""}</p><div class="card list">${(C.shop || []).map((it) => { const own = it.kind !== "decor" && owned(it), lock = tier < it.tier;
      return `<div class="li row"><div class="grow"><b>${esc(it.name)}</b><div class="small muted">${esc(it.kind)}${lock ? ` · needs Treasury tier ${it.tier}` : ""}</div></div>${own ? chip("owned") : `<button class="btn sm" data-act="buy" data-arg="${it.id}" ${lock || goldNow() < priceOf(it) ? "disabled" : ""}>${priceOf(it)} 🪙</button>`}</div>`; }).join("")}</div>`; }
  else if (v === "wardrobe") {
    const L = S.look, hairs = ["brown", "black"].concat(S.inventory.looks);
    const sel = (k, opts) => `<label class="small">${k} <select data-chg="look" data-key="${k}">${opts.map((o) => `<option ${L[k] === o ? "selected" : ""}>${o}</option>`).join("")}</select></label>`;
    h += `<div class="card row wrap" style="align-items:flex-start"><div class="avwrap" style="${auraStyle()}">${avatarCanvas(4)}</div><div class="grow"><b>Outfit set</b><div class="row wrap">${S.inventory.outfits.map((o) => `<button class="btn sm ${L.cls === o ? "" : "ghost"}" data-act="outfit" data-arg="${o}">${esc((typeof CLASSES !== "undefined" && CLASSES[o] ? CLASSES[o].name : o))}</button>`).join("")}</div>
      <div class="small muted">Outfit pieces upgrade with your level (gear ${Math.min(10, levelOf(totalXP()))}/10). Classes are skins, not a lifelong choice.</div>
      <div class="row wrap" style="margin-top:8px">${sel("skin", ["light", "tan", "brown", "deep"])}${sel("hair", [...new Set(hairs)])}${sel("style", ["short", "long", "bun", "curly", "shaved"])}${sel("beard", ["none", "stubble", "full"])}</div></div></div>`;
  } else {
    const cnt = {}; for (const d of S.inventory.decor) cnt[d] = (cnt[d] || 0) + 1;
    h += `<p class="small muted">Place up to 8 pieces around the Heart.</p><div class="card list">${Object.entries(cnt).map(([d, n]) => { const placed = S.placed.filter((x) => x === d).length; return `<div class="li row"><span class="grow">${esc(decorName(d))} ×${n}</span><span class="small muted">${placed} placed</span><button class="btn sm" data-act="place" data-arg="${d}" ${placed >= n || S.placed.length >= 8 ? "disabled" : ""}>Place</button><button class="btn ghost sm" data-act="unplace" data-arg="${d}" ${placed ? "" : "disabled"}>Remove</button></div>`; }).join("") || `<div class="li small muted">No decor yet. Buy some, or find it in chests and feats.</div>`}</div>`;
  }
  return h + ver();
}
ACT.openChest = () => { const r = openChest(); if (!r) return; render(); UI_QUEUE.push({ type: "scene", kind: "chest", text: r.text }); flushQueue(); };
ACT.buy = (id) => { if (buyItem(id)) { toast("Bought!"); render(); } };
ACT.outfit = (o) => { S.look.cls = o; persist(); render(); };
CHG.look = (v, el) => { S.look[el.dataset.key] = v; persist(); render(); };
ACT.place = (d) => { S.placed.push(d); persist(); render(); };
ACT.unplace = (d) => { const i = S.placed.indexOf(d); if (i >= 0) S.placed.splice(i, 1); persist(); render(); };
