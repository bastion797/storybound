"use strict";
/* =================== Backup and sync ===================
   Progress lives in this device's storage (localStorage, key KEY in core.js). Two ways to keep it safe:

   1. Backup file. "Save a backup file" writes storybound-backup-<day>.json (web: download or share sheet;
      Android: the share sheet via the Filesystem and Share plugins, so it can go to Drive, Files, email...).
      "Restore" reads one back (or pasted text). The copy you had just before a restore is kept, so it can be undone.

   2. Sync between devices (phone app, PC browser, ...). Optional, off by default, and the app stays offline-first:
      everything still works without it, and changes sync when there is a connection.
      The whole save is encrypted on the device (AES-GCM 256, key from your passphrase via PBKDF2-SHA256)
      and kept as one file, storybound-sync.json, in a PRIVATE GitHub repository the player owns
      (GitHub only ever sees scrambled bytes). Same design as Littlespring's sync (its js/sync.js).
      Changes from both devices are merged item by item: a three-way merge against the last synced copy
      (kept in IndexedDB), so a quest added on the phone and a potion ticked on the PC both survive.
      A second device joins with a link code (holds the repository, token and key: keep it private)
      or by typing the same repository, token and passphrase.

   Device-only fields (open tab, debug clock, night-lock escape, Littlespring link switch) are never synced. */

const SB_SYNC_FILE = "storybound-sync.json", SB_SYNC_KEY = "storybound.sync", SB_SYNC_EDIT = "storybound.sync.edit";
const SB_BACKUP_AT = "storybound.backup.at", SB_BEFORE = "storybound.backup.before";
const SB_KDF_IT = 600000;
const SB_LOCAL = ["tab", "sub", "clockOffset", "escapeUntil", "nightLockOff", "selJourney", "chapterRun", "intro"];
const SB_LOCAL_SETTINGS = ["lsLink"];
const SY = { busy: false, t: null, iv: null, err: null, applying: false };

/* ---------- small helpers ---------- */
const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const lsDel = (k) => { try { localStorage.removeItem(k); } catch (e) {} };
const J = (x) => JSON.stringify(x), jeq = (a, b) => J(a) === J(b);
const isObj = (x) => x && typeof x === "object" && !Array.isArray(x);
function bytesB64(u8) { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function b64Bytes(s) { const b = atob(String(s).replace(/\s/g, "")), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
const b64u = (s) => s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), ub64u = (s) => s.replace(/-/g, "+").replace(/_/g, "/");
async function gz(u8, on) { if (!("CompressionStream" in window)) return null; const s = new Blob([u8]).stream().pipeThrough(on ? new CompressionStream("gzip") : new DecompressionStream("gzip")); return new Uint8Array(await new Response(s).arrayBuffer()); }
function agoText(t) { if (!t) return "never"; const s = (Date.now() - t) / 1000; return s < 60 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) === 1 ? "yesterday" : Math.round(s / 86400) + " days ago"; }
const nativePlugin = (n) => !!(isAndroidShell() && window.Capacitor.isPluginAvailable && window.Capacitor.isPluginAvailable(n));
const nat = (plugin, method, opts = {}) => window.Capacitor.nativePromise(plugin, method, opts);

