"use strict";
/* =================== The adventure day: Camp, Board, Map, Campfire (screens) =================== */

/* ---------- shared bits ---------- */
const TYPE_NAME = { potion: "potion", quest: "quest", step: "journey step" };
function starsSvg(w, h, n, seed) { const rnd = seeded(seed); return [...Array(n)].map(() => `<circle cx="${(rnd() * w).toFixed(0)}" cy="${(rnd() * h).toFixed(0)}" r="${rnd() < 0.2 ? 1.4 : 0.8}" fill="#fff" opacity="${rnd() < 0.2 ? 0.9 : 0.5}"/>`).join(""); }
function treeline(w, y, col) { let pts = ""; for (let k = 0; k <= 12; k++) pts += ` ${(k * w / 12).toFixed(0)},${y - (k % 2 ? 22 : 40) - (k * 13) % 18} ${((k + 0.5) * w / 12).toFixed(0)},${y - 6}`; return `<polygon points="0,${y + 40} 0,${y}${pts} ${w},${y} ${w},${y + 40}" fill="${col}"/>`; }
function fireSvg(x, y, s = 1) {
  return `<circle cx="${x}" cy="${y}" r="${54 * s}" fill="#ffb347" opacity=".12"/><circle cx="${x}" cy="${y}" r="${28 * s}" fill="#ffb347" opacity=".22"/>
    <path d="M${x - 16 * s} ${y + 9 * s} L${x + 16 * s} ${y + 2 * s} M${x - 16 * s} ${y + 2 * s} L${x + 16 * s} ${y + 9 * s}" stroke="#5a3a22" stroke-width="${5 * s}" stroke-linecap="round"/>
    <path d="M${x} ${y - 24 * s} C${x + 13 * s} ${y - 7 * s} ${x + 11 * s} ${y + 5 * s} ${x} ${y + 5 * s} C${x - 11 * s} ${y + 5 * s} ${x - 13 * s} ${y - 7 * s} ${x} ${y - 24 * s}Z" fill="#ff8a3a"/>
    <path d="M${x} ${y - 11 * s} C${x + 6 * s} ${y - 2 * s} ${x + 5 * s} ${y + 4 * s} ${x} ${y + 4 * s} C${x - 5 * s} ${y + 4 * s} ${x - 6 * s} ${y - 2 * s} ${x} ${y - 11 * s}Z" fill="#ffe07a"/>`;
}
function constellation(r, ox, oy, state) {
  const rnd = seeded(hashStr("const-" + r)), pts = [...Array(5 + Math.floor(rnd() * 2))].map(() => [ox + rnd() * 54, oy + rnd() * 38]);
  pts.sort((a, b) => a[0] - b[0]);
  const col = R(r).color, op = { calling: 1, home: 0.35, dim: 0.28, watching: 0.7 }[state];
  const lines = pts.slice(1).map((p, i) => `<line x1="${pts[i][0].toFixed(0)}" y1="${pts[i][1].toFixed(0)}" x2="${p[0].toFixed(0)}" y2="${p[1].toFixed(0)}" stroke="${col}" stroke-width="1" opacity="${(op * 0.8).toFixed(2)}" ${state === "dim" ? 'stroke-dasharray="2 4"' : ""}/>`).join("");
  const sz = state === "dim" ? 6 : state === "home" ? 8 : 11;
  const dots = pts.map((p) => `<image href="art/camp-star-cutout.webp" x="${(p[0] - sz / 2).toFixed(0)}" y="${(p[1] - sz / 2).toFixed(0)}" width="${sz}" height="${sz}" opacity="${op}"/>`).join("");
  const halo = state === "calling" ? `<circle cx="${ox + 27}" cy="${oy + 19}" r="34" fill="${col}" opacity=".16"><animate attributeName="opacity" values=".08;.22;.08" dur="4s" repeatCount="indefinite"/></circle>` : "";
  const sub = state === "home" ? "lives below" : state === "calling" ? "calling" : state === "watching" ? "watching" : "no nest yet";
  return `<g data-act="plot" data-arg="${r}" style="cursor:pointer">${halo}<rect x="${ox - 6}" y="${oy - 6}" width="66" height="70" fill="transparent"/>${lines}${dots}
    <text x="${ox + 27}" y="${oy + 52}" text-anchor="middle" class="svt">${esc(creatureOf(r).replace(/^./, (c) => c.toUpperCase()))}</text><text x="${ox + 27}" y="${oy + 61}" text-anchor="middle" class="svs" fill="${col}">${sub}</text></g>`;
}
function dayRow(it, opts = {}) {
  if (!it) return "";
  const carried = opts.carried && it.type === "quest" && !it.done;
  return `<div class="li row"><button class="check ${it.done ? "on" : ""}" data-act="${it.act}" data-arg="${it.arg}" aria-label="${it.done ? "Undo" : "Done"}: ${esc(it.label)}">${it.done ? "✓" : ""}</button>
    <div class="grow ${it.done ? "done" : ""}"><div class="label">${esc(it.label)}</div><span class="small muted">${esc(TYPE_NAME[it.type])}${it.type === "step" ? " · " + esc(it.sub) : ""}${carried ? " · " + esc(msg("day.carried")) : ""}</span> ${it.realm ? realmChip(it.realm) : ""}${it.encounter ? chip(MINOR(it.encounter).name + " riding", "hot") : ""}</div><span class="xp">+${it.xp}</span></div>`;
}
function splitRows(items, p) {
  const pots = items.filter((i) => i.type === "potion"), qs = items.filter((i) => i.type !== "potion"), row = (it) => dayRow(it, { carried: (p.carried || []).includes(it.k) });
  return `${pots.length ? `<h2>Potions</h2><div class="card list">${pots.map(row).join("")}</div>` : ""}${qs.length ? `<h2>Quests</h2><div class="card list">${qs.map(row).join("")}</div>` : ""}`;
}
ACT.stepDo = (jid) => { stepDo(jid); render(); };
ACT.stepUndo = (jid) => { stepUndo(jid); render(); toast(MSG.toasts?.undo || "Undone."); };

