/* ---------- avatar: pixel-art character that changes with progress ---------- */
const AV_W = 32, AV_H = 40, OY = 3;

const SKINS = {
  light: ["#f2cfa6", "#cfa07a", "#e8a98a", "#a8705a"],
  tan: ["#e0b48a", "#b8875f", "#e9a07f", "#9c5f4a"],
  brown: ["#b07a50", "#8a5a38", "#c0805a", "#6e3e2a"],
  deep: ["#7a4e32", "#5a3622", "#8e5a3c", "#3e2216"],
};
const HAIRS = {
  brown: ["#3a2a22", "#56402f"], black: ["#18161a", "#2e2b31"], auburn: ["#7a3a22", "#9a5030"],
  blond: ["#c9a05a", "#e0bd78"], silver: ["#bdb8ae", "#e3e0d8"],
};
const HAIR_STYLES = ["short", "long", "bun", "curly", "shaved"];
const BEARDS = ["none", "stubble", "full"];
const DEFAULT_LOOK = { cls: "scholar", skin: "tan", hair: "brown", style: "short", beard: "none" };

const CLASSES = {
  scholar: {
    name: "Arcane Scholar", blurb: "Robes, a crystal staff, a floating tome and a halo of light.", familiar: "Owl",
    gear: ["Traveler's tunic", "Wayfarer's cloak", "Satchel and leather belt", "Scholar's robe and first tome", "Crystal staff",
           "Brass mantle and floating tome", "Sage's hat", "Violet robes and orbiting runes", "Halo and aura of light", "Radiant robes and circling pages"],
  },
  alchemist: {
    name: "Alchemist", blurb: "Goggles, bubbling flasks, a brass tank and a philosopher's stone.", familiar: "Slime",
    gear: ["Rolled-sleeve shirt", "Leather apron", "Brass goggles", "Bandolier of vials", "Bubbling flask",
           "Brass reagent tank", "Long lab coat", "Orbiting flasks", "Clockwork arm and lenses down", "Philosopher's stone"],
  },
  knight: {
    name: "Lore Knight", blurb: "From padded cloth to plate, a book-crest shield and wings of light.", familiar: "Hawk",
    gear: ["Padded gambeson", "Chainmail shirt", "Crested tabard", "Pauldrons and gauntlets", "Steel sword",
           "Book-crest shield", "Plumed helm", "Plate greaves and gold trim", "Runeblade and cape", "Gilded armor and wings of light"],
  },
  necro: {
    name: "Bone Mage", blurb: "Dark robes, a skull staff, skeleton minions and green soulfire.", familiar: "Raven",
    gear: ["Ragged tunic", "Dark robe", "Skull buckle and bone necklace", "Chained grimoire", "Skull staff",
           "Bone pauldrons and a skeleton minion", "Hood up, eyes aglow", "Orbiting skulls", "Bone crown and soul aura", "Lich robes and a second minion"],
  },
};
const LEVEL_NOTES = ["Where every hero starts.", "Gear for the road ahead.", "Room to carry what you learn.", "Your look starts to change.", "Your first real weapon of study.",
  "A clear step up.", "Now you look the part.", "Magic starts to circle you.", "You glow. Literally.", "The final form."];
const gearList = (cls) => (CLASSES[cls] || CLASSES.scholar).gear.map((name, i) => ({ lv: i + 1, name, note: LEVEL_NOTES[i] }));

const BONUS_GEAR = [
  { key: "owl", name: "Familiar on your shoulder", need: "WIS 15 (50 flashcard reviews)", test: (s) => s.wis >= 15, prog: (s) => [Math.min(s.reviews, 50), 50] },
  { key: "medal", name: "Medal of flawless trials", need: "5 perfect trials", test: (s) => s.perfects >= 5, prog: (s) => [Math.min(s.perfects, 5), 5] },
  { key: "ember", name: "Ember trail", need: "3-day streak", test: (s) => s.streak >= 3, prog: (s) => [Math.min(s.streak, 3), 3] },
  { key: "flame", name: "Flame aura", need: "7-day streak", test: (s) => s.streak >= 7, prog: (s) => [Math.min(s.streak, 7), 7] },
  { key: "blue", name: "Blue soulfire", need: "30-day streak", test: (s) => s.streak >= 30, prog: (s) => [Math.min(s.streak, 30), 30] },
];

