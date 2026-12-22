"use strict";
/* =================== Heart intro: four quick taps, then straight to camp =================== */
const INTRO_STEPS = ["name", "focus", "rhythm", "energy"];
const BASE_GOING = [["well", "Going well"], ["okay", "Okay"], ["hard", "Hard"]];
const BASE_CHANGE = [["no", "Keep it"], ["little", "A little"], ["lot", "A lot"]];
const FOCUS_MAX = 3;
const WAKE_TIMES = ["05:30", "06:30", "07:30", "08:30", "09:30", "10:30"], SLEEP_TIMES = ["21:30", "22:30", "23:30", "00:30", "01:30", "02:30"];
function introState() { if (!S.intro || S.intro.v !== 2) S.intro = { v: 2, step: 0, name: "", focus: [], sleep: "", wake: "" }; return S.intro; }
const priorityOf = (r, b) => ({ well: 0, okay: 1, hard: 2 }[(b[r] || {}).going] ?? 1) + 1.5 * ({ no: 0, little: 1, lot: 2 }[(b[r] || {}).change] ?? 0);
const suggestFocus = (b) => chosenRealms().map((r, i) => ({ r, p: priorityOf(r, b || {}), i })).sort((x, y) => y.p - x.p || x.i - y.i).slice(0, FOCUS_MAX).map((x) => x.r);
function scoreBigFive(ans) { const t = { O: 0, C: 0, E: 0, A: 0, N: 0 }; (QUIZ.bigfive?.items || []).forEach((it, i) => { const v = ans[i] || 3; t[it.trait] += it.rev ? 6 - v : v; }); return { O: t.O, C: t.C, E: t.E, A: t.A, S: 24 - t.N }; }
function chronoOf(sleep, wake) {
  let s = toMin(sleep), w = toMin(wake); if (s < 720) s += 1440; w += 1440; if (w <= s) w += 1440;
  let mid = ((s + w) / 2) % 1440; if (mid > 1080) mid -= 1440;
  return { sleep, wake, mid: Math.round(mid), type: mid < 210 ? "early" : mid <= 300 ? "middle" : "late" };
}
function timeOptions(fromH, toH, sel) { const out = [], end = (toH <= fromH ? toH + 24 : toH) * 60; for (let m = fromH * 60; m <= end; m += 30) { const v = `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`; out.push(`<option value="${v}" ${v === sel ? "selected" : ""}>${fmtMin(m)}</option>`); } return out.join(""); }
const shortTime = (hhmm) => fmtTime(hhmm).replace(":00", "").replace(":30", ":30");
let introShownStep = -1, introEnter = true; // the card slides in only when the step changes, not on every tap
function introRerender(act, arg) { // redraw in place after a tap, keeping focus and scroll
  const card = $(".intro-card"), top = card ? card.scrollTop : 0, y = window.scrollY;
  render();
  const c2 = $(".intro-card"); if (c2) c2.scrollTop = top; window.scrollTo(0, y);
  const b = $(`.intro [data-act="${act}"][data-arg="${CSS.escape(arg)}"]`); if (b) b.focus({ preventScroll: true });
}
/* ---------- the storybook: flies in, opens, the camp pops up, the Heart speaks ---------- */
// Sebastian's own art replaces each stand-in as soon as a file with that name is in art/ (see the art brief, Round 3).
const hasArt = (n) => typeof ART !== "undefined" && ART.includes(n);
let introPlaying = !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches), introTimer = 0;
const heartFace = () => `<img src="art/${hasArt("intro-heart-talk") ? "intro-heart-talk" : "heart-ember"}.webp" alt="">`;
// The camp is a real pop-up: each piece is folded in half at the spine and glued to both the first page and the
// page under it. Closed, the pieces lie flat between the two pages; as the first page turns over, each half rises
// with it, so the scene unfolds out of the book. Pieces stay inside the pages: base + height <= page depth.
// paper grass and hedges: a scalloped strip cut from one sheet
const GRASS = (fill, edge) => `<svg viewBox="0 0 600 100" preserveAspectRatio="none"><path fill="${fill}" stroke="${edge}" stroke-width="3" d="M2 98V60Q14 26 30 54Q42 14 62 46Q78 8 98 42Q114 20 130 50Q148 6 172 44Q188 24 204 52Q220 12 244 46Q260 28 276 54Q294 14 318 48Q334 22 350 52Q368 8 392 46Q408 26 424 54Q442 16 464 48Q480 24 496 52Q514 10 538 46Q554 26 570 54Q586 32 598 58V98Z"/></svg>`;
// b = base line, from the near edge of the page (share of page depth); w = width (share of the spread); ar = height / width
// One pop-up scene per setup question. Stand-ins use the current sticker art until the Round 3 papercraft pieces arrive.
/* ---------- every tab opens as its own pop-up book (same paper engine as the opening) ----------
   A small open book sits at the top of each tab page. Its pieces lie flat on the pages and stand up once the page has
   turned, back row first. x = centre across the spread, b = base line (share of page depth from the near edge),
   w = width (share of the spread), ar = height / width, g = empty space under the art's feet (share of its height).
   Each piece must fit on the page when it lies flat: b * .62 + w * ar <= .62. */
const TAB_BOOKS = {
  board: [["intro-pop-morning", .5, .32, .56, .726], ["decor-banner", .27, .16, .2, 1, .03], ["minor-hare", .74, .14, .2, 1, .03], ["decor-pathStones", .5, .03, .22, 1, .06]],
  potions: [["intro-pop-grove", .5, .32, .56, .73], ["decor-spiritShelf", .5, .15, .3, 1, .13], ["incense-burner", .23, .04, .18, 1, .03], ["minor-sprout", .77, .04, .18, 1, .03]],
  map: [["map-pop-forest", .29, .36, .32, .945], ["map-pop-hills", .71, .36, .34, .758], ["decor-pathStones", .5, .17, .24, 1, .06], ["map-pop-flag", .72, .05, .17, 1.183], ["@avatar", .33, .03, .16, 1.25, .04]],
  campfire: [["intro-pop-dusk", .5, .32, .56, .729], ["spirit-owl-young", .21, .14, .2, 1.25, .11], ["spirit-tortoise-young", .79, .14, .2, 1.25, .14], ["intro-pop-fire", .5, .04, .22, 1.072]],
  tools: [["intro-pop-back", .5, .32, .56, .735], ["decor-studioEasel", .23, .14, .22, 1, .03], ["decor-libraryStatue", .78, .14, .2, 1, .03], ["decor-lantern", .5, .03, .18, 1, .03]],
  you: [["camp-paper-hearthtree", .5, .34, .5, .761], ["decor-dawnBanner", .2, .16, .2, 1, .07], ["decor-moonBanner", .8, .16, .2, 1, .03], ["@avatar", .5, .04, .2, 1.25, .04]],
  shop: [["decor-nightSky", .5, .3, .4, 1, .03], ["decor-rareVase", .2, .14, .17, 1, .03], ["decor-goldStatue", .8, .14, .2, 1, .03], ["chest-open", .5, .03, .22, 1, .03]],
};
function tbPieces(stage) {
  const list = TAB_BOOKS[stage] || [];
  const outfit = () => { const a = (typeof OUTFITS !== "undefined" && OUTFITS[(S.look || {}).cls]) || "avatar-base"; return hasArt(a) ? a : "avatar-base"; };
  const pcs = list.map(([n, x, b, w, ar, g = 0], i) => {
    const file = n === "@avatar" ? outfit() : n; if (!hasArt(file)) return "";
    const ww = b < .25 ? w * 1.2 : w; // the near pieces read a little larger
    return `<div class="tb-pc" style="--x:${x};--b:${b};--w:${ww.toFixed(3)};--z:${((i + 1) * 0.4).toFixed(1)}px;--d:${(b > .25 ? 0 : b > .1 ? .1 : .2).toFixed(2)}s"><img src="art/${file}.webp" alt="" draggable="false"${g ? ` style="margin-bottom:-${(g * ar * 100).toFixed(1)}%"` : ""}></div>`;
  }).join("");
  return pcs + `<div class="tb-pc tb-grass" style="--x:.5;--b:.012;--w:.94;--z:3px;--d:.24s">${GRASS("#2f8a3e", "#0f3a1e")}</div>`;
}
// the open book with its pieces (standing once .up is added)
function tabBook(stage, still) {
  if (!TAB_BOOKS[stage] || !hasArt("intro-book-page")) return "";
  return `<div class="tb${still ? " up still" : ""}" aria-hidden="true"><div class="tb-book"><div class="tb-cover"></div><div class="tb-page l"></div><div class="tb-page r"></div>${tbPieces(stage)}</div></div>`;
}
// one half of a spread with its pieces lying flat, cut at the spine (used while a page turns)
const tbHalf = (stage, side) => `<div class="tb-half ${side}"><div class="tb-paper"></div><div class="tb-spread">${tbPieces(stage)}</div></div>`;
/* Turning to another tab turns a page of the same book, like the opening: the pieces fold flat, the page turns
   (right to left going forward, left to right going back), then the new page's pieces stand up. */