/* ---------- the shared part of a save (what backups and sync carry) ---------- */
function shareable(o) {
  const c = clone(o);
  for (const k of SB_LOCAL) delete c[k];
  if (c.settings) for (const k of SB_LOCAL_SETTINGS) delete c.settings[k];
  return c;
}
/* a save from a file or another device, filled out with today's defaults (same as boot in index.html) */
function hydrateState(o) {
  const s = Object.assign(defaultState(), o || {});
  for (const k of ["settings", "profile", "treasury", "library", "inventory", "research", "screen"]) s[k] = Object.assign(defaultState()[k], (o || {})[k] || {});
  return s;
}
/* swap in a new save but keep this device's own fields */
function adoptState(incoming) {
  const keep = {}; for (const k of SB_LOCAL) keep[k] = S[k];
  const keepSet = {}; for (const k of SB_LOCAL_SETTINGS) keepSet[k] = S.settings[k];
  const next = hydrateState(incoming);
  for (const k of SB_LOCAL) if (keep[k] !== undefined) next[k] = keep[k];
  for (const k of SB_LOCAL_SETTINGS) if (keepSet[k] !== undefined) next.settings[k] = keepSet[k];
  if (["tools", "you", "home", "today", "potions", "map", "log"].indexOf(next.tab) < 0) next.tab = "home";
  if (next.introDone && !S.introDone) { next.tab = "home"; next.sub = null; document.body.classList.remove("intro-mode"); } // brought a camp in from the intro
  S = next;
}
const looksLikeSave = (o) => isObj(o) && Array.isArray(o.log) && isObj(o.settings);

/* =================== 1. Backup file =================== */
function backupDoc() { return { storybound: "backup", v: 1, app: VERSION, at: Date.now(), data: shareable(S) }; }
async function saveBackupFile() {
  flushSave();
  const name = `storybound-backup-${clock.today()}.json`, txt = JSON.stringify(backupDoc());
  const done = () => { lsSet(SB_BACKUP_AT, Date.now()); render(); };
  try {
    if (nativePlugin("Filesystem") && nativePlugin("Share")) {
      const w = await nat("Filesystem", "writeFile", { path: name, data: txt, directory: "CACHE", encoding: "utf8" });
      await nat("Share", "share", { title: "Storybound backup", text: "My Storybound backup", url: w.uri, dialogTitle: "Keep your backup somewhere safe" });
      done(); return;
    }
    if (isAndroidShell()) { await copyBackupText(); return; } // older Android app: no file plugins yet
    if (CAP.downloads) { await CAP.downloads.save({ filename: name, data: txt }); done(); return; }
    const f = new File([txt], name, { type: "application/json" });
    if (/Android|iPhone|iPad/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: "Storybound backup" }); done(); return; }
    const u = URL.createObjectURL(f), a = document.createElement("a"); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
    done(); toast("Backup saved to your downloads.");
  } catch (e) { if (!(e && (e.name === "AbortError" || /cancel/i.test(e.message || "")))) toast("Couldn't save the backup file. Try Copy as text instead."); }
}
async function copyBackupText() {
  flushSave();
  const txt = JSON.stringify(backupDoc());
  try { await navigator.clipboard.writeText(txt); lsSet(SB_BACKUP_AT, Date.now()); toast("Backup copied. Paste it into a note or an email to yourself."); render(); }
  catch (e) { overlay(`<b>Your backup</b><div class="small muted">Select all of this and copy it somewhere safe.</div><textarea style="width:100%" rows="8" readonly>${esc(txt)}</textarea><button class="btn" data-act="ovClose">Done</button>`); lsSet(SB_BACKUP_AT, Date.now()); }
}
/* restore: parse, show what's in it, then swap it in (keeping the current save for Undo) */
function parseBackup(txt) {
  let o; try { o = JSON.parse(String(txt).trim()); } catch (e) { throw new Error("That isn't a Storybound backup (it doesn't read as one)."); }
  if (o && o.storybound === "sync") throw new Error("That's an encrypted sync file. Use Sync between devices instead.");
  const data = o && o.storybound === "backup" ? o.data : o;
  if (!looksLikeSave(data)) throw new Error("That isn't a Storybound backup.");
  return { data, at: (o && o.at) || null };
}
function backupSummary(d) {
  const lv = (() => { try { return levelOf(sum(d.log, (e) => e.xp)); } catch (e) { return 1; } })();
  const days = new Set(d.log.filter((e) => e && e.day && !["debug", "loot", "system"].includes(e.kind)).map((e) => e.day)).size;
  return `${d.name ? esc(d.name) + ", " : ""}level ${lv}, ${days} active day${days === 1 ? "" : "s"}, ${Object.keys(d.guardians || {}).length} guardian${Object.keys(d.guardians || {}).length === 1 ? "" : "s"}`;
}
let pendingRestore = null;
function askRestore(txt) {
  let b; try { b = parseBackup(txt); } catch (e) { toast(e.message, 5000); return; }
  pendingRestore = b;
  overlay(`<b>Restore this backup?</b><div class="small" style="margin:6px 0">${backupSummary(b.data)}${b.at ? ` · saved ${esc(fmtDay(dayKey(new Date(b.at))))}` : ""}</div>
    <div class="small muted">It replaces what's on this device now (${backupSummary(shareable(S))}). Your current camp is kept for a while, so you can undo this from Settings.</div>
    <div class="row" style="margin-top:10px"><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Cancel</button><button class="btn gold" data-act="doRestore">Restore</button></div>`);
}
ACT.doRestore = () => {
  const b = pendingRestore; pendingRestore = null; if (!b) return;
  flushSave(); lsSet(SB_BEFORE, { at: Date.now(), data: shareable(S) });
  adoptState(b.data); persist(); flushSave(); ACT.ovClose(); render(); toast("Backup restored. Welcome back.");
  if (syncCfg()) { lsSet(SB_SYNC_EDIT, Date.now()); syncSoon(1500); }
};
ACT.undoRestore = async () => {
  const b = lsGet(SB_BEFORE); if (!b || !looksLikeSave(b.data)) return;
  if (!(await confirmBox("Go back to the camp you had before the last restore?", "Undo the restore", "Keep this one"))) return;
  adoptState(b.data); lsDel(SB_BEFORE); persist(); flushSave(); render(); toast("Back to your camp from before the restore.");
  if (syncCfg()) { lsSet(SB_SYNC_EDIT, Date.now()); syncSoon(1500); }
};
ACT.saveBackup = () => saveBackupFile();
ACT.copyBackup = () => copyBackupText();
ACT.restoreBackup = () => overlay(`<b>Restore from a backup</b>
  <div class="small muted" style="margin:4px 0 8px">Pick the storybound-backup file you saved, or paste a backup you copied.</div>
  <label class="btn ghost sm" style="display:inline-block;cursor:pointer">Choose a file<input type="file" accept=".json,application/json,text/plain" data-chg="restoreFile" hidden></label>
  <form data-sub="restorePaste" style="margin-top:8px"><textarea name="txt" rows="4" style="width:100%" placeholder="…or paste a backup here"></textarea>
  <div class="row"><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Cancel</button><button class="btn">Next</button></div></form>`);