/* ---- grid building ---- */
function buildGrid(s) {
  const g = Array.from({ length: AV_H }, () => Array(AV_W).fill(null));
  const r = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x + i, Y = y + j + OY; if (X >= 0 && X < AV_W && Y >= 0 && Y < AV_H) g[Y][X] = c; } };
  const look = Object.assign({}, DEFAULT_LOOK, s.look || {});
  const [SK, SKD, CH, MO] = SKINS[look.skin] || SKINS.tan;
  const [HC, HL] = HAIRS[look.hair] || HAIRS.brown;
  const k = { r, g, lv: s.level, SK, SKD, CH, MO, HC, HL, look, s, head: "hair", eye: null };
  (DRESS[look.cls] || DRESS.scholar)(k);
  return { g, eye: k.eye };
}

/* shared body parts */
function legs(k, pants, pantsD, boot) { const { r } = k; r(13, 26, 2, 4, pants); r(17, 26, 2, 4, pants); r(18, 26, 1, 4, pantsD); r(12, 30, 3, 2, boot); r(17, 30, 3, 2, boot); }
function tunic(k, c, cd, opts = {}) {
  const { r, SK, SKD } = k;
  r(12, 16, 8, 10, c); r(19, 16, 1, 10, cd); r(12, 25, 8, 1, cd);
  if (opts.vneck !== false) r(15, 16, 2, 2, SK);
  if (opts.rolled) { r(10, 16, 2, 4, c); r(20, 16, 2, 4, cd); r(10, 20, 2, 3, SK); r(20, 20, 2, 3, SKD); }
  else { r(10, 16, 2, 7, c); r(20, 16, 2, 7, cd); }
  if (!opts.noHands) { r(10, 23, 2, 2, SK); r(20, 23, 2, 2, SKD); }
}
function robe(k, c, cd, trim) {
  const { r, SK, SKD } = k;
  r(11, 16, 10, 11, c); r(10, 27, 12, 4, c); r(20, 16, 1, 11, cd); r(21, 27, 1, 4, cd);
  r(15, 16, 2, 15, trim); r(10, 30, 12, 1, trim); r(15, 16, 2, 1, SK);
  r(9, 16, 2, 5, c); r(8, 20, 3, 3, c); r(8, 22, 3, 1, trim);
  r(21, 16, 2, 5, cd); r(21, 20, 3, 3, cd); r(21, 22, 3, 1, trim);
  r(9, 23, 2, 2, SK); r(22, 23, 2, 2, SKD);
  r(12, 31, 3, 1, "#2a2019"); r(17, 31, 3, 1, "#2a2019");
}
function head(k) {
  const { r, g, SK, SKD, CH, MO, HC, HL, look } = k;
  r(15, 15, 2, 1, SKD);
  r(12, 7, 8, 8, SK); r(19, 7, 1, 8, SKD); r(12, 14, 8, 1, SKD);
  r(13, 12, 1, 1, CH); r(18, 12, 1, 1, CH);
  if (look.beard === "stubble") { r(13, 13, 6, 2, SKD); r(12, 12, 1, 2, SKD); r(19, 12, 1, 2, SKD); }
  if (look.beard === "full") { r(12, 11, 1, 4, HC); r(19, 11, 1, 4, HC); r(13, 13, 6, 3, HC); r(14, 16, 4, 1, HC); }
  r(15, 13, 2, 1, MO);
  g[11 + OY][14] = "EYE"; g[11 + OY][17] = "EYE";
  hair(k);
}
function hair(k) {
  const { r, HC, HL, look } = k; const mode = k.head; // "hair" | "sides" | "none"
  if (mode === "none") return;
  const st = look.style;
  if (mode === "sides") {
    if (st === "long") { r(11, 7, 1, 9, HC); r(20, 7, 1, 9, HC); }
    else if (st !== "shaved") { r(11, 7, 1, 4, HC); r(20, 7, 1, 4, HC); }
    return;
  }
  if (st === "shaved") { r(12, 6, 8, 1, HC); r(11, 7, 1, 2, HC); r(20, 7, 1, 2, HC); return; }
  if (st === "curly") {
    r(11, 4, 10, 4, HC); r(12, 3, 2, 1, HC); r(15, 3, 2, 1, HC); r(18, 3, 2, 1, HC);
    r(10, 6, 2, 6, HC); r(20, 6, 2, 6, HC); r(12, 8, 1, 1, HC); r(19, 8, 1, 1, HC);
    r(13, 4, 1, 1, HL); r(16, 4, 1, 1, HL); r(19, 5, 1, 1, HL); return;
  }
  r(12, 5, 8, 3, HC); r(11, 6, 1, 6, HC); r(20, 6, 1, 6, HC); r(12, 8, 2, 1, HC); r(18, 8, 2, 1, HC); r(13, 5, 3, 1, HL);
  if (st === "long") { r(11, 12, 1, 5, HC); r(20, 12, 1, 5, HC); r(10, 9, 1, 8, HC); r(21, 9, 1, 8, HC); }
  if (st === "bun") { r(14, 2, 4, 3, HC); r(15, 2, 2, 1, HL); }
}
function familiar(k, kind) {
  const { r, g } = k; if (!k.s.owl) return;
  const set = {
    owl: ["#8a6a4a", "#c8b08a", "#ffd34a", "#c08a3e"], slime: ["#4fae6a", "#8fe0a0", "#1a1412", "#2f7d47"],
    hawk: ["#7a5a3a", "#e8e0cc", "#ffd34a", "#d1a84e"], raven: ["#24222b", "#3d3a48", "#c33c3c", "#4b4757"],
  }[kind];
  const [A, B, E, F] = set;
  if (kind === "slime") { r(6, 12, 4, 3, A); r(7, 11, 2, 1, A); r(7, 12, 1, 1, B); g[13 + OY][7] = E; g[13 + OY][9] = E; r(6, 15, 4, 1, F); return; }
  r(6, 10, 4, 5, A); r(7, 12, 2, 3, B); if (kind === "owl") { r(6, 9, 1, 1, A); r(9, 9, 1, 1, A); }
  g[11 + OY][6] = E; g[11 + OY][9] = E; r(7, 12, 2, 1, F); r(6, 15, 4, 1, "#5a4630");
}
function medal(k) { if (k.s.medal) { k.r(13, 17, 1, 1, "#b33a3a"); k.r(13, 18, 2, 2, "#e2b84f"); } }