let tbTimers = [];
function bookHost(stage, still, fwd) {
  let host = $("#tbHost");
  if (!stage) { if (host) { host.innerHTML = ""; host.dataset.stage = ""; } return; }
  if (!host) { host = document.createElement("div"); host.id = "tbHost"; host.setAttribute("aria-hidden", "true"); $("#app").parentNode.insertBefore(host, $("#app")); }
  const band = (st) => `<div class="stage-band" style="background-image:url(art/stage-${st}.webp)"></div>`;
  const prev = host.dataset.stage; host.dataset.stage = stage;
  if (still && prev === stage && host.querySelector(".tb")) return; // same page re-drawn: leave the book as it is
  tbTimers.forEach(clearTimeout); tbTimers = [];
  const settle = (raise) => { host.innerHTML = band(stage) + tabBook(stage, !raise); if (raise) tbTimers.push(setTimeout(() => { const tb = host.querySelector(".tb"); if (tb) tb.classList.add("up"); }, 60)); };
  const old = host.querySelector(".tb");
  if (still || REDUCE || !prev || !old || !turnsOn()) { settle(!still && !REDUCE); return; }
  const wasUp = old.classList.contains("up"); old.classList.remove("up", "still"); // fold the old pieces flat
  tbTimers.push(setTimeout(() => {
    const L = fwd ? prev : stage, R = fwd ? stage : prev;
    const face = fwd ? `<div class="tb-face front">${tbHalf(prev, "r")}</div><div class="tb-face backf">${tbHalf(stage, "l")}</div>`
                     : `<div class="tb-face front">${tbHalf(prev, "l")}</div><div class="tb-face backf">${tbHalf(stage, "r")}</div>`;
    host.innerHTML = band(prev) + band(stage).replace('class="stage-band"', 'class="stage-band next"') +
      `<div class="tb turning"><div class="tb-book"><div class="tb-cover"></div>${tbHalf(fwd ? prev : stage, "l").replace("tb-half l", "tb-half l base")}${tbHalf(fwd ? stage : prev, "r").replace("tb-half r", "tb-half r base")}<div class="tb-leaf ${fwd ? "fwd" : "back"}">${face}</div></div></div>`;
    void L; void R;
    requestAnimationFrame(() => requestAnimationFrame(() => { const lf = host.querySelector(".tb-leaf"), nx = host.querySelector(".stage-band.next"); if (lf) lf.classList.add("go"); if (nx) nx.classList.add("in"); }));
    tbTimers.push(setTimeout(() => settle(true), 900));
  }, wasUp ? 420 : 0));
}
const INTRO_SCENES = 4;
/* drag the book (or tip the phone) and it leans a little, then settles back */
const lean = { x: 0, y: 0, tx: 0, ty: 0, drag: null, raf: 0, last: 0 };
function leanTick(t) {
  const dt = Math.min(0.1, (t - (lean.last || t)) / 1000); lean.last = t;
  const k = 1 - Math.exp(-dt * 7); lean.x += (lean.tx - lean.x) * k; lean.y += (lean.ty - lean.y) * k;
  if (Math.abs(lean.tx - lean.x) < 0.002 && Math.abs(lean.ty - lean.y) < 0.002) { lean.x = lean.tx; lean.y = lean.ty; }
  const cam = $(".sb-cam"), a = Math.hypot(lean.x, lean.y);
  if (cam) cam.style.rotate = a < 0.002 ? "" : `${(-lean.y / a).toFixed(3)} ${(lean.x / a).toFixed(3)} 0 ${(a * 9).toFixed(2)}deg`;
  if (cam && (lean.x !== lean.tx || lean.y !== lean.ty || lean.drag)) lean.raf = requestAnimationFrame(leanTick); else { lean.raf = 0; lean.last = 0; }
}
const leanWake = () => { if (!lean.raf && $(".sb-cam")) lean.raf = requestAnimationFrame(leanTick); };
const leanRest = () => { lean.tx = tilt.x * 0.7; lean.ty = tilt.y * 0.7; };
tilt.hooks.push(() => { if (!lean.drag && $(".sb-cam")) { leanRest(); leanWake(); } });
document.addEventListener("pointerdown", (e) => {
  if (REDUCE || e.button > 0 || !e.target.closest(".sb-scene") || e.target.closest("button, .intro-card")) return;
  lean.drag = { x: e.clientX, y: e.clientY, w: innerWidth, h: innerHeight }; leanWake();
});
document.addEventListener("pointermove", (e) => {
  if (!lean.drag) return; const d = lean.drag;
  lean.tx = clamp(((e.clientX - d.x) * 2.5) / d.w, -1, 1); lean.ty = clamp(((e.clientY - d.y) * 2.5) / d.h, -1, 1);
});
const leanEnd = () => { if (!lean.drag) return; lean.drag = null; leanRest(); leanWake(); };
document.addEventListener("pointerup", leanEnd); document.addEventListener("pointercancel", leanEnd);
function introPieces(k) {
  const crop = (file) => `<svg viewBox="40 430 860 820" preserveAspectRatio="xMidYMax meet"><image href="art/${file}.webp" x="0" y="0" width="941" height="1672"/></svg>`;
  const svg = (body) => `<svg viewBox="40 430 860 820" preserveAspectRatio="xMidYMax meet">${body}</svg>`, img = (n) => `<img src="art/${n}.webp?v=${encodeURIComponent(VERSION)}" alt="" onerror="this.style.visibility='hidden'">`;
  const art = (n, fb) => hasArt(n) ? img(n) : fb;
  const row = (w, h, items) => `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax meet">${items.map(([f, x, y, iw, ih]) => `<image href="art/${f}.webp" x="${x}" y="${y}" width="${iw}" height="${ih}"/>`).join("")}</svg>`;
  // the paper hedge is only a stand-in backdrop; the papercraft back pieces bring their own trees
  const hedge = hasArt("intro-pop-back") ? null : { id: "hedge", b: .7, w: .96, ar: .15, html: GRASS("#0b2a3a", "#06141f") }, grass = { id: "grass", b: .015, w: .94, ar: .09, html: GRASS("#2f8a3e", "#0f3a1e") };
  const scenes = [
    [hedge, // 0 · name: the camp
      { id: "back", b: .3, w: hasArt("intro-pop-back") ? .7 : .62, ar: hasArt("intro-pop-back") ? .735 : .9, html: art("intro-pop-back", crop("camp-clearing")) },
      hasArt("intro-pop-trees") ? { id: "trees", b: .22, w: .94, ar: .234, html: img("intro-pop-trees") } : null,
      { id: "tent", b: .16, w: .56, ar: .953, html: art("intro-pop-tent", svg(clImg("tent", "tent"))) },
      { id: "fire", b: .06, w: hasArt("intro-pop-fire") ? .3 : .5, ar: hasArt("intro-pop-fire") ? 1.07 : .95, html: art("intro-pop-fire", svg(`${clImg("fire-logs", "logs")}<g class="cl-flames">${clImg("flames", "flames")}</g>`)) }, grass],
    [hedge, // 1 · focus: guardian eggs waiting in the clearing
      { id: "back", b: .3, w: hasArt("intro-pop-grove") ? .7 : .62, ar: hasArt("intro-pop-grove") ? .73 : .9, html: art("intro-pop-grove", crop("camp-clearing-tree")) },
      { id: "eggs2", b: .24, w: .5, ar: .383, html: art("intro-pop-eggs-back", row(330, 130, [["spirit-owl-star-egg", 0, 5, 100, 125], ["spirit-moth-star-egg", 115, 0, 100, 125], ["spirit-koi-star-egg", 230, 5, 100, 125]])) },
      { id: "eggs1", b: .1, w: .74, ar: .33, html: art("intro-pop-eggs-front", row(440, 132, [["spirit-bear-star-egg", 0, 7, 100, 125], ["spirit-stag-star-egg", 112, 0, 100, 125], ["spirit-kitsune-star-egg", 228, 0, 100, 125], ["spirit-wolves-star-egg", 340, 7, 100, 125]])) }, grass],
    [hedge, // 2 · rhythm: dusk, the moon and a sleepy moth
      { id: "back", b: .3, w: hasArt("intro-pop-dusk") ? .74 : .78, ar: hasArt("intro-pop-dusk") ? .729 : .56, html: art("intro-pop-dusk", `<svg viewBox="0 0 1200 675" preserveAspectRatio="xMidYMax slice"><image href="art/campfire-evening.webp" x="0" y="0" width="1200" height="675"/></svg>`) },
      { id: "sky", b: .2, w: .9, ar: .334, html: art("intro-pop-moon", row(900, 380, [["quiet-moon", 30, 0, 200, 200], ["night-moth-sleep", 690, 60, 180, 180]])) }, grass],
    [hedge, // 3 · energy: the Iron Bear warming up by the fire
      { id: "back", b: .3, w: hasArt("intro-pop-morning") ? .7 : .62, ar: hasArt("intro-pop-morning") ? .726 : .9, html: art("intro-pop-morning", crop("camp-clearing-sapling")) },
      { id: "friends", b: .08, w: hasArt("intro-pop-bear") ? .56 : .74, ar: hasArt("intro-pop-bear") ? .879 : .65, html: art("intro-pop-bear", row(800, 440, [["spirit-bear-young", 0, 40, 320, 400], ["camp-fire-logs", 430, 330, 300, 123], ["camp-flames", 490, 90, 190, 266]])) }, grass],
  ];
  return scenes[k].filter(Boolean);
}
// Leaves stack in thin layers; a scene's right halves ride on the front of the next leaf (the last scene's on the bottom page)
// and its left halves on the back of its own leaf. dz sinks the half on the taller stack so both halves meet at the spine.
const LEAF_RZ = (j) => j >= INTRO_SCENES ? 0 : (5 - j) * 1.5, LEAF_LZ = (j) => 2 + j * 1.5;
function introHalf(pc, side, i, k) {
  const d = LEAF_LZ(k) - LEAF_RZ(k + 1), dz = side === "r" ? Math.min(0, d) : Math.max(0, d);
  return `<div class="sb-half ${side} s${k} pc-${pc.id}${introState().step === k ? " up" : ""}" style="--b:${pc.b};--pw:${pc.w};--ar:${pc.ar};--off:${(.2 + (i + 1) * .15).toFixed(2)}px;--dz:${dz}px"><div class="sb-art">${pc.html}</div></div>`;
}
function introStage() {
  const st = introState(); if (st.step > 0) introPlaying = false;
  const cover = hasArt("intro-book-cover") ? `<img src="art/intro-book-cover.webp" alt=""><div class="sb-title on-art">Storybound</div>` : `<div class="sb-title"><small>the</small>Storybound<i></i></div>`;
  const bg = (n) => hasArt(n) ? ` style="background:url(art/${n}.webp) center / cover"` : "";
  const halves = (k, side) => introPieces(k).map((pc, i) => introHalf(pc, side, i, k)).join("");
  let leaves = "";
  for (let j = INTRO_SCENES - 1; j >= 0; j--) leaves += `<div class="sb-leaf${j <= st.step ? " t" : ""}" data-leaf="${j}" style="--rz:${LEAF_RZ(j)}px;--lz:${LEAF_LZ(j)}px">
      <div class="sb-leaf-front">${j === 0 ? `<div class="sb-chapter"><small>Chapter one</small>The Camp<i></i></div>` : ""}</div><div class="sb-leaf-back"${bg("intro-book-page")}></div>
      ${j > 0 ? halves(j - 1, "r") : ""}${halves(j, "l")}</div>`;
  return `<div class="sb-scene${introPlaying ? " play" : " open"}" aria-hidden="true" data-act="inSkipBook">
    <div class="sb-sky"${bg("intro-sky")}></div>
    <div class="sb-cam"><div class="sb-book"><div class="sb-page sb-right"${bg("intro-book-page")}></div>
      ${halves(INTRO_SCENES - 1, "r")}<div class="sb-heart">${heartFace()}</div>${leaves}
      <div class="sb-cover"><div class="sb-front">${cover}</div><div class="sb-back"${bg("intro-book-endpaper")}></div></div></div></div>
    ${introPlaying ? `<button class="sb-skip" data-act="inSkipBook">Skip</button>` : ""}</div>`;
}
// turning to another question: the open scene folds flat, the page turns, the next scene stands up
let introTurning = false;
function introTurn(from, to, done) {
  const book = $(".sb-book"); if (!book) return done();
  introTurning = true; const card = $(".intro-card"); if (card) card.classList.add("wait");
  const each = (sel, f) => book.querySelectorAll(sel).forEach(f);
  book.classList.add("turning"); each(`.sb-half.s${from}`, (e) => e.classList.remove("up"));
  setTimeout(() => {
    const leaf = book.querySelector(`[data-leaf="${Math.max(from, to)}"]`); if (leaf) leaf.classList.toggle("t", to > from);
    setTimeout(() => {
      each(`.sb-half.s${to}`, (e) => e.classList.add("up"));
      setTimeout(() => { book.classList.remove("turning"); introTurning = false; done(); }, 650);
    }, 950);
  }, 450);
}
function playIntroBook() { clearTimeout(introTimer); introTimer = setTimeout(endIntroBook, 6100); }
function endIntroBook() {
  clearTimeout(introTimer); if (!introPlaying) return; introPlaying = false;
  const sc = $(".sb-scene"); if (sc) { sc.classList.remove("play"); sc.classList.add("open"); }
  const sk = $(".sb-skip"); if (sk) sk.remove();
  const c = $(".intro-card.wait"); if (c) c.classList.remove("wait");
  const f = $("#inName"); if (f && !introState().name) f.focus({ preventScroll: true });
}
ACT.inSkipBook = () => endIntroBook();
function introCard(title, line, body, foot) {
  const st = introState(), enter = st.step !== introShownStep; introShownStep = st.step; introEnter = enter;
  const dots = INTRO_STEPS.map((_, i) => `<i class="${i < st.step ? "done" : i === st.step ? "on" : ""}"></i>`).join("");
  return `<div class="intro">${introStage()}
    <section class="intro-card${enter ? " enter" : ""}${introPlaying ? " wait" : ""}" aria-labelledby="inTitle"><div class="intro-speaker" aria-hidden="true">${heartFace()}<span>The Heart</span></div><div class="intro-top">${st.step > 0 ? `<button class="intro-back" data-act="inBack" aria-label="Back">‹ Back</button>` : "<span></span>"}<div class="intro-dots" aria-label="Step ${st.step + 1} of ${INTRO_STEPS.length}">${dots}</div><span class="intro-step">${st.step + 1} / ${INTRO_STEPS.length}</span></div>
      <h1 id="inTitle">${esc(title)}</h1>${line ? `<p class="intro-line">${esc(line)}</p>` : ""}${body}${foot || ""}</section></div>`;
}
function renderIntro() {
  $("#tabs").hidden = true; document.body.classList.add("intro-mode");
  const st = introState(), step = INTRO_STEPS[st.step]; let h = "";
  if (step === "name") h = introCard("Welcome to Storybound", "I'm the Heart, the little fire at the center of your camp. What should I call you?",
    `<form data-sub="inName" class="intro-form"><input id="inName" type="text" name="name" maxlength="24" autocomplete="given-name" placeholder="Your name" value="${esc(st.name)}" aria-label="Your name"><button class="gold">Let's go</button></form><p class="intro-note">Four quick taps. You can change anything later.</p>`);
  else if (step === "focus") h = introCard(`What do you want to grow, ${st.name || "friend"}?`, "Pick up to three. These are your first village plots. You can open more as you grow.",
    `<div class="intro-tiles">${REALM_IDS().map((k) => { const on = st.focus.includes(k); return `<button class="intro-tile ${on ? "on" : ""}" data-act="inFocus" data-arg="${k}" aria-pressed="${on}" style="--rc:${R(k).color}"><b>${esc(R(k).name)}</b><small>${esc(R(k).creature)}</small></button>`; }).join("")}</div>`,
    `<button class="gold wide" data-act="inNext" ${st.focus.length ? "" : "disabled"}>${st.focus.length ? `Next (${st.focus.length} of ${FOCUS_MAX})` : "Pick at least one"}</button>`);
  else if (step === "rhythm") {
    const row = (list, key) => `<div class="intro-chips">${list.map((t) => `<button class="${st[key] === t ? "on" : ""}" data-act="inTime" data-arg="${key}|${t}" aria-pressed="${st[key] === t}">${esc(shortTime(t))}</button>`).join("")}</div>`;
    h = introCard("When does your day usually run?", "Roughly is fine. It helps me time reminders and the evening campfire.",
      `<div class="intro-label">I usually wake around</div>${row(WAKE_TIMES, "wake")}<div class="intro-label">and go to sleep around</div>${row(SLEEP_TIMES, "sleep")}`,
      `<button class="gold wide" data-act="inNext" ${st.wake && st.sleep ? "" : "disabled"}>Next</button><button class="linkish" data-act="inSkipTime">Skip for now</button>`);
  } else h = introCard("Last one: how's your energy today?", "Low days count too. I'll keep today's suggestions the right size.",
    `<div class="intro-energy">${[["low", "Low", "Keep it tiny"], ["okay", "Okay", "A few small steps"], ["good", "Good", "Ready for more"]].map(([v, l, d]) => `<button data-act="inEnergy" data-arg="${v}"><b>${l}</b><small>${d}</small></button>`).join("")}</div>`);
  const card = $("#app .intro-card");
  if (card && !introEnter) { // same step: swap only the card's contents so nothing flashes or slides in again
    const tmp = document.createElement("div"); tmp.innerHTML = h; card.innerHTML = tmp.querySelector(".intro-card").innerHTML;
  } else if (card && $("#app .sb-scene")) { // new step: keep the open book, slide in only the Heart's next question
    const tmp = document.createElement("div"); tmp.innerHTML = h; card.replaceWith(tmp.querySelector(".intro-card"));
  } else { $("#app").innerHTML = h; if (introPlaying) playIntroBook(); }
  const f = $("#inName"); if (f && !st.name && !introPlaying) f.focus({ preventScroll: true });
}
const introGo = (d) => {
  const st = introState(), from = st.step, to = clamp(from + d, 0, INTRO_STEPS.length - 1);
  if (introTurning || to === from) return;
  const go = () => { st.step = to; persist(); render(); window.scrollTo(0, 0); };
  if (introPlaying) endIntroBook();
  if (REDUCE || !$(".sb-book")) { const b = $(".sb-book"); if (b) { b.querySelectorAll(".sb-half").forEach((e) => e.classList.toggle("up", e.classList.contains(`s${to}`))); b.querySelectorAll("[data-leaf]").forEach((l) => l.classList.toggle("t", +l.dataset.leaf <= to)); } return go(); }
  introTurn(from, to, go);
};
ACT.inBack = () => introGo(-1);
ACT.inNext = () => introGo(1);
SUB.inName = (d) => { const st = introState(); st.name = (d.name || "").trim().slice(0, 24); persist(); introGo(1); };
ACT.inFocus = (r) => { const st = introState(); if (st.focus.includes(r)) st.focus = st.focus.filter((x) => x !== r); else if (st.focus.length < FOCUS_MAX) st.focus.push(r); else toast(`Up to ${FOCUS_MAX}. Tap one to swap it out.`); persist(); introRerender("inFocus", r); };
ACT.inTime = (a) => { const [k, t] = a.split("|"), st = introState(); st[k] = t; persist(); introRerender("inTime", a); };
ACT.inSkipTime = () => { const st = introState(); st.wake = ""; st.sleep = ""; introGo(1); };
ACT.inEnergy = (e) => { finishIntro(e); };
function finishIntro(energy) {
  const st = introState();
  if (st.name) S.name = st.name;
  S.profile.focus = st.focus.filter((r) => S.realms[r]);
  if (st.wake && st.sleep) S.profile.chrono = chronoOf(st.sleep, st.wake);
  if (energy) S.energyByDay[clock.today()] = energy;
  S.introDone = true; S.tab = "home"; S.sub = null; document.body.classList.remove("intro-mode");
  persist(); render(); window.scrollTo(0, 0);
  toast(`Welcome to camp, ${S.name || "friend"}. Tap “Plan today’s quests” to start.`, 5000);
}

