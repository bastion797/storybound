"use strict";
/* =================== Littlespring link (optional, off by default) ===================
   Littlespring is a separate health app. When its "Share with Storybound" switch is on, every save writes a small note
   with only a few facts per day: workouts done, sleep logged, recipes cooked. Nothing else from Littlespring is in it.
     Web and PC: both apps are on bastion797.github.io, so the note sits in shared localStorage under LINK_KEY.
     Android: the apps keep separate storage, so Littlespring sends the note to Storybound's shell (native/android-src,
              LinkReceiver), and the SBLink plugin hands it to the page.
   Note format: { v: 1, at: ms, days: { "YYYY-MM-DD": { workout: [{ id, n, m }], sleep: { h, bed, wake } | null, cook: ["Recipe"] } } }
   When the link is on, today's facts log Storybound's own Training yard, Sleep log and Kitchen entries,
   and tick every potion or quest linked to that kind. Each day and kind is applied once, so undoing a tick sticks. */
const LINK_KEY = "littlespring.storybound.v1";
const LINK_KINDS = { workout: "a workout", sleep: "logging sleep", cook: "a home-cooked meal" };
const LINK_KIND_SHORT = { workout: "Workout", sleep: "Sleep", cook: "Cooking" };
const linkOn = () => !!(S && S.settings && S.settings.lsLink);
function linkState() { if (!S.lsLink || typeof S.lsLink !== "object") S.lsLink = { done: {}, heard: 0 }; if (!S.lsLink.done) S.lsLink.done = {}; return S.lsLink; }
const isAndroidShell = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

async function readLinkNote() {
  let raw = null;
  if (isAndroidShell()) {
    try { const r = await window.Capacitor.nativePromise("SBLink", "read", {}); raw = r && r.note; } catch (e) { raw = null; }
  } else {
    try { raw = localStorage.getItem(LINK_KEY); } catch (e) { raw = null; }
  }
  if (!raw) return null;
  try { const n = JSON.parse(raw); return n && n.v === 1 && n.days && typeof n.days === "object" ? n : null; } catch (e) { return null; }
}

/* what today's note says, cleaned up (the note comes from outside this app, so trust nothing in it) */
function linkFacts(note, day) {
  const f = note && note.days && note.days[day]; if (!f || typeof f !== "object") return null;
  const str = (s, n = 60) => String(s == null ? "" : s).slice(0, n);
  const hm = (s) => (/^\d\d:\d\d$/.test(s) ? s : "");
  const workout = (Array.isArray(f.workout) ? f.workout : []).slice(0, 12).filter((w) => w && w.n).map((w) => ({ id: str(w.id, 40) || str(w.n), n: str(w.n), m: Math.max(0, Math.min(600, Math.round(Number(w.m) || 0))) }));
  const sleep = f.sleep && typeof f.sleep === "object" ? { h: Math.max(0, Math.min(24, Number(f.sleep.h) || 0)), bed: hm(f.sleep.bed), wake: hm(f.sleep.wake) } : null;
  const cook = (Array.isArray(f.cook) ? f.cook : []).slice(0, 12).map((c) => str(c)).filter(Boolean);
  return { workout, sleep, cook };
}

/* tick every potion and quest linked to this kind (once per day and kind) */
function tickLinked(kind, day, label) {
  const st = linkState(), key = day + ":" + kind; if (st.done[key]) return 0;
  st.done[key] = clock.ms();
  let n = 0;
  for (const r of S.rituals) if (r.ls === kind && !ritualEntry(r.id)) { logAction({ kind: "ritual", realm: r.realm, base: r.xp, ref: r.id, label: r.label, tags: ["littlespring"], silent: true }); n++; }
  for (const q of S.quests) if (q.ls === kind && !q.entry) {
    const e = logAction({ kind: "quest", realm: q.realm, base: C.economy.questSizes[q.size] || 10, ref: q.id, label: q.label, tags: ["littlespring"], silent: true });
    q.entry = e.id; q.doneDay = e.day;
    if (q.encounter) { if (e.pend) e.encounter = q.encounter; else catchSpirit(q.encounter); q.encounter = null; }
    n++;
  }
  return n;
}