/* ---- classes ---- */
const DRESS = {
  scholar(k) {
    const { r, lv, SK, SKD } = k;
    const rc = lv >= 10 ? ["#e8dcc0", "#bfae88", "#e2b84f"] : lv >= 9 ? ["#5b3f8a", "#432c69", "#e2b84f"] : lv >= 8 ? ["#4a2f6e", "#352151", "#d1a84e"] : lv >= 6 ? ["#2f3f6e", "#222e53", "#d1a84e"] : ["#34507a", "#263c5c", "#b8924a"];
    const cloak = lv >= 6 ? "#233f5c" : "#2f5d57", cloakD = lv >= 6 ? "#18304a" : "#224540";
    if (lv >= 2) { r(10, 15, 12, 12, cloakD); r(9, 26, 14, 4, cloakD); r(9, 29, 14, 1, cloak); }
    if (lv >= 5) { r(24, 7, 1, 25, "#7a5530"); r(23, 6, 3, 1, "#b8924a"); }
    if (lv < 4) {
      legs(k, "#3d4a52", "#2e383f", lv >= 3 ? "#5a3b24" : "#3a2b20");
      tunic(k, "#6b5a46", "#56483a");
      if (lv >= 3) { r(12, 21, 8, 1, "#5a3b24"); r(15, 21, 2, 1, "#d1a84e"); } else { r(12, 21, 8, 1, "#b59a6a"); r(14, 22, 1, 2, "#b59a6a"); }
    } else { robe(k, rc[0], rc[1], rc[2]); r(11, 21, 10, 1, lv >= 8 ? rc[2] : "#5a3b24"); }
    if (lv >= 3 && lv <= 5) { for (let i = 0; i < 6; i++) r(13 + i, 16 + i, 1, 1, "#5a3b24"); r(18, 22, 3, 3, "#6e4a2c"); r(18, 22, 3, 1, "#5a3b24"); r(19, 23, 1, 1, "#d1a84e"); }
    if (lv >= 4 && lv <= 5) { r(6, 21, 4, 5, "#8b2f2f"); r(9, 21, 1, 5, "#e9e2d2"); r(7, 23, 1, 1, "#d1a84e"); r(9, 23, 2, 2, SK); }
    if (lv >= 5) r(23, 23, 2, 2, SKD);
    if (lv >= 6) { r(9, 15, 4, 2, "#d1a84e"); r(19, 15, 4, 2, "#a8843c"); r(9, 17, 4, 1, "#8a6f34"); r(19, 17, 4, 1, "#8a6f34"); }
    if (lv >= 2) r(11, 14, 10, 2, cloak);
    medal(k);
    if (lv >= 7) k.head = "sides";
    head(k);
    if (lv >= 7) {
      const H = lv >= 10 ? "#d9c99f" : "#3b2f63", HD = lv >= 10 ? "#b8a678" : "#2b2249";
      r(9, 6, 14, 1, HD); r(10, 5, 12, 1, H); r(12, 4, 8, 1, "#d1a84e"); r(13, 3, 6, 1, H); r(14, 2, 5, 1, H); r(15, 1, 3, 1, H); r(16, 0, 2, 1, H); r(18, -1, 2, 1, H);
      r(15, 2, 1, 1, "#ffe08a"); r(17, 3, 1, 1, "#ffe08a");
    }
    if (lv >= 10) k.eye = "#ffe08a";
    familiar(k, "owl");
  },
  alchemist(k) {
    const { r, lv, SK, SKD } = k;
    const coat = lv >= 10 ? "#f0ead8" : "#e2ddd0", coatD = lv >= 10 ? "#cfc4a4" : "#b9b3a6";
    if (lv >= 6) { r(7, 12, 4, 11, "#a8642e"); r(7, 12, 4, 1, "#d1a84e"); r(7, 22, 4, 1, "#d1a84e"); r(8, 14, 1, 7, "#c97a3a"); r(9, 10, 1, 2, "#7a7f86"); r(10, 9, 3, 1, "#7a7f86"); }
    legs(k, "#4a3a2c", "#3a2d22", lv >= 4 ? "#5a3b24" : "#3a2b20");
    if (lv >= 7) { r(11, 16, 10, 13, coat); r(20, 16, 1, 13, coatD); r(10, 16, 2, 7, coat); r(20, 16, 2, 7, coatD); r(10, 23, 2, 2, SK); r(20, 23, 2, 2, SKD); r(12, 16, 8, 9, "#cfc4ad"); if (lv >= 10) { r(11, 28, 10, 1, "#e2b84f"); r(11, 16, 1, 13, "#e2b84f"); r(20, 16, 1, 13, "#e2b84f"); } }
    else tunic(k, "#cfc4ad", "#b0a690", { rolled: true });
    if (lv >= 2) { r(13, 17, 6, 12, "#8a5a36"); r(18, 17, 1, 12, "#6e4628"); r(13, 16, 1, 1, "#6e4628"); r(18, 16, 1, 1, "#6e4628"); r(14, 22, 4, 2, "#6e4628"); }
    if (lv >= 4) { r(11, 21, 10, 1, "#4a3020"); [["#d24a4a", 12], ["#4fae6a", 14], ["#4a7ad2", 17], ["#a05ad2", 19]].forEach(([c, x]) => { r(x, 22, 1, 2, c); r(x, 21, 1, 1, "#c9c5bd"); }); }
    if (lv >= 9) { r(10, 16, 2, 7, "#8a8f96"); r(10, 18, 2, 1, "#d1a84e"); r(10, 21, 2, 1, "#d1a84e"); r(10, 23, 2, 2, "#6e737a"); }
    medal(k);
    head(k);
    if (lv >= 3) {
      if (lv >= 9) { r(12, 10, 8, 2, "#8a6f34"); r(13, 10, 3, 2, "#63e0c0"); r(17, 10, 3, 2, "#63e0c0"); k.eye = "noeye"; }
      else { r(11, 8, 10, 1, "#8a6f34"); r(13, 7, 3, 2, "#d1a84e"); r(17, 7, 3, 2, "#d1a84e"); r(14, 7, 1, 1, "#63b5a2"); r(18, 7, 1, 1, "#63b5a2"); }
    }
    if (lv >= 5) { r(22, 19, 3, 1, "#c9c5bd"); r(22, 20, 3, 4, "#9fe3c8"); r(21, 21, 1, 2, "#9fe3c8"); r(25, 21, 1, 2, "#9fe3c8"); r(22, 22, 3, 2, "#4fd08a"); r(20, 23, 2, 2, SKD); }
    familiar(k, "slime");
  },
  knight(k) {
    const { r, lv, SK, SKD } = k;
    const gold = lv >= 10;
    const ST = gold ? "#e2b84f" : "#a9b4bd", STD = gold ? "#b8924a" : "#7d8992", STL = gold ? "#ffe08a" : "#d6dde2";
    if (lv >= 9) { r(10, 15, 12, 14, "#7a2626"); r(9, 27, 14, 3, "#7a2626"); r(9, 29, 14, 1, "#5e1c1c"); }
    if (lv >= 8) { r(13, 26, 2, 4, ST); r(17, 26, 2, 4, STD); r(12, 30, 3, 2, STD); r(17, 30, 3, 2, STD); r(13, 27, 2, 1, STL); }
    else legs(k, "#5a5048", "#463e38", "#3a2b20");
    if (lv === 1) { tunic(k, "#b39c6e", "#98835a"); for (let y = 18; y < 25; y += 2) r(12, y, 8, 1, "#98835a"); }
    else { tunic(k, "#8e979e", "#6f777d", { vneck: false }); for (let y = 16; y < 26; y++) for (let x = 12 + (y % 2); x < 20; x += 2) r(x, y, 1, 1, "#7a838a"); r(14, 16, 4, 1, "#b39c6e"); }
    if (lv >= 3) { const T = "#8b2f2f"; r(13, 17, 6, 11, T); r(18, 17, 1, 11, "#6e2222"); r(15, 19, 2, 3, "#e9e2d2"); r(15, 19, 1, 3, "#d1a84e"); if (lv >= 8) { r(13, 27, 6, 1, "#e2b84f"); r(13, 17, 1, 11, "#e2b84f"); r(18, 17, 1, 11, "#e2b84f"); } }
    if (lv >= 8) { r(12, 16, 8, 1, ST); r(13, 17, 6, 1, STL); }
    if (lv >= 4) { r(9, 15, 4, 3, ST); r(19, 15, 4, 3, STD); r(9, 15, 4, 1, STL); r(10, 23, 2, 2, ST); r(20, 23, 2, 2, STD); r(11, 21, 10, 1, "#4a3020"); r(15, 21, 2, 1, "#d1a84e"); }
    if (lv >= 5) { const B = lv >= 9 ? "#bfe6ff" : "#d6dde2"; r(23, 6, 1, 17, B); r(24, 7, 1, 16, lv >= 9 ? "#8cc8f0" : "#a9b4bd"); r(21, 22, 5, 1, "#d1a84e"); r(23, 23, 2, 3, "#5a3b24"); r(23, 26, 2, 1, "#d1a84e"); r(22, 23, 1, 2, SKD); }
    if (lv >= 6) { const SH = gold ? "#e2b84f" : "#2f4f8b"; r(5, 17, 6, 9, SH); r(6, 26, 4, 1, SH); r(7, 27, 2, 1, SH); r(5, 17, 6, 1, "#d1a84e"); r(5, 17, 1, 9, "#d1a84e"); r(10, 17, 1, 9, "#d1a84e"); r(7, 20, 2, 3, "#e9e2d2"); r(7, 20, 1, 3, "#d1a84e"); }
    medal(k);
    if (lv >= 7) k.head = "none";
    head(k);
    if (lv >= 7) {
      r(11, 5, 10, 4, ST); r(11, 5, 10, 1, STL); r(11, 9, 2, 6, ST); r(19, 9, 2, 6, STD); r(15, 9, 2, 3, STD); r(12, 8, 8, 1, STD);
      const PL = gold ? "#ffffff" : "#c23b3b"; r(15, 1, 2, 4, PL); r(17, 0, 2, 2, PL); r(19, 1, 1, 2, PL);
    }
    familiar(k, "hawk");
  },
  necro(k) {
    const { r, lv, SK, SKD } = k;
    const R = lv >= 10 ? ["#231b30", "#160f20", "#7dff9a"] : lv >= 8 ? ["#2a2238", "#1c1626", "#5fcf7a"] : ["#2a2733", "#1d1b24", "#4b4757"];
    if (lv >= 5) { r(24, 8, 1, 24, "#e6dcc4"); r(24, 12, 1, 1, "#b8ad94"); r(24, 18, 1, 1, "#b8ad94"); r(23, 4, 3, 3, "#e6dcc4"); r(23, 5, 1, 1, "#1a1412"); r(25, 5, 1, 1, "#1a1412"); r(23, 7, 3, 1, "#cfc4a8"); }
    if (lv >= 6) { minion(r, 1, 21); if (lv >= 10) minion(r, 26, 22); }
    if (lv < 2) { legs(k, "#4a4650", "#3a3640", "#2a2420"); tunic(k, "#6a6670", "#55515b"); r(13, 19, 2, 2, "#7d7a62"); r(17, 23, 2, 1, "#7d7a62"); r(12, 21, 8, 1, "#3a3640"); }
    else robe(k, R[0], R[1], R[2]);
    if (lv >= 3) { r(11, 21, 10, 1, "#3a2a20"); r(15, 21, 2, 2, "#e6dcc4"); r(15, 22, 1, 1, "#1a1412"); r(13, 16, 1, 1, "#e6dcc4"); r(14, 17, 1, 1, "#e6dcc4"); r(17, 17, 1, 1, "#e6dcc4"); r(18, 16, 1, 1, "#e6dcc4"); r(15, 18, 2, 1, "#e6dcc4"); }
    if (lv >= 4) { r(18, 22, 1, 3, "#7a7f86"); r(17, 25, 4, 4, "#3b2a3a"); r(17, 25, 4, 1, "#7a7f86"); r(18, 26, 2, 2, "#5fcf7a"); }
    if (lv >= 5) r(23, 23, 2, 2, SKD);
    if (lv >= 6) { r(8, 15, 5, 2, "#e6dcc4"); r(19, 15, 5, 2, "#cfc4a8"); r(9, 17, 1, 1, "#e6dcc4"); r(11, 17, 1, 1, "#e6dcc4"); r(20, 17, 1, 1, "#cfc4a8"); r(22, 17, 1, 1, "#cfc4a8"); }
    if (lv >= 2 && lv < 7) r(11, 14, 10, 2, R[1]);
    medal(k);
    if (lv >= 7) k.head = "none";
    head(k);
    if (lv >= 7) { r(11, 4, 10, 4, R[0]); r(10, 6, 2, 10, R[0]); r(20, 6, 2, 10, R[1]); r(12, 8, 8, 2, R[1]); r(12, 7, 8, 1, R[1]); r(11, 15, 10, 1, R[1]); k.eye = "#7dff9a"; }
    if (lv >= 9) { r(12, 3, 8, 1, "#e6dcc4"); r(12, 1, 1, 2, "#e6dcc4"); r(15, 0, 2, 3, "#e6dcc4"); r(19, 1, 1, 2, "#e6dcc4"); r(15, 1, 2, 1, "#7dff9a"); }
    familiar(k, "raven");
  },
};
function minion(r, x, y) {
  const B = "#e6dcc4", BD = "#b8ad94", E = "#1a1412";
  r(x + 1, y, 3, 3, B); r(x + 1, y + 1, 1, 1, E); r(x + 3, y + 1, 1, 1, E); r(x + 2, y + 3, 1, 1, BD);
  r(x + 1, y + 4, 3, 1, B); r(x + 1, y + 5, 3, 1, BD); r(x + 1, y + 6, 3, 1, B); r(x, y + 4, 1, 3, BD); r(x + 4, y + 4, 1, 3, BD);
  r(x + 1, y + 7, 1, 3, B); r(x + 3, y + 7, 1, 3, B);
}