/* ---------- optional traits quiz (moved out of the intro; under You) ---------- */
function renderTraits(sub) {
  const items = QUIZ.bigfive?.items || [], i = clamp(sub.i || 0, 0, Math.max(0, items.length - 1)), it = items[i], ans = sub.ans || [];
  if (!it) return `${back()}<p>The traits quiz isn't available.</p>`;
  return `${back("You")}<h2>Your traits <span class="small muted">${i + 1} of ${items.length}</span></h2>${bar((i / items.length) * 100)}
    <div class="card" style="text-align:center;margin-top:10px"><div class="small muted">${esc(QUIZ.bigfive.intro || "")}</div><div class="px" style="font-size:20px;margin:14px 0">I ${esc(it.text.charAt(0).toLowerCase() + it.text.slice(1))}</div>
    <div class="col">${QUIZ.bigfive.scale.map((l, v) => `<button class="btn ${ans[i] === v + 1 ? "" : "ghost"}" data-act="trAns" data-arg="${v + 1}">${esc(l)}</button>`).join("")}</div>
    <div class="small muted" style="margin-top:8px">Mini-IPIP, a short public-domain Big Five test.</div></div>${ver()}`;
}
ACT.trAns = (v) => {
  const sub = S.sub, n = (QUIZ.bigfive?.items || []).length, ans = [...(sub.ans || [])]; ans[sub.i || 0] = Number(v);
  if ((sub.i || 0) < n - 1) { S.sub = { ...sub, ans, i: (sub.i || 0) + 1 }; persist(); render(); return; }
  S.profile.bigfive = scoreBigFive(ans); S.sub = null; S.tab = "you"; persist(); render(); window.scrollTo(0, 0); toast("Traits saved. They shape your origin and suggestions.");
};
ACT.traitsQuiz = () => { S.sub = { tool: "traits", i: 0, ans: [] }; persist(); render(); window.scrollTo(0, 0); };