CHG.restoreFile = (v, el) => { const f = el.files && el.files[0]; if (!f) return; if (f.size > 20e6) return toast("That file is too big to be a Storybound backup."); f.text().then(askRestore, () => toast("Couldn't read that file.")); };
SUB.restorePaste = (d) => { if (!d.txt.trim()) return toast("Paste a backup first."); askRestore(d.txt); };
// older buttons and the debug panel still call these names
ACT.exportData = ACT.copyBackup; ACT.downloadData = ACT.saveBackup; ACT.importData = ACT.restoreBackup;

/* =================== 2. Sync between devices =================== */
const syncCfg = () => lsGet(SB_SYNC_KEY);

/* the last synced copy (base of the three-way merge) lives in IndexedDB */
function syDB() { return new Promise((res, rej) => { const r = indexedDB.open("sb-sync", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function baseGet() { try { const db = await syDB(); return await new Promise((res) => { const q = db.transaction("kv").objectStore("kv").get("base"); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch (e) { return null; } }
async function baseSet(v) { try { const db = await syDB(); await new Promise((res) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(v, "base"); t.oncomplete = res; t.onerror = res; }); } catch (e) {} }

/* three-way merge: items are matched by id (or by value when they have none); a change on one side wins over no change;
   an item removed on one side and untouched on the other stays removed; a true clash goes to the newer edit */
const itemKey = (x) => (isObj(x) && x.id != null ? "i" + x.id : "j" + J(x));
function merge3(b, l, r, localNewer) {
  if (jeq(l, r)) return l;
  if (b !== undefined && jeq(b, l)) return r;
  if (b !== undefined && jeq(b, r)) return l;
  if (Array.isArray(l) && Array.isArray(r)) {
    const B = new Map((Array.isArray(b) ? b : []).map((x) => [itemKey(x), x])), L = new Map(l.map((x) => [itemKey(x), x])), Rm = new Map(r.map((x) => [itemKey(x), x])), out = [];
    for (const k of [...L.keys(), ...[...Rm.keys()].filter((k) => !L.has(k))]) {
      const inL = L.has(k), inR = Rm.has(k), inB = B.has(k);
      if (inL && inR) { out.push(merge3(B.get(k), L.get(k), Rm.get(k), localNewer)); continue; }
      if (inL) { if (inB && jeq(B.get(k), L.get(k))) continue; out.push(L.get(k)); continue; } // removed on the other device
      if (inR) { if (inB && jeq(B.get(k), Rm.get(k))) continue; out.push(Rm.get(k)); }
    }
    return out;
  }
  if (isObj(l) && isObj(r)) {
    const o = {}, bb = isObj(b) ? b : {};
    for (const k of new Set([...Object.keys(l), ...Object.keys(r)])) {
      const inL = k in l, inR = k in r;
      if (inL && inR) { o[k] = merge3(bb[k], l[k], r[k], localNewer); continue; }
      const v = inL ? l[k] : r[k]; if (k in bb && jeq(bb[k], v)) continue; o[k] = v;
    }
    return o;
  }
  return localNewer ? l : r;
}
function sortLog(s) { if (Array.isArray(s.log)) s.log.sort((a, b) => (a.t || 0) - (b.t || 0)); return s; }

/* GitHub contents API */
async function gh(path, opt = {}) {
  const c = syncCfg();
  try { return await fetch("https://api.github.com" + path, { ...opt, cache: "no-store", headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", Authorization: "Bearer " + c.token, ...(opt.headers || {}) } }); }
  catch (e) { throw new Error("net"); }
}
async function ghGet() {
  const c = syncCfg(), r = await gh(`/repos/${c.repo}/contents/${SB_SYNC_FILE}`);
  if (r.status === 404) return null; if (!r.ok) throw new Error("gh" + r.status);
  const j = await r.json(); let txt;
  if (j.content && j.encoding === "base64" && j.content.length > 0) txt = new TextDecoder().decode(b64Bytes(j.content));
  else { const r2 = await gh(`/repos/${c.repo}/git/blobs/${j.sha}`, { headers: { Accept: "application/vnd.github.raw+json" } }); if (!r2.ok) throw new Error("gh" + r2.status); txt = await r2.text(); }
  return { sha: j.sha, doc: JSON.parse(txt) };
}
async function ghPut(doc, sha) {
  const c = syncCfg(), body = { message: "Storybound sync from " + (c.name || "a device"), content: bytesB64(new TextEncoder().encode(J(doc))) };
  if (sha) body.sha = sha;
  const r = await gh(`/repos/${c.repo}/contents/${SB_SYNC_FILE}`, { method: "PUT", body: J(body), headers: { "Content-Type": "application/json" } });
  if (r.status === 409 || r.status === 422) return { conflict: true };
  if (!r.ok) throw new Error("gh" + r.status);
  return { sha: (await r.json()).content.sha };
}

/* encryption */
async function deriveKey(pass, salt, it) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pass).normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: it, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}
const syKey = () => crypto.subtle.importKey("raw", b64Bytes(syncCfg().k), "AES-GCM", false, ["encrypt", "decrypt"]);
async function seal(obj) {
  const c = syncCfg(), key = await syKey(), iv = crypto.getRandomValues(new Uint8Array(12));
  let pt = new TextEncoder().encode(J(obj)), z = 0; const zz = await gz(pt, true); if (zz) { pt = zz; z = 1; }
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, pt));
  return { storybound: "sync", v: 1, enc: "AES-GCM/PBKDF2-SHA256", it: c.it, salt: c.salt, z, iv: bytesB64(iv), ct: bytesB64(ct), at: Date.now(), dev: c.name || "", app: VERSION };
}
async function unseal(doc, key) {
  key = key || (await syKey());
  let pt = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64Bytes(doc.iv) }, key, b64Bytes(doc.ct)));
  if (doc.z) { pt = await gz(pt, false); if (!pt) throw new Error("nozip"); }
  return JSON.parse(new TextDecoder().decode(pt));
}

/* one sync round: fetch, merge, apply here, write back (retry if another device wrote in between) */
async function syncNow(manual) {
  const c = syncCfg(); if (!c || SY.busy || !S || !S.introDone) return;
  if (!navigator.onLine) { if (manual) toast("You're offline. Sync carries on when you're back online."); return; }
  SY.busy = true; SY.err = null; paintSync();
  try {
    flushSave();
    for (let tries = 0; tries < 4; tries++) {
      const rem = await ghGet(), base = await baseGet(), local = shareable(S);
      let merged = local, R = null;
      if (rem) { R = await unseal(rem.doc); const localNewer = (+lsGet(SB_SYNC_EDIT) || 0) > (+rem.doc.at || 0); merged = sortLog(merge3(base || undefined, local, R, localNewer)); }
      if (!jeq(merged, local)) {
        SY.applying = true;
        try { adoptState(merged); persist(); flushSave(); } finally { SY.applying = false; }
        const a = document.activeElement; if (!$("#ov") && !(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) render();
      }
      if (rem && jeq(merged, R)) { await baseSet(merged); break; }
      const put = await ghPut(await seal(merged), rem && rem.sha);
      if (put.conflict) continue;
      await baseSet(merged); break;
    }
    const c2 = syncCfg(); if (c2) { c2.last = Date.now(); lsSet(SB_SYNC_KEY, c2); }
    if (manual) toast("Synced ✓");
  } catch (e) {
    const m = (e && e.message) || "";
    SY.err = /gh401|gh403/.test(m) ? "GitHub didn't accept the token. It may have expired: set up sync again with a new token."
      : /gh404/.test(m) ? "Can't find the sync repository. Check that it still exists and that the token can use it."
      : e && e.name === "OperationError" ? "Couldn't unlock the synced data: the passphrase or link code doesn't match."
      : m === "net" ? "Couldn't reach GitHub. Sync tries again soon." : "Couldn't sync right now. It tries again soon.";
    if (manual) toast(SY.err, 5000);
  } finally { SY.busy = false; paintSync(); }
}
function syncSoon(ms) { if (!syncCfg()) return; clearTimeout(SY.t); SY.t = setTimeout(() => syncNow(false), ms || 15000); }
// note local edits (for clashes) and sync a little after changes
{ const _p = persist; persist = function () { const r = _p.apply(this, arguments); if (!SY.applying && syncCfg()) { lsSet(SB_SYNC_EDIT, Date.now()); syncSoon(); } return r; }; }
document.addEventListener("visibilitychange", () => { if (!syncCfg()) return; if (document.visibilityState === "hidden") { clearTimeout(SY.t); syncNow(false); } else syncSoon(800); });
addEventListener("online", () => syncSoon(1500));
function startSyncLoop() { clearInterval(SY.iv); if (!syncCfg()) return; syncSoon(2500); SY.iv = setInterval(() => { if (document.visibilityState === "visible") syncNow(false); }, 5 * 60e3); }
setTimeout(startSyncLoop, 500);

/* setup */
const deviceName = () => (isAndroidShell() ? "Android app" : /Android|iPhone|iPad/i.test(navigator.userAgent) ? "Phone browser" : "PC browser");
async function syncConnect(repo, token, pass) {
  repo = String(repo || "").trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("Type the repository as your-name/repo-name.");
  if (!String(token || "").trim()) throw new Error("Paste the token from GitHub.");
  const tmp = { repo, token: token.trim(), name: deviceName() }; lsSet(SB_SYNC_KEY, tmp);
  try {
    const r = await gh("/repos/" + repo);
    if (r.status === 401) throw new Error("GitHub didn't accept that token.");
    if (r.status === 404) throw new Error("Can't find that repository with this token. Check the name and that the token has access to it.");
    if (!r.ok) throw new Error("GitHub answered " + r.status + ". Try again in a minute.");
    if (!(await r.json()).private) throw new Error("That repository is public. Make it private first (Settings › General › Change visibility).");
    const rem = await ghGet(); let salt, it, key;
    if (rem) {
      if (!pass) throw new Error("Enter the passphrase you chose on your other device.");
      salt = rem.doc.salt; it = rem.doc.it || SB_KDF_IT; key = await deriveKey(pass, b64Bytes(salt), it);
      try { await unseal(rem.doc, key); } catch (e) { throw new Error("That passphrase doesn't match the one used on your other device."); }
    } else {
      if (!pass || pass.length < 8) throw new Error("Choose a passphrase of at least 8 characters.");
      const sb = crypto.getRandomValues(new Uint8Array(16)); salt = bytesB64(sb); it = SB_KDF_IT; key = await deriveKey(pass, sb, it);
    }
    lsSet(SB_SYNC_KEY, { ...tmp, salt, it, k: bytesB64(new Uint8Array(await crypto.subtle.exportKey("raw", key))) });
  } catch (e) { lsDel(SB_SYNC_KEY); throw e.message === "net" ? new Error("Couldn't reach GitHub. Check your connection.") : e; }
  await firstJoin(); startSyncLoop(); await syncNow(true);
}
/* joining from a new or nearly empty device: take the synced camp as it is instead of merging a fresh start into it */
async function firstJoin() {
  await baseSet(null);
  const fresh = !S.introDone || S.log.filter(isActivity).length < 3;
  if (!fresh) return;
  const rem = await ghGet(); if (!rem) return;
  const R = await unseal(rem.doc); if (!looksLikeSave(R)) return;
  flushSave(); lsSet(SB_BEFORE, { at: Date.now(), data: shareable(S) });
  SY.applying = true; try { adoptState(R); persist(); flushSave(); } finally { SY.applying = false; }
  await baseSet(R); render();
}
const linkCode = () => { const c = syncCfg(); return "SB1." + b64u(btoa(J({ r: c.repo, t: c.token, k: c.k, s: c.salt, i: c.it }))); };
async function syncUseCode(code) {
  const m = String(code || "").trim().match(/SB1\.([\w-]+)/); if (!m) throw new Error("That isn't a Storybound link code.");
  let o; try { o = JSON.parse(atob(ub64u(m[1]))); } catch (e) { throw new Error("That link code is damaged. Copy it again."); }
  lsSet(SB_SYNC_KEY, { repo: o.r, token: o.t, k: o.k, salt: o.s, it: o.i || SB_KDF_IT, name: deviceName() });
  try { const rem = await ghGet(); if (rem) await unseal(rem.doc); }
  catch (e) { lsDel(SB_SYNC_KEY); throw new Error(e.name === "OperationError" ? "That code doesn't unlock the synced data." : "Couldn't reach the sync repository with that code."); }
  await firstJoin(); startSyncLoop(); await syncNow(true);
}
function syncOff() { lsDel(SB_SYNC_KEY); lsDel(SB_SYNC_EDIT); baseSet(null); clearInterval(SY.iv); clearTimeout(SY.t); SY.err = null; toast("Sync is off on this device. Your camp here is unchanged."); render(); }

/* =================== Settings card =================== */
function paintSync() { const el = $("#syncStatus"); if (el) el.innerHTML = syncStatusText(); }
function syncStatusText() {
  const c = syncCfg(); if (!c) return "";
  if (SY.busy) return "Syncing…";
  if (SY.err) return `<span style="color:#ffb3a1">${esc(SY.err)}</span>`;
  return `On · ${esc(c.repo)} · last synced ${esc(agoText(c.last))}`;
}
function backupCardHtml() {
  const at = lsGet(SB_BACKUP_AT), before = lsGet(SB_BEFORE), c = syncCfg();
  const oldApp = isAndroidShell() && !(nativePlugin("Filesystem") && nativePlugin("Share"));
  return `<div class="card" id="backupCard">${hasArt("backup-satchel") ? `<div style="float:right">${ph("backup-satchel", 72, 72)}</div>` : ""}<b>Backup and sync</b>
    <div class="small muted">Your camp is saved on this device. Keep a copy somewhere else so a lost phone doesn't lose it.</div>
    <div class="small" style="margin-top:6px">Last backup file: ${esc(agoText(at))}</div>
    <div class="row wrap" style="margin-top:6px"><button class="btn sm" data-act="saveBackup">Save a backup file</button><button class="btn ghost sm" data-act="restoreBackup">Restore</button><button class="btn ghost sm" data-act="copyBackup">Copy as text</button>
      ${before && before.at && Date.now() - before.at < 14 * 864e5 ? `<button class="btn ghost sm" data-act="undoRestore">Undo last restore</button>` : ""}</div>
    ${oldApp ? `<div class="small muted" style="margin-top:4px">The newest Storybound app can save the file straight to Drive or Files. <a class="gold" href="https://github.com/bastion797/storybound/releases/latest/download/Storybound.apk">Get it</a></div>` : ""}
    <b style="margin-top:12px;display:block">Sync between your devices</b>
    ${c ? `<div class="small" id="syncStatus" role="status">${syncStatusText()}</div>
      <div class="row wrap" style="margin-top:6px"><button class="btn sm" data-act="syncNowBtn">Sync now</button><button class="btn ghost sm" data-act="syncShowCode">Link another device</button><button class="btn ghost sm" data-act="syncOffBtn">Turn off here</button></div>`
    : `<div class="small muted">Optional. Keeps your phone and PC on the same camp. Everything still works offline; changes sync when you're online. Your save is locked with your own passphrase before it leaves the device, and stored in a private GitHub repository that only you own.</div>
      <div class="row wrap" style="margin-top:6px"><button class="btn sm" data-act="syncSetup">Set up sync</button><button class="btn ghost sm" data-act="syncLink">I have a link code</button></div>`}</div>`;
}
const syMsg = () => `<p id="symsg" class="small" role="status" style="color:#ffb3a1;min-height:1em"></p>`;
const setSyMsg = (t) => { const el = $("#symsg"); if (el) el.textContent = t; };
ACT.syncSetup = () => overlay(`<form data-sub="syncSetup"><b>Set up sync</b>
  <ol class="small" style="padding-left:18px;margin:6px 0">
    <li><b>Make a private repository.</b> <a class="gold" href="https://github.com/new?name=storybound-sync&visibility=private&description=Encrypted%20Storybound%20sync%20data" target="_blank" rel="noopener">Create it on GitHub ›</a> Keep it Private. (A free GitHub account is enough.)</li>
    <li><b>Make a token just for it.</b> <a class="gold" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">New fine-grained token ›</a> Repository access: Only select repositories › storybound-sync. Permissions › Contents: Read and write. Copy the token.</li>
    <li><b>Fill these in.</b> If another device already syncs, use the same repository and passphrase.</li></ol>
  <label class="small muted">Repository</label><input name="repo" placeholder="your-name/storybound-sync" autocomplete="off" autocapitalize="off" spellcheck="false">
  <label class="small muted">Token</label><input name="token" type="password" autocomplete="off" spellcheck="false">
  <label class="small muted">Passphrase (8+ characters; there's no way to recover it, so write it down)</label><input name="pass" type="password" autocomplete="new-password">
  ${syMsg()}<div class="row"><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Cancel</button><button class="btn gold">Connect</button></div></form>`);
ACT.syncLink = () => overlay(`<form data-sub="syncCode"><b>Link this device</b>
  <div class="small muted" style="margin:4px 0">On the device that already syncs: Settings › Backup and sync › <b>Link another device</b>. Copy the code there and paste it here.</div>
  <textarea name="code" rows="3" style="width:100%" autocomplete="off" spellcheck="false" placeholder="SB1.…"></textarea>
  <div class="small muted">${S.introDone && S.log.length > 2 ? "Your camps are merged: anything added on either device is kept." : "This device takes the camp you already have."}</div>
  ${syMsg()}<div class="row"><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Cancel</button><button class="btn gold">Link</button></div></form>`);
let syWorking = false;
async function syRun(fn) { if (syWorking) return; syWorking = true; setSyMsg("Connecting…"); try { await fn(); ACT.ovClose(); render(); } catch (e) { setSyMsg((e && e.message) || "Something went wrong."); } finally { syWorking = false; } }
SUB.syncSetup = (d) => syRun(() => syncConnect(d.repo, d.token, d.pass));
SUB.syncCode = (d) => syRun(() => syncUseCode(d.code));
ACT.syncNowBtn = () => syncNow(true);
ACT.syncOffBtn = async () => { if (await confirmBox("Turn off sync on this device? Your camp here stays as it is, and your other devices keep syncing.", "Turn off", "Keep syncing")) syncOff(); };
ACT.syncShowCode = () => overlay(`<b>Link another device</b><div class="small muted" style="margin:4px 0">On the other device: Settings › Backup and sync › <b>I have a link code</b>, then paste this. The code unlocks your synced camp, so only send it to yourself.</div>
  <textarea rows="4" style="width:100%" readonly>${esc(linkCode())}</textarea>
  <div class="row"><span class="grow"></span><button class="btn ghost" data-act="ovClose">Done</button><button class="btn gold" data-act="syncCopyCode">Copy code</button></div>`);
ACT.syncCopyCode = async () => { try { await navigator.clipboard.writeText(linkCode()); toast("Link code copied."); } catch (e) { toast("Select the code and copy it."); } };

/* a gentle nudge on the Camp banners when nothing has been backed up in two weeks */
function backupNudgeDue() {
  if (!S || !S.introDone || syncCfg() || activeDays() < 5) return false;
  const at = lsGet(SB_BACKUP_AT) || 0, snooze = lsGet("storybound.backup.nudge") || 0;
  return Date.now() - at > 14 * 864e5 && Date.now() - snooze > 7 * 864e5;
}
ACT.backupNudgeLater = () => { lsSet("storybound.backup.nudge", Date.now()); render(); };
ACT.backupNudgeGo = () => { ACT.open("settings"); setTimeout(() => { const el = $("#backupCard"); if (el) el.scrollIntoView({ block: "center" }); }, 350); };

/* from the intro's first page: bring an existing camp to this device */
ACT.inHaveCamp = () => overlay(`<b>Bring your camp here</b><div class="small muted" style="margin:4px 0 10px">Use a backup file you saved, or link this device to one that already syncs.</div>
  <div class="col"><button class="btn" data-act="restoreBackup">Restore a backup</button><button class="btn ghost" data-act="syncLink">Link with a code</button><button class="btn ghost" data-act="syncSetup">Set up sync with my repository</button><button class="btn ghost sm" data-act="ovClose">Cancel</button></div>`);