function hasCell(g, x, y) { return y >= 0 && y < AV_H && x >= 0 && x < AV_W && g[y][x]; }

/* ---- render ---- */
function drawAvatar(ctx, s, t, px, opts = {}) {
  const lv = s.level, sil = opts.silhouette, still = opts.still, cls = (s.look && s.look.cls) || "scholar";
  const W = AV_W * px, H = AV_H * px;
  ctx.clearRect(0, 0, W, H); ctx.imageSmoothingEnabled = false;
  const bob = still ? 0 : Math.round(Math.sin(t / 700) * 0.6);
  const { g, eye } = buildGrid(s);
  const P = (x, y, w, h, c, a = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(Math.round(x * px), Math.round(y * px), Math.ceil(w * px), Math.ceil(h * px)); ctx.globalAlpha = 1; };
  const glow = (cx, cy, rad, rgb, a) => { const gr = ctx.createRadialGradient(cx * px, cy * px, 0, cx * px, cy * px, rad * px); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); };
  const pulse = (p) => (still ? 1 : 0.8 + Math.sin(t / p) * 0.2);

  if (!sil) {
    if (lv >= 9) {
      const rgb = { scholar: "255,224,138", alchemist: "255,140,90", knight: "190,225,255", necro: "125,255,154" }[cls];
      glow(16, 21, 16, rgb, 0.32 * pulse(900));
    }
    if (cls === "knight" && lv >= 10) {
      const f = still ? 0 : Math.round(Math.sin(t / 500));
      for (let i = 0; i < 6; i++) { P(9 - i * 1.3, 15 + i + f, 3, 7 - i, "#fff2c4", 0.55 - i * 0.06); P(20 + i * 1.3, 15 + i + f, 3, 7 - i, "#fff2c4", 0.55 - i * 0.06); }
    }
    if (s.flame) glow(16, 33, 12, s.blue ? "120,190,255" : "230,140,60", 0.35);
  }
  const OUT = "#0b0f10";
  for (let y = 0; y < AV_H; y++) for (let x = 0; x < AV_W; x++) {
    if (g[y][x]) continue;
    if (hasCell(g, x - 1, y) || hasCell(g, x + 1, y) || hasCell(g, x, y - 1) || hasCell(g, x, y + 1)) P(x, y + bob, 1, 1, OUT);
  }
  const blink = !still && (t % 4200) < 140;
  const look = Object.assign({}, DEFAULT_LOOK, s.look || {});
  const skinShade = (SKINS[look.skin] || SKINS.tan)[1];
  for (let y = 0; y < AV_H; y++) for (let x = 0; x < AV_W; x++) {
    let c = g[y][x]; if (!c) continue;
    if (sil) { P(x, y + bob, 1, 1, "#26343a"); continue; }
    if (c === "EYE") { if (eye === "noeye") continue; c = blink && !eye ? skinShade : eye || "#1a1412"; }
    P(x, y + bob, 1, 1, c);
  }
  if (sil) return;
  const b = bob;
  // class effects
  if (cls === "scholar") {
    if (lv >= 5) { const cc = lv >= 10 ? "#ffe08a" : lv >= 8 ? "#c59cff" : "#7fe0d0"; P(22, 1 + OY + b, 5, 5, cc, 0.25 * pulse(400)); P(24, 2 + OY + b, 1, 3, cc); P(23, 3 + OY + b, 3, 1, cc); P(24, 3 + OY + b, 1, 1, "#fff"); }
    if (lv >= 6) { const fy = 18 + OY + (still ? 0 : Math.sin(t / 500) * 1.2); P(3, fy, 1, 5, OUT); P(4, fy - 1, 4, 1, OUT); P(4, fy + 5, 4, 1, OUT); P(8, fy, 1, 5, OUT); P(4, fy, 4, 5, lv >= 10 ? "#e8dcc0" : "#8b2f2f"); P(7, fy, 1, 5, "#f4ecd8"); P(5, fy + 2, 1, 1, "#e2b84f"); }
    if (lv >= 9) { const hy = -3 + OY + b + (still ? 0 : Math.sin(t / 600) * 0.5); P(13, hy, 6, 1, "#ffe08a"); P(12, hy + 1, 1, 1, "#ffe08a"); P(19, hy + 1, 1, 1, "#ffe08a"); P(13, hy + 2, 6, 1, "#e2b84f"); }
    if (lv >= 8) orbit(P, t, still, lv >= 10 ? 5 : 3, 13, 4, 20, lv >= 10 ? "#ffe08a" : "#c59cff", "rune");
    if (lv >= 10) orbit(P, -t * 0.6, still, 4, 11, 3, 12, "#f4ecd8", "page");
  }
  if (cls === "alchemist") {
    if (lv >= 5) { P(21, 19 + OY + b, 5, 6, "#4fd08a", 0.2 * pulse(350)); if (!still) for (let i = 0; i < 3; i++) { const ph = ((t / 900) + i / 3) % 1; P(22 + i, 21 + OY + b - ph * 5, 1, 1, "#c8ffe0", 1 - ph); } }
    if (lv >= 6 && !still) for (let i = 0; i < 3; i++) { const ph = ((t / 1400) + i / 3) % 1; P(8 + Math.sin(t / 300 + i), 8 + OY - ph * 6, 2, 1, "#d8dde2", 0.6 * (1 - ph)); }
    if (lv >= 8) orbit(P, t, still, 3, 13, 4, 21, null, "flask");
    if (lv >= 10) { const sy = 15 + OY + (still ? 0 : Math.sin(t / 450)); glow(23.5, sy + 1, 5, "255,80,80", 0.45 * pulse(300)); P(23, sy, 2, 2, "#ff4a4a"); P(23, sy, 1, 1, "#ffb0b0"); }
  }
  if (cls === "knight" && lv >= 9) { const sh = still ? 10 : 6 + ((t / 90) % 20); P(23, sh + OY + b, 1, 2, "#ffffff", 0.9); glow(23.5, 14 + OY, 8, "160,210,255", 0.18 * pulse(500)); }
  if (cls === "necro") {
    if (lv >= 5) { const f = still ? 0 : Math.round(Math.sin(t / 120)); P(23, 2 + OY + b + f * 0.3, 3, 2, "#7dff9a", 0.75); P(24, 1 + OY + b, 1, 1, "#c8ffd4", 0.9); glow(24.5, 5 + OY, 5, "125,255,154", 0.3 * pulse(200)); }
    if (lv >= 7) { P(13, 11 + OY + b, 2, 1, "#7dff9a", 0.35); P(16, 11 + OY + b, 2, 1, "#7dff9a", 0.35); }
    if (lv >= 8) orbit(P, t, still, lv >= 10 ? 4 : 3, 13, 4, 19, null, "skull");
    if (lv >= 10) orbit(P, -t * 0.8, still, 5, 9, 2, 10, "#7dff9a", "rune");
  }
  // streak fire
  if (s.ember && !still) {
    const n = s.flame ? 9 : 4, col = s.blue ? ["#9fd4ff", "#5aa8ff"] : ["#ffb347", "#ff7a3d"];
    for (let i = 0; i < n; i++) { const ph = ((t / 1600) + i / n) % 1; P(Math.round(9 + ((i * 37) % 14) + Math.sin(t / 300 + i) * 0.8), Math.round(32 + OY - ph * 14), 1, 1, col[i % 2], 1 - ph); }
  }
  if (opts.flash) glow(16, 20, 22 * (1.2 - opts.flash * 0.4), "255,240,200", opts.flash);
}
function orbit(P, t, still, n, rx, ry, cy, color, kind) {
  for (let i = 0; i < n; i++) {
    const a = (still ? 0.6 : t / 1400) + (i * Math.PI * 2) / n;
    const x = Math.round(16 + Math.cos(a) * rx), y = Math.round(cy + OY + Math.sin(a) * ry);
    const back = Math.sin(a) < 0, al = back ? 0.45 : 0.95;
    if (kind === "rune") { P(x, y, 1, 1, color, al); P(x + 1, y - 1, 1, 1, color, al * 0.5); }
    else if (kind === "page") { P(x - 1, y, 3, 2, color, al); P(x - 1, y, 3, 1, "#fff", al); }
    else if (kind === "flask") { const c = ["#d24a4a", "#4a7ad2", "#a05ad2", "#4fae6a"][i % 4]; P(x, y - 1, 1, 1, "#c9c5bd", al); P(x - 1, y, 3, 2, c, al); }
    else if (kind === "skull") { P(x - 1, y - 1, 3, 2, "#e6dcc4", al); P(x - 1, y, 1, 1, "#1a1412", al); P(x + 1, y, 1, 1, "#1a1412", al); P(x, y + 1, 1, 1, "#e6dcc4", al); P(x - 1, y - 2, 3, 1, "#7dff9a", al * 0.4); }
  }
}
