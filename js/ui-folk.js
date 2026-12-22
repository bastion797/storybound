"use strict";
/* =====================================================================
   Village folk: flat paper spirits that walk around the village.
   Each realm's spirits live by that realm's building. A better building
   brings more of them. They bob as they walk, and flip over like a sheet
   of paper when they turn. Positions use the panorama's own pixels.
   ===================================================================== */
/* face: which way the art looks (1 right, -1 left). go: how it moves. v: speed in panorama px per second. */
const FOLK = {
  sparrow: { face: 1, go: "hop", v: 62 }, nightwisp: { face: 1, go: "fly", v: 46 }, moonhare: { face: -1, go: "hop", v: 84 },
  beetle: { face: 1, go: "walk", v: 44 }, hare: { face: 1, go: "hop", v: 135 }, phoenixchick: { face: 1, go: "fly", v: 78 },
  imp: { face: 1, go: "hop", v: 50 }, sprout: { face: 1, go: "walk", v: 46 },
  mite: { face: 1, go: "hop", v: 46 }, lampfly: { face: 1, go: "fly", v: 66 }, starfox: { face: -1, go: "walk", v: 80 },
  coinmouse: { face: 1, go: "walk", v: 70 }, pup: { face: 1, go: "walk", v: 84 }, lark: { face: 1, go: "fly", v: 88 },
  brushfox: { face: -1, go: "walk", v: 74 }, chordbat: { face: 1, go: "fly", v: 74 }, mynah: { face: 1, go: "hop", v: 56 },
  raintoad: { face: 1, go: "hop", v: 58 }, pathmoth: { face: 1, go: "fly", v: 54 },
  gearsnail: { face: 1, go: "glide", v: 17 }, quillwren: { face: -1, go: "hop", v: 58 },
  lotuskoi: { face: 1, go: "glide", v: 34 }, candle: { face: 1, go: "hop", v: 42 }, shadowpup: { face: -1, go: "walk", v: 76 },
};
/* extra villagers (art/villager-<realm>-1 to -4) walk unless they are listed here */
const VILLAGER_GO = {
  "voices-4": { go: "fly", v: 60 }, "nourish-4": { go: "fly", v: 44 }, "rest-4": { go: "fly", v: 34 }, "mind-4": { go: "fly", v: 46 }, "inner-4": { go: "fly", v: 54 },
  "craft-4": { go: "hop", v: 52 }, "order-4": { go: "hop", v: 44 }, "wander-4": { go: "glide", v: 18 }, "rest-3": { v: 26 }, "kin-3": { v: 36 },
};
const GUARD_GO = { moth: "fly", koi: "fly", owl: "hop", parrot: "hop" };
const FOLK_PACE = 0.35;           // how fast everyone strolls; 1 is the speed in the table above
const FOLK_CHATTY = 0.4;         // chance that a rested spirit walks over to someone for a chat
const FOLK_CHATS = 5;            // most chats going on at once in the whole village
const FOLK_SAME = 3;             // at most this many of one kind per building
const FOLK_WANDER = 0.14;        // chance that a stroll goes to another neighborhood
let FOLK_DEMO = 0;               // debug only, never saved: draw every building at this tier

const DEMO_ORDER = ["wealth", "order", "kin", "mind", "craft", "nourish", "voices", "rest", "wander", "body", "inner"];
const villageTree = () => { const t = treeStage(); return FOLK_DEMO ? { ...t, ...t.all[FOLK_DEMO - 1], i: FOLK_DEMO - 1, pct: 0 } : t; };
const villageOpen = (r) => FOLK_DEMO ? DEMO_ORDER.indexOf(r) < villageTree().plots : S.realms[r] === false || plotOpen(r);
const villageFree = () => (FOLK_DEMO ? 0 : plotsFree());
const villageTier = (r) => FOLK_DEMO ? (villageOpen(r) ? FOLK_DEMO : 0) : S.nests[r] ? S.tiers[r] || 1 : 0;
/* Who lives at one building. The building's tier is the number of residents. Befriended spirits come first,
   then neighbors the player has not befriended yet. Rare and mythic spirits only show once befriended. */
