"use strict";
/* =================== Reminders: morning quest board and evening campfire ===================
   Two optional nudges, timed to the wake and sleep times picked in the Heart's intro (S.profile.chrono), and
   editable in Settings. Times live in S.settings.remind, so they follow sync; each device asks its own permission.

   Android app: real phone notifications through the LocalNotifications plugin (native/package.json). The next
     14 days are scheduled one by one, so a day you already planned (morning) or already gathered at the fire (evening)
     is skipped, and the words change from day to day. Rescheduled whenever the app opens or something changes.
     Tapping one opens the Board or the Campfire.
   Web and PC: a notification from the open app (also when its tab or window is in the background, through the
     service worker), or an in-app note if notifications aren't allowed. When the app is fully closed a browser
     can't wake it, so "Add to your calendar" makes a calendar file whose alerts arrive anyway.
   Lines are in messages.json under "remind". */

const RM_KINDS = { morning: { go: "today", base: 7100, label: "Morning quest board" }, evening: { go: "log", base: 7200, label: "Evening campfire" } };
const RM_DAYS = 14, RM_FIRED = "storybound.remind.fired", RM_CHANNEL = "sb-reminders";
const RM = { perm: null, sig: "", t: null, busy: false };

function remindSettings() {
  const st = S.settings;
  if (!isObj(st.remind)) st.remind = {};
  for (const k of Object.keys(RM_KINDS)) if (!isObj(st.remind[k])) st.remind[k] = { on: false, at: "" };
  return st.remind;
}
/* default times: morning 15 minutes after waking; evening 90 minutes before sleep, once the fire is lit and before the night lock */
function remindDefault(kind) {
  const ch = S.profile && S.profile.chrono, N = S.settings.night || {};
  const hm = (m) => { m = ((Math.round(m / 5) * 5) % 1440 + 1440) % 1440; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; };
  if (kind === "morning") return ch && ch.wake ? hm(Math.max(toMin(ch.wake) + 15, (N.wake || 0) * 60)) : "07:30";
  const fire = ((C.campfire && C.campfire.fireHour) || 17) * 60, lock = (N.hardLock || 23) * 60 - 30;
  let m = ch && ch.sleep ? toMin(ch.sleep) - 90 : (N.checkInAfter || 21) * 60 - 60;
  if (m < 12 * 60) m += 1440; // a sleep time after midnight
  return hm(Math.max(fire, Math.min(m, lock)));
}
const remindAt = (kind) => { const r = remindSettings()[kind]; return /^\d\d:\d\d$/.test(r.at || "") ? r.at : remindDefault(kind); };
const remindOn = (kind) => !!(S && S.introDone && remindSettings()[kind].on);
/* nothing to nudge about: today's road is already chosen, or today's rewards are already gathered */
function remindDone(kind, day = clock.today()) {
  if (kind === "morning") return !!(S.plans[day] && S.plans[day].setOut);
  return !!(S.gathers[0] && S.gathers[0].day === day);
}
function remindText(kind, day) {
  const rnd = seeded(hashStr(kind + day)), pickR = (a) => (Array.isArray(a) && a.length ? a[Math.floor(rnd() * a.length)] : a);
  const vars = { name: S.name || "friend" };
  const title = pickR(getPath(`remind.${kind}_title`)) || RM_KINDS[kind].label;
  const body = pickR(getPath(`remind.${kind}`)) || (kind === "morning" ? "Pick what you'll carry today." : "The fire is lit. Come tell it about your day.");
  return { title: fill(title, vars), body: fill(body, vars) };
}
/* every reminder due in the next RM_DAYS days */
function remindPlan() {
  const out = []; if (!S || !S.introDone) return out;
  const now = clock.ms(), today = clock.today();
  for (const kind of Object.keys(RM_KINDS)) {
    if (!remindOn(kind)) continue;
    const [h, m] = remindAt(kind).split(":").map(Number);
    for (let i = 0; i < RM_DAYS; i++) {
      const day = addDays(today, i), d = new Date(day + "T12:00:00"); d.setHours(h, m, 0, 0);
      const at = d.getTime() - clock.offset; // real time (the debug clock may be shifted)
      if (at <= Date.now() + 30000 || (day === today && remindDone(kind, day))) continue;
      out.push({ kind, day, at, id: RM_KINDS[kind].base + i, ...remindText(kind, day) });
    }
  }
  return out;
}

