// ---- 05c_market.js ----
// ===== Map: "Liberty Super Market" — a big American self-service grocery, Ohio, summer 1944 =====
// The store and everything behind it (butcher's room with its freezer, stock room with racks, a cold room and two
// loading doors, staff lockers, the janitor's closet, men's and women's restrooms with stalls) on the ground floor;
// the management suite upstairs (manager, accounting, the cash room with its safe) looks down into the store.
// Doors open and close (E / the door button / walking into them; bots open them too) and stay the same for every
// player online; shop windows are real glass that shatters when shot (and can then be climbed through).
// Built once, the first time it is chosen, from its own textures (layers 21+ of a second texture array) and a lighting
// pass baked into the vertex colours (ceiling lamps per room, contact shadows), so it costs no more per frame than
// the village.
const ML = { TILE: 21, WTILE: 22, HEX: 23, TIN: 24, PAINT: 25, FBRICK: 26, ASPH: 27, SLAB: 28, PARQ: 29, GOODS0: 30, GOODS1: 31, GOODS2: 32, GOODS3: 33,
  SIGNS: 34, LABELS: 35, POSTERS: 36, DOOR: 37, LINO: 38, METAL: 39, CARTON: 40, CANS0: 41, CANS1: 42, BOX0: 43, BOX1: 44, JARS: 45, LIDS: 46, PRICE: 47, SIGNS2: 48, AISLES: 49 };