/* =================== Sanctuary =================== */
const STRUCTURES = [
  { id: "observatory", name: "Observatory", tool: "focus", x: 40, y: 40 }, { id: "maproom", name: "Map room", tool: "campaigns", x: 320, y: 40 },
  { id: "watchtower", name: "Watchtower", tool: "watchtower", x: 40, y: 372 }, { id: "market", name: "Market stall", tool: "shop", x: 320, y: 372 },
  { id: "bestiaryhub", name: "Bestiary hub", tool: "bestiary", x: 180, y: 386 },
];
function skyColors() { const p = clock.part(); return p === "morning" ? ["#f3c98b", "#7fb2c9"] : p === "day" ? ["#9fd0e6", "#4f8fb3"] : p === "evening" ? ["#e08a5a", "#3b2a4a"] : ["#0b1530", "#1c2448"]; }
function renderSanctuary() {
  const ids = REALM_IDS(), cx = 180, cy = 205, n = ids.length;
  const [s1, s2] = skyColors(), night = clock.part() === "night";
  const quietWeek = activeDays() > 0 && [...Array(7)].map((_, i) => addDays(clock.today(), -i)).filter((d) => entriesOn(d).length).length <= 2;
  const clear = S.rituals.length && S.rituals.every((r) => ritualEntry(r.id));
  const heartSize = 10 + Math.min(26, sum(Object.keys(S.guardians), (r) => guardianStage(r).n) * 2);
  const kinToday = entriesOn(clock.today()).some((e) => e.realm === "kin");
  let plots = "";
  ids.forEach((r, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * 128, y = cy + Math.sin(a) * 132;
    const declined = !S.realms[r], built = !!S.nests[r], tier = S.tiers[r] || 0, g = S.guardians[r];
    const quiet = built && (() => { const l = lastActiveDay(r); return !l || dayDiff(l, clock.today()) >= 5; })();
    const fill = declined ? "#2e4a33" : built ? R(r).color : "#3a3f40", label = declined ? (S.scenery[r] || "Garden") : R(r).building;
    const sel = S.selPlot === r ? `stroke="#f0c96a" stroke-width="2.5"` : `stroke="#0b1617" stroke-width="1"`;
    plots += `<g data-act="plot" data-arg="${r}" style="cursor:pointer"><rect x="${x - 30}" y="${y - 20}" width="60" height="40" rx="6" fill="${fill}" fill-opacity="${built ? 0.35 + tier * 0.13 : 0.55}" ${sel} ${built || declined ? "" : 'stroke-dasharray="3 2"'}/>
      <text x="${x}" y="${y - 5}" text-anchor="middle" class="svt">${esc(label.length > 13 ? label.slice(0, 12) + "…" : label)}</text>
      <text x="${x}" y="${y + 7}" text-anchor="middle" class="svs">${declined ? "scenery" : built ? "tier " + tier : "ruin"}</text>
      ${g ? `<circle cx="${x + 24}" cy="${y - 16}" r="6" fill="${R(r).color}" stroke="#fff" stroke-width="${moodFor(r) === "radiant" ? 2 : 0.5}" opacity="${moodFor(r) === "dormant" ? 0.4 : 1}"/><text x="${x + 24}" y="${y - 13}" text-anchor="middle" class="svs" fill="#111">${guardianStage(r).n}</text>` : ""}
      ${quiet ? `<text x="${x}" y="${y + 17}" text-anchor="middle" class="svs" fill="#8fbf5a">~ vines ~</text>` : ""}
      ${r === "kin" && kinToday ? `<text x="${x - 26}" y="${y + 28}" class="svs" fill="#f0c96a">visitor ☺</text>` : ""}</g>`;
  });
  const structs = STRUCTURES.map((s) => `<g data-act="open" data-arg="${s.tool}" style="cursor:pointer"><rect x="${s.x - 30}" y="${s.y - 13}" width="60" height="26" rx="5" fill="#16292c" stroke="#5d7f7a" stroke-dasharray="${toolUnlocked(s.tool) ? 0 : "3 2"}"/><text x="${s.x}" y="${s.y + 4}" text-anchor="middle" class="svs">${esc(s.name)}${toolUnlocked(s.tool) ? "" : " 🔒"}</text></g>`).join("");
  const decor = S.placed.slice(0, 8).map((d, i) => { const a = (i / 8) * Math.PI * 2, x = cx + Math.cos(a) * 62, y = cy + Math.sin(a) * 62; return `<text x="${x}" y="${y}" text-anchor="middle" class="svs" fill="#f0c96a">◆</text><text x="${x}" y="${y + 9}" text-anchor="middle" class="svs" font-size="6">${esc(decorName(d))}</text>`; }).join("");
  const mons = S.monuments.slice(0, 5).map((m, i) => `<text x="${110 + i * 35}" y="358" text-anchor="middle" class="svs" fill="#e6dcc4">▲</text>`).join("");
  const svg = `<svg viewBox="0 0 360 400" class="sanct" role="img" aria-label="Your Sanctuary">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient></defs>
    <rect width="360" height="400" fill="url(#sky)" opacity=".35"/><ellipse cx="${cx}" cy="${cy}" rx="160" ry="168" fill="#1b3a2c" opacity=".55"/>
    ${night ? [...Array(14)].map((_, i) => `<circle cx="${(i * 53) % 360}" cy="${(i * 29) % 70 + 6}" r="1" fill="#fff" opacity=".7"/>`).join("") : ""}
    ${clear ? `<circle cx="330" cy="22" r="10" fill="#ffe08a" opacity=".9"/>` : ""}
    <g data-act="heart" style="cursor:pointer"><circle cx="${cx}" cy="${cy}" r="${heartSize}" fill="#e0873a" opacity=".85"/><circle cx="${cx}" cy="${cy}" r="${heartSize * 0.55}" fill="#ffd27a"/><text x="${cx}" y="${cy + heartSize + 11}" text-anchor="middle" class="svt">The Heart</text></g>
    ${decor}${plots}${structs}${mons}
    ${quietWeek ? `<rect width="360" height="400" fill="#cfd8d6" opacity=".18"/>` : ""}
    ${maxShadow() ? `<rect width="360" height="400" fill="#05080a" opacity="${(maxShadow() * 0.08).toFixed(2)}"/>` : ""}
  </svg>`;
  return `<div class="row"><h2 class="grow" style="margin-top:4px">Your Sanctuary</h2><span class="small muted">🪙 ${goldNow()} · ✦ ${shardsNow()}${S.chests ? ` · 🎁 ${S.chests}` : ""}</span></div>
    ${messengerBanner()}
    <div class="card" style="padding:6px">${svg}<div class="small muted" style="padding:2px 6px">Art placeholder: sanctuary-background · 1920×1080. Tap a plot or building.${quietWeek ? " A gentle fog after a quiet week." : ""}${clear ? " Clear skies: every ritual done." : ""}${maxShadow() ? " Shadows dim the edges." : ""}</div></div>
    ${S.selPlot ? plotPanel(S.selPlot) : heartPanel()}${ver()}`;
}
ACT.plot = (r) => { S.selPlot = S.selPlot === r ? null : r; persist(); render(); };
ACT.heart = () => { S.selPlot = null; persist(); render(); };
function heartPanel() {
  const gs = Object.keys(S.guardians);
  return `<h2>Spirits</h2>${gs.map(guardianCard).join("") || `<div class="card small muted">No spirits yet. Do what you'd do anyway — your first nest builds from it.</div>`}
    ${incenseCard()}<h2>Nests</h2>${nestsCard()}`;
}
function guardianCard(r) {
  const g = S.guardians[r], es = guardianEssence(r), st = stageFor(es), nx = nextStageFor(es), m = moodFor(r);
  const pct = nx ? ((es - st.at) / (nx.at - st.at)) * 100 : 100, egg = st.n === 1;
  return `<div class="card spirit">${egg ? ph(`egg-${creatureOf(r)}`, 96, 96, 0.85) : ph(spiritAsset(r), 128, 128, 0.65)}<div class="grow">
    <div class="px" style="font-size:17px">${esc(egg ? R(r).name + " egg" : g.name)}${g.prestige ? " " + "★".repeat(g.prestige) : ""}</div>
    <div class="small muted">${esc(R(r).building)} · ${esc(st.name)}${g.form ? " · " + esc(g.form) : ""}${egg ? "" : " · " + esc(m)} · bond ${bondOf(r)}/5</div>
    <div class="small" style="margin:5px 0">${esc(egg ? `Warm it with ${R(r).name} actions.` : spiritMsg(r, "mood." + m))}</div>${bar(pct)}
    <div class="small muted" style="margin-top:3px">${nx ? `${nx.at - es} ${esc(R(r).name)} essence to ${esc(nx.name)}` : "Fully grown"}</div></div></div>`;
}
function incenseCard() {
  const cap = incenseCap(), now = Math.min(incenseNow(), cap), odds = scentOdds();
  return `<div class="card"><div class="row">${ph("incense-burner", 64, 64, 0.75)}<div class="grow"><div class="px">Incense</div><div class="small muted">${esc(msg("incense." + incenseStatus()))}</div>
    <div style="margin-top:6px">${bar((now / cap) * 100, "incense")}</div><div class="small muted">${now} / ${cap}</div>
    ${odds.map((o) => chip(`${R(o.realm).scent} ${Math.round(o.share * 100)}%${(S.misses[o.realm] || 0) >= C.incense.pityMisses ? " · next for sure" : ""}`, o.share >= C.incense.pityShare ? "hot" : "")).join("")}</div></div></div>`;
}
function nestsCard() {
  const cost = nestCost(), open = openPlots().filter((r) => !S.nests[r]).sort((a, b) => lifetimeEssence(b) - lifetimeEssence(a));
  const row = (r) => { const es = lifetimeEssence(r); return `<div class="li row">${artFor("nest-" + r) ? ph("nest-" + r, 52, 52, 1, "flex:0 0 52px;" + (S.nests[r] ? "" : "filter:grayscale(.7) brightness(.8)")) : ""}<div class="grow"><b>${esc(R(r).building)}</b> ${realmChip(r)}${bar((es / cost) * 100)}<div class="small muted">${Math.min(es, cost)} / ${cost} essence</div></div>${es >= cost ? `<button class="btn sm" data-act="build" data-arg="${r}">Build</button>` : ""}</div>`; };
  return `<div class="card list">${open.slice(0, 3).map(row).join("") || `<div class="li small muted">Every open plot has a nest.</div>`}${open.length > 3 ? `<details><summary>${open.length - 3} more</summary>${open.slice(3).map(row).join("")}</details>` : ""}</div>
    <div class="small muted" style="margin:6px 2px">Building needs essence but doesn't spend it. ${Object.keys(S.nests).length ? "Later nests need " + C.nests.later + "." : "Your first nest only needs " + C.nests.first + "."}</div>`;
}
ACT.build = (r) => { const res = buildNest(r); if (!res) return; render(); UI_QUEUE.push({ type: "scene", kind: "nest", realm: r }); if (res.arrived) UI_QUEUE.push({ type: "scene", kind: "arrive", realm: res.arrived }); flushQueue(); };
function plotPanel(r) {
  const declined = !S.realms[r];
  if (declined) return `<div class="card"><div class="px">${esc(S.scenery[r] || "Garden")}</div><p class="small muted">${esc(R(r).name)} isn't one of your realms, so this plot is scenery.</p>
    <div class="row wrap">${(C.scenery || []).map((s) => `<button class="btn ghost sm" data-act="scenery" data-arg="${r}|${s}">${esc(s)}</button>`).join("")}<button class="btn sm" data-act="restoreRealm" data-arg="${r}">Bring ${esc(R(r).name)} back</button></div></div>`;
  const { cur, curT, next } = tierInfo(r), g = S.guardians[r];
  return `<div class="card"><div class="row"><div class="grow"><div class="px" style="font-size:18px">${esc(R(r).building)}</div><div class="small muted">${esc(R(r).name)} · ${cur ? esc(curT.name) + " (tier " + cur + ")" : plotOpen(r) ? "Empty plot" : "Not open yet"} · lifetime essence ${lifetimeEssence(r)}</div></div>${ph(`building-${r}-tier${cur}`, 96, 96, 0.6)}</div>
    ${!S.nests[r] && !plotOpen(r) ? `<p class="small">${esc(plotsFree() ? msg("village.plot_ask", { realm: R(r).name }) : msg("village.plot_locked", { next: treeStage().next?.name || "" }))}</p>${plotsFree() ? `<button class="btn" data-act="openPlot" data-arg="${r}">Open this plot</button>` : ""}` : !S.nests[r] ? `<p class="small">Rebuild it as a nest with ${nestCost()} ${esc(R(r).name)} essence (you have ${lifetimeEssence(r)}).</p>${canBuild(r) ? `<button class="btn" data-act="build" data-arg="${r}">Build nest</button>` : ""}` : ""}
    ${S.nests[r] && next ? `<p class="small">Next: <b>${esc(next.name)}</b> needs ${next.essence} lifetime essence and ${next.gold} gold.</p><button class="btn sm" data-act="upgrade" data-arg="${r}" ${canUpgrade(r) ? "" : "disabled"}>Upgrade</button>` : ""}
    ${plotOpen(r) && (newPlots().includes(r) || lifetimeEssence(r) < C.nests.later) ? firstSteps(r) : ""}
    <div class="row wrap" style="margin-top:8px"><button class="btn ghost sm" data-act="open" data-arg="${R(r).tool}">Open ${esc((TOOL(R(r).tool) || {}).name || "tool")}</button>${g ? `<button class="btn ghost sm" data-act="rename" data-arg="${r}">Rename spirit</button>` : ""}${g && guardianStage(r).n >= 5 ? `<button class="btn ghost sm" data-act="prestige" data-arg="${r}">Transcend</button>` : ""}<button class="btn ghost sm" data-act="declineRealm" data-arg="${r}">Turn into scenery</button></div></div>
    ${g ? guardianCard(r) : ""}`;
}
/* a small way in for a new plot: a couple of easy quests and one potion, added only if the player taps them */
function firstSteps(r) {
  const qs = (MSG.suggestions?.[r] || []).filter((t) => !S.quests.some((q) => q.label === t && !q.entry)).slice(0, 2);
  const i = ((C.ideas || {}).potions || []).findIndex((p) => p.realm === r && !S.rituals.some((x) => x.label === p.label));
  const pot = i >= 0 ? C.ideas.potions[i] : null; if (!qs.length && !pot) return "";
  return `<p class="small" style="margin:10px 0 4px"><b>${esc(msg("village.first_steps"))}</b></p><div class="idea-chips">${qs.map((t) => `<button class="idea" data-act="stepQuest" data-arg="${r}|${esc(t)}">＋ ${esc(t)}</button>`).join("")}${pot ? `<button class="idea" data-act="useIdea" data-arg="potions|${i}">＋ Potion: ${esc(pot.label)}</button>` : ""}</div>`;
}
ACT.stepQuest = (a) => { const i = a.indexOf("|"); addQuest(a.slice(i + 1), "small", a.slice(0, i), true); };
ACT.upgrade = (r) => { if (upgradeBuilding(r)) { toast(`${R(r).building} upgraded!`); render(); } };
ACT.scenery = (a) => { const [r, s] = a.split("|"); S.scenery[r] = s; persist(); render(); };
ACT.declineRealm = async (r) => { if (await confirmBox(`Turn the ${R(r).building} into scenery? Its spirit, history and progress are kept if you come back.`, "Yes", "Cancel")) { S.realms[r] = false; S.profile.focus = S.profile.focus.filter((x) => x !== r); persist(); render(); } };
ACT.restoreRealm = (r) => { S.realms[r] = true; persist(); render(); };
ACT.rename = (r) => { overlay(`<form data-sub="rename"><div class="px">Name your spirit</div><input type="hidden" name="r" value="${r}"><input type="text" name="name" value="${esc(S.guardians[r].name)}" maxlength="24" style="width:100%;margin:8px 0"><div class="row"><span class="grow"></span><button class="btn ghost" type="button" data-act="ovClose">Cancel</button><button class="btn">Save</button></div></form>`); };
SUB.rename = (d) => { if (d.name.trim()) S.guardians[d.r].name = d.name.trim(); persist(); ACT.ovClose(); render(); };
ACT.prestige = async (r) => { if (await confirmBox(msg("day.transcend_ask", { spirit: S.guardians[r].name, realm: R(r).name }), "Ascend", "Not yet")) { prestige(r); render(); toast(msg("day.transcend_done", { spirit: S.guardians[r].name })); } };