/* ---------- Android: phone notifications ---------- */
const remindNative = () => nativePlugin("LocalNotifications");
async function remindSchedule(force) {
  if (!remindNative() || RM.busy || !S) return;
  RM.busy = true;
  try {
    const p = await nat("LocalNotifications", "checkPermissions"); RM.perm = p && p.display;
    const L = RM.perm === "granted" ? remindPlan() : [];
    const sig = J(L.map((n) => [n.id, n.at, n.title, n.body]));
    if (!force && sig === RM.sig) return;
    const pend = await nat("LocalNotifications", "getPending").catch(() => ({ notifications: [] }));
    const ours = ((pend && pend.notifications) || []).filter((n) => n.id >= 7100 && n.id < 7300).map((n) => ({ id: n.id }));
    if (ours.length) await nat("LocalNotifications", "cancel", { notifications: ours });
    if (L.length) {
      try { await nat("LocalNotifications", "createChannel", { id: RM_CHANNEL, name: "Reminders", description: "Morning quest board and evening campfire", importance: 4, visibility: 1 }); } catch (e) {}
      await nat("LocalNotifications", "schedule", { notifications: L.map((n) => ({ id: n.id, title: n.title, body: n.body, channelId: RM_CHANNEL, schedule: { at: new Date(n.at).toISOString(), allowWhileIdle: true }, extra: { go: RM_KINDS[n.kind].go, kind: n.kind } })) });
    }
    RM.sig = sig;
  } catch (e) { RM.perm = RM.perm || "error"; } finally { RM.busy = false; }
}
function remindSoon(ms = 3000) { clearTimeout(RM.t); RM.t = setTimeout(() => { remindSchedule(false); remindWebTick(); }, ms); }
async function remindAskNative() {
  try { const r = await nat("LocalNotifications", "requestPermissions"); RM.perm = r && r.display; }
  catch (e) { RM.perm = "error"; }
  await remindSchedule(true); render();
  if (RM.perm !== "granted") toast("Notifications are blocked for Storybound. Turn them on in Android Settings › Apps › Storybound › Notifications.", 6000);
}
/* tapping a notification opens the Board or the Campfire (the plugin holds the tap until a listener is added) */
function remindListen() {
  if (!remindNative()) return;
  const go = (ev) => { const x = ev && ev.notification && ev.notification.extra; if (x && x.go) remindGo(x.go); };
  try {
    const cap = window.Capacitor;
    if (cap.registerPlugin) cap.registerPlugin("LocalNotifications").addListener("localNotificationActionPerformed", go);
    else cap.nativeCallback("LocalNotifications", "addListener", { eventName: "localNotificationActionPerformed" }, go);
  } catch (e) {}
}

