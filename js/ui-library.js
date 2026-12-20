"use strict";
/* =================== Library (the Codex, moved in) =================== */
const GEN = {};
const BOX_DAYS = [0, 1, 3, 7, 14, 30, 60];
const LIB = () => S.library;
const courseOf = (id) => LIB().courses.find((c) => c.id === id);
const flatLessons = (c) => c.units.flatMap((u) => u.lessons);
const lessonDoc = (cid, i) => (LIB().lessons[cid + ":" + i] = LIB().lessons[cid + ":" + i] || { content: "", quiz: null, qa: [] });
const dueCards = () => LIB().courses.flatMap((c) => (c.cards || []).filter((k) => !k.due || k.due <= clock.today()).map((k) => ({ c, k })));
const libGo = (o) => { S.sub = { tool: "library", ...o, parent: o.view && o.view !== "home" ? { tool: "library", view: o.view === "lesson" ? "course" : "home", cid: o.cid } : null }; persist(); render(); window.scrollTo(0, 0); };
ACT.libGo = (a) => { const [view, cid, idx] = a.split("|"); libGo({ view, cid, idx: idx !== undefined ? Number(idx) : undefined }); };
const IDEAS = ["Music theory for guitar", "Spanish subjunctive", "How the immune system works", "Index fund investing", "Figure drawing basics", "Game design fundamentals"];
function renderLibrary(sub) {
  const v = sub.view || "home";
  if (v === "course") return renderCourse(courseOf(sub.cid));
  if (v === "lesson") return renderLesson(courseOf(sub.cid), sub.idx);
  if (v === "review") return renderReview();
  if (v === "reading") return renderReading();
  const due = dueCards().length;
  return `${head2("Library", "the Codex")}<div class="row wrap"><button class="btn ghost sm" data-act="libGo" data-arg="review">Flashcards (${due} due)</button><button class="btn ghost sm" data-act="libGo" data-arg="reading">Reading list</button><button class="btn ghost sm" data-act="open" data-arg="research">Research Library</button></div>
    <h2>Course shelf</h2>${shelfHtml()}
    <h2>Your courses</h2><div class="card list">${LIB().courses.map((c) => { const n = flatLessons(c).length, p = Object.keys(c.passed || {}).length; return `<div class="li row" data-act="libGo" data-arg="course|${c.id}" style="cursor:pointer"><div class="grow"><b>${esc(c.title)}</b><div class="small muted">${esc(c.tagline)}</div>${bar((p / n) * 100)}</div><span class="small muted">${p}/${n}</span></div>`; }).join("") || `<div class="li small muted">No courses yet.</div>`}</div>${ver()}`;
}
/* Courses are pre-written and reviewed before they ship (content.json "courses"); no AI writes or answers anything. */
const SHELF = () => C.courses || [];
function shelfHtml() {
  const list = SHELF().filter((x) => !LIB().courses.some((c) => c.id === x.id));
  if (!list.length) return `<div class="card small muted">${SHELF().length ? "You've started every course on the shelf." : "Courses arrive with the Library book. Each one is written and checked before it ships."}</div>`;
  return `<div class="card list">${list.map((x) => `<div class="li row"><div class="grow"><b>${esc(x.title)}</b><div class="small muted">${esc(x.tagline || "")}</div></div><button class="btn sm" data-act="startCourse" data-arg="${esc(x.id)}">Start</button></div>`).join("")}</div>`;
}
ACT.startCourse = (id) => {
  const src = SHELF().find((x) => x.id === id); if (!src || courseOf(id)) return;
  const c = { id: src.id, topic: src.title, level: src.level || "", title: src.title, tagline: src.tagline || "", units: src.units.map((u) => ({ title: u.title, lessons: u.lessons.map((l) => ({ title: l.title, objective: l.objective || "" })) })), cards: [], passed: {}, created: clock.today() };
  LIB().courses.unshift(c);
  let i = 0; for (const u of src.units) for (const l of u.lessons) { const d = lessonDoc(c.id, i++); d.content = l.content || ""; d.quiz = l.quiz ? { questions: l.quiz.questions || [], cards: l.quiz.cards || [] } : null; }
  persist(); libGo({ view: "course", cid: c.id });
};
function renderCourse(c) {
  if (!c) return `${back()}<p>Course not found.</p>`;
  let i = 0;
  return `${back("Library")}<h2>${esc(c.title)}</h2><p class="small muted">${esc(c.tagline)}</p>
    ${c.units.map((u) => `<div class="card list"><div class="li"><b>${esc(u.title)}</b></div>${u.lessons.map((l) => { const idx = i++; const has = !!(LIB().lessons[c.id + ":" + idx] || {}).content; return `<div class="li row" data-act="libGo" data-arg="lesson|${c.id}|${idx}" style="cursor:pointer"><span>${c.passed && c.passed[idx] ? "✓" : has ? "◐" : "○"}</span><div class="grow">${idx + 1}. ${esc(l.title)}<div class="small muted">${esc(l.objective)}</div></div></div>`; }).join("")}</div>`).join("")}
    <div class="row wrap" style="margin-top:8px"><button class="btn ghost sm" data-act="skillBoss" data-arg="${c.id}">Make it a skill boss</button><button class="btn ghost sm" data-act="delCourse" data-arg="${c.id}">Delete course</button></div>${ver()}`;
}
ACT.skillBoss = (cid) => { const c = courseOf(cid); if (S.campaigns.some((x) => x.course === cid)) return toast("It's already a boss in the Map room."); S.campaigns.unshift({ id: uid(), name: "Master " + c.title, realm: "mind", milestones: c.units.map((u) => ({ text: u.title, done: false })), course: cid, woop: {}, created: clock.today(), defeated: false }); syncSkillBosses(); persist(); toast("A skill boss waits in the Map room. Each unit is a phase."); };
ACT.delCourse = async (cid) => { if (await confirmBox("Delete this course and its lessons?", "Delete", "Keep")) { LIB().courses = LIB().courses.filter((c) => c.id !== cid); for (const k of Object.keys(LIB().lessons)) if (k.startsWith(cid + ":")) delete LIB().lessons[k]; persist(); libGo({ view: "home" }); } };
function renderLesson(c, idx) {
  if (!c) return `${back()}<p>Course not found.</p>`;
  const L = flatLessons(c), l = L[idx], doc = lessonDoc(c.id, idx), key = c.id + ":" + idx, g = GEN[key] || {}, t = TRIAL[key];
  const body = doc.content ? md(doc.content) : g.stream ? md(g.stream) + `<p class="muted">Writing…</p>` : g.error ? `<p class="notice">${esc(g.error)}</p>` : `<p class="muted">This lesson's text isn't on the shelf yet.</p>`;
  return `${back(c.title)}<div class="small muted">Lesson ${idx + 1} of ${L.length}</div><h2 style="margin-top:2px">${esc(l.title)}</h2><div class="small muted">${esc(l.objective)}</div>
    <div class="card lesson" id="lessonBody">${body}</div>
    <div class="row wrap">${doc.content && CAP.tts ? `<button class="btn ghost sm" data-act="speakLesson" data-arg="${key}">🔊 Read aloud</button>` : ""}
      ${idx > 0 ? `<button class="btn ghost sm" data-act="libGo" data-arg="lesson|${c.id}|${idx - 1}">← Prev</button>` : ""}${idx < L.length - 1 ? `<button class="btn ghost sm" data-act="libGo" data-arg="lesson|${c.id}|${idx + 1}">Next →</button>` : ""}</div>
    ${doc.content ? `<h2>Trial ${c.passed && c.passed[idx] ? chip("passed", "hot") : ""}</h2>${renderTrial(c, idx, doc, t)}` : ""}${ver()}`;
}
ACT.speakLesson = (key) => speak((LIB().lessons[key] || {}).content || "");
const TRIAL = {};
function renderTrial(c, idx, doc, t) {
  const key = c.id + ":" + idx;
  if (!t) return `<div class="card"><p class="small">4 questions; 3 right passes, adds flashcards and pays Mind XP.</p><button class="btn" data-act="lessonTrial" data-arg="${key}" ${doc.quiz ? "" : "disabled"}>${doc.quiz ? "Start the trial" : "No trial for this lesson yet"}</button></div>`;
  const qs = doc.quiz.questions;
  if (t.done) return `<div class="card"><b>${t.score}/${qs.length}</b> — ${t.score >= 3 ? "passed!" : "not quite. Read again and retry any time."}<div style="margin-top:6px">${qs.map((q, i) => `<div class="small"><b>${i + 1}.</b> ${esc(q.why)}</div>`).join("")}</div><button class="btn ghost sm" style="margin-top:6px" data-act="retryTrial" data-arg="${key}">Retake</button></div>`;
  const q = qs[t.i];
  return `<div class="card"><div class="small muted">Question ${t.i + 1} of ${qs.length}</div><p><b>${esc(q.q)}</b></p><div class="col">${q.options.map((o, oi) => `<button class="btn ghost" data-act="answer" data-arg="${key}|${oi}">${esc(o)}</button>`).join("")}</div></div>`;
}
ACT.lessonTrial = (key) => {
  const [cid, si] = key.split(":"), doc = lessonDoc(cid, Number(si));
  if (!doc.quiz) return toast("This lesson has no trial yet.");
  TRIAL[key] = { i: 0, score: 0, done: false }; render();
};
ACT.retryTrial = (key) => { TRIAL[key] = { i: 0, score: 0, done: false }; render(); };
ACT.answer = (a) => {
  const [key, oi] = a.split("|"), [cid, si] = key.split(":"), idx = Number(si), c = courseOf(cid), doc = lessonDoc(cid, idx), t = TRIAL[key], q = doc.quiz.questions[t.i];
  const right = Number(oi) === q.answer; if (right) t.score++;
  toast(right ? "Right!" : "Not quite: " + q.why, right ? 1500 : 4000);
  t.i++;
  if (t.i >= doc.quiz.questions.length) {
    t.done = true;
    if (t.score >= 3 && !(c.passed || {})[idx]) {
      c.passed = c.passed || {}; c.passed[idx] = true;
      for (const k of doc.quiz.cards) c.cards.push({ id: uid(), front: k.front, back: k.back, lesson: idx, box: 0, due: clock.today() });
      logAction({ kind: "lesson", realm: S.realms.mind ? "mind" : null, base: 30, ref: key, label: "Lesson: " + flatLessons(c)[idx].title });
      syncSkillBosses();
    }
  }
  persist(); render();
};
let REVIEW = null;
function renderReview() {
  if (!REVIEW) { const q = dueCards(); for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } REVIEW = { q, pos: 0, shown: false, good: 0 }; }
  const it = REVIEW.q[REVIEW.pos];
  if (!it) { const r = REVIEW; REVIEW = null; return `${back("Library")}<div class="card"><h2>Review done</h2><p>${r.q.length ? `${r.good} remembered, ${r.q.length - r.good} to see again soon.` : "No cards are due. Pass a lesson trial to add more."}</p></div>${ver()}`; }
  return `${back("Library")}<div class="small muted">Card ${REVIEW.pos + 1} of ${REVIEW.q.length} · ${esc(it.c.title)}</div><div class="card flash"><div class="px" style="font-size:18px">${esc(it.k.front)}</div>${REVIEW.shown ? `<p>${esc(it.k.back)}</p>` : ""}</div>
    <div class="row" style="justify-content:center">${REVIEW.shown ? `<button class="btn ghost" data-act="grade" data-arg="0">Again</button><button class="btn" data-act="grade" data-arg="1">Got it</button>` : `<button class="btn" data-act="showCard">Show answer</button>`}</div>
    <p class="small muted" style="text-align:center">Spaced repetition: "Got it" pushes the card out (1, 3, 7, 14, 30, 60 days); "Again" brings it back tomorrow.</p>${ver()}`;
}
ACT.showCard = () => { REVIEW.shown = true; render(); };
ACT.grade = (g) => { const it = REVIEW.q[REVIEW.pos], k = it.k, good = g === "1"; k.box = good ? Math.min((k.box || 0) + 1, BOX_DAYS.length - 1) : 0; k.due = addDays(clock.today(), good ? BOX_DAYS[k.box] : 1); if (good) REVIEW.good++; REVIEW.pos++; REVIEW.shown = false; logAction({ kind: "card", realm: S.realms.mind ? "mind" : null, base: good ? 3 : 1, label: "Flashcard", silent: true }); render(); };
function renderReading() {
  const R2 = LIB().reading;
  return `${back("Library")}<h2>Reading list</h2><form class="card" data-sub="addBook"><div class="row wrap"><input type="text" name="title" placeholder="Book title" required><input type="text" name="author" placeholder="Author"><button class="btn sm">Add</button></div></form>
    <div class="card list">${R2.map((b) => `<div class="li row"><div class="grow"><b>${esc(b.title)}</b> <span class="small muted">${esc(b.author || "")}</span></div><button class="btn sm ${b.status === "done" ? "ghost" : ""}" data-act="bookStatus" data-arg="${b.id}" ${b.status === "done" ? "disabled" : ""}>${b.status === "to read" ? "Start" : b.status === "reading" ? "Finished" : "✓ Read"}</button></div>`).join("") || `<div class="li small muted">Nothing on your list.</div>`}</div>${ver()}`;
}
SUB.addBook = (d) => { LIB().reading.unshift({ id: uid(), title: d.title, author: d.author, status: "to read" }); persist(); render(); };
ACT.bookStatus = (id) => { const b = LIB().reading.find((x) => x.id === id); if (b.status === "to read") b.status = "reading"; else if (b.status === "reading") { b.status = "done"; logAction({ kind: "reading", realm: S.realms.mind ? "mind" : null, base: 30, label: "Finished " + b.title }); } persist(); render(); };