const ML_N = 50;
// a small seeded generator: the store is laid out the same on every phone (collision must match online)
function mktRng(s) { return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---- textures ----
function mktCanvas(draw) { const c = makeCanvas(TS), g = c.getContext('2d'); draw(g, c); return c; }
// per-pixel pass over a drawn canvas: fn(x, y, rgba[0..1]) edits in place
function mktPost(c, fn) {
  const g = c.getContext('2d'), im = g.getImageData(0, 0, TS, TS), d = im.data, o = [0, 0, 0, 1];
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    const i = (y * TS + x) * 4; o[0] = d[i] / 255; o[1] = d[i + 1] / 255; o[2] = d[i + 2] / 255; o[3] = d[i + 3] / 255;
    fn(x, y, o); d[i] = clamp(o[0], 0, 1) * 255; d[i + 1] = clamp(o[1], 0, 1) * 255; d[i + 2] = clamp(o[2], 0, 1) * 255; d[i + 3] = clamp(o[3], 0, 1) * 255;
  }
  g.putImageData(im, 0, 0); return c;
}
const mkGrain = (o, x, y, a = 0.12, b = 0.06) => { const k = 1 + (N(1, x, y) - 0.5) * a + (N(2, x, y) - 0.5) * b; o[0] *= k; o[1] *= k; o[2] *= k; };
function mktTextures(R) {
  const T = {};
  // TILE: the sales floor, 60 cm polished cream-beige tiles with fine, slightly darker grout (alpha = gloss: the
  // glazed face is mirror-smooth, the grout and the scuffed walkways are matte). Each tile has its own shade and a soft
  // cloudy veining, like a fired ceramic tile; no two in a row look alike.
  T[ML.TILE] = mktPost(mktCanvas(g => {
    const s = 256;
    g.fillStyle = 'rgb(150,142,128)'; g.fillRect(0, 0, TS, TS);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const v = (R() - 0.5) * 10, w = (R() - 0.5) * 4;
      g.fillStyle = `rgb(${214 + v + w | 0},${205 + v | 0},${184 + v - w | 0})`; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      // clouds and fine speckle in the glaze
      for (let k = 0; k < 26; k++) { const x = i * s + 2 + R() * (s - 4), y = j * s + 2 + R() * (s - 4), r = 18 + R() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r), dk = R() < 0.5;
        gr.addColorStop(0, dk ? `rgba(160,146,122,${0.05 + R() * 0.06})` : `rgba(240,234,220,${0.05 + R() * 0.07})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.save(); g.beginPath(); g.rect(i * s + 2, j * s + 2, s - 4, s - 4); g.clip(); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
      for (let k = 0; k < 420; k++) { g.fillStyle = R() < 0.6 ? `rgba(120,108,90,${R() * 0.22})` : `rgba(250,246,236,${R() * 0.3})`; const r = R() * 1.6 + 0.4; g.fillRect(i * s + 3 + R() * (s - 6), j * s + 3 + R() * (s - 6), r, r); }
      // a faint bevel: lighter top-left edge, darker bottom-right
      g.fillStyle = 'rgba(255,252,244,0.25)'; g.fillRect(i * s + 2, j * s + 2, s - 4, 2); g.fillRect(i * s + 2, j * s + 2, 2, s - 4);
      g.fillStyle = 'rgba(90,80,66,0.18)'; g.fillRect(i * s + 2, j * s + s - 4, s - 4, 2); g.fillRect(i * s + s - 4, j * s + 2, 2, s - 4);
    }
  }), (x, y, o) => { mkGrain(o, x, y, 0.04, 0.03); const gx = x % 256, gy = y % 256, grout = gx < 2 || gx > 253 || gy < 2 || gy > 253;
    const wear = smooth(clamp((N(0, x * 0.7, y * 0.7) - 0.5) * 2.2, 0, 1)); o[3] = grout ? 0.15 : 1.0 - wear * 0.35; });
  // WTILE: white glazed 3x6 inch wall tiles (restrooms, butcher's room, wainscot)
  T[ML.WTILE] = mktPost(mktCanvas(g => {
    g.fillStyle = '#9a968c'; g.fillRect(0, 0, TS, TS);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
      const x = c * 128 + (r & 1) * 64, y = r * 64, v = R() * 12;
      const gr = g.createLinearGradient(x, y, x, y + 64); gr.addColorStop(0, `rgb(${246 - v},${244 - v},${236 - v})`); gr.addColorStop(1, `rgb(${226 - v},${223 - v},${214 - v})`);
      g.fillStyle = gr; g.beginPath(); g.roundRect(x + 3, y + 3, 122, 58, 5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x + 8, y + 6, 110, 3);
    }
  }), (x, y, o) => { mkGrain(o, x, y, 0.05, 0.03); o[3] = 1; });
  // HEX: restroom floor, white hexagon mosaic with a black border band and little black flowers
  T[ML.HEX] = mktPost(mktCanvas(g => {
    g.fillStyle = '#6d6a64'; g.fillRect(0, 0, TS, TS);
    const r = 16, w = r * Math.sqrt(3);
    for (let row = -1; row < TS / (r * 1.5) + 1; row++) for (let col = -1; col < TS / w + 1; col++) {
      const cx = col * w + (row & 1) * w / 2, cy = row * r * 1.5, flower = ((row % 4 + 4) % 4 === 1 && (col % 3 + 3) % 3 === 1) || ((row % 4 + 4) % 4 === 3 && (col % 3 + 3) % 3 === 0);
      g.fillStyle = flower ? '#262626' : `rgb(${236 - R() * 14 | 0},${234 - R() * 14 | 0},${226 - R() * 14 | 0})`;
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3; g.lineTo(cx + Math.cos(a) * (r - 1.6), cy + Math.sin(a) * (r - 1.6)); } g.fill();
    }
  }), (x, y, o) => { mkGrain(o, x, y, 0.06, 0.03); o[3] = 0.9; });
  // TIN: pressed-tin ceiling panels, cream paint, embossed square-in-circle pattern lit from one side
  T[ML.TIN] = mktPost(mktCanvas(g => {
    g.fillStyle = '#d9d0b8'; g.fillRect(0, 0, TS, TS);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const x = i * 256, y = j * 256;
      const emb = (path, hi) => { g.save(); g.lineWidth = 5; g.strokeStyle = hi ? 'rgba(255,252,240,0.85)' : 'rgba(110,100,80,0.7)'; g.translate(hi ? -1.5 : 1.5, hi ? -1.5 : 1.5); path(); g.stroke(); g.restore(); };
      const sq = (m) => () => { g.beginPath(); g.rect(x + m, y + m, 256 - 2 * m, 256 - 2 * m); };
      const ci = (rr) => () => { g.beginPath(); g.arc(x + 128, y + 128, rr, 0, TAU); };
      const dm = () => { g.beginPath(); g.moveTo(x + 128, y + 40); g.lineTo(x + 216, y + 128); g.lineTo(x + 128, y + 216); g.lineTo(x + 40, y + 128); g.closePath(); };
      for (const p of [sq(6), sq(22), ci(86), ci(46), dm]) { emb(p, true); emb(p, false); }
      for (const [a, b] of [[30, 30], [226, 30], [30, 226], [226, 226]]) { g.fillStyle = 'rgba(255,250,235,0.9)'; g.beginPath(); g.arc(x + a - 1, y + b - 1, 7, 0, TAU); g.fill(); g.fillStyle = 'rgba(120,108,88,0.6)'; g.beginPath(); g.arc(x + a + 2, y + b + 2, 6, 0, TAU); g.fill(); }
    }
  }), (x, y, o) => { mkGrain(o, x, y, 0.08, 0.04); const st = smooth(clamp((N(0, x, y) - 0.6) * 3, 0, 1)) * 0.18; o[0] *= 1 - st * 0.4; o[1] *= 1 - st * 0.5; o[2] *= 1 - st * 0.8; o[3] = 0.6; });
  // PAINT: smooth painted plaster (white; tinted per room by the vertex colour), faint roller marks, a few chips
  T[ML.PAINT] = genTex((x, y, o) => {
    const t = 0.86 + (N(1, x, y) - 0.5) * 0.05 + (N(2, x * 0.3, y * 2) - 0.5) * 0.03;
    o[0] = t; o[1] = t * 0.985; o[2] = t * 0.955;
    const chip = N(2, x, y, 1, 91, 17) > 0.86 ? 0.82 : 1; o[0] *= chip; o[1] *= chip; o[2] *= chip;
    const dirt = smooth(clamp((N(0, x, y) - 0.62) * 3, 0, 1)) * 0.1; o[0] -= dirt; o[1] -= dirt; o[2] -= dirt * 1.1; o[3] = 0.55;
  });
  // FBRICK: the store's red face brick, running bond, light mortar, a little soot near the top
  T[ML.FBRICK] = genTex((x, y, o) => {
    const h = 26, w = 80, row = Math.floor(y / h), off = (row % 2) * w / 2, cx = Math.floor((x + off) / w);
    const fx = ((x + off) % w) / w, fy = (y % h) / h, r = hash2(cx & 255, row & 255, 3);
    const e = Math.min(Math.min(fx, 1 - fx) * w / h, Math.min(fy, 1 - fy)), br = smooth(clamp(e * 11 - 0.7, 0, 1));
    o[0] = 0.46 + r * 0.14; o[1] = 0.2 + r * 0.06; o[2] = 0.14 + r * 0.04;
    if (hash2(cx & 255, row & 255, 9) > 0.9) { o[0] *= 0.7; o[1] *= 0.75; o[2] *= 0.8; }
    const k = 0.84 + N(2, x, y) * 0.3; o[0] *= k; o[1] *= k; o[2] *= k;
    mixc(o, [0.66, 0.63, 0.57], 1 - br, o); o[3] = 0.4 + br * 0.4;
  });
  // ASPH: parking-lot asphalt with aggregate and tar patches
  T[ML.ASPH] = genTex((x, y, o) => {
    const t = 0.2 + N(1, x, y) * 0.06 + (N(2, x * 2, y * 2, 1, 7, 3) > 0.7 ? 0.08 : 0);
    o[0] = t; o[1] = t * 0.98; o[2] = t * 0.95;
    const tar = smooth(clamp((N(3, x, y) - 0.62) * 4, 0, 1)); mixc(o, [0.09, 0.09, 0.09], tar * 0.7, o);
    const oil = smooth(clamp((N(0, x, y, 1, 50, 20) - 0.7) * 4, 0, 1)); mixc(o, [0.1, 0.1, 0.11], oil * 0.5, o); o[3] = 0.3 + tar * 0.5;
  });
  // SLAB: sidewalk / dock concrete slabs with tooled joints and a broom finish
  T[ML.SLAB] = genTex((x, y, o) => {
    const t = 0.6 + N(1, x, y) * 0.08 + N(2, x, y * 0.2) * 0.04;
    o[0] = t; o[1] = t * 0.98; o[2] = t * 0.94;
    const ex = Math.min(x, TS - 1 - x), ey = Math.min(y, TS - 1 - y), j = Math.min(ex, ey);
    if (j < 5) { const k = j < 2 ? 0.45 : 0.8; o[0] *= k; o[1] *= k; o[2] *= k; } else if (j < 14) { const k = 1.04; o[0] *= k; o[1] *= k; o[2] *= k; }
    const st = smooth(clamp((N(0, x, y) - 0.55) * 3, 0, 1)); mixc(o, [0.38, 0.36, 0.33], st * 0.35, o);
    const crack = Math.abs(N(3, x, y) - 0.5) < 0.005 ? 0.55 : 1; o[0] *= crack; o[1] *= crack; o[2] *= crack; o[3] = 0.25;
  });
  // PARQ: oak strip flooring for the offices (varnished)
  T[ML.PARQ] = genTex((x, y, o) => {
    const bh = 42, b = Math.floor(y / bh), fy = (y % bh) / bh, r = hash2(b, 31, 5), seg = Math.floor((x + r * 400) / 210);
    const g = N(2, x, y * 0.1, 1, 0, b * 70), t = 0.42 + r * 0.08 + hash2(seg & 255, b, 7) * 0.07;
    o[0] = t * 1.12; o[1] = t * 0.8; o[2] = t * 0.5;
    const k = 0.78 + g * 0.38; o[0] *= k; o[1] *= k; o[2] *= k;
    const gap = (fy < 0.05 || ((x + r * 400) % 210) < 2.5) ? 0.4 : 1; o[0] *= gap; o[1] *= gap; o[2] *= gap; o[3] = gap < 1 ? 0.3 : 0.9;
  });
  // LINO: red and cream linoleum squares (staff rooms)
  T[ML.LINO] = mktPost(mktCanvas(g => {
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) & 1 ? '#8e3027' : '#d8c9a6'; g.fillRect(i * 64, j * 64, 64, 64); }
    g.strokeStyle = 'rgba(40,30,25,0.6)'; g.lineWidth = 1.5; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, TS); g.stroke(); g.beginPath(); g.moveTo(0, k * 64); g.lineTo(TS, k * 64); g.stroke(); }
  }), (x, y, o) => { mkGrain(o, x, y, 0.1, 0.06); o[3] = 0.8 - smooth(clamp((N(0, x, y) - 0.5) * 2, 0, 1)) * 0.4; });
  // METAL: enamelled / painted sheet metal (coolers, lockers, stall partitions): tinted by vertex colour, light wear
  T[ML.METAL] = genTex((x, y, o) => {
    const t = 0.88 + (N(1, x, y) - 0.5) * 0.04; o[0] = t; o[1] = t; o[2] = t;
    const sc = N(2, x * 4, y * 0.3, 1, 11, 3) > 0.8 ? 0.93 : 1; o[0] *= sc; o[1] *= sc; o[2] *= sc;
    const chip = smooth(clamp((N(0, x, y, 1, 33, 9) - 0.7) * 5, 0, 1)); mixc(o, [0.3, 0.29, 0.28], chip * 0.6, o); o[3] = 0.95 - chip * 0.6;
  });
  // GOODS 0..3: what stands on the shelves, two 0.5 m rows per texture (ts 1 m): cans, boxes, bottles and jars, bags
  const goods = (kind) => mktCanvas(g => {
    for (let row = 0; row < 2; row++) {
      const y0 = row * 256, base = y0 + 250;
      const bk = g.createLinearGradient(0, y0, 0, y0 + 256); bk.addColorStop(0, '#2a241e'); bk.addColorStop(1, '#4a3c2e'); g.fillStyle = bk; g.fillRect(0, y0, TS, 256);
      g.fillStyle = '#7a6550'; g.fillRect(0, y0 + 248, TS, 8);   // shelf lip
      let x = 2;
      while (x < TS - 2) {
        const pal = [['#b8332b', '#f2e6c8'], ['#2f5f8a', '#f0e8d0'], ['#e0b13c', '#7a2a1a'], ['#3d7a3a', '#f2ead2'], ['#c76b2a', '#2a2a2a'], ['#7a2f5a', '#efe2c0'], ['#e8e1cc', '#b8332b'], ['#2a2a2a', '#e0b13c'], ['#8a6a3a', '#f0e0c0']][Math.floor(R() * 9)];
        const n = 2 + Math.floor(R() * 4);
        for (let k = 0; k < n && x < TS - 2; k++) {
          if (kind === 0) {        // cans: labelled cylinders, a band of text-like marks, bright rim
            const w = 34 + (R() < 0.3 ? 10 : 0), h = 120 + R() * 30; if (x + w > TS - 2) break;
            const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)');
            g.fillStyle = '#9a9a98'; g.fillRect(x, base - h - 6, w - 2, h + 6);
            g.fillStyle = pal[0]; g.fillRect(x, base - h + 8, w - 2, h - 22);
            g.fillStyle = pal[1]; g.fillRect(x, base - h * 0.62, w - 2, h * 0.24);
            g.fillStyle = pal[0]; for (let q = 0; q < 3; q++) g.fillRect(x + 5 + R() * 6, base - h * 0.58 + q * 9, w * 0.5 + R() * 8, 3);
            g.fillStyle = gr; g.fillRect(x, base - h - 6, w - 2, h + 6); x += w;
          } else if (kind === 1) { // boxes: cereal, soap, crackers: tall printed cartons with a big panel and a title bar
            const w = 52 + R() * 30, h = 150 + R() * 80; if (x + w > TS - 2) break;
            g.fillStyle = pal[0]; g.fillRect(x, base - h, w - 3, h);
            g.fillStyle = pal[1]; g.fillRect(x + 4, base - h + 10, w - 11, 22); g.beginPath(); g.arc(x + w / 2, base - h * 0.45, w * 0.28, 0, TAU); g.fill();
            g.fillStyle = pal[0]; g.fillRect(x + 8, base - h + 16, (w - 20) * (0.5 + R() * 0.5), 9);
            g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x + w - 9, base - h, 6, h); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x, base - h, 5, h); x += w;
          } else if (kind === 2) { // bottles and jars: glass with coloured contents, caps, paper labels
            const jar = R() < 0.5, w = jar ? 44 : 30, h = jar ? 100 + R() * 30 : 170 + R() * 40; if (x + w > TS - 2) break;
            const liq = ['#e8e4dc', '#a33a1e', '#d8a030', '#5a2a10', '#3a5a2a', '#c94040'][Math.floor(R() * 6)];
            g.fillStyle = liq; if (jar) g.fillRect(x + 2, base - h + 14, w - 6, h - 14); else { g.fillRect(x + 3, base - h * 0.72, w - 8, h * 0.72); g.fillRect(x + w / 2 - 6, base - h, 10, h * 0.3); }
            g.fillStyle = jar ? '#b8b0a0' : pal[0]; g.fillRect(jar ? x + 2 : x + w / 2 - 7, base - h, jar ? w - 6 : 12, jar ? 14 : 12);
            g.fillStyle = pal[1]; g.fillRect(x + 3, base - h * (jar ? 0.6 : 0.45), w - 8, h * 0.25);
            g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 6, base - h * 0.7, 3, h * 0.6); x += w;
          } else {                 // bags and tins: flour sacks, coffee tins, tea caddies
            const bag = R() < 0.5, w = bag ? 64 : 40, h = bag ? 130 + R() * 40 : 90 + R() * 30; if (x + w > TS - 2) break;
            if (bag) { g.fillStyle = '#e6dcc0'; g.beginPath(); g.moveTo(x + 4, base); g.lineTo(x + 2, base - h + 18); g.quadraticCurveTo(x + w / 2, base - h - 10, x + w - 4, base - h + 18); g.lineTo(x + w - 6, base); g.fill();
              g.fillStyle = pal[0]; g.fillRect(x + 10, base - h * 0.62, w - 22, h * 0.32); g.fillStyle = pal[1]; g.fillRect(x + 14, base - h * 0.55, w - 30, 8); }
            else { g.fillStyle = pal[0]; g.fillRect(x, base - h, w - 3, h); g.fillStyle = '#c8b070'; g.fillRect(x, base - h, w - 3, 8); g.fillStyle = pal[1]; g.fillRect(x + 4, base - h * 0.6, w - 11, h * 0.3); }
            g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + w - 8, base - h, 5, h); x += w;
          }
        }
        x += R() < 0.15 ? 14 : 3;
      }
      // price ticket strip on the shelf lip
      for (let q = 0; q < 5; q++) { g.fillStyle = '#f4efe0'; g.fillRect(20 + q * 100 + R() * 30, y0 + 249, 26, 7); }
    }
  });
  for (let k = 0; k < 4; k++) T[ML.GOODS0 + k] = mktPost(goods(k), (x, y, o) => { mkGrain(o, x, y, 0.08, 0.04); o[3] = 0.7; });
  // SIGNS: eight 512x64 strips — painted signboards (store name, departments, exit)
  T[ML.SIGNS] = mktCanvas(g => {
    const S = [['LIBERTY SUPER MARKET', '#8e1b1b', '#fff4dc'], ['MEATS  ·  POULTRY  ·  FISH', '#f1e8d0', '#7a1c14'], ['FRESH FRUITS & VEGETABLES', '#2f5a30', '#f3ecd2'], ['DAIRY  ·  EGGS  ·  BUTTER', '#f3ecd8', '#22406a'],
      ['GROCERIES', '#22406a', '#f3e6c4'], ['BAKERY  ·  BREAD', '#7a4a20', '#f6e8c8'], ['EMPLOYEES ONLY', '#2e3a2e', '#f0e6c8'], ['EXIT', '#a01818', '#ffffff']];
    S.forEach(([t, bg, fg], i) => {
      const y = i * 64; g.fillStyle = bg; g.fillRect(0, y, TS, 64);
      g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(5, y + 5, TS - 10, 54);
      g.fillStyle = fg; let fs = 40; g.font = `bold ${fs}px Georgia, 'DejaVu Serif', serif`; while (g.measureText(t).width > TS - 34) { fs -= 1; g.font = `bold ${fs}px Georgia, 'DejaVu Serif', serif`; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, TS / 2, y + 34);
    });
  });
  // LABELS: sixteen 256x64 plates — door signs, aisle numbers, checkout lanes, notices
  T[ML.LABELS] = mktCanvas(g => {
    const S = ['MANAGER', 'ACCOUNTING', 'CASH ROOM', 'MEN', 'WOMEN', 'STOCK ROOM', 'COLD STORAGE', 'FREEZER', 'LOCKERS', 'JANITOR', 'AISLE 1', 'AISLE 2', 'AISLE 3', 'CHECK OUT', 'NO SMOKING', 'PRIVATE'];
    S.forEach((t, i) => {
      const x = (i & 1) * 256, y = (i >> 1) * 64, dark = i >= 10 && i <= 13;
      g.fillStyle = dark ? '#22406a' : '#e9e0c6'; g.fillRect(x, y, 256, 64);
      g.strokeStyle = dark ? '#e9dcb0' : '#3a3226'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 248, 56);
      g.fillStyle = dark ? '#f3e8c8' : '#2a2018'; let fs = 32; g.font = `bold ${fs}px Georgia, 'DejaVu Serif', serif`; while (g.measureText(t).width > 228) { fs--; g.font = `bold ${fs}px Georgia, 'DejaVu Serif', serif`; }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 128, y + 34);
    });
  });
  // POSTERS: four home-front posters of the time (2x2), our own drawings: war bonds, rationing, victory gardens, loose lips
  T[ML.POSTERS] = mktCanvas(g => {
    const P = (i, bg, draw) => { const x = (i & 1) * 256, y = (i >> 1) * 256; g.save(); g.translate(x, y); g.fillStyle = bg; g.fillRect(0, 0, 256, 256); draw(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 252); g.restore(); };
    const txt = (t, y, fs, col, font = 'Georgia, serif') => { g.fillStyle = col; g.font = `bold ${fs}px ${font}`; let f = fs; while (g.measureText(t).width > 232) { f--; g.font = `bold ${f}px ${font}`; } g.textAlign = 'center'; g.fillText(t, 128, y); };
    P(0, '#e9dfc4', () => { for (let k = 0; k < 7; k++) { g.fillStyle = k & 1 ? '#f2ead6' : '#a8201a'; g.fillRect(0, 120 + k * 12, 256, 12); } g.fillStyle = '#1f3a6a'; g.fillRect(0, 108, 110, 50);
      for (let k = 0; k < 12; k++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(12 + (k % 6) * 17, 120 + Math.floor(k / 6) * 22, 3, 0, TAU); g.fill(); }
      txt('BUY', 52, 44, '#1f3a6a'); txt('WAR BONDS', 96, 40, '#a8201a'); txt('BACK THE ATTACK!', 232, 22, '#1f3a6a'); });
    P(1, '#d8c79a', () => { g.fillStyle = '#5a3a1a'; g.beginPath(); g.ellipse(128, 130, 70, 46, 0, 0, TAU); g.fill(); g.fillStyle = '#e8d8a8'; g.beginPath(); g.ellipse(128, 124, 58, 34, 0, 0, TAU); g.fill();
      g.fillStyle = '#a8201a'; for (let k = 0; k < 3; k++) g.fillRect(84 + k * 30, 108, 20, 26);
      txt('DO WITH LESS', 48, 32, '#7a1c14'); txt('SO THEY\'LL HAVE ENOUGH!', 210, 20, '#2a2a2a'); txt('RATIONING GIVES YOU YOUR FAIR SHARE', 238, 13, '#2a2a2a'); });
    P(2, '#cfe0c0', () => { g.fillStyle = '#6a4a2a'; g.fillRect(0, 160, 256, 96); for (let k = 0; k < 5; k++) { g.fillStyle = '#2f6a2a'; g.beginPath(); g.arc(30 + k * 49, 158, 22, PI, 0); g.fill(); g.fillStyle = '#c0301a'; g.beginPath(); g.arc(30 + k * 49, 150, 7, 0, TAU); g.fill(); }
      g.fillStyle = '#e8b020'; g.beginPath(); g.arc(200, 70, 26, 0, TAU); g.fill(); txt('PLANT A', 50, 30, '#2a4a1a'); txt('VICTORY GARDEN', 92, 30, '#2a4a1a'); txt('OUR FOOD IS FIGHTING', 222, 20, '#f2ead6'); });
    P(3, '#22303e', () => { g.fillStyle = '#4a5a68'; g.beginPath(); g.moveTo(20, 170); g.lineTo(236, 170); g.lineTo(210, 200); g.lineTo(46, 200); g.closePath(); g.fill(); g.fillRect(100, 140, 50, 30); g.fillRect(118, 118, 10, 22);
      g.fillStyle = '#1a2028'; g.fillRect(0, 200, 256, 56); g.strokeStyle = '#d8e4ea'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(10 + k * 44, 214); g.quadraticCurveTo(32 + k * 44, 206, 54 + k * 44, 214); g.stroke(); }
      txt('LOOSE LIPS', 56, 38, '#f2d24a'); txt('MIGHT SINK SHIPS', 96, 28, '#f2ead6'); txt('LOOSE TALK COSTS LIVES', 244, 16, '#f2d24a'); });
  });
  // DOOR: a five-panel door face mapped 0..1 across and 0..1 down (stiles, rails, raised panels, kick plate)
  T[ML.DOOR] = mktPost(mktCanvas(g => {
    g.fillStyle = '#d8d6d2'; g.fillRect(0, 0, TS, TS);
    for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(40,36,30,${R() * 0.1})`; g.fillRect(R() * TS, 0, 1 + R() * 3, TS); }
    const pan = (x, y, w, h) => { g.fillStyle = 'rgba(40,36,30,0.45)'; g.fillRect(x, y, w, h); g.fillStyle = '#cfccc6'; g.fillRect(x + 6, y + 6, w - 12, h - 12);
      g.fillStyle = 'rgba(255,240,210,0.25)'; g.fillRect(x + 6, y + 6, w - 12, 4); g.fillRect(x + 6, y + 6, 4, h - 12); g.fillStyle = 'rgba(40,24,10,0.3)'; g.fillRect(x + 6, y + h - 10, w - 12, 4); g.fillRect(x + w - 10, y + 6, 4, h - 12); };
    pan(70, 40, 372, 70); for (let k = 0; k < 3; k++) pan(70, 140 + k * 90, 372, 70);
    g.fillStyle = '#9a9690'; g.fillRect(20, 440, 472, 60); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(20, 440, 472, 4);
  }), (x, y, o) => { mkGrain(o, x, y, 0.08, 0.05); o[3] = 0.75; });
  // CARTON: four faces of shipping cartons (2x2 of 256 px = 30 cm at the stores' scale): kraft board, tape, stencilled names
  T[ML.CARTON] = mktPost(mktCanvas(g => {
    const names = [['PUFFED WHEAT', '24 PKGS'], ['CANNED PEACHES', 'THIS SIDE UP'], ['SOAP FLAKES', 'KEEP DRY'], ['EVAPORATED MILK', '48 CANS']];
    names.forEach(([a, b], i) => {
      const x = (i & 1) * 256, y = (i >> 1) * 256;
      g.fillStyle = ['#b48a5a', '#a9804f', '#bc956a', '#a57c4c'][i]; g.fillRect(x, y, 256, 256);
      g.fillStyle = 'rgba(70,45,20,0.35)'; g.fillRect(x, y, 256, 5); g.fillRect(x, y + 251, 256, 5); g.fillRect(x, y, 5, 256); g.fillRect(x + 251, y, 5, 256);
      g.fillStyle = 'rgba(210,180,120,0.55)'; g.fillRect(x + 108, y, 40, 256);
      g.fillStyle = i === 1 ? '#7a1c14' : '#2a2a3a'; g.textAlign = 'center'; g.font = "bold 26px Georgia, 'DejaVu Serif', serif"; let fs = 26; while (g.measureText(a).width > 220) { fs--; g.font = `bold ${fs}px Georgia, 'DejaVu Serif', serif`; }
      g.fillText(a, x + 128, y + 110); g.font = "bold 16px Georgia, 'DejaVu Serif', serif"; g.fillText(b, x + 128, y + 150);
      if (i === 1) { g.strokeStyle = '#7a1c14'; g.lineWidth = 5; for (const dx of [-30, 30]) { g.beginPath(); g.moveTo(x + 128 + dx, y + 230); g.lineTo(x + 128 + dx, y + 180); g.moveTo(x + 116 + dx, y + 194); g.lineTo(x + 128 + dx, y + 180); g.lineTo(x + 140 + dx, y + 194); g.stroke(); } }
    });
  }), (x, y, o) => { mkGrain(o, x, y, 0.1, 0.06); o[3] = 0.5; });
  mktGoodsTextures(R, T);
  return T;
}
// a second texture array: the game's own 21 layers copied on the GPU, then the store's layers
function mktTexArray(canvases) {
  const n = ML_N, base = 21, size = TS, levels = Math.floor(Math.log2(size)) + 1;
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.SRGB8_ALPHA8, size, size, n);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
  for (let i = 0; i < base; i++) { gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, MKT.baseTex, 0, i); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 0, 0, size, size); }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.deleteFramebuffer(fb);
  for (let i = base; i < n; i++) if (canvases[i]) gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, canvases[i]);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
  const ext = gl.getExtension('EXT_texture_filter_anisotropic');
  if (ext) gl.texParameterf(gl.TEXTURE_2D_ARRAY, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  return t;
}