function residentsOf(r) {
  const n = villageTier(r); if (!n || S.realms[r] === false || !PLOTS[r]) return [];
  const mine = (C.minorSpirits || []).filter((m) => m.realm === r && FOLK[m.id]);
  const kinds = mine.filter((m) => S.caught[m.id]).map((m) => ({ id: m.id, art: "minor-" + m.id, ...FOLK[m.id] }));
  kinds.push(...mine.filter((m) => !S.caught[m.id] && ["common", "uncommon"].includes(m.rarity)).map((m) => ({ id: m.id, art: "minor-" + m.id, ...FOLK[m.id] })));
  const turn = dayDiff("2026-01-01", clock.today()); // the extra villagers take turns by day, so a full building still shows all of them
  for (let k = 0; k < 4; k++) { const i = ((((turn + k) % 4) + 4) % 4) + 1; if (hasArt(`villager-${r}-${i}`)) kinds.push({ id: null, art: `villager-${r}-${i}`, face: 1, go: "walk", v: 58, ...VILLAGER_GO[`${r}-${i}`] }); }
  const out = [], total = Math.max(n, mine.filter((m) => S.caught[m.id]).length);
  for (let i = 0; kinds.length && i < Math.min(total, kinds.length * FOLK_SAME); i++) {
    const k = kinds[i % kinds.length], round = Math.floor(i / kinds.length);
    out.push({ ...k, key: `${r}:${k.art}:${round}`, realm: r, lawn: i % 3 === 2, h: [112, 92, 78][round] });
  }
  const g = S.guardians[r], st = g ? guardianStage(r).n : 0, art = guardianArtAt(r);
  if (art) out.push({ key: `${r}:guardian`, realm: r, art, guardian: true, face: st >= 4 ? -1 : 1, go: GUARD_GO[creatureOf(r)] || "walk", v: 50, h: [0, 0, 128, 146, 172, 186][st] || 150 });
  return out;
}
const villageFolk = () => REALM_IDS().flatMap(residentsOf);

/* ---------- where they can walk ---------- */
const FIELD = { x0: 70, x1: VILLAGE_W - 70, y0: 1326, y1: 1450 };   // the road and the grass around it
const LAWN = { y0: 912, y1: 968 };                                    // the grass behind the houses, in front of the great tree
const plotBase = (y) => y + 45;                                      // where a building meets the ground
const zAt = (y) => Math.round(y / 4);
const rnd = (a, b) => a + Math.random() * (b - a);
/* A stroll may not pass through a building or a decoration, because a flat piece would pop from behind it to in front of it. */
function pathClear(x0, y0, x1, y1) {
  const hits = (cx, cy, half) => { if ((y0 - cy) * (y1 - cy) >= 0) return false; const x = x0 + ((x1 - x0) * (cy - y0)) / (y1 - y0); return Math.abs(x - cx) < half; };
  for (const r in PLOTS) if (villageOpen(r) && hits(PLOTS[r].x, plotBase(PLOTS[r].y), 185)) return false;
  return !S.placed.slice(0, DECOR_SLOTS.length).some((d, i) => hits(DECOR_SLOTS[i][0], DECOR_SLOTS[i][1], 120));
}
function yardSpot(w) { // right by their own building
  const p = PLOTS[w.realm];
  if (w.lawn) return [clamp(p.x + rnd(-330, 330), FIELD.x0, FIELD.x1), rnd(LAWN.y0, LAWN.y1)];
  return p.y < 1100 ? [p.x + rnd(-95, 95), rnd(1168, 1262)] : [p.x + rnd(-230, 230), rnd(FIELD.y0, FIELD.y0 + 60)];
}
function folkTarget(w, all) {
  const built = REALM_IDS().filter((r) => PLOTS[r] && villageTier(r));
  for (let i = 0; i < 10; i++) {
    let x, y;
    if (w.lawn || Math.random() < 0.4) [x, y] = yardSpot(w);
    else { const at = Math.random() < FOLK_WANDER && built.length ? pick(built) : w.realm; x = PLOTS[at].x + rnd(-380, 380); y = rnd(FIELD.y0, FIELD.y1); }
    x = clamp(x, FIELD.x0, FIELD.x1);
    if (!pathClear(w.x, w.y, x, y)) continue;
    if (all.some((o) => o !== w && Math.abs(o.tx - x) < 75 && Math.abs(o.ty - y) < 22)) continue;
    return [x, y];
  }
  return null;
}