/* =================== Research Library =================== */
ACT.research = (id) => { S.sub = { tool: "research", highlight: id, parent: S.sub }; persist(); render(); setTimeout(() => { const el = $("#res-" + id); if (el) el.scrollIntoView({ block: "center" }); }, 50); };
function renderResearch(sub) {
  const q = (sub.q || "").toLowerCase(), cat = sub.cat || "all", E = (RES.entries || []).filter((e) => (cat === "all" || e.category === cat) && (!q || JSON.stringify(e).toLowerCase().includes(q)));
  const cats = [...new Set((RES.entries || []).map((e) => e.category))], rr = S.research;
  return `${back()}<h2>Research Library</h2><p class="small muted">The science behind every practice and mechanic. "Verified" means checked against the published record with a direct link; the rest are still to be checked, and their links are searches.</p>
    <div class="row wrap"><input type="text" placeholder="Search" value="${esc(sub.q || "")}" data-chg="resQ" style="flex:1"><select data-chg="resCat"><option value="all">All</option>${cats.map((c) => `<option ${c === cat ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
    <div class="card list" style="margin-top:8px">${E.map((e) => `<div class="li ${sub.highlight === e.id ? "hl" : ""}" id="res-${e.id}"><div class="small muted">${esc(e.usedFor)} · ${esc(e.evidence)} ${chip(e.status, e.status === "verified" ? "hot" : "")}</div><b>${esc(e.authors)} (${e.year}).</b> <a href="${esc(e.link)}" target="_blank" rel="noopener">${esc(e.title)}</a>. <i>${esc(e.venue)}</i>.
      <div class="small">${esc(e.summary)}</div>${rr.flags[e.id] ? `<div class="small" style="color:var(--brass)">Flagged: ${esc(rr.flags[e.id])}</div>` : ""}
      <div class="row wrap" style="margin-top:4px"><button class="btn ghost sm" data-act="shelf" data-arg="${e.id}">${rr.shelf.includes(e.id) ? "★ On your shelf" : "☆ Save to shelf"}</button><button class="btn ghost sm" data-act="flagRes" data-arg="${e.id}">Flag</button></div></div>`).join("") || `<div class="li small muted">Nothing matches.</div>`}</div>
    <h2>Suggest a paper</h2><form class="card" data-sub="submitRes"><input type="text" name="title" placeholder="Title" required><input type="text" name="doi" placeholder="DOI or link" required><input type="text" name="tag" placeholder="Which practice or mechanic does it support?"><button class="btn sm">Send to review queue</button>
      <div class="small muted">Approved only if peer-reviewed with a DOI, summary checked, and given an evidence label. In this prototype the queue is just yours.</div></form>
    ${rr.queue.length ? `<div class="card list" style="margin-top:8px">${rr.queue.map((x) => `<div class="li small">${esc(x.title)} · ${esc(x.doi)} · <i>pending review</i></div>`).join("")}</div>` : ""}${ver()}`;
}
CHG.resQ = (v) => { S.sub.q = v; render(); };
CHG.resCat = (v) => { S.sub.cat = v; render(); };
ACT.shelf = (id) => { const s = S.research.shelf; S.research.shelf = s.includes(id) ? s.filter((x) => x !== id) : s.concat(id); persist(); render(); };
ACT.flagRes = (id) => overlay(`<form data-sub="flagRes"><b>Flag this entry</b><input type="hidden" name="id" value="${id}"><textarea name="note" rows="3" style="width:100%" placeholder="What's newer or different?"></textarea><div class="row"><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Cancel</button><button class="btn">Flag</button></div></form>`);
SUB.flagRes = (d) => { S.research.flags[d.id] = d.note || "needs a second look"; persist(); ACT.ovClose(); render(); };
SUB.submitRes = (d) => { S.research.queue.unshift({ title: d.title, doi: d.doi, tag: d.tag, day: clock.today() }); persist(); render(); toast("Added to the review queue."); };