/* =================== Camp (home) =================== */
/* renderCamp lives in ui-camp.js */

/* =================== Board (morning) and Trail (day) =================== */
ACT.pick = (k) => { togglePick(k); render(); };
ACT.dist = (id) => { setDistance(id); render(); toast(msg("energy.reply." + distOf(id).energy)); };
ACT.setOut = () => { const p = planFor(); if (!p.picks.length) return toast("Pin a quest or set out a potion first."); p.setOut = true; persist(); render(); window.scrollTo(0, 0); toast(msg("day.set_out"), 4000); };
ACT.unsetOut = () => { planFor().setOut = false; persist(); render(); window.scrollTo(0, 0); };
ACT.sugPick = (i) => { const s = SUGS[Number(i)]; if (!s) return; markSug(s.text); addQuest(s.text, s.size, s.realm, true); const q = S.quests[0]; if (q && !isPicked("q:" + q.id)) togglePick("q:" + q.id); render(); };
SUB.postQuest = (d) => { const l = (d.label || "").trim(); if (!l) return; addQuest(l, d.size || "medium", d.realm || null); const q = S.quests[0]; if (q) togglePick("q:" + q.id); render(); };
SUB.brewPotion = (d) => {
  const l = (d.label || "").trim(); if (!l) return;
  const p = { id: "p" + uid(), label: l, cue: (d.cue || "").trim(), realm: d.realm || "order", xp: 15, time: d.time || "09:00" };
  S.rituals.push(p); togglePick("p:" + p.id); persist(); render(); toast(`New potion brewed: ${l}.`);
};
function noticeCard(k) {
  const it = itemOf(k); if (!it) return "";
  const on = isPicked(k), carried = (planFor().carried || []).includes(k);
  return `<button class="notice-card ${on ? "on" : ""} ${it.type}" data-act="pick" data-arg="${k}" aria-pressed="${on}">
    <span class="nc-type">${esc(TYPE_NAME[it.type])}</span><span class="nc-label">${esc(it.label)}</span>
    <span class="nc-sub">${it.type === "step" ? esc(it.sub) : it.realm ? esc(R(it.realm).name) : ""}${carried ? " · " + esc(msg("day.carried")) : ""}${it.done ? " · done" : ""}</span></button>`;
}
function renderBoard() {
  const p = planFor();
  if (p.setOut) return renderTrail();
  const dist = distOf(p.dist), pots = [...S.rituals].sort((a, b) => a.time.localeCompare(b.time)).map((r) => "p:" + r.id);
  const qs = S.quests.filter((q) => !q.entry).map((q) => "q:" + q.id), js = S.journeys.filter((j) => !j.done).map((j) => "j:" + j.id);
  SUGS = energyToday() ? suggestionsToday() : [];
  const xp = totalXP(), L = levelOf(xp), lo = xpForLevel(L), hi = xpForLevel(L + 1);
  return `${bannersToday()}${messengerBanner()}
    <div class="board-head card"><div class="heart">${ph("heart-ember", 56, 56)}<div class="grow"><div class="small muted">Morning board · ${esc(fmtDay(clock.today()))}</div><div class="line">${esc(msg("day.board_morning"))}</div><div class="mantra">${esc(mantraNow())}</div></div></div>
      <div class="stats"><div class="px" style="font-size:18px">Lv ${L}</div><div class="grow">${bar(((xp - lo) / (hi - lo)) * 100)}</div><div class="small">streak ${streak()}</div></div></div>
    <h2>How far will you travel today?</h2>
    <div class="seg dist">${DISTANCES().map((d) => `<button class="${p.dist === d.id ? "on" : ""}" data-act="dist" data-arg="${d.id}">${esc(d.name)}</button>`).join("")}</div>
    ${dist ? `<div class="small muted" style="margin:-4px 2px 8px">${esc(msg("day.board_pick_hint", { n: dist.quests }))}</div>` : ""}
    <div class="card row" style="margin-bottom:10px"><div class="grow"><b>Today's potions</b><div class="small muted">${pots.filter(isPicked).length} of ${pots.length} set out from the cabinet</div></div><button class="btn ghost sm" data-act="tab" data-arg="potions">Open the cabinet</button></div>
    <div class="board-art"><div class="board-roof" aria-hidden="true"><span>Quest board</span></div><div class="corkboard">
      <div class="cb-h">Quests <span>one-off tasks</span></div><div class="cb-grid">${qs.map(noticeCard).join("") || `<div class="small muted">No open quests.</div>`}</div>
      ${js.length ? `<div class="cb-h">Journey steps <span>from the map</span></div><div class="cb-grid">${js.map(noticeCard).join("")}</div>` : ""}
      ${SUGS.length ? `<div class="cb-h">The Heart suggests</div><div class="card list" style="background:transparent">${SUGS.map((s, i) => `<div class="li row"><div class="grow">${esc(s.text)} ${realmChip(s.realm)}</div><button class="btn sm" data-act="sugPick" data-arg="${i}">Pin</button><button class="btn ghost sm" data-act="sugNo" data-arg="${i}" aria-label="Not today">×</button></div>`).join("")}</div>` : ""}
    </div><div class="board-legs" aria-hidden="true"><i></i><i></i></div></div>
    <details class="card" style="margin-top:8px"><summary>Post a new quest</summary><form class="addq" data-sub="postQuest" style="margin-top:6px"><input type="text" name="label" placeholder="What needs doing?" maxlength="140" autocomplete="off">
      <select name="size" aria-label="Size">${Object.entries(C.economy.questSizes).map(([k, v]) => `<option value="${k}" ${k === "medium" ? "selected" : ""}>${k} +${v}</option>`).join("")}</select><select name="realm" aria-label="Realm">${realmOptions("order", true)}</select><button class="btn">Post</button></form></details>
    <div class="setout card row"><div class="grow"><b>${p.picks.filter((k) => !k.startsWith("p:")).length} quests · ${pots.filter(isPicked).length} potions</b>${dist ? ` <span class="small muted">· ${esc(dist.name)}</span>` : ""}<div class="small muted">Big projects live on the map.</div></div><button class="btn ghost sm" data-act="tab" data-arg="map">Open the map</button><button class="btn" data-act="setOut">Set out</button></div>${ver()}`;
}
function renderTrail() {
  const p = planFor(), items = p.picks.map(itemOf).filter(Boolean), done = items.filter((i) => i.done).length;
  const others = [...S.rituals.map((r) => "p:" + r.id), ...S.quests.filter((q) => !q.entry).map((q) => "q:" + q.id), ...S.journeys.filter((j) => !j.done).map((j) => "j:" + j.id)].filter((k) => !p.picks.includes(k));
  const qh = quietHours();
  return `${bannersToday()}${messengerBanner()}
    ${fireLit() ? `<div class="banner row"><span class="grow">${esc(msg("day.fire_open"))}</span><button class="btn sm" data-act="tab" data-arg="log">Go to the fire</button></div>` : ""}
    <div class="card trail-head"><div class="small muted">${esc(clock.part().replace(/^./, (c) => c.toUpperCase()))} · ${esc((distOf(p.dist) || { name: "Today's road" }).name)}</div><div class="px" style="font-size:20px">You're out on the trail</div><div class="small" style="margin-top:4px">${esc(msg("day.trail"))}</div></div>
    ${S.settings.quietMode ? `<div class="card row" style="margin-top:8px">${ph("quiet-moon", 40, 40)}<div class="grow"><b>Quiet mode</b><div class="small muted">Longest stretch away today: ${qh.toFixed(1)} h · bonus tonight +${quietBonusPct()}% essence</div></div></div>` : ""}
    <div class="small muted" style="margin:14px 2px 0">${done} of ${items.length} done · tick now or tell the fire tonight</div>${splitRows(items, p)}
    <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="unsetOut">Change today's picks</button><span class="grow"></span><button class="btn ghost sm" data-act="restDay">Rest / sick day</button></div>
    ${gentle() ? "" : bossCard()}
    ${others.length ? `<details class="card" style="margin-top:8px"><summary>Other notices (${others.length}) — did one anyway?</summary><div class="list">${others.map((k) => dayRow(itemOf(k))).join("")}</div></details>` : ""}${ver()}`;
}

