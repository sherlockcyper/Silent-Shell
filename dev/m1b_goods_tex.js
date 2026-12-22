// ---- the goods: labels for the 3D cans, cartons, jars, bottles and sacks (all brands made up, in the style of 1944) ----
// Each design names its shape (k), its texture cell (L, uv = u0, v0, width, height of the cell; v grows downward) and its
// size in metres (can/jar/bottle: diameter, height; box/sack: width, height, depth).
const MKG = [];
function mkgCatalog() {
  if (MKG.length) return MKG;
  const strip = (L, row, rows = 8) => [0, row / rows, 1, 1 / rows];
  const cell = (L, i) => [(i & 3) * 0.25, (i >> 2) * 0.5, 0.25, 0.5];
  // cans: 16 labels on two layers (one 512x64 strip each, wrapped once around the can)
  const CANS = [['VICTORY BEANS', 0.075, 0.11, 0x3d6a3a], ['GOLDEN VALLEY PEACHES', 0.085, 0.115, 0xd89a3a], ['RED BARN TOMATOES', 0.075, 0.11, 0xa8301e], ['LAKESIDE PEAS', 0.075, 0.105, 0x4a7a3a],
    ['OHIO SWEET CORN', 0.075, 0.11, 0xd8b03a], ['SUNRISE TOMATO SOUP', 0.066, 0.1, 0xb8332b], ['PACIFIC PINK SALMON', 0.085, 0.07, 0xc87a6a], ['BLUEBIRD EVAPORATED MILK', 0.075, 0.095, 0x2f5f8a],
    ['FARMSTEAD PORK & BEANS', 0.085, 0.11, 0x8a4a2a], ['OLD MILL COFFEE', 0.13, 0.12, 0x5a2a14], ['MOUNTAIN SALT', 0.085, 0.14, 0x2a4a7a], ['HARVEST PUMPKIN', 0.085, 0.115, 0xc86a20],
    ['ORCHARD APPLE JUICE', 0.105, 0.18, 0xc8a040], ['MORNING OATS', 0.13, 0.23, 0xc84a2a], ['EAGLE CORNED BEEF', 0.08, 0.09, 0x8a2a20], ['COCOA ROYAL', 0.1, 0.12, 0x4a2a1a]];
  CANS.forEach(([n, d, h, c], i) => MKG.push({ name: n, k: 'can', L: i < 8 ? ML.CANS0 : ML.CANS1, uv: strip(0, i & 7), size: [d, h, d], c }));
  // cartons: 12 fronts (128x256 cells, 8 a layer), the last four cells of the second layer are the sacks
  const BOXES = [['CRISPY WHEAT FLAKES', 0.19, 0.27, 0.065, 0xc8302a], ['PRAIRIE CRACKERS', 0.21, 0.14, 0.11, 0x2a5a8a], ['SNOWDROP SOAP FLAKES', 0.16, 0.24, 0.06, 0x3a6aa8], ['HEARTH BAKING SODA', 0.075, 0.11, 0.045, 0xd8a020],
    ['HILLTOP TEA', 0.1, 0.14, 0.06, 0x2f6a4a], ['RUBY GELATIN', 0.07, 0.09, 0.03, 0xb8202a], ['GOLDEN GRAIN MACARONI', 0.11, 0.17, 0.05, 0xe0b040], ['BRIGHT DAY LAUNDRY', 0.2, 0.3, 0.08, 0xe86a20],
    ['STARLIGHT MATCHES', 0.11, 0.06, 0.05, 0x2a2a4a], ['CORN STARCH', 0.11, 0.16, 0.05, 0xe8d8a0], ['RAISIN BRAN', 0.18, 0.26, 0.06, 0x7a3a8a], ['CHOCOLATE PUDDING', 0.08, 0.1, 0.035, 0x5a2a1a]];
  BOXES.forEach(([n, w, h, d, c], i) => MKG.push({ name: n, k: 'box', L: i < 8 ? ML.BOX0 : ML.BOX1, uv: cell(0, i & 7), size: [w, h, d], c }));
  const SACKS = [['KITCHEN QUEEN FLOUR', 0.22, 0.3, 0.11, 0xe8e0cc], ['PURE CANE SUGAR', 0.2, 0.26, 0.1, 0xf0ece4], ['YELLOW CORNMEAL', 0.18, 0.24, 0.09, 0xe8c860], ['LONG GRAIN RICE', 0.17, 0.22, 0.08, 0xe0dcd0]];
  SACKS.forEach(([n, w, h, d, c], i) => MKG.push({ name: n, k: 'sack', L: ML.BOX1, uv: cell(0, 4 + i), size: [w, h, d], c }));
  // jars and bottles: 8 wraps (the glass and what is in it, the paper label across the middle)
  const JARS = [['SUNNY MAYONNAISE', 'jar', 0.09, 0.13, 0xf0e8d0], ["GRANDMA'S JAM", 'jar', 0.075, 0.11, 0x8a1a2a], ['GOOBER PEANUT BUTTER', 'jar', 0.085, 0.1, 0xa8703a], ['CROCK PICKLES', 'jar', 0.11, 0.2, 0x6a8a3a],
    ['TANGY KETCHUP', 'bottle', 0.065, 0.22, 0xa8201a], ['PURE VANILLA', 'bottle', 0.045, 0.12, 0x4a2a10], ['CONCORD GRAPE JUICE', 'bottle', 0.08, 0.28, 0x3a1a3a], ['CLOVER HONEY', 'jar', 0.08, 0.12, 0xd8a030]];
  JARS.forEach(([n, k, d, h, c], i) => MKG.push({ name: n, k, L: ML.JARS, uv: strip(0, i), size: [d, h, d], c }));
  // dairy: plain shapes in their own colours (no printed label): milk bottles, butter and cheese bricks, egg cartons
  const DAIRY = [['MILK', 'bottle', 0.085, 0.24, 0.085, 0xf4f2ea], ['BUTTER', 'box', 0.12, 0.06, 0.07, 0xf0dc90], ['CHEESE', 'box', 0.16, 0.08, 0.1, 0xe8b040], ['EGGS', 'box', 0.3, 0.07, 0.11, 0xc8c0b0]];
  DAIRY.forEach(([n, k, w, h, d, c]) => MKG.push({ name: n, k, L: -1, uv: [0, 0, 0, 0], size: [w, h, d], c, plain: true }));
  return MKG;
}
const mkgFind = (name) => mkgCatalog().findIndex(d => d.name === name);