/* =================== Today =================== */
function messengerBanner() {
  const now = clock.minutes(), d = clock.today();
  const w = windowAt(now).find((w) => (w.rituals.length ? w.rituals.some((id) => S.rituals.find((r) => r.id === id) && !ritualEntry(id)) : !entriesOn(d).some((e) => w.realms.includes(e.realm))) && !(S.snoozed[d + w.id] > clock.ms()));
  if (!w) return "";
  return `<div class="card messenger row">${ph(`spirit-${w.spirit}-messenger`, 64, 64, 0.7)}<div class="grow"><div class="small muted">${esc(w.name)} · until ${fmtTime(w.end)} · 1.5× XP</div><div>${esc(w.line)}</div>
    <div class="row" style="margin-top:6px"><button class="btn sm" data-act="onIt" data-arg="${w.id}">On it</button><button class="btn ghost sm" data-act="snooze" data-arg="${w.id}">Snooze 15 min</button></div></div></div>`;
}
ACT.onIt = (id) => { S.snoozed[clock.today() + id] = clock.ms() + 6 * 3600000; persist(); S.tab = "today"; S.sub = null; render(); const el = $("#rituals"); if (el) el.scrollIntoView({ behavior: "smooth" }); if (id === "moonward") toast("Wind-down: screens off, journal, and maybe slow breathing."); };
ACT.snooze = (id) => { S.snoozed[clock.today() + id] = clock.ms() + 15 * 60000; persist(); render(); };
function heartLine() {
  if (gentle()) return msg("heart.gentle");
  const last = lastActiveDay();
  if (last && dayDiff(last, clock.today()) >= 5) return msg("heart.welcome_back");
  if (!Object.keys(S.guardians).length && !actLog().length) return msg("heart.first_day");
  if (streak() >= 3 && Math.random() < 0.3) return msg("heart.noticed");
  return msg(`heart.greeting.${clock.part()}`);
}
const mantraNow = () => { const p = clock.part(); return p === "morning" ? S.mantras.morning : p === "night" ? S.mantras.night : S.mantras.main; };
function energyRow() {
  const e = energyToday();
  if (e) return `<div class="small muted" style="margin-top:6px">Energy today: ${esc(e)} · <a href="#" data-act="energyRedo">change</a></div>`;
  return `<div class="row wrap" style="margin-top:8px;gap:6px"><span class="small grow">${esc(msg("energy.prompt"))}</span>${["low", "okay", "good"].map((x) => `<button class="btn ghost sm" data-act="energy" data-arg="${x}">${x}</button>`).join("")}</div>`;
}
ACT.energy = (e) => { S.energyByDay[clock.today()] = e; persist(); render(); toast(msg("energy.reply." + e)); };
ACT.energyRedo = () => { delete S.energyByDay[clock.today()]; persist(); render(); };
function heartCard() {
  const xp = totalXP(), L = levelOf(xp), lo = xpForLevel(L), hi = xpForLevel(L + 1);
  return `<div class="card"><div class="heart">${ph("heart-ember", 64, 64)}<div class="grow"><div class="line">${esc(heartLine())} ${CAP.tts ? `<a href="#" class="small" data-act="speakHeart" title="Read aloud">🔊</a>` : ""}</div><div class="mantra">${esc(mantraNow())}</div></div></div>
    ${energyRow()}<div class="stats"><div class="px" style="font-size:20px">Lv ${L}</div><div class="grow"><div class="small"><b>${esc(S.title || titleOf(L))}</b> <span class="muted">· ${xp - lo} / ${hi - lo} XP</span></div>${bar(((xp - lo) / (hi - lo)) * 100)}</div><div class="small">🔥 ${streak()}</div></div>
    <div class="small muted" style="margin-top:6px">🪙 ${goldNow()} gold · ✦ ${shardsNow()} shards${S.chests ? ` · 🎁 ${S.chests} chest${S.chests > 1 ? "s" : ""}` : ""}</div></div>`;
}
ACT.speakHeart = () => speak(heartLine() + " " + mantraNow());
function bannersToday() {
  const out = [], fs = freshStart(), sr = seasonRealm();
  if (fs) out.push(`<div class="banner">🌅 ${esc(fs)}: ${esc(msg("heart.fresh_start"))}</div>`);
  if (sr && clock.today().slice(8) <= "07") out.push(`<div class="banner">🌙 ${esc(msg("heart.season", { creature: creatureOf(sr), realm: R(sr).name }))}</div>`);
  const mk = monthKey();
  if (!S.checkins[mk] && S.created && dayDiff(dayKey(new Date(S.created)), clock.today()) >= 3) out.push(`<div class="banner row"><span class="grow">Monthly check-in: ${esc(msg("checkin.q1"))}</span><button class="btn sm" data-act="open" data-arg="chronicle">Answer</button></div>`);
  if (dow() === 0 && !S.reflectionsSeen[weekKey()]) out.push(`<div class="banner row"><span class="grow">It's Sunday — see your week.</span><button class="btn sm" data-act="reflection">Weekly reflection</button></div>`);
  return out.join("");
}
ACT.reflection = () => { S.sub = { tool: "chronicle", view: "week" }; S.reflectionsSeen[weekKey()] = true; persist(); render(); };
function bossCard() {
  const b = bossFor(), dmg = bossDamage(), pct = (dmg / b.hp) * 100, sun = dow() === 0;
  return `<div class="card row">${ph("boss-" + b.boss.toLowerCase().replace(/[^a-z]+/g, "-"), 64, 64, 0.8)}<div class="grow"><div class="small muted">Weekly boss · ${sun ? "final day!" : "ends Sunday"}</div><b>${esc(b.boss)}</b>
    <div style="margin:5px 0">${bar(pct, "boss")}</div><div class="small muted">${Math.min(dmg, b.hp)} / ${b.hp} HP worn down · your damage ×${damageMult().toFixed(2)} from buildings and rank</div></div></div>`;
}
function suggestionsToday() {
  const e = energyToday(); if (!e) return [];
  const day = clock.today(), rnd = seeded(hashStr(day + e)), done = S.sugDone[day] || [], b = S.profile.bigfive, out = [];
  const tiny = e === "low" ? 2 : e === "okay" && b && b.S <= 10 ? 1 : 0, pool = [...(MSG.suggestions?.tiny || [])];
  while (out.length < tiny && pool.length) out.push({ text: pool.splice(Math.floor(rnd() * pool.length), 1)[0], realm: null, size: "tiny" });
  if (e !== "low") {
    const max = e === "good" ? (b && b.C >= 14 ? 3 : 2) : 2;
    const realms = [...new Set([...newPlots(), ...(S.profile.focus || [])])].filter((r) => S.realms[r]); // a newly opened plot gets the first suggestion for two weeks
    if (b && b.E >= 14 && S.realms.kin && !realms.includes("kin")) realms.push("kin");
    for (const r of realms) { if (out.length >= max) break; const arr = MSG.suggestions?.[r]; if (arr && arr.length) out.push({ text: arr[Math.floor(rnd() * arr.length)], realm: r, size: "small" }); }
  }
  return out.filter((s) => !done.includes(s.text));
}
let SUGS = [], PRACS = [];
function suggestionsCard() {
  if (!energyToday()) return "";
  SUGS = suggestionsToday(); PRACS = practiceSuggestions();
  const focus = (S.profile.focus || []).map((r) => chip(R(r).name, "hot")).join("");
  const rows = SUGS.map((s, i) => `<div class="li row"><div class="grow"><div>${esc(s.text)}</div>${realmChip(s.realm)}</div><span class="xp">+${C.economy.questSizes[s.size]}</span><button class="btn sm" data-act="sugAdd" data-arg="${i}">Add</button><button class="btn ghost sm" data-act="sugNo" data-arg="${i}" aria-label="Not today">×</button></div>`).join("");
  const prows = PRACS.map((p, i) => `<div class="li row"><div class="grow"><div>${esc(msg("practice.suggest", { spirit: p.spirit === "heart" ? "Heart" : p.spirit, practice: p.name }))}</div><span class="small muted">${p.minutes} min · ${esc(p.evidence)}</span></div><button class="btn sm" data-act="doPractice" data-arg="${p.id}">Try</button><button class="btn ghost sm" data-act="skipPractice" data-arg="${p.id}" aria-label="Skip">×</button></div>`).join("");
  return `<h2>${gentle() ? "Tiny steps" : esc(msg("heart.suggest_header"))}</h2>${gentle() ? `<div class="small muted" style="margin:-4px 2px 8px">${esc(msg("heart.gentle_header"))}</div>` : focus ? `<div style="margin:-4px 0 8px"><span class="small muted">Focus: </span>${focus}</div>` : ""}
    <div class="card list">${rows + prows || `<div class="li small muted">Nothing more from me today. Your list is yours.</div>`}</div>`;
}
const markSug = (t) => { const d = clock.today(); (S.sugDone[d] = S.sugDone[d] || []).push(t); };
ACT.sugAdd = (i) => { const s = SUGS[Number(i)]; if (!s) return; markSug(s.text); addQuest(s.text, s.size, s.realm, true); };
ACT.sugNo = (i) => { const s = SUGS[Number(i)]; if (!s) return; markSug(s.text); persist(); render(); };
/* quests */
function addQuest(label, size, realm, accepted = false) {
  const q = { id: uid(), label, size, realm: realm || null, created: clock.ms(), entry: null, steps: [], encounter: null };
  q.encounter = rollEncounter(q.realm);
  S.quests.unshift(q); persist(); render();
  toast(q.encounter ? msg("encounter.appears", { spirit: MINOR(q.encounter).name, quest: label }) : MSG.toasts?.quest_added || "Quest added.", q.encounter ? 5000 : 2500);
}
SUB.addQuest = (d) => { const l = (d.label || "").trim(); if (!l) return; addQuest(l, d.size || "medium", d.realm || null); setTimeout(() => { const i = $("#qLabel"); if (i) i.focus(); }, 30); };
ACT.toggleQuest = async (id) => {
  const q = S.quests.find((x) => x.id === id); if (!q) return;
  if (q.entry) { undoEntry(q.entry); q.entry = null; q.doneDay = null; persist(); render(); toast(MSG.toasts?.undo || "Undone."); return; }
  let base = C.economy.questSizes[q.size] || 10;
  if (S.settings.accountability && q.size === "big" && clock.ms() - q.created < 60000) { const yes = await confirmBox("Already done before you added it?", "Yes, it's done", "Not really"); if (!yes) base = Math.round(base / 2); }
  const e = logAction({ kind: "quest", realm: q.realm, base, ref: q.id, label: q.label });
  q.entry = e.id; q.doneDay = e.day;
  if (q.encounter) { if (e.pend) e.encounter = q.encounter; else catchSpirit(q.encounter); q.encounter = null; }
  persist(); render();
};
ACT.delQuest = (id) => { const q = S.quests.find((x) => x.id === id); if (q && q.entry) undoEntry(q.entry); S.quests = S.quests.filter((x) => x.id !== id); persist(); render(); };
ACT.star = (id) => { const d = clock.today(), t = (S.top3[d] = S.top3[d] || []); if (t.includes(id)) S.top3[d] = t.filter((x) => x !== id); else if (t.length < 3) t.push(id); else toast("Three is plenty for today."); persist(); render(); };
ACT.stepToggle = (a) => { const [id, i] = a.split("|"); const q = S.quests.find((x) => x.id === id); q.steps[i].done = !q.steps[i].done; persist(); render(); if (q.steps.every((s) => s.done) && !q.entry) toast("All steps done — check the quest off when you're ready."); };
ACT.breakdown = (id) => {
  const q = S.quests.find((x) => x.id === id); if (!q) return;
  q.steps = ["Open what you need", "Do the smallest first piece (5 min)", "Do the next 5 minutes", "Check what's left", "Finish or schedule the rest"].map((t) => ({ text: t, done: false }));
  persist(); render(); toast("Broken into five small steps. Edit them to fit.");
};
function questRow(q) {
  const top = (S.top3[clock.today()] || []).includes(q.id);
  return `<div class="li"><div class="row"><button class="check ${q.entry ? "on" : ""}" data-act="toggleQuest" data-arg="${q.id}" aria-label="${q.entry ? "Undo" : "Done"}">${q.entry ? "✓" : ""}</button>
    <div class="grow ${q.entry ? "done" : ""}"><div class="label">${q.encounter ? "✨ " : ""}${esc(q.label)}</div>${chip(q.size)}${realmChip(q.realm)}${q.encounter ? chip(MINOR(q.encounter).name + " riding", "hot") : ""}${linkChip(q.ls)}</div>
    <span class="xp">+${C.economy.questSizes[q.size]}</span>${q.entry ? "" : `<button class="btn ghost sm" data-act="star" data-arg="${q.id}" title="Top 3 today">${top ? "★" : "☆"}</button><button class="btn ghost sm" data-act="breakdown" data-arg="${q.id}" title="Break it down">⋯</button>${linkOn() ? `<button class="btn ghost sm" data-act="linkQuest" data-arg="${q.id}" title="Link to Littlespring" aria-label="Link to Littlespring">🔗</button>` : ""}`}<button class="btn ghost sm" data-act="delQuest" data-arg="${q.id}" aria-label="Delete">×</button></div>
    ${q.steps && q.steps.length && !q.entry ? `<div class="steps">${q.steps.map((s, i) => `<label class="row small"><input type="checkbox" data-act="stepToggle" data-arg="${q.id}|${i}" ${s.done ? "checked" : ""}> <span class="${s.done ? "done" : ""}">${esc(s.text)}</span></label>`).join("")}</div>` : ""}</div>`;
}
/* rituals */
ACT.ritual = (rid) => {
  const r = S.rituals.find((x) => x.id === rid) || (C.rituals || []).find((x) => x.id === rid), done = ritualEntry(rid); // built-in actions (like "I cooked tonight") still log without a potion
  if (!r) return;
  if (done) { undoEntry(done.id); render(); toast(MSG.toasts?.undo || "Undone."); return; }
  logAction({ kind: "ritual", realm: r.realm, base: r.xp, ref: r.id, label: r.label });
  if (rid === "screens" && clock.now().getHours() >= S.settings.night.checkInAfter) UI_QUEUE.push({ type: "toast", text: msg("lock.window_done") });
  render();
};
ACT.restDay = () => { if (S.log.some((e) => e.kind === "restday" && e.day === clock.today())) return toast("Already logged. Rest well."); logAction({ kind: "restday", realm: "rest", base: 15, label: "Rest / sick day" }); render(); };
function ritualsCard() {
  const rs = [...S.rituals].sort((a, b) => a.time.localeCompare(b.time));
  return `<div class="card list" id="rituals">${rs.map((r) => { const done = !!ritualEntry(r.id); const w = windowsList().find((w) => w.rituals.includes(r.id));
    return `<div class="li row"><button class="check ${done ? "on" : ""}" data-act="ritual" data-arg="${r.id}" aria-label="${done ? "Undo" : "Done"}: ${esc(r.label)}">${done ? "✓" : ""}</button><div class="grow ${done ? "done" : ""}"><div class="label">${esc(r.label)}</div><span class="small muted">${esc(r.cue || "")}</span><div>${realmChip(r.realm)}${w ? chip(w.name + " " + fmtTime(w.start)) : ""}</div></div><span class="xp">+${r.xp}</span></div>`; }).join("")}
    <div class="li row"><span class="grow small muted">Hard day? Rest counts.</span><button class="btn ghost sm" data-act="restDay">Rest / sick day</button></div></div>`;
}
function renderToday() {
  const d = clock.today(), open = S.quests.filter((q) => !q.entry), doneToday = S.quests.filter((q) => q.entry && q.doneDay === d);
  const top = (S.top3[d] || []).map((id) => S.quests.find((q) => q.id === id)).filter(Boolean);
  const pinned = (S.settings.pinned || []).filter((id) => TOOL(id) && !toolHidden(id)).slice(0, 5);
  return `${bannersToday()}${messengerBanner()}${heartCard()}
    ${pinned.length ? `<div class="pins">${pinned.map((id) => `<button class="pin ${toolUnlocked(id) ? "" : "locked"}" data-act="open" data-arg="${id}">${toolUnlocked(id) ? "" : "🔒 "}${esc(TOOL(id).name)}</button>`).join("")}</div>` : ""}
    ${suggestionsCard()}
    ${gentle() ? "" : bossCard()}
    ${top.length ? `<h2>Today's top 3</h2><div class="card list">${top.map(questRow).join("")}</div>` : ""}
    <h2>Rituals <span class="small muted">today</span></h2>${ritualsCard()}
    ${gentle() ? `<details class="card" style="margin-top:20px"><summary>Your quests can wait (${open.length} open)</summary>` : ""}
    <h2>Quests</h2>
    <form class="addq" data-sub="addQuest"><input type="text" name="label" id="qLabel" placeholder="Add a quest…" maxlength="140" autocomplete="off">
      <select name="size" aria-label="Size">${Object.entries(C.economy.questSizes).map(([k, v]) => `<option value="${k}" ${k === "medium" ? "selected" : ""}>${k} +${v}</option>`).join("")}</select>
      <select name="realm" aria-label="Realm">${realmOptions("order", true)}</select><button class="btn">Add</button></form>
    <div class="card list">${open.length ? open.map(questRow).join("") : `<div class="li small muted">Nothing open. Capture anything on your mind with ＋.</div>`}</div>
    ${doneToday.length ? `<div class="small muted" style="margin:10px 2px 4px">Done today</div><div class="card list">${doneToday.map(questRow).join("")}</div>` : ""}
    ${gentle() ? "</details>" : ""}${ver()}`;
}

/* =================== Tools hub =================== */
function renderToolsHub() {
  const tools = (C.tools || []).filter((t) => !toolHidden(t.id));
  return `<h2 style="margin-top:4px">Tools</h2><p class="small muted">New tools arrive as you use the app — or skip ahead any time. ${activeDays()} active days so far.</p>
    <div class="grid2">${tools.map((t) => { const u = toolUnlocked(t.id), left = Math.max(0, (t.days || 0) - activeDays());
      return `<div class="card tool ${u ? "" : "locked"}" data-act="open" data-arg="${t.id}"><div class="px">${u ? "" : "🔒 "}${esc(t.name)}</div><div class="small muted">${esc(t.where)}</div><div class="small" style="margin-top:4px">${esc(t.blurb)}</div>${u ? "" : `<div class="small muted" style="margin-top:4px">in ${left} active day${left === 1 ? "" : "s"}, or when its nest is built</div>`}</div>`; }).join("")}</div>
    <div class="card" style="margin-top:12px" data-act="open" data-arg="settings"><b>Settings</b><div class="small muted">Routine times, difficulty, accountability, pinned tools, realms, export.</div></div>
    <div class="card" style="margin-top:8px" data-act="open" data-arg="platform"><b>What needs a phone or desktop app</b><div class="small muted">Pop-ups, notifications, screen time, GPS and more.</div></div>${ver()}`;
}
function renderLocked(id) {
  const t = TOOL(id) || { name: id, days: 0 }, left = Math.max(0, t.days - activeDays());
  const realm = REALM_IDS().find((r) => R(r).tool === id);
  return `${back()}<div class="card" style="text-align:center;margin-top:10px"><div class="center">${ph("locked-" + id, 128, 128, 0.8)}</div><div class="px" style="font-size:18px">${esc(t.name)}</div>
    <p class="muted">${esc(msg("locked.teaser", { tool: t.name.toLowerCase(), days: left }))}${realm ? ` Building the ${esc(R(realm).building)} nest opens it too.` : ""}</p><button class="btn" data-act="skip" data-arg="${id}">${esc(msg("locked.skip"))}</button></div>${ver()}`;
}

/* =================== You =================== */
function renderYou() {
  const p = S.profile, L = levelOf(totalXP()), coreOn = Object.keys(S.guardians).length > 0, a = auraOf(), body = bodyLooks();
  const rk = (C.ranks || [])[p.rank || 0] || { name: "Mortal" }, el = rankEligible(), nx = el.rq;
  let h = `<h2 style="margin-top:4px">You</h2><div class="card"><div class="row wrap" style="align-items:flex-start;gap:16px">
    <div class="avwrap" style="${coreOn ? auraStyle() : ""}">${avatarCanvas(4)}</div>
    <div class="grow"><div class="px" style="font-size:18px">${esc(S.name)}</div><div class="small muted">Lv ${L} · ${esc(S.title || titleOf(L))} · ${esc(rk.name)}${p.origin ? " · " + esc((C.origins.find((o) => o.id === p.origin) || {}).name) : ""}</div>
    <div class="small" style="margin:6px 0">${coreOn ? esc(a ? msg("core.aura", { scent: a.mix.map((r) => R(r).scent.toLowerCase()).join(" and ") }) : msg("core.aura_quiet")) : esc(msg("core.locked"))}</div>
    <div class="small muted">Build: ${esc(body.build)} · ${esc(body.eyes)} · ${esc(body.color)}</div><div class="small muted" style="margin-top:2px">Health ${bar(body.health)}</div>
    ${marks().length ? `<div class="small" style="margin-top:6px">Marks: ${marks().map((m) => esc(m.text)).join(", ")}</div>` : ""}
    <div class="row wrap" style="margin-top:8px"><button class="btn ghost sm" data-act="open" data-arg="shop">Wardrobe & shop</button><button class="btn ghost sm" data-act="open" data-arg="skills">Meridians</button></div></div></div>
    ${coreOn ? `<div class="stats-grid">${chosenRealms().map((r) => `<div class="stat"><div class="small muted">${R(r).stat}</div><div class="px" style="font-size:18px;color:${R(r).color}">${statOf(r)}</div></div>`).join("")}</div><div class="small muted">Core stats grow with lifetime essence and never shrink. The aura shows your last 10 days; each breakthrough adds a ring.</div>` : ""}</div>`;
  h += `<h2>Cultivation</h2><div class="card"><div><b>${esc(rk.name)}</b>${nx ? ` → next: <b>${esc(nx.name)}</b>` : " · highest rank"}</div>
    ${nx ? `<div class="small muted">Needs ${el.need} realms with ${nx.essence}+ lifetime essence (you have ${el.have})${nx.trial ? ` and a trial: ${esc(C.breakthroughTrial)} ${el.trial ? "✓" : "(not yet)"}` : ""}.</div><button class="btn sm" style="margin-top:6px" data-act="breakthrough" ${el.ok ? "" : "disabled"}>Attempt breakthrough</button>` : ""}
    ${Object.keys(S.guardians).length ? `<div class="small" style="margin-top:8px">Bonds: ${Object.keys(S.guardians).map((r) => `${esc(S.guardians[r].name)} ${"♥".repeat(bondOf(r))}${"♡".repeat(5 - bondOf(r))}`).join(" · ")}</div>` : ""}</div>`;
  h += `<h2>Focus realms</h2><div class="card"><div class="realms" style="margin:0">${chosenRealms().map((r) => `<button data-act="yFocus" data-arg="${r}" class="${p.focus.includes(r) ? "on" : ""}"><span>${esc(R(r).name)}</span><span class="small muted">${p.focus.includes(r) ? "focus" : ""}</span></button>`).join("")}</div>
    <div class="small muted" style="margin-top:6px">Up to ${FOCUS_MAX}. Detailed plans helped with one goal but not six (<a href="https://doi.org/10.1086/664500">Dalton and Spiller, 2012</a>); three is a design choice.</div></div>`;
  const b = p.bigfive, T = QUIZ.bigfive?.traits || {};
  if (!b) h += `<h2>Traits</h2><div class="card row"><div class="grow small">A 20-statement personality check (about 2 minutes). Optional; it tunes suggestions and your origin.</div><button class="btn sm" data-act="traitsQuiz">Take it</button></div>`;
  if (b) h += `<h2>Traits ${chip("backed by research")}</h2><div class="card">${["O", "C", "E", "A", "S"].map((k) => { const v = b[k], pct = ((v - 4) / 16) * 100, t = T[k] || { name: k }; return `<div style="margin-bottom:8px"><div class="row"><b class="grow">${esc(t.name)}</b><span class="small muted">${Math.round(pct)}%</span></div>${bar(pct)}<div class="small muted">${esc(v >= 12 ? t.high : t.low)}</div></div>`; }).join("")}<div class="small muted">${esc(QUIZ.bigfive?.note || "")} Mini-IPIP (Donnellan and colleagues, 2006).</div></div>`;
  if (p.chrono) h += `<h2>Rhythm ${chip("backed by research")}</h2><div class="card"><div>${esc(QUIZ.chronotype?.types?.[p.chrono.type] || p.chrono.type)}</div><div class="small muted">Free days: asleep ${fmtTime(p.chrono.sleep)}, awake ${fmtTime(p.chrono.wake)} · mid-sleep about ${fmtMin(p.chrono.mid)}.</div></div>`;
  const sug = suggestOrigin();
  h += `<h2>Origin ${chip("just for fun")}</h2><div class="card"><div class="small muted">Suggested from your traits and chapters: <b>${esc(sug.name)}</b>. Pick any.</div><div class="grid2" style="margin-top:8px">${(C.origins || []).map((o) => `<div class="card tool ${p.origin === o.id ? "sel" : ""}" data-act="origin" data-arg="${o.id}" style="border-color:${o.accent}"><b>${esc(o.name)}</b><div class="small muted">${esc(o.fits)}</div><div class="small">${esc(o.world)}</div></div>`).join("")}</div>
    ${p.origin ? `<div class="small" style="margin-top:8px"><b>Story so far:</b> ${originStory().map((s) => esc(s)).join(" ")}</div>` : ""}</div>`;
  h += `<h2>Chapters with the Heart ${chip("just for fun")}</h2>${["types", "drive", "element"].map((id) => { const c = QUIZ.chapters?.[id]; if (!c) return ""; const r = p.chapters[id]; return `<div class="card row"><div class="grow"><b>${esc(c.title)}</b><div class="small muted">${esc(c.label)}</div>${r ? `<div class="small">${esc(r.text)}</div>` : ""}</div><button class="btn ${r ? "ghost" : ""} sm" data-act="chapStart" data-arg="${id}">${r ? "Retake" : "Start"}</button></div>`; }).join("")}`;
  const feats = C.feats || [];
  h += `<h2>Feats <span class="small muted">${Object.keys(S.feats).length}/${feats.length}</span></h2><div class="grid2">${feats.map((f) => { const got = S.feats[f.id]; const hid = f.hidden && !got; return `<div class="card feat ${got ? "got" : ""}"><b>${hid ? "???" : esc(f.name)}</b><div class="small muted">${hid ? "Hidden until earned." : esc(f.desc)}</div>${got ? `<div class="small">Earned ${esc(fmtDay(got))}</div>` : ""}</div>`; }).join("")}</div>
    ${S.inventory.titles.length ? `<div class="card" style="margin-top:8px"><span class="small muted">Title shown under your name:</span> <select data-chg="title"><option value="">Level title</option>${S.inventory.titles.map((t) => `<option ${S.title === t ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></div>` : ""}
    <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="open" data-arg="settings">Settings</button></div>${ver()}`;
  if (S.chapterRun) return renderChapterRun();
  return h;
}
ACT.yFocus = (r) => { const f = S.profile.focus; if (f.includes(r)) S.profile.focus = f.filter((x) => x !== r); else if (f.length < FOCUS_MAX) f.push(r); else return toast(`Up to ${FOCUS_MAX}. Remove one first.`); persist(); render(); };
ACT.breakthrough = () => { const rk = breakthrough(); if (!rk) return; render(); UI_QUEUE.push({ type: "scene", kind: "rank", n: rk.n, name: rk.name }); flushQueue(); };
ACT.origin = (id) => { S.profile.origin = id; persist(); render(); };
CHG.title = (v) => { S.title = v; persist(); render(); };
function suggestOrigin() {
  const b = S.profile.bigfive || { O: 12, C: 12, E: 12, A: 12, S: 12 }, el = (S.profile.chapters.element || {}).el;
  const sc = { tidecaller: b.S + (20 - b.E) * 0.5, ironblood: b.C * 0.6 + b.E * 0.6 + (el === "fire" ? 3 : 0), lorekeeper: b.O + (20 - b.E) * 0.6, wildheart: b.E + b.A * 0.6 + (el === "air" ? 3 : 0), ashwalker: (20 - b.S) * 0.6 + b.C * 0.5 + (el === "earth" ? 2 : 0) };
  const id = Object.keys(sc).sort((x, y) => sc[y] - sc[x])[0]; return (C.origins || []).find((o) => o.id === id) || { name: "Tidecaller" };
}
function originStory() { const o = (C.origins || []).find((x) => x.id === S.profile.origin); if (!o) return []; const n = 1 + Object.keys(S.guardians).filter((r) => guardianStage(r).n >= 2).length + (Object.values(S.weekly).some((w) => w.result === "won") ? 1 : 0); return o.story.slice(0, Math.min(o.story.length, n)); }
/* chapters (flavor quizzes) */
ACT.chapStart = (id) => { S.chapterRun = { id, answers: [] }; persist(); render(); window.scrollTo(0, 0); };
function renderChapterRun() {
  const run = S.chapterRun, c = QUIZ.chapters?.[run.id]; if (!c) { S.chapterRun = null; return ""; }
  const total = run.id === "drive" ? 2 : c.questions.length, q = run.id === "drive" ? (run.answers.length ? c.followups[run.answers[0].group] : c.questions[0]) : c.questions[run.answers.length];
  return `<div class="card heart">${ph("heart-ember", 64, 64)}<div class="grow"><div class="px">${esc(c.title)}</div><div class="small muted">${esc(c.label)}</div><div class="small">${esc(c.intro)}</div></div></div><div style="margin:12px 0">${bar((run.answers.length / total) * 100)}</div>
    <div class="card" style="text-align:center"><div class="small muted">${run.answers.length + 1} of ${total}</div><div class="px" style="font-size:19px;margin:12px 0">${esc(q.text)}</div><div class="col">${q.options.map((o, i) => `<button class="btn ghost" data-act="chapAns" data-arg="${i}">${esc(o.text)}</button>`).join("")}</div></div>
    <button class="btn ghost sm" style="margin-top:10px" data-act="chapStop">Stop for now</button>${ver()}`;
}
ACT.chapStop = () => { S.chapterRun = null; persist(); render(); };
ACT.chapAns = (i) => {
  const run = S.chapterRun, c = QUIZ.chapters[run.id];
  const q = run.id === "drive" ? (run.answers.length ? c.followups[run.answers[0].group] : c.questions[0]) : c.questions[run.answers.length];
  run.answers.push(q.options[Number(i)]);
  const total = run.id === "drive" ? 2 : c.questions.length;
  if (run.answers.length < total) { persist(); render(); return; }
  const a = run.answers, n = {}; let res;
  if (run.id === "types") { a.forEach((x) => (n[x.axis] = (n[x.axis] || 0) + 1)); const code = [["E", "I"], ["S", "N"], ["T", "F"], ["J", "P"]].map(([x, y]) => ((n[x] || 0) >= (n[y] || 0) ? x : y)).join(""); res = { code, text: fill(c.result, { code }) }; }
  else if (run.id === "drive") { const t = a[1].type; res = { type: t, text: fill(c.result, { title: c.types[String(t)] }) }; }
  else { a.forEach((x) => (n[x.el] = (n[x.el] || 0) + 1)); const e = ["air", "fire", "earth"].sort((p, q2) => (n[q2] || 0) - (n[p] || 0))[0]; res = { el: e, text: fill(c.result, { element: c.elements[e] }) }; }
  S.profile.chapters[run.id] = res; S.chapterRun = null; persist(); render(); window.scrollTo(0, 0); toast(res.text, 6000);
};

/* =================== Settings & platform =================== */
function renderSettings() {
  const st = S.settings;
  return `${back()}<h2>Settings</h2>
  <form class="card" data-sub="setBasics"><b>You</b><label class="small muted">Name</label><input type="text" name="name" value="${esc(S.name)}"><label class="small muted">Birthday (for a fresh-start bonus)</label><input type="date" name="birthday" value="${esc(S.birthday)}">
    <b style="margin-top:8px;display:block">Your mantras</b>${["morning", "main", "night"].map((k) => `<label class="small muted">${k}</label><input type="text" name="m_${k}" value="${esc(S.mantras[k])}">`).join("")}<button class="btn sm" style="margin-top:8px">Save</button></form>
  <form class="card" data-sub="setWindows"><b>Routine windows</b><div class="small muted">Actions in their window pay 1.5× and may drop a chest.</div>${windowsList().concat((C.windows || []).filter((w) => st.windows[w.id] && st.windows[w.id].on === false)).map((w) => `<div class="row wrap" style="margin-top:6px"><label class="row small" style="min-width:140px"><input type="checkbox" name="on_${w.id}" ${st.windows[w.id]?.on !== false ? "checked" : ""}> ${esc(w.name)}</label><input type="time" name="s_${w.id}" value="${esc(st.windows[w.id]?.start || w.start)}"> – <input type="time" name="e_${w.id}" value="${esc(st.windows[w.id]?.end || w.end)}"></div>`).join("")}
    <b style="margin-top:10px;display:block">Night lock</b><div class="row wrap small">Check-in after <input type="number" name="n_after" min="18" max="23" value="${st.night.checkInAfter}" style="width:60px"> · hard lock at <input type="number" name="n_hard" min="20" max="24" value="${st.night.hardLock}" style="width:60px"> · opens at <input type="number" name="n_wake" min="3" max="10" value="${st.night.wake}" style="width:60px"></div><button class="btn sm" style="margin-top:8px">Save</button></form>
  <div class="card"><b>Difficulty</b><div class="row wrap">${Object.entries(C.difficulty || {}).map(([k, d]) => `<button class="btn sm ${st.difficulty === k ? "" : "ghost"}" data-act="setDiff" data-arg="${k}">${esc(d.name)}</button>`).join("")}</div><div class="small muted">${esc((C.difficulty[st.difficulty] || {}).desc || "")}</div>
    <b style="margin-top:10px;display:block">Accountability mode</b><label class="row small"><input type="checkbox" data-chg="acct" ${st.accountability ? "checked" : ""}> On: quick check-offs of big quests get a one-tap question, and things the app can see (focus timer, passed trials, routine windows) pay a 10% verified bonus. Off: pure honor system.</label></div>
  <div class="card"><b>Pinned tools on Today</b> <span class="small muted">(up to 5)</span><div class="row wrap">${(C.tools || []).map((t) => `<button class="btn sm ${st.pinned.includes(t.id) ? "" : "ghost"}" data-act="pin" data-arg="${t.id}">${esc(t.name)}</button>`).join("")}</div>
    <b style="margin-top:10px;display:block">Hide tools you don't want</b><div class="row wrap">${(C.tools || []).map((t) => `<button class="btn sm ${st.hidden[t.id] ? "" : "ghost"}" data-act="hideTool" data-arg="${t.id}">${st.hidden[t.id] ? "hidden: " : ""}${esc(t.name)}</button>`).join("")}</div></div>
  <div class="card"><b>Realms</b><div class="small muted">Turning a realm off makes its plot scenery. Its spirit and history are kept.</div><div class="realms">${REALM_IDS().map((k) => `<button data-act="toggleRealm" data-arg="${k}" class="${S.realms[k] ? "on" : ""}"><span>${esc(R(k).name)}</span></button>`).join("")}</div>
    <div class="small muted">Delivery allowance per week (for the goblin): <input type="number" min="0" max="7" value="${st.deliveryAllowance}" data-chg="deliv" style="width:60px"></div></div>
  ${linkSettingsCard()}
  <div class="card"><b>Your data is yours</b><div class="small muted">Everything is saved in this browser only.</div><div class="row wrap" style="margin-top:6px"><button class="btn ghost sm" data-act="exportData">Export (copy JSON)</button><button class="btn ghost sm" data-act="startOver" style="border-color:#c9644f;color:#ffb3a1">Start over</button>${CAP.downloads ? `<button class="btn ghost sm" data-act="downloadData">Download file</button>` : ""}<button class="btn ghost sm" data-act="importData">Import</button><button class="btn ghost sm" data-act="redoIntro">Retake the Heart's intro</button></div></div>${ver()}`;
}
SUB.setBasics = (d) => { S.name = d.name.trim() || S.name; S.birthday = d.birthday || ""; for (const k of ["morning", "main", "night"]) S.mantras[k] = d["m_" + k] || S.mantras[k]; persist(); render(); toast("Saved."); };
SUB.setWindows = (d) => { for (const w of C.windows) S.settings.windows[w.id] = { start: d["s_" + w.id] || w.start, end: d["e_" + w.id] || w.end, on: !!d["on_" + w.id] }; const n = S.settings.night; n.checkInAfter = Number(d.n_after) || 21; n.hardLock = Number(d.n_hard) || 23; n.wake = Number(d.n_wake) || 6; persist(); render(); toast("Saved."); };
ACT.setDiff = (k) => { S.settings.difficulty = k; persist(); render(); };
CHG.acct = (v, el) => { S.settings.accountability = el.checked; persist(); };
CHG.deliv = (v) => { S.settings.deliveryAllowance = Number(v) || 0; persist(); };
ACT.pin = (id) => { const p = S.settings.pinned; if (p.includes(id)) S.settings.pinned = p.filter((x) => x !== id); else if (p.length < 5) p.push(id); else toast("Five is the limit — unpin one first."); persist(); render(); };
ACT.hideTool = (id) => { S.settings.hidden[id] = !S.settings.hidden[id]; persist(); render(); };
ACT.toggleRealm = (r) => { S.realms[r] = !S.realms[r]; if (!S.realms[r]) S.profile.focus = S.profile.focus.filter((x) => x !== r); persist(); render(); };
ACT.startOver = async () => {
  if (!(await confirmBox("Start over from the beginning? This erases your camp, guardians, potions, quests and history on this device. Export first if you want a copy.", "Erase and start over", "Keep my camp"))) return;
  storage.wipe(); S = defaultState(); persist(); if (typeof flushSave === "function") flushSave(); location.reload();
};
ACT.exportData = async () => { const txt = JSON.stringify(S); try { await navigator.clipboard.writeText(txt); toast("Copied your data to the clipboard."); } catch (e) { overlay(`<b>Your data</b><textarea style="width:100%" rows="8" readonly>${esc(txt)}</textarea><button class="btn" data-act="ovClose">Done</button>`); } };
ACT.downloadData = async () => { try { await CAP.downloads.save({ filename: `storybound-${clock.today()}.json`, data: JSON.stringify(S, null, 1) }); } catch (e) { toast("Download cancelled."); } };
ACT.importData = () => overlay(`<form data-sub="importData"><b>Paste exported data</b><textarea name="json" rows="8" style="width:100%"></textarea><div class="row"><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Cancel</button><button class="btn">Import</button></div></form>`);
SUB.importData = (d) => { try { const o = JSON.parse(d.json); if (!o || !o.log) throw 0; S = Object.assign(defaultState(), o); persist(); ACT.ovClose(); render(); toast("Imported."); } catch (e) { toast("That didn't look like Storybound data."); } };
ACT.redoIntro = () => { S.introDone = false; S.intro = null; persist(); render(); };
function renderPlatform() {
  return `${back()}<h2>What needs a phone or desktop app</h2><p class="small muted">This prototype is a web page inside Claude, so a few parts of the design wait for a native or standalone app.</p>
    <div class="card list">${(C.platformLimits || []).map((p) => `<div class="li"><b>${esc(p.feature)}</b><div class="small muted">${esc(p.needs)}</div></div>`).join("")}</div>
    <p class="small muted">Here instead: messengers appear as banners inside the app during routine windows, screen time is logged by hand in the Watchtower, and encounters ride on quests you choose.</p>${ver()}`;
}