function applyLinkNote(note) {
  if (!linkOn() || !note || !S.introDone) return null;
  const day = clock.today(), f = linkFacts(note, day), st = linkState();
  st.heard = Math.max(st.heard || 0, Number(note.at) || 0);
  if (!f) return null;
  const said = [];
  let ticked = 0;
  // workouts: each Littlespring session becomes one Training yard entry
  for (const w of f.workout) {
    const key = day + ":w:" + w.id; if (st.done[key]) continue;
    st.done[key] = clock.ms();
    S.workouts.unshift({ id: uid(), day, exercise: w.n, type: "cardio", sets: 0, reps: 0, weight: 0, minutes: w.m, src: "littlespring" });
    logAction({ kind: "workout", realm: "body", base: 20, ref: "ls:" + w.id, label: w.n, tags: ["littlespring"], silent: true });
    said.push(w.n);
  }
  if (f.workout.length) ticked += tickLinked("workout", day);
  // sleep: one night per day, unless you already logged it here
  if (f.sleep && (f.sleep.h || f.sleep.bed)) {
    const key = day + ":sleepLog";
    if (!st.done[key]) {
      st.done[key] = clock.ms();
      if (!S.sleep.some((s) => s.day === day) && f.sleep.bed && f.sleep.wake) {
        S.sleep.unshift({ day, bed: f.sleep.bed, wake: f.sleep.wake, src: "littlespring" });
        logAction({ kind: "sleep", realm: "rest", base: 10, label: "Sleep logged", tags: ["littlespring"], silent: true });
      }
      said.push("sleep");
    }
    ticked += tickLinked("sleep", day);
  }
  // cooking: counts as the Kitchen's "I cooked tonight"
  if (f.cook.length) {
    const key = day + ":cookLog";
    if (!st.done[key]) {
      st.done[key] = clock.ms();
      const r = (C.rituals || []).find((x) => x.id === "cook");
      if (r && !ritualEntry("cook")) logAction({ kind: "ritual", realm: r.realm, base: r.xp, ref: "cook", label: "Cooked: " + f.cook[0], tags: ["littlespring"], silent: true });
      said.push("cooking");
    }
    ticked += tickLinked("cook", day);
  }
  // forget old keys so the save stays small
  const cut = addDays(day, -14); for (const k of Object.keys(st.done)) if (k.slice(0, 10) < cut) delete st.done[k];
  persist();
  return said.length || ticked ? { said, ticked } : null;
}

let linkBusy = false;
async function checkLink() {
  if (!linkOn() || linkBusy) return;
  linkBusy = true;
  try {
    const r = applyLinkNote(await readLinkNote());
    if (r) {
      const what = r.said.length ? r.said.slice(0, 3).join(", ") + (r.said.length > 3 ? "…" : "") : "";
      toast(`From Littlespring${what ? ": " + what : ""}.${r.ticked ? ` ${r.ticked} linked ${r.ticked === 1 ? "task" : "tasks"} ticked.` : ""}`, 4500);
      render();
    }
  } finally { linkBusy = false; }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkLink(); });
addEventListener("focus", () => checkLink());
addEventListener("storage", (e) => { if (e.key === LINK_KEY) checkLink(); });

/* ---------- the pieces other screens use ---------- */
function linkSelect(cur = "") {
  if (!linkOn()) return "";
  return `<label class="small muted row" style="gap:6px">Ticks itself from Littlespring <select name="ls" aria-label="Ticks itself from Littlespring"><option value="">Never</option>${Object.entries(LINK_KIND_SHORT).map(([k, t]) => `<option value="${k}" ${cur === k ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
}
const linkKindOf = (v) => (LINK_KINDS[v] ? v : undefined);
const linkChip = (kind) => (kind && linkOn() ? chip("🔗 " + LINK_KIND_SHORT[kind]) : "");
ACT.linkQuest = (id) => {
  const q = S.quests.find((x) => x.id === id); if (!q) return;
  overlay(`<form data-sub="linkQuest" class="col"><div class="px" style="font-size:18px">Link to Littlespring</div><input type="hidden" name="id" value="${esc(id)}">
    <div class="small muted">This quest ticks itself the day Littlespring sees…</div>${linkSelect(q.ls || "")}
    <div class="row"><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Cancel</button><button class="btn">Save</button></div></form>`);
};
SUB.linkQuest = (d) => { const q = S.quests.find((x) => x.id === d.id); if (!q) return; q.ls = linkKindOf(d.ls); persist(); ACT.ovClose(); render(); checkLink(); };

function linkSettingsCard() {
  const st = linkState(), on = linkOn(), heard = st.heard ? new Date(st.heard) : null;
  const where = isAndroidShell() ? "Littlespring's Android app on this phone" : "Littlespring in this same browser";
  return `<div class="card"><b>Littlespring link</b> <span class="small muted">(optional)</span>
    <label class="row small"><input type="checkbox" data-chg="lsLink" ${on ? "checked" : ""}> Let workouts, sleep and cooking you log in Littlespring tick linked potions and quests here.</label>
    ${on && isAndroidShell() && !(window.Capacitor.isPluginAvailable && window.Capacitor.isPluginAvailable("SBLink")) ? `<div class="small">This needs the newest Storybound app. <a class="gold" href="https://github.com/bastion797/storybound/releases/latest/download/Storybound.apk">Get it</a></div>` : ""}
    ${on ? `<div class="small muted">Reads from ${where}. In Littlespring, turn on <b>Share with Storybound</b> (Me › Your data). Then pick "Ticks itself from Littlespring" on any potion, or 🔗 on a quest.</div>
      <div class="small muted">${heard ? `Last heard from Littlespring: ${esc(fmtDay(dayKey(heard)))} ${esc(fmtTime(pad(heard.getHours()) + ":" + pad(heard.getMinutes())))}.` : "Nothing heard from Littlespring yet."}</div>
      <button class="btn ghost sm" data-act="checkLinkNow" style="margin-top:6px">Check now</button>`
    : `<div class="small muted">Off: Storybound works fully on its own. Nothing is read from Littlespring.</div>`}</div>`;
}
CHG.lsLink = (v, el) => { S.settings.lsLink = el.checked; persist(); render(); if (el.checked) checkLink(); };
ACT.checkLinkNow = async () => { if (!linkOn()) return; const before = linkState().heard; await checkLink(); render(); if (!(linkState().heard > before) && !linkState().heard) toast("Nothing from Littlespring yet. Turn on Share with Storybound there and log something."); };