/* ---------- drawing ---------- */
const folkState = new Map();     // survives re-renders, so nobody jumps when a sheet opens
let folkChats = [];
let folkLive = [], folkRaf = 0, folkLast = 0, folkK = 0, folkView = [0, 0], folkTalk = null, villageScroll = null;
const folkStill = () => !campMotion();
function folkHtml(list) {
  return list.map((f) => `<div class="v-folk${f.guardian ? " guardian" : ""}" data-key="${esc(f.key)}" ${f.guardian ? `data-act="villagePlot" data-arg="${f.realm}"` : `data-act="folkTap" data-arg="${esc(f.key)}"`} aria-hidden="true"><i class="v-shade"></i><div class="v-paper"><img src="art/${f.art}.webp" alt="" draggable="false"></div></div>`).join("");
}
/* The art has empty space around the character. Find the real edges, so feet touch the ground. */
const folkBox = {};
function measureFolk(img, art) {
  if (folkBox[art]) return folkBox[art];
  const W = img.naturalWidth, H = img.naturalHeight; let box = { W, H, l: 0, r: 1, t: 0, b: 1 };
  try {
    const n = 64, c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, n, n);
    const a = g.getImageData(0, 0, n, n).data; let l = n, r = 0, t = n, b = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (a[(y * n + x) * 4 + 3] > 90) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    if (r > l && b > t) box = { W, H, l: l / n, r: r / n, t: t / n, b: b / n };
  } catch (e) { /* the image can't be read here: use the whole picture */ }
  return (folkBox[art] = box);
}
function sizeFolk(w) {
  const img = w.el.querySelector("img"); if (!img.naturalWidth || !folkK) return;
  const b = measureFolk(img, w.art), vw = (b.r - b.l) * b.W, vh = (b.b - b.t) * b.H, s = (w.h * folkK) / Math.max(vw, vh);
  w.pw = vw * s; w.ph = vh * s;
  Object.assign(w.paper.style, { width: `${w.pw}px`, height: `${w.ph}px`, left: `${-w.pw / 2}px`, top: `${-w.ph}px` });
  Object.assign(img.style, { width: `${b.W * s}px`, height: `${b.H * s}px`, left: `${-b.l * b.W * s}px`, top: `${-b.t * b.H * s}px` });
  Object.assign(w.shade.style, { width: `${w.pw * 0.72}px`, left: `${-w.pw * 0.36}px`, height: `${w.pw * 0.2}px`, top: `${-w.pw * 0.1}px` });
  w.ready = true;
}
function placeFolk(w) {
  if (!w.ready) return;
  const k = folkK, moving = w.mode === "walk", s = 0.88 + ((w.y - 1100) / 350) * 0.2, still = folkStill();
  let up = 0, rock = 0, sx = 1, sy = 1;
  if (w.go === "fly") { up = 46 + Math.sin(w.ph0 + w.time * 2.6) * 11; rock = moving ? 7 * Math.sign(w.dir) + Math.sin(w.time * 5) * 2 : Math.sin(w.time * 2) * 3; }
  else if (moving && w.go === "hop") { const t = Math.sin((w.step % 1) * Math.PI); up = t * 26; sy = 0.93 + t * 0.12; sx = 2 - sy; rock = Math.cos((w.step % 1) * Math.PI) * -5 * w.dir; }
  else if (moving && w.go === "walk") { up = Math.abs(Math.sin(w.step * Math.PI)) * 9; rock = Math.sin(w.step * Math.PI) * 5.5; }
  else { const b = Math.sin(w.ph0 + w.time * (w.go === "glide" && moving ? 5 : 2.2)); sy = 1 + b * 0.016; sx = 1 - b * 0.012; }
  if (still) { up = w.go === "fly" ? 46 : 0; rock = 0; sx = sy = 1; }
  if (w.jump > 0) up += Math.sin((1 - w.jump) * Math.PI) * 34;
  const pop = 1 - Math.pow(1 - w.pop, 3);
  w.el.style.transform = `translate3d(${(w.x * k).toFixed(1)}px,${(w.y * k).toFixed(1)}px,0) scale(${s.toFixed(3)})`;
  w.paper.style.transform = `translateY(${(-up * k).toFixed(1)}px) rotateX(${((1 - pop) * -88).toFixed(1)}deg) rotateY(${w.ry.toFixed(1)}deg) rotate(${(rock * (w.ry > 90 ? -1 : 1)).toFixed(2)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
  w.shade.style.opacity = ((0.42 - Math.min(up, 60) * 0.0035) * pop).toFixed(2);
  const z = zAt(w.y); if (z !== w.z) { w.z = z; w.el.style.zIndex = z; }
}

/* ---------- moving ---------- */
const faceTo = (w, dir) => { if (dir) w.dir = dir > 0 ? 1 : -1; };
function restFolk(w, a = 2, b = 7.5) { w.meet = null; w.mode = "idle"; w.wait = rnd(a, b); w.tx = w.x; w.ty = w.y; }
function stepFolk(w, dt, all) {
  w.time += dt * 0.75;
  if (w.delay > 0) { w.delay -= dt; return; }
  if (w.pop < 1) { w.pop = Math.min(1, w.pop + dt / 0.55); return; }
  if (w.jump > 0) w.jump = Math.max(0, w.jump - dt / 0.55);
  const want = w.dir === w.face ? 0 : 180, d = want - w.ry;
  if (d) w.ry += Math.sign(d) * Math.min(Math.abs(d), dt * 380);   // the paper flip, about half a second
  if (w.mode === "walk") {
    const dx = w.tx - w.x, dy = w.ty - w.y, dist = Math.hypot(dx, dy), go = w.v * FOLK_PACE * dt;
    if (dist <= go) { w.x = w.tx; w.y = w.ty; const o = w.meet; restFolk(w); startChat(w, o && canChat(o) ? o : neighbor(w, all)); return; }
    w.x += (dx / dist) * go; w.y += (dy / dist) * go;
    w.step += go / (w.go === "hop" ? 34 : 17);
  } else if (w.chat) {
    // standing still while they talk
  } else if ((w.wait -= dt) <= 0) {
    const to = visitSpot(w, all) || folkTarget(w, all);
    if (!to) { restFolk(w, 0.5, 1.5); return; }
    [w.tx, w.ty] = to; w.mode = "walk"; w.step = 0;
    if (Math.abs(w.tx - w.x) > 6) faceTo(w, w.tx - w.x);
  }
}
/* ---------- stopping to talk: two spirits face each other and take turns with tiny speech bubbles ---------- */
const canChat = (o) => o.mode === "idle" && !o.chat && o.pop >= 1 && o !== folkTalk?.w && folkLive.includes(o);
const chatGap = (a, b) => ((a.pw || 40) + (b.pw || 40)) / 2 / (folkK || 1) + 10;
const chatRoom = (x, y) => folkChats.length < FOLK_CHATS && !folkChats.some((c) => Math.abs(c.a.x - x) < 340 && Math.abs(c.a.y - y) < 260);
function neighbor(w, all) { return all.find((o) => o !== w && canChat(o) && Math.abs(o.x - w.x) < 200 && Math.abs(o.x - w.x) > 60 && Math.abs(o.y - w.y) < 45) || null; }
/* Walk up beside someone who is standing around. They wait for the visitor. */
function visitSpot(w, all) {
  if (Math.random() > FOLK_CHATTY) return null;
  const near = all.filter((o) => o !== w && canChat(o) && !all.some((q) => q.meet === o) && !!o.lawn === !!w.lawn && Math.abs(o.x - w.x) < 520 && chatRoom(o.x, o.y));
  for (let i = 0; near.length && i < 4; i++) {
    const o = pick(near), x = o.x + (w.x < o.x ? -1 : 1) * chatGap(w, o), y = o.y + 1;
    if (x < FIELD.x0 || x > FIELD.x1 || !pathClear(w.x, w.y, x, y)) continue;
    w.meet = o; o.wait = Math.hypot(x - w.x, y - w.y) / (w.v * FOLK_PACE) + 1.5;
    return [x, y];
  }
  return null;
}
function startChat(a, b) {
  if (!b || !chatRoom(a.x, a.y)) return;
  const any = getPath("village.chats.any") || [], own = getPath("village.chats." + a.realm) || [];
  const talk = pick(Math.random() < 0.6 && own.length ? own : any); if (!talk) return;
  faceTo(a, b.x - a.x); faceTo(b, a.x - b.x);
  const c = { a, b, lines: talk.map((l) => fill(l, baseVars())), i: 0, t: 0.8, line: null, el: null };
  a.chat = b.chat = c; folkChats.push(c);
}
function stepChats(dt) {
  for (const c of [...folkChats]) {
    if ((c.t -= dt) > 0) continue;
    if (c.el) { c.el.remove(); c.el = null; }
    if (c.line) { c.line = null; c.t = 0.6; continue; }       // a short breath between lines
    if (c.i >= c.lines.length) { endChat(c); continue; }
    c.who = c.i % 2 ? c.b : c.a; c.line = c.lines[c.i++]; c.t = 2.6 + c.line.length * 0.065;
    c.who.jump = 0.6; sayBubble(c);
  }
}
function sayBubble(c) {
  const board = $("#village .v-board"), w = c.who; if (!board || !folkK || !w.ph) return;
  const el = document.createElement("span"); el.className = "v-chat"; el.textContent = c.line;
  el.style.left = `${w.x * folkK}px`; el.style.top = `${w.y * folkK - w.ph * (0.88 + ((w.y - 1100) / 350) * 0.2) - (w.go === "fly" ? 62 : 8) * folkK}px`;
  board.appendChild(el); c.el = el;
}
function endChat(c) {
  if (c.el) c.el.remove();
  folkChats = folkChats.filter((x) => x !== c); c.a.chat = c.b.chat = null; restFolk(c.a, 0.6, 3); restFolk(c.b, 0.6, 3);
}
function folkTick(t) {
  folkRaf = 0;
  if (!$("#village")) { folkLast = 0; folkLive = []; return; }
  const dt = Math.min(0.06, (t - (folkLast || t)) / 1000); folkLast = t;
  stepChats(dt);
  for (const w of folkLive) {
    stepFolk(w, dt, folkLive);
    const px = w.x * folkK, seen = px > folkView[0] - 130 && px < folkView[1] + 130;
    if (seen) placeFolk(w);                 // off-screen spirits keep walking but are not drawn
  }
  folkRaf = requestAnimationFrame(folkTick);
}

/* ---------- tapping one ---------- */
ACT.folkTap = (key) => {
  const w = folkLive.find((x) => x.key === key); if (!w) return;
  if (folkTalk) endTalk();
  if (w.chat) endChat(w.chat);
  const m = w.id && MINOR(w.id), friend = m && S.caught[m.id];
  restFolk(w, 4.2, 4.2); if (!folkStill()) w.jump = 1;
  const line = !m ? msg("village.villager", { building: buildingName(w.realm) }) : friend ? m.lore : msg("village.stranger", { realm: R(w.realm).name });
  const el = document.createElement("div"); el.className = "v-say"; el.setAttribute("role", "status");
  el.innerHTML = `<b>${esc(m ? m.name : R(w.realm).name + " villager")}</b>${esc(line)}`;
  const v = $("#village"), board = $("#village .v-board"); board.appendChild(el);
  const half = el.offsetWidth / 2 + 8, x = w.x * folkK, cx = clamp(x, v.scrollLeft + half, v.scrollLeft + v.clientWidth - half);
  el.style.left = `${cx}px`; el.style.top = `${w.y * folkK - w.ph * 1.1 - (w.go === "fly" ? 60 : 16) * folkK}px`; el.style.setProperty("--tail", `${x - cx}px`);
  folkTalk = { w, el, timer: setTimeout(endTalk, 4200) };
};
function endTalk() { if (!folkTalk) return; clearTimeout(folkTalk.timer); folkTalk.el.remove(); folkTalk = null; }

/* ---------- after every render ---------- */
function folkLayout() {
  const v = $("#village"); if (!v) return;
  const k = $("#village .v-board").offsetHeight / VILLAGE_H;
  folkView = [v.scrollLeft, v.scrollLeft + v.clientWidth];
  if (Math.abs(k - folkK) < 1e-5 && folkLive.every((w) => w.ready)) return;
  folkK = k; for (const w of folkLive) { sizeFolk(w); placeFolk(w); }
}
AFTER.push(() => {
  const v = $("#village"); endTalk();
  if (!v) { folkLive = []; folkChats = []; folkState.clear(); villageScroll = null; return; }
  if (villageScroll !== null) v.scrollLeft = villageScroll;
  v.onscroll = () => { villageScroll = v.scrollLeft; folkView = [v.scrollLeft, v.scrollLeft + v.clientWidth]; for (const w of folkLive) if (folkStill()) placeFolk(w); };
  const byKey = Object.fromEntries(villageFolk().map((f) => [f.key, f])), first = !folkState.size;
  folkLive = $$(".v-folk", v).map((el, i) => {
    const f = byKey[el.dataset.key]; let w = folkState.get(f.key);
    if (!w) {
      const [x, y] = yardSpot(f);
      w = { x, y, tx: x, ty: y, mode: "idle", wait: rnd(0.2, 3.5), dir: Math.random() < 0.5 ? 1 : -1, step: 0, time: 0, ph0: rnd(0, 6), jump: 0, pop: folkStill() ? 1 : 0, delay: folkStill() ? 0 : first ? 0.25 + (i % 7) * 0.09 : 0.5, ry: null };
      folkState.set(f.key, w);
    }
    Object.assign(w, f, { el, paper: el.querySelector(".v-paper"), shade: el.querySelector(".v-shade"), z: null, ready: false });
    if (w.ry === null) w.ry = w.dir === w.face ? 0 : 180;
    if (folkStill()) { w.pop = 1; w.delay = w.jump = 0; w.ry = w.dir === w.face ? 0 : 180; }
    const img = el.querySelector("img"), go = () => { if (w.el === el) { sizeFolk(w); placeFolk(w); } };
    if (img.complete && img.naturalWidth) setTimeout(go); else img.onload = go;
    return w;
  });
  for (const key of [...folkState.keys()]) if (!byKey[key]) folkState.delete(key);
  folkK = 0; folkLayout();
  for (const c of [...folkChats]) { if (folkStill() || !folkLive.includes(c.a) || !folkLive.includes(c.b)) endChat(c); else { c.el = null; if (c.line) sayBubble(c); } }
  if (!folkStill() && !folkRaf) { folkLast = 0; folkRaf = requestAnimationFrame(folkTick); }
  if (folkStill() && folkRaf) { cancelAnimationFrame(folkRaf); folkRaf = 0; }
});
window.addEventListener("resize", folkLayout);