/* ---------- web and PC ---------- */
const remindWebOk = () => !isAndroidShell() && "Notification" in window;
function firedGet() { return lsGet(RM_FIRED) || {}; }
async function remindShow(n) {
  const opts = { body: n.body, icon: "art/icon-192.png", badge: "art/icon-192.png", tag: "storybound-" + n.kind, data: { go: RM_KINDS[n.kind].go } };
  if (document.visibilityState === "visible") { toast(`${n.title}: ${n.body}`, 7000); return; } // the app is in front: a gentle note is enough
  if (Notification.permission !== "granted") return;
  try { const reg = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration()); if (reg) { await reg.showNotification(n.title, opts); return; } } catch (e) {}
  try { const x = new Notification(n.title, opts); x.onclick = () => { window.focus(); remindGo(opts.data.go); x.close(); }; } catch (e) {}
}
/* while the app is open (even in the background), fire a reminder within 2 hours of its time, once a day */
function remindWebTick() {
  if (!S || !S.introDone || isAndroidShell()) return;
  const today = clock.today(), now = clock.minutes(), fired = firedGet();
  for (const kind of Object.keys(RM_KINDS)) {
    if (!remindOn(kind) || fired[kind] === today || remindDone(kind)) continue;
    const t = toMin(remindAt(kind)); if (now < t || now > t + 120) continue;
    fired[kind] = today; lsSet(RM_FIRED, fired);
    remindShow({ kind, ...remindText(kind, today) });
  }
}
setInterval(remindWebTick, 30000);
async function remindAskWeb() {
  try { await Notification.requestPermission(); } catch (e) {}
  render();
  if (Notification.permission === "denied") toast("Notifications are blocked for this site. You can allow them in the browser's site settings.", 6000);
}
/* a calendar file: daily events with an alert, so reminders arrive even when Storybound is closed */
function remindICS() {
  const p2 = pad, d0 = clock.today().replace(/-/g, ""), stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const esc2 = (s) => String(s || "").replace(/[\\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const ev = Object.keys(RM_KINDS).filter(remindOn).map((kind) => {
    const [h, m] = remindAt(kind).split(":").map(Number), t = remindText(kind, "calendar");
    return ["BEGIN:VEVENT", `UID:storybound-${kind}@storybound`, "DTSTAMP:" + stamp, `DTSTART:${d0}T${p2(h)}${p2(m)}00`, "DURATION:PT10M", "RRULE:FREQ=DAILY",
      "SUMMARY:" + esc2("Storybound: " + RM_KINDS[kind].label), "DESCRIPTION:" + esc2(`${t.body}\n\nOpen Storybound: https://bastion797.github.io/storybound/?go=${RM_KINDS[kind].go}`),
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc2(t.title), "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"].join("\r\n");
  });
  return { n: ev.length, ics: ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Storybound//Reminders//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Storybound", ...ev, "END:VCALENDAR"].join("\r\n") };
}
ACT.remindCal = async () => {
  const { n, ics } = remindICS(); if (!n) return toast("Turn on a reminder first.");
  const name = "storybound-reminders.ics";
  try {
    const f = new File([ics], name, { type: "text/calendar" });
    if (/Android|iPhone|iPad/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: "Storybound reminders" }); return; }
    const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
    toast("Calendar file saved. Open it to add the reminders to your calendar. Make it again after you change the times.", 6000);
  } catch (e) { if (!(e && e.name === "AbortError")) toast("Couldn't make the calendar file."); }
};

/* ---------- open the Board or the Campfire from a reminder ---------- */
function remindGo(tab) {
  if (!["today", "log"].includes(tab)) return;
  const go = () => { if (!S || !S.introDone) return false; if (typeof ACT.ovClose === "function" && $("#ov")) ACT.ovClose(); ACT.tab(tab); return true; };
  if (go()) return;
  let n = 0; const iv = setInterval(() => { if (go() || ++n > 50) clearInterval(iv); }, 200);
}
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", (ev) => { if (ev.data && ev.data.storyboundGo) remindGo(ev.data.storyboundGo); });
{ const q = new URLSearchParams(location.search).get("go"); if (q) { remindGo(q); try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {} } }

/* reschedule when the app opens, comes back, or anything changes (planning the day or gathering skips today's nudge) */
{ const _p = persist; persist = function () { const r = _p.apply(this, arguments); remindSoon(); return r; }; }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") remindSoon(800); });
setTimeout(() => { remindListen(); remindSoon(1500); }, 300);

/* ---------- Settings card ---------- */
function remindCardHtml() {
  const r = remindSettings(), anyOn = Object.keys(RM_KINDS).some((k) => r[k].on);
  const shellOld = isAndroidShell() && !remindNative();
  let how = "";
  if (shellOld) how = `<div class="small">Phone notifications need the newest Storybound app. <a class="gold" href="https://github.com/bastion797/storybound/releases/latest/download/Storybound.apk">Get it</a></div>`;
  else if (remindNative()) how = RM.perm === "granted" ? `<div class="small muted">Phone notifications are on. Tapping one opens the Board or the Campfire.</div>`
    : anyOn ? `<div class="small">Storybound needs permission to send notifications. <button class="btn sm" data-act="remindAllow">Allow notifications</button></div>` : "";
  else if (remindWebOk()) how = `<div class="small muted">${Notification.permission === "granted" ? "This browser shows them while Storybound is open, even in the background." : anyOn ? `This browser can show them while Storybound is open. <button class="btn ghost sm" data-act="remindAllow">Allow notifications</button>` : "Shown while Storybound is open."} When it's closed, a browser can't wake it, so add them to your calendar too.</div>
      ${anyOn ? `<button class="btn ghost sm" data-act="remindCal" style="margin-top:6px">📅 Add to your calendar</button>` : ""}`;
  const row = (k, sub) => `<div class="row wrap" style="margin-top:8px;align-items:center"><label class="row small grow" style="min-width:180px"><input type="checkbox" data-chg="remindOn" data-arg="${k}" ${r[k].on ? "checked" : ""}> <span><b>${esc(RM_KINDS[k].label)}</b><br><span class="muted">${sub}</span></span></label>
    <input type="time" value="${esc(remindAt(k))}" data-chg="remindAt" data-arg="${k}" aria-label="${esc(RM_KINDS[k].label)} time" style="width:9.5em"></div>`;
  const ch = S.profile && S.profile.chrono;
  return `<div class="card" id="remindCard">${hasArt("remind-messenger") ? `<div style="float:right">${ph("remind-messenger", 72, 72)}</div>` : ""}<b>Reminders</b>
    <div class="small muted">${ch ? `Timed to your day: awake ${esc(fmtTime(ch.wake))}, asleep ${esc(fmtTime(ch.sleep))}.` : "Pick your times, or set your wake and sleep times in the Heart's intro."} Skipped on days you've already done it.</div>
    ${row("morning", "Choose today's quests on the board")}${row("evening", "Tell the fire about your day and gather")}
    <div style="margin-top:8px">${how}</div></div>`;
}
CHG.remindOn = (v, el) => {
  const k = el.dataset.arg; remindSettings()[k].on = el.checked; persist(); render();
  if (el.checked) { if (remindNative() && RM.perm !== "granted") remindAskNative(); else if (remindWebOk() && Notification.permission === "default") remindAskWeb(); }
};
CHG.remindAt = (v, el) => { const k = el.dataset.arg; if (!/^\d\d:\d\d$/.test(v)) return; remindSettings()[k].at = v; persist(); toast(`${RM_KINDS[k].label}: ${fmtTime(v)}`); };
ACT.remindAllow = () => (remindNative() ? remindAskNative() : remindAskWeb());
ACT.remindYes = () => {
  S.settings.remindAsked = true; const r = remindSettings(); r.morning.on = true; r.evening.on = true; persist();
  ACT.open("settings"); setTimeout(() => { const el = $("#remindCard"); if (el) el.scrollIntoView({ block: "center" }); }, 350);
  if (remindNative()) remindAskNative(); else if (remindWebOk() && Notification.permission === "default") remindAskWeb();
  toast(`Reminders on: ${fmtTime(remindAt("morning"))} and ${fmtTime(remindAt("evening"))}. Change the times here.`, 5000);
};
ACT.remindNo = () => { S.settings.remindAsked = true; persist(); render(); toast("No reminders. You can turn them on any time in Settings."); };