/* =================== Map (journeys) =================== */
ACT.selJourney = (id) => { S.selJourney = S.selJourney === id ? null : id; persist(); render(); };
ACT.journeyToday = (id) => { const k = "j:" + id; if (!isPicked(k)) togglePick(k); const j = S.journeys.find((x) => x.id === id), s = j && nextStep(j); render(); toast(msg("day.step_added", { step: s ? s.text : "" })); };
ACT.takeRoad = (tid) => { const t = (C.journeyTemplates || []).find((x) => x.id === tid); if (!t) return; const realm = S.realms[t.realm] ? t.realm : chosenRealms()[0]; addJourney({ name: t.name, realm, dest: t.dest, steps: t.steps, tpl: t.id }); render(); toast(msg("day.journey_added", { journey: t.name })); };
ACT.delJourney = async (id) => { const j = S.journeys.find((x) => x.id === id); if (!j || !(await confirmBox(`Erase the ${j.name} journey from the map? Steps already walked keep their rewards.`, "Erase", "Keep"))) return; S.journeys = S.journeys.filter((x) => x.id !== id); for (const d of Object.keys(S.plans)) S.plans[d].picks = S.plans[d].picks.filter((k) => k !== "j:" + id); S.selJourney = null; persist(); render(); };
SUB.addStep = (d) => { const j = S.journeys.find((x) => x.id === d.j), t = (d.text || "").trim(); if (!j || !t) return; j.steps.push({ text: t, entry: null, day: null }); if (j.done) { j.done = null; } persist(); render(); };
SUB.newJourney = (d) => {
  const name = (d.name || "").trim(), steps = String(d.steps || "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (!name) return toast("Give the journey a name."); if (!steps.length) return toast("Add at least one waypoint (one per line).");
  addJourney({ name, realm: d.realm, dest: (d.dest || "").trim() || name, steps }); render(); toast(msg("day.journey_added", { journey: name }));
};
ACT.aiRoute = async () => {
  const f = $("#newJourney"); if (!f) return; const name = f.name.value.trim(); if (!name) return toast("Name the journey first.");
  if (!CAP.sample) return toast("AI isn't available here. Write the waypoints yourself, one per line.");
  toast("Charting the route…");
  try {
    const out = await CAP.sample.json(`Break this personal goal into 5 to 9 milestones a person can reach one at a time, in order, each a short concrete outcome (under 9 words). Goal: "${name}". Return ONLY JSON: {"dest": "a short fantasy-style place name for the goal", "steps": ["milestone", "milestone"]}`, { modelTier: "quick" });
    const steps = (out && out.steps || []).map(String).filter(Boolean).slice(0, 10); if (!steps.length) throw { code: "bad_shape" };
    f.steps.value = steps.join("\n"); if (out.dest && !f.dest.value) f.dest.value = String(out.dest);
  } catch (e) { toast(aiErr(e)); }
};
function mapSvg(list) {
  const W = 340, H = 420, n = list.length;
  const routes = list.map((j, i) => {
    const rnd = seeded(hashStr(j.id)), col = j.realm ? R(j.realm).color : "#8a3a2a", lane = (W - 60) / Math.max(1, n), x0 = 40 + lane * i + lane / 2;
    const pts = j.steps.map((_, k) => { const f = j.steps.length === 1 ? 1 : k / (j.steps.length - 1); return [clamp(x0 + (rnd() - 0.5) * 70, 34, W - 34), 360 - f * 240]; });
    const path = pts.map((p, k) => (k ? `L${p[0].toFixed(0)} ${p[1].toFixed(0)}` : `M${p[0].toFixed(0)} ${p[1].toFixed(0)}`)).join(" ");
    const nx = nextStep(j), sel = S.selJourney === j.id;
    const wps = pts.map((p, k) => { const s = j.steps[k], cur = s === nx; return `<circle cx="${p[0].toFixed(0)}" cy="${p[1].toFixed(0)}" r="${cur ? 8 : 5}" fill="${s.entry ? "#8a3a2a" : cur ? "#ffb347" : "#ebddb6"}" stroke="#34261a" stroke-width="1.4"/>`; }).join("");
    const end = pts[pts.length - 1];
    return `<g data-act="selJourney" data-arg="${j.id}" style="cursor:pointer"><path d="${path}" fill="none" stroke="${col}" stroke-width="${sel ? 3.5 : 2}" stroke-dasharray="6 5"/>${wps}
      <path d="M${end[0] - 16} ${end[1] - 8}L${end[0] - 4} ${end[1] - 34} ${end[0] + 3} ${end[1] - 22} ${end[0] + 8} ${end[1] - 28} ${end[0] + 17} ${end[1] - 8}Z" fill="#6f86c9" stroke="#1a1430" stroke-width="2.4" stroke-linejoin="round"/><path d="M${end[0] - 9} ${end[1] - 20}L${end[0] - 4} ${end[1] - 34} ${end[0] + 1} ${end[1] - 25}Z" fill="#fff1cd"/><text x="${end[0]}" y="${end[1] - 44}" text-anchor="middle" class="mapt">${esc(j.dest.length > 22 ? j.dest.slice(0, 21) + "…" : j.dest)}</text>
      <text x="${pts[0][0]}" y="${pts[0][1] + 22}" text-anchor="middle" class="maps">${esc(j.name.length > 20 ? j.name.slice(0, 19) + "…" : j.name)}</text></g>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" class="sanct parchment" role="img" aria-label="Parchment map of your journeys"><rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="16" fill="#fff1cd" stroke="#1a1430" stroke-width="5"/><rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="10" fill="none" stroke="#d9b98a" stroke-width="2" stroke-dasharray="7 6"/>${routes || `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" class="maps">No roads drawn yet. Chart one below or take a suggested road.</text>`}</svg>`;
}
function journeyPanel(j) {
  const nx = nextStep(j), walked = j.steps.filter((s) => s.entry).length, k = "j:" + j.id;
  return `<div class="card"><div class="row"><div class="grow"><div class="px" style="font-size:17px">${esc(j.name)}</div><div class="small muted">to ${esc(j.dest)} · ${walked} of ${j.steps.length} waypoints ${j.realm ? "· " + esc(R(j.realm).name) : ""}</div></div><button class="btn ghost sm" data-act="selJourney" data-arg="${j.id}" aria-label="Close">×</button></div>
    ${bar((walked / j.steps.length) * 100)}
    <div class="list" style="margin-top:6px">${j.steps.map((s) => `<div class="li row"><span class="wp ${s.entry ? "on" : s === nx ? "next" : ""}"></span><span class="grow ${s.entry ? "done" : ""}">${esc(s.text)}</span>${s.day ? `<span class="small muted">${esc(fmtDay(s.day))}</span>` : ""}</div>`).join("")}</div>
    ${nx ? `<div class="row wrap" style="margin-top:8px"><button class="btn sm" data-act="journeyToday" data-arg="${j.id}" ${isPicked(k) ? "disabled" : ""}>${isPicked(k) ? "On today's board" : "Add next step to today"}</button><button class="btn ghost sm" data-act="stepDo" data-arg="${j.id}">Mark next step done</button></div>` : `<p class="small">You reached ${esc(j.dest)}.</p>`}
    <form class="addq" data-sub="addStep" style="margin-top:8px"><input type="hidden" name="j" value="${j.id}"><input type="text" name="text" placeholder="Add a waypoint…" maxlength="100"><button class="btn ghost sm">Add</button></form>
    <button class="btn ghost sm" data-act="delJourney" data-arg="${j.id}">Erase journey</button></div>`;
}
function renderMap() {
  const open = S.journeys.filter((j) => !j.done), done = S.journeys.filter((j) => j.done), sel = S.journeys.find((j) => j.id === S.selJourney);
  const tpls = (C.journeyTemplates || []).filter((t) => !S.journeys.some((j) => j.tpl === t.id && !j.done));
  return `<div class="row"><h2 class="grow" style="margin-top:4px">The map table</h2><span class="small muted">${open.length} journey${open.length === 1 ? "" : "s"}</span></div>
    <div class="maptable">${mapSvg(open.slice(0, 5))}</div>
    ${open.length > 5 ? `<div class="small muted" style="margin:4px 2px">The map shows five roads at a time; the rest are listed below.</div>` : ""}
    ${sel ? journeyPanel(sel) : open.length ? `<div class="small muted" style="margin:6px 2px">Tap a road to see its waypoints.</div>` : ""}
    ${open.length > 1 || (open.length && !sel) ? `<div class="card list" style="margin-top:8px">${open.map((j) => { const nx = nextStep(j); return `<div class="li row"><div class="grow"><b>${esc(j.name)}</b> ${realmChip(j.realm)}<div class="small muted">Next: ${esc(nx ? nx.text : "—")}</div></div><button class="btn ghost sm" data-act="selJourney" data-arg="${j.id}">Open</button></div>`; }).join("")}</div>` : ""}
    <h2>Chart a new journey</h2>
    <form class="card col" data-sub="newJourney" id="newJourney"><input type="text" name="name" placeholder="The goal, e.g. Learn to draw" maxlength="60"><input type="text" name="dest" placeholder="Where it ends (a place name, optional)" maxlength="40">
      <select name="realm" aria-label="Realm">${realmOptions("mind")}</select><textarea name="steps" rows="5" placeholder="Waypoints, one per line, in order"></textarea>
      <div class="row">${CAP.sample ? `<button type="button" class="btn ghost sm" data-act="aiRoute">Chart the route with AI</button>` : ""}<span class="grow"></span><button class="btn">Draw the road</button></div></form>
    ${tpls.length ? `<h2>Suggested roads</h2><div class="grid2">${tpls.map((t) => `<div class="card"><b>${esc(t.name)}</b><div class="small muted">to ${esc(t.dest)} · ${t.steps.length} waypoints · ${esc(R(t.realm).name)}</div><div class="small" style="margin:4px 0">First: ${esc(t.steps[0])}</div><button class="btn sm" data-act="takeRoad" data-arg="${t.id}">Take this road</button></div>`).join("")}</div>` : ""}
    ${done.length ? `<h2>Journeys completed</h2><div class="card list">${done.map((j) => `<div class="li"><b>${esc(j.name)}</b> <span class="small muted">reached ${esc(j.dest)} · ${esc(fmtDay(j.done))}</span></div>`).join("")}</div>` : ""}${ver()}`;
}

/* =================== Campfire (evening recap, adventure log, gathering) =================== */
const logToday = () => S.journal.find((j) => j.kind === "adventure" && j.day === clock.today());
ACT.logPrompt = (t) => { const ta = $("#advLog"); if (!ta) return; ta.value = (ta.value ? ta.value.replace(/\s*$/, "\n") : "") + t + ": "; ta.focus(); };
SUB.advLog = (d) => {
  const text = (d.text || "").trim(); if (!text) return;
  const ex = logToday();
  if (ex) { ex.text = text; ex.t = clock.ms(); } else {
    S.journal.unshift({ id: uid(), t: clock.ms(), day: clock.today(), kind: "adventure", text });
    const jr = S.rituals.find((r) => r.id === "journal");
    if (jr && !ritualEntry("journal")) logAction({ kind: "ritual", realm: jr.realm, base: jr.xp, ref: "journal", label: "Journal (adventure log)", silent: true });
    else logAction({ kind: "journal", realm: "order", base: 10, label: "Adventure log", silent: true });
  }
  persist(); render(); toast(msg("day.log_saved"));
};
SUB.didElse = (d) => { const l = (d.label || "").trim(); if (!l) return; addQuest(l, d.size || "small", d.realm || null); const q = S.quests[0]; if (q) { togglePick("q:" + q.id); ACT.toggleQuest(q.id); } };
ACT.gather = () => { const out = gather(); if (!out) return toast(msg("day.nothing_pending")); render(); flushQueue(); };
ACT.quietMode = () => { S.settings.quietMode = !S.settings.quietMode; persist(); render(); toast(msg(S.settings.quietMode ? "day.quiet_on" : "day.quiet_off"), 5000); };
function gatherSceneHtml(out) {
  const ess = Object.entries(out.essence).map(([r, n]) => `<div class="row small"><span class="grow">${esc(R(r).name)} essence</span><b style="color:${R(r).color}">+${n}</b>${out.bonus[r] ? `<span class="muted">(+${out.bonus[r]} quiet)</span>` : ""}</div>`).join("");
  const sp = out.spirits.map((id) => `<div class="row" style="justify-content:center;gap:8px;margin-top:6px">${ph("minor-" + id, 72, 72, 0.6, "margin:0")}<span class="small">${esc(msg("day.spirit_came", { spirit: MINOR(id).name }))}</span></div>`).join("");
  return `<div class="px" style="font-size:20px;color:var(--brass)">${esc(msg("day.gathered_title"))}</div>${ph("campfire-gathering", 256, 160, 1)}<p>${esc(msg("day.gathered"))}</p>
    <div class="card" style="text-align:left;background:transparent"><div class="row small"><span class="grow">${out.n} deed${out.n > 1 ? "s" : ""}${out.days.length > 1 ? ` across ${out.days.length} days` : ""}</span><b>+${out.xp} XP · +${out.gold} gold</b></div>${ess}${out.pct ? `<div class="small muted" style="margin-top:4px">Quiet mode bonus: +${out.pct}% essence.</div>` : ""}</div>
    ${sp}<button class="btn" data-act="ovClose" style="margin-top:10px">Rest by the fire</button>`;
}
function renderCampfire() {
  const p = planFor(), picked = p.picks.map(itemOf).filter(Boolean), pend = pendingEntries(), today = clock.today();
  const older = pendingDays().filter((d) => d < today), ex = logToday();
  const totals = { xp: sum(pend, (e) => e.pend.xp), gold: sum(pend, (e) => e.pend.gold) };
  const past = S.journal.filter((j) => j.kind === "adventure" && j.day !== today).slice(0, 7);
  return `<div class="card scene" style="padding:0;overflow:hidden"><div class="fire-banner" role="img" aria-label="Evening at the campfire"></div></div>
    <h2>${esc(msg("day.fire_header"))}</h2>
    ${older.map((d) => `<div class="banner">${esc(msg("day.banked", { day: fmtDay(d) }))}</div>`).join("")}
    ${picked.length ? splitRows(picked, p) : `<div class="card small muted">You didn't pick anything this morning. Tick anything you did below, or add it.</div>`}
    ${S.rituals.some((r) => !p.picks.includes("p:" + r.id)) ? `<details class="card"><summary>Other potions — took one anyway?</summary><div class="list">${S.rituals.filter((r) => !p.picks.includes("p:" + r.id)).map((r) => dayRow(itemOf("p:" + r.id))).join("")}</div></details>` : ""}
    <details class="card"><summary>Did something else today?</summary><form class="addq" data-sub="didElse" style="margin-top:6px"><input type="text" name="label" placeholder="What did you do?" maxlength="140"><select name="realm" aria-label="Realm">${realmOptions("order", true)}</select><button class="btn sm">It's done</button></form></details>
    <h2>Adventure log <span class="small muted">· ${esc(fmtDay(today))}</span></h2>
    <form class="card parchment-card" data-sub="advLog"><textarea name="text" id="advLog" rows="4" placeholder="${esc(msg("day.log_prompt"))}">${esc(ex ? ex.text : "")}</textarea>
      <div class="row wrap">${["A small win", "Something hard", "Grateful for", "Tomorrow I'll"].map((t) => `<button type="button" class="pin" data-act="logPrompt" data-arg="${t}">${t}</button>`).join("")}<span class="grow"></span><button class="btn sm">${ex ? "Update log" : "Write it"}</button></div></form>
    <div class="card row gather" style="margin-top:10px"><div class="grow"><b>${pend.length ? `${pend.length} deed${pend.length > 1 ? "s" : ""} waiting` : "Nothing waiting yet"}</b><div class="small muted">${pend.length ? `+${totals.xp} XP · +${totals.gold} gold · essence and spirits arrive when you gather` : esc(msg("day.nothing_pending"))}</div></div><button class="btn" data-act="gather" ${pend.length ? "" : "disabled"}>Gather the rewards</button></div>
    <div class="card row" style="margin-top:8px"><div class="grow"><b>Quiet mode</b> <span class="small muted">${S.settings.quietMode ? "on" : "off"}</span><div class="small muted">${esc(msg(S.settings.quietMode ? "day.quiet_on" : "day.quiet_off"))}</div></div><button class="btn ghost sm" data-act="quietMode">${S.settings.quietMode ? "Turn off" : "Turn on"}</button></div>
    ${past.length ? `<h2>Earlier in the log</h2><div class="card list">${past.map((j) => { const g = S.gathers.find((x) => x.day === j.day); return `<div class="li"><div class="small muted">${esc(fmtDay(j.day))}${g ? ` · +${g.xp} XP${g.spirits.length ? " · " + g.spirits.map((id) => MINOR(id).name).join(", ") : ""}` : ""}</div><div style="white-space:pre-wrap">${esc(j.text)}</div></div>`; }).join("")}</div>` : ""}${ver()}`;
}

/* =================== Potion cabinet (daily habits, kept apart from the quest board) =================== */
const BOTTLE_SVG = `<svg class="bottle" viewBox="0 0 40 50" aria-hidden="true"><path d="M15 3h10v10l9 12a14 14 0 0 1-11 22h-6A14 14 0 0 1 6 25l9-12z" fill="#e8f1ff" stroke="#1a1430" stroke-width="3" stroke-linejoin="round"/><path d="M8 29h24a12 12 0 0 1-10 16h-4A12 12 0 0 1 8 29z" fill="var(--c)"/><path d="M13 1h14v6H13z" fill="#b5754a" stroke="#1a1430" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 27q-2 6 1 11" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/></svg>`;
function bottleArt(col, state, size = 46) { // state: "rest" (on the shelf), "chosen" (set out for today), "taken" (drunk today)
  return `<span class="pbt ${state}" style="--c:${col};width:${size}px;height:${Math.round(size * 1.25)}px">${BOTTLE_SVG}${state === "taken" ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4 10-10" fill="none" stroke="#f2e6cc" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>` : ""}</span>`;
}
const potionWeek = (id) => [...Array(7)].map((_, i) => !!ritualEntry(id, addDays(clock.today(), i - 6)));
ACT.drink = (id) => { const k = "p:" + id; if (!isPicked(k)) togglePick(k); ACT.ritual(id); };
ACT.chooseAllPotions = () => { for (const r of S.rituals) if (!isPicked("p:" + r.id)) togglePick("p:" + r.id); render(); };
ACT.editPotion = (id) => {
  const r = S.rituals.find((x) => x.id === id); if (!r) return;
  overlay(`<form data-sub="editPotion" class="col"><div class="px" style="font-size:18px">Label the bottle</div><input type="hidden" name="id" value="${id}">
    <input type="text" name="label" value="${esc(r.label)}" maxlength="80" required><input type="text" name="cue" value="${esc(r.cue || "")}" placeholder="When… I will…" maxlength="120">
    <div class="row"><select name="realm">${realmOptions(r.realm)}</select><input type="time" name="time" value="${esc(r.time)}"></div>
    <div class="row"><button type="button" class="btn ghost sm" data-act="pourOut" data-arg="${id}">Pour it out</button><span class="grow"></span><button type="button" class="btn ghost" data-act="ovClose">Cancel</button><button class="btn">Save</button></div></form>`);
};
SUB.editPotion = (d) => { const r = S.rituals.find((x) => x.id === d.id); if (!r) return; r.label = d.label.trim() || r.label; r.cue = (d.cue || "").trim(); r.realm = d.realm || r.realm; r.time = d.time || r.time; persist(); ACT.ovClose(); render(); };
ACT.pourOut = async (id) => {
  const r = S.rituals.find((x) => x.id === id); if (!r) return;
  if (!(await confirmBox(`Pour out ${r.label}? Days you already took it keep their rewards.`, "Pour it out", "Keep it"))) return;
  S.rituals = S.rituals.filter((x) => x.id !== id); for (const d of Object.keys(S.plans)) S.plans[d].picks = S.plans[d].picks.filter((k) => k !== "p:" + id); persist(); render();
};
const SHELF_Y = [36, 55, 77, 93]; // where the shelves are in potion-cabinet art, % from the top
function potionState(r) { return ritualEntry(r.id) ? "taken" : isPicked("p:" + r.id) ? "chosen" : "rest"; }
function potionBottle(r, slot) {
  const st = potionState(r), row = Math.floor(slot / 3), col = slot % 3;
  return `<button class="pslot ${st}" style="left:${[23, 50, 77][col]}%;top:${SHELF_Y[row]}%" data-act="pick" data-arg="p:${r.id}" ${st === "taken" ? "disabled" : ""} aria-pressed="${st !== "rest"}" aria-label="${st === "chosen" ? "Put back" : "Set out for today"}: ${esc(r.label)}">${bottleArt(R(r.realm).color, st, 50)}<span class="pname">${esc(r.label)}</span></button>`;
}
function potionRow(r) {
  const st = potionState(r), wk = potionWeek(r.id);
  return `<div class="li row">${bottleArt(R(r.realm).color, st, 30)}<div class="grow"><div class="label">${esc(r.label)}</div><div class="small muted">${esc(R(r.realm).name)} · ${esc(fmtTime(r.time))}${st === "chosen" ? " · set out" : ""}</div>
    <div class="pweek" style="justify-content:flex-start" aria-label="Taken ${wk.filter(Boolean).length} of the last 7 days">${wk.map((x) => `<i class="${x ? "on" : ""}"></i>`).join("")}</div></div>
    ${st === "taken" ? `<button class="btn ghost sm" data-act="ritual" data-arg="${r.id}">Undo</button>` : `<button class="btn sm" data-act="drink" data-arg="${r.id}">Drink</button>`}<button class="btn ghost sm" data-act="editPotion" data-arg="${r.id}" aria-label="Edit ${esc(r.label)}">Edit</button></div>`;
}
function renderCabinet() {
  const rs = [...S.rituals].sort((a, b) => a.time.localeCompare(b.time)), chosen = rs.filter((r) => isPicked("p:" + r.id)).length, taken = rs.filter((r) => ritualEntry(r.id)).length;
  const cabs = []; for (let i = 0; i < rs.length; i += 12) cabs.push(rs.slice(i, i + 12));
  return `<div class="row"><h2 class="grow" style="margin-top:4px">The potion cabinet</h2><span class="small muted">${taken} drunk · ${chosen} set out</span></div>
    <p class="small muted" style="margin:-4px 2px 10px">Potions are your daily habits. Tap a bottle to set it out for today; drink it when you've done it, or tell the campfire tonight.</p>
    ${(cabs.length ? cabs : [[]]).map((c) => `<div class="cabinet-art">${c.map(potionBottle).join("")}${c.length ? "" : `<div class="cab-empty">The cabinet is empty. Brew your first potion below.</div>`}</div>`).join("")}
    <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="chooseAllPotions">Set out every potion</button><span class="grow"></span><button class="btn sm" data-act="tab" data-arg="today">To the quest board</button></div>
    ${rs.length ? `<h2>Labels</h2><div class="card list">${rs.map(potionRow).join("")}</div>` : ""}
    <h2>Brew a new potion</h2><form class="card col" data-sub="brewPotion"><input type="text" name="label" placeholder="e.g. Ten pages before bed" maxlength="80" required>
      <input type="text" name="cue" placeholder="When… I will… (optional, helps it stick)" maxlength="120"><div class="row"><select name="realm" aria-label="Realm">${realmOptions("order")}</select><input type="time" name="time" value="09:00" aria-label="Usual time"><span class="grow"></span><button class="btn">Brew</button></div></form>${ver()}`;
}