function mktGoodsTextures(R, T) {
  const cat = mkgCatalog();
  const serif = (g, fs, w = 'bold') => { g.font = `${w} ${fs}px Georgia, 'DejaVu Serif', 'Noto Serif', serif`; };
  const fit = (g, t, maxW, fs, w = 'bold') => { serif(g, fs, w); while (g.measureText(t).width > maxW && fs > 6) { fs--; serif(g, fs, w); } return fs; };
  const hex = (c, k = 1) => { const r = ((c >> 16) & 255) * k, gg = ((c >> 8) & 255) * k, b = (c & 255) * k; return `rgb(${Math.min(255, r) | 0},${Math.min(255, gg) | 0},${Math.min(255, b) | 0})`; };
  const pics = {   // little pictures on the labels
    fruit: (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x - s * 0.35, y - s * 0.35, s * 0.35, 0, TAU); g.fill(); g.fillStyle = '#3a6a2a'; g.beginPath(); g.ellipse(x + s * 0.3, y - s * 1.05, s * 0.45, s * 0.2, -0.5, 0, TAU); g.fill(); },
    peas: (g, x, y, s) => { g.fillStyle = '#4a7a2a'; g.beginPath(); g.ellipse(x, y, s * 1.6, s * 0.6, 0.2, 0, TAU); g.fill(); g.fillStyle = '#8ac04a'; for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(x + k * s * 0.5, y + k * s * 0.1, s * 0.3, 0, TAU); g.fill(); } },
    corn: (g, x, y, s) => { g.fillStyle = '#e8c040'; g.beginPath(); g.ellipse(x, y, s * 0.55, s * 1.3, 0.4, 0, TAU); g.fill(); g.fillStyle = '#5a8a2a'; g.beginPath(); g.ellipse(x + s * 0.5, y + s * 0.4, s * 0.3, s * 1.1, 0.9, 0, TAU); g.fill(); },
    fish: (g, x, y, s) => { g.fillStyle = '#e8a090'; g.beginPath(); g.ellipse(x, y, s * 1.4, s * 0.6, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + s * 1.2, y); g.lineTo(x + s * 2, y - s * 0.6); g.lineTo(x + s * 2, y + s * 0.6); g.fill(); g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(x - s * 0.9, y - s * 0.1, s * 0.12, 0, TAU); g.fill(); },
    cup: (g, x, y, s) => { g.fillStyle = '#f2ead6'; g.fillRect(x - s * 0.8, y - s * 0.5, s * 1.4, s * 1.2); g.strokeStyle = '#f2ead6'; g.lineWidth = s * 0.25; g.beginPath(); g.arc(x + s * 0.7, y, s * 0.4, -1.2, 1.2); g.stroke(); g.fillStyle = '#5a2a14'; g.fillRect(x - s * 0.7, y - s * 0.45, s * 1.2, s * 0.25); },
    star: (g, x, y, s, c) => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -PI / 2 + k * PI / 5, r = k & 1 ? s * 0.45 : s; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); },
    wheat: (g, x, y, s) => { g.strokeStyle = '#d8b050'; g.lineWidth = s * 0.15; g.beginPath(); g.moveTo(x, y + s * 1.3); g.lineTo(x, y - s * 1.2); g.stroke(); g.fillStyle = '#e0b850'; for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(x + sd * s * 0.25, y - s * 1.0 + k * s * 0.38, s * 0.22, s * 0.12, sd * 0.6, 0, TAU); g.fill(); } },
  };
  const picFor = (name) => /PEACH|APPLE|TOMATO|PUMPKIN|JAM|GRAPE|RAISIN/.test(name) ? 'fruit' : /PEAS|BEANS|PICKLE/.test(name) ? 'peas' : /CORN/.test(name) ? 'corn' : /SALMON/.test(name) ? 'fish' : /COFFEE|COCOA|TEA|PUDDING/.test(name) ? 'cup' : /WHEAT|OATS|FLOUR|CRACKER|MACARONI|BRAN|RICE/.test(name) ? 'wheat' : 'star';
  const fruitCol = (name) => /PEACH/.test(name) ? '#f0a040' : /APPLE/.test(name) ? '#c83020' : /TOMATO/.test(name) ? '#d02818' : /PUMPKIN/.test(name) ? '#e07a20' : /GRAPE|RAISIN/.test(name) ? '#5a2a6a' : '#c02838';
  // a can's wrap: 512 px around, 64 px high; the front (what faces the aisle) is the middle half
  const canLabel = (g, d, y0) => {
    const base = hex(d.c), light = '#f4ead2', dark = hex(d.c, 0.45);
    g.fillStyle = base; g.fillRect(0, y0, TS, 64);
    g.fillStyle = light; g.fillRect(0, y0 + 14, TS, 36);
    g.fillStyle = dark; g.fillRect(0, y0 + 12, TS, 2); g.fillRect(0, y0 + 50, TS, 2);
    for (const cx of [128, 384]) {   // the label repeats on the back
      const words = d.name.split(' '), brand = words[0], rest = words.slice(1).join(' ') || brand;
      g.fillStyle = dark; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, brand, 150, 15); g.fillText(brand, cx - 22, y0 + 24);
      fit(g, rest, 150, 13); g.fillText(rest, cx - 22, y0 + 40);
      pics[picFor(d.name)](g, cx + 82, y0 + 32, 10, fruitCol(d.name));
      g.fillStyle = base; serif(g, 8); g.fillText('NET WT. 16 OZ.', cx - 22, y0 + 8); g.fillText('CHOICE QUALITY', cx - 22, y0 + 57);
    }
    // the rolled rims top and bottom (tin) and a shade so the wrap reads round
    g.fillStyle = '#b8b4ac'; g.fillRect(0, y0, TS, 4); g.fillRect(0, y0 + 60, TS, 4);
  };
  const boxFront = (g, d, x0, y0) => {   // a 128x256 carton front
    const base = hex(d.c), light = '#f6eedc', dark = hex(d.c, 0.4);
    g.fillStyle = base; g.fillRect(x0, y0, 128, 256);
    const words = d.name.split(' '), brand = words[0], rest = words.slice(1).join(' ');
    g.fillStyle = light; g.fillRect(x0 + 8, y0 + 10, 112, 46); g.fillStyle = dark; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(g, brand, 104, 22); g.fillText(brand, x0 + 64, y0 + 33);
    g.fillStyle = light; fit(g, rest, 112, 18); const lines = rest.length > 12 ? rest.split(' ') : [rest];
    lines.forEach((t, k) => { fit(g, t, 112, 18); g.fillText(t, x0 + 64, y0 + 80 + k * 20); });
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x0 + 64, y0 + 160, 34, 0, TAU); g.fill();
    pics[picFor(d.name)](g, x0 + 64, y0 + 160, 18, fruitCol(d.name));
    g.fillStyle = light; serif(g, 11); g.fillText(d.k === 'sack' ? '5 LBS. NET' : 'FULL WEIGHT', x0 + 64, y0 + 214); serif(g, 9, 'normal'); g.fillText('PACKED IN U.S.A.', x0 + 64, y0 + 232);
    g.strokeStyle = dark; g.lineWidth = 3; g.strokeRect(x0 + 2, y0 + 2, 124, 252);
    if (d.k === 'sack') { g.fillStyle = 'rgba(255,255,255,0.18)'; for (let k = 0; k < 9; k++) g.fillRect(x0, y0 + k * 28, 128, 2); g.fillStyle = hex(d.c, 0.92); g.fillRect(x0, y0, 128, 8); }
  };
  const jarWrap = (g, d, y0) => {   // glass + contents, a paper label across the middle (64 px high)
    const glass = d.k === 'bottle' ? hex(d.c, 0.85) : hex(d.c);
    const gr = g.createLinearGradient(0, 0, TS, 0); for (let k = 0; k <= 8; k++) gr.addColorStop(k / 8, k & 1 ? glass : hex(d.c, 0.7)); g.fillStyle = gr; g.fillRect(0, y0, TS, 64);
    g.fillStyle = '#f4ecd6'; g.fillRect(0, y0 + 20, TS, 28); g.fillStyle = hex(d.c, 0.5); g.fillRect(0, y0 + 20, TS, 2); g.fillRect(0, y0 + 46, TS, 2);
    for (const cx of [128, 384]) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = hex(d.c, 0.45); fit(g, d.name, 200, 14); g.fillText(d.name, cx, y0 + 34); }
    g.fillStyle = 'rgba(255,255,255,0.4)'; for (const x of [60, 316]) g.fillRect(x, y0 + 4, 6, 56);
  };
  // CANS0, CANS1
  for (let L = 0; L < 2; L++) T[L ? ML.CANS1 : ML.CANS0] = mktPost(mktCanvas(g => { cat.filter(d => d.L === (L ? ML.CANS1 : ML.CANS0)).forEach(d => canLabel(g, d, Math.round(d.uv[1] * TS))); }), (x, y, o) => { mkGrain(o, x, y, 0.05, 0.03); o[3] = 0.82; });
  for (let L = 0; L < 2; L++) T[L ? ML.BOX1 : ML.BOX0] = mktPost(mktCanvas(g => { cat.filter(d => d.L === (L ? ML.BOX1 : ML.BOX0)).forEach(d => boxFront(g, d, Math.round(d.uv[0] * TS), Math.round(d.uv[1] * TS))); }), (x, y, o) => { mkGrain(o, x, y, 0.07, 0.04); o[3] = 0.6; });
  T[ML.JARS] = mktPost(mktCanvas(g => { cat.filter(d => d.L === ML.JARS).forEach(d => jarWrap(g, d, Math.round(d.uv[1] * TS))); }), (x, y, o) => { mkGrain(o, x, y, 0.04, 0.02); o[3] = 0.9; });
  // LIDS: the tops of the rows behind the front one, seen from above (tinted per shelf): lids on 6.4 cm centres
  T[ML.LIDS] = mktPost(mktCanvas(g => {
    g.fillStyle = '#3a3430'; g.fillRect(0, 0, TS, TS);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + 32, y = j * 64 + 32; const gr = g.createRadialGradient(x - 8, y - 8, 4, x, y, 30); gr.addColorStop(0, '#f4f0e8'); gr.addColorStop(0.8, '#bcb6ac'); gr.addColorStop(1, '#6a645c');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 29, 0, TAU); g.fill(); g.strokeStyle = 'rgba(60,54,48,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 22, 0, TAU); g.stroke(); }
  }), (x, y, o) => { mkGrain(o, x, y, 0.06, 0.03); o[3] = 0.85; });
  // PRICE: sixteen 32 px rows of price channel (dark green moulding with paper tickets; u repeats every 0.5 m of shelf)
  T[ML.PRICE] = mktCanvas(g => {
    const prices = ['5¢', '7¢', '9¢', '10¢', '12¢', '15¢', '2 for 25¢', '19¢', '23¢', '29¢', '3 for 20¢', '33¢', '8¢', '14¢', '39¢', '6¢'];
    for (let r = 0; r < 16; r++) {
      const y = r * 32; g.fillStyle = '#25402e'; g.fillRect(0, y, TS, 32); g.fillStyle = '#4a6a52'; g.fillRect(0, y + 2, TS, 3); g.fillStyle = '#13241a'; g.fillRect(0, y + 28, TS, 4);
      let x = 18 + (r * 37) % 60;
      while (x < TS - 60) { const xi = Math.floor(x), p = prices[(r * 5 + xi) % 16], pts = ((xi + r) % 3) ? '' : ` · ${2 + (xi + r) % 9} PTS`;
        serif(g, 15); const w = Math.max(46, g.measureText(p + pts).width + 12);
        g.fillStyle = '#f6f0dc'; g.fillRect(x, y + 7, w, 20); g.fillStyle = '#a01818'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p, x + w / 2 - (pts ? 22 : 0), y + 18);
        if (pts) { g.fillStyle = '#22406a'; serif(g, 10); g.fillText(pts, x + w - 26, y + 18); }
        x += w + 70 + ((x * 7 + r * 13) % 90); }
    }
  });
  // SIGNS2: the aisle headers (eight 512x64 strips)
  T[ML.SIGNS2] = mktCanvas(g => {
    const S = [['CANNED FRUITS · VEGETABLES', '#22406a', '#f3e6c4'], ['SOUPS · MEATS · FISH', '#7a1c14', '#f6ead0'], ['CEREALS · CRACKERS', '#a86a10', '#fff2d6'], ['COFFEE · TEA · COCOA', '#4a2a14', '#f4e4c4'],
      ['BAKING NEEDS · FLOUR · SUGAR', '#2f5a30', '#f3ecd2'], ['SOAPS · CLEANSERS', '#2a5a8a', '#f2f0e6'], ['JAMS · PICKLES · CONDIMENTS', '#8a1a2a', '#f6e8d0'], ['FROZEN FOODS · ICE CREAM', '#e8eef2', '#22406a']];
    S.forEach(([t, bg, fg], i) => {
      const y = i * 64; g.fillStyle = bg; g.fillRect(0, y, TS, 64); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(6, y + 6, TS - 12, 52);
      g.fillStyle = fg; fit(g, t, TS - 40, 34); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, TS / 2, y + 34);
    });
  });
  // AISLES: the numbered signs hung over the aisles (eight 512x64 strips: a white number disc, then what the aisle holds)
  T[ML.AISLES] = mktCanvas(g => {
    const S = ['FRESH PRODUCE · CANNED FRUITS', 'CANNED GOODS · SOUPS · FISH', 'MEATS · CEREALS · CRACKERS', 'CEREALS · COFFEE · TEA', 'COCOA · BAKING NEEDS', 'FLOUR · SUGAR · SOAPS', 'CLEANSERS · JAMS · PICKLES', 'CONDIMENTS · FROZEN FOODS'];
    S.forEach((t, i) => {
      const y = i * 64; g.fillStyle = '#1e3a62'; g.fillRect(0, y, TS, 64); g.strokeStyle = '#e9dcb0'; g.lineWidth = 3; g.strokeRect(5, y + 5, TS - 10, 54);
      g.fillStyle = '#f3e8c8'; g.beginPath(); g.arc(40, y + 32, 23, 0, TAU); g.fill();
      g.fillStyle = '#1e3a62'; g.font = "bold 32px Georgia, 'DejaVu Serif', serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 40, y + 34);
      g.fillStyle = '#f3e8c8'; g.textAlign = 'left'; g.font = "bold 15px Georgia, 'DejaVu Serif', serif"; g.fillText('AISLE', 74, y + 20);
      fit(g, t, TS - 96, 24); g.textAlign = 'left'; g.fillText(t, 74, y + 42);
    });
  });
}
