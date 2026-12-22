// ---- the store, built ----
const MKT = { on: false, ready: false, tex: null, baseTex: null, doors: [], panes: [], lamps: [], rooms: [], fans: [], glass: null, glassDirty: true, near: null, ver: 0 };
const MK = { FY: 0.15, CS: 5.6, CB: 3.45, UY: 3.75, CU: 6.6, CP: 3.9, SZ: 10, Z1: 26 };   // floor, sales ceiling, back ground ceiling, upper floor, upper ceiling, butcher ceiling; SZ: how much deeper the sales hall was made (its front wall at Z1)
const mc = (h, k = 1) => { const c = hexLin(h); return [c[0] * k, c[1] * k, c[2] * k]; };
function mktGeometry(R) {
  const { FY, CS, CB, UY, CU, CP, SZ } = MK;
  const G = new Geo(), GE = new Geo(), B = [], doors = [], panes = [], lamps = [], fans = [], panesExtra = [], hum = [];
  // the things in front of the store were laid out for a hall 10 m shallower: they are built there and moved forward together
  const mark = () => [G.v.length, GE.v.length, B.length];
  const shiftSince = (mk, dz) => { for (const [g, i0] of [[G, mk[0]], [GE, mk[1]]]) for (let i = i0; i < g.v.length; i += VSTRIDE) g.v[i + 2] += dz; for (let i = mk[2]; i < B.length; i++) { B[i].min[2] += dz; B[i].max[2] += dz; } };
  const rr = (a, b) => a + (b - a) * R(), rp = (arr) => arr[Math.floor(R() * arr.length)];
  const col = (x0, y0, z0, x1, y1, z1, mat, f = {}) => { const b = Object.assign({ min: [Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)], max: [Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)], mat }, f); B.push(b); return b; };
  const colM = (m, x0, y0, z0, x1, y1, z1, mat, f = {}) => {
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) { const p = m4xf(m, [x, y, z]); for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i]); mx[i] = Math.max(mx[i], p[i]); } }
    return col(mn[0], mn[1], mn[2], mx[0], mx[1], mx[2], mat, f);
  };
  // a box whose big faces are cut into <= seg metre patches (so the baked light has vertices to live on)
  const tbox = (x0, y0, z0, x1, y1, z1, o, seg = 1.0, g = G) => {
    if (x1 - x0 < 1e-4 || y1 - y0 < 1e-4 || z1 - z0 < 1e-4) return;
    const nx = Math.max(1, Math.ceil((x1 - x0) / seg - 0.01)), ny = Math.max(1, Math.ceil((y1 - y0) / seg - 0.01)), nz = Math.max(1, Math.ceil((z1 - z0) / seg - 0.01)), sk0 = o.skip || {};
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      const sk = { left: i > 0 || sk0.left, right: i < nx - 1 || sk0.right, bottom: j > 0 || sk0.bottom, top: j < ny - 1 || sk0.top, back: k > 0 || sk0.back, front: k < nz - 1 || sk0.front };
      if (sk.left && sk.right && sk.bottom && sk.top && sk.back && sk.front) continue;
      g.box(x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, z0 + (z1 - z0) * k / nz, x0 + (x1 - x0) * (i + 1) / nx, y0 + (y1 - y0) * (j + 1) / ny, z0 + (z1 - z0) * (k + 1) / nz, Object.assign({}, o, { skip: sk }));
    }
  };
  const box = (x0, y0, z0, x1, y1, z1, l, c, ts = 1, o = {}) => G.box(x0, y0, z0, x1, y1, z1, Object.assign({ l, c, ts }, o));
  const solid = (x0, y0, z0, x1, y1, z1, mat, l, c, ts = 1, o = {}, f = {}) => { (o.seg ? tbox : (a, b, cc, d, e, ff, oo) => G.box(a, b, cc, d, e, ff, oo))(x0, y0, z0, x1, y1, z1, Object.assign({ l, c, ts }, o), o.seg); return col(x0, y0, z0, x1, y1, z1, mat, f); };
  // ---- walls: a wall is two half-thickness skins (each face its own finish), cut by openings ----
  // ax 'x': runs along x from a0 to a1, between z = c0 (side A) and c1 (side B); ax 'z' runs along z between x = c0 (A) and c1 (B)
  // side = {l, c, ts, wain: {h, l, c, ts}}; op = {a, b, bands: [[lo, hi], ...], kind: 'door'|'win'|'open', frame}
  const P3 = (ax, a, y, c) => ax === 'x' ? [a, y, c] : [c, y, a];
  const wall = (ax, a0, a1, c0, c1, y0, y1, ops, sA, sB, f = {}) => {
    const cm = (c0 + c1) / 2;
    const skin = (a, b, ya, yb, s, ca, cb, inner) => {
      if (b - a < 1e-3 || yb - ya < 1e-3) return;
      const pieces = [];
      if (s.wain && ya < s.wain.h && yb > s.wain.h) { pieces.push([ya, s.wain.h, s.wain]); pieces.push([s.wain.h, yb, s]); } else pieces.push([ya, yb, s.wain && yb <= s.wain.h + 1e-4 ? s.wain : s]);
      for (const [p0, p1, m] of pieces) {
        const A = P3(ax, a, p0, ca), Bq = P3(ax, b, p1, cb), sk = {};
        if (ax === 'x') { if (inner === 'B') sk.front = true; else sk.back = true; } else { if (inner === 'B') sk.right = true; else sk.left = true; }
        tbox(Math.min(A[0], Bq[0]), p0, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), p1, Math.max(A[2], Bq[2]), { l: m.l, c: m.c, ts: m.ts || 1, skip: sk }, f.seg || 1.0);
      }
      // a chair rail where the wainscot meets the paint
      if (s.wain && ya < s.wain.h && yb > s.wain.h && s.rail !== false) { const out = (inner === 'B' ? -1 : 1) * 0.025, cc = inner === 'B' ? ca : cb;
        const A = P3(ax, a, s.wain.h - 0.04, cc), Bq = P3(ax, b, s.wain.h + 0.03, cc + out);
        G.box(Math.min(A[0], Bq[0]), s.wain.h - 0.04, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), s.wain.h + 0.03, Math.max(A[2], Bq[2]), { l: s.railL ?? L.PLANK, c: s.railC || mc(0x5a4030), ts: 1 }); }
    };
    const piece = (a, b, ya, yb) => {
      if (b - a < 1e-3 || yb - ya < 1e-3) return;
      skin(a, b, ya, yb, sA, c0, cm, 'B'); skin(a, b, ya, yb, sB, cm, c1, 'A');
      const A = P3(ax, a, ya, c0), Bq = P3(ax, b, yb, c1);
      col(Math.min(A[0], Bq[0]), ya, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), yb, Math.max(A[2], Bq[2]), f.mat || 'stone', f.flags ? Object.assign({}, f.flags) : {});
    };
    const L0 = ops.slice().sort((p, q) => p.a - q.a); let s = a0;
    for (const o of L0) {
      if (o.a > s) piece(s, o.a, y0, y1);
      const bands = o.bands || [[o.lo, o.hi]]; let y = y0;
      for (const [lo, hi] of bands) { if (lo > y) piece(o.a, o.b, y, lo); y = hi; }
      if (y < y1) piece(o.a, o.b, y, y1);
      // casings / frames on both faces, a sill under windows
      if (o.frame !== false) for (const [lo, hi] of bands) {
        const fl = o.frameL ?? L.PLANK, fc = o.frameC || mc(0x4a3626), w = 0.09, t = 0.03;
        for (const [cc, dir] of [[c0, -1], [c1, 1]]) {
          const z0 = cc, z1 = cc + dir * t, zz0 = Math.min(z0, z1), zz1 = Math.max(z0, z1);
          const bx = (xa, ya, xb, yb) => { const A = P3(ax, xa, ya, zz0), Bq = P3(ax, xb, yb, zz1); G.box(Math.min(A[0], Bq[0]), ya, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), yb, Math.max(A[2], Bq[2]), { l: fl, c: fc, ts: 1 }); };
          bx(o.a - w, lo, o.a, hi); bx(o.b, lo, o.b + w, hi); bx(o.a - w, hi, o.b + w, hi + w);
          if (o.kind === 'win') bx(o.a - w * 1.4, lo - 0.05, o.b + w * 1.4, lo);
        }
        if (o.kind === 'win') { const A = P3(ax, o.a, lo - 0.02, c0 - 0.06), Bq = P3(ax, o.b, lo, c1 + 0.06); G.box(Math.min(A[0], Bq[0]), lo - 0.03, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), lo + 0.005, Math.max(A[2], Bq[2]), { l: L.STONE, c: mc(0xd8d0c0), ts: 1 }); }
        if (o.kind === 'win' && o.glass !== false) addGlass(ax, o.a, o.b, lo, hi, cm, o.mull || 0, o.room, o.frost);
      }
      s = o.b;
    }
    if (s < a1) piece(s, a1, y0, y1);
  };
  // glass: panes split by mullions (thin frames), each its own breakable piece with a thin collider
  const addGlass = (ax, a, b, lo, hi, c, mull, room, frost) => {
    const n = Math.max(1, mull || Math.round((b - a) / 1.6)), tr = hi - lo > 2.4 ? lo + (hi - lo) * 0.72 : null;
    const bands = tr ? [[lo, tr], [tr, hi]] : [[lo, hi]];
    for (let i = 0; i < n; i++) for (const [y0, y1] of bands) {
      const pa = a + (b - a) * i / n, pb = a + (b - a) * (i + 1) / n;
      const pane = { id: panes.length, ax, a: pa, b: pb, lo: y0, hi: y1, c, broken: false, frost: !!frost };
      const A = P3(ax, pa, y0, c - 0.02), Bq = P3(ax, pb, y1, c + 0.02);
      pane.box = col(Math.min(A[0], Bq[0]), y0, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), y1, Math.max(A[2], Bq[2]), 'glass', { noBullet: true, pane: pane.id, thin: true });
      panes.push(pane);
      if (i > 0) { const A2 = P3(ax, pa - 0.03, y0, c - 0.04), B2 = P3(ax, pa + 0.03, y1, c + 0.04); G.box(Math.min(A2[0], B2[0]), y0, Math.min(A2[2], B2[2]), Math.max(A2[0], B2[0]), y1, Math.max(A2[2], B2[2]), { l: L.PLANK, c: mc(0x3c3226), ts: 1 }); }
    }
    if (tr) { const A2 = P3(ax, a, tr - 0.04, c - 0.05), B2 = P3(ax, b, tr + 0.04, c + 0.05); G.box(Math.min(A2[0], B2[0]), tr - 0.04, Math.min(A2[2], B2[2]), Math.max(A2[0], B2[0]), tr + 0.04, Math.max(A2[2], B2[2]), { l: L.PLANK, c: mc(0x3c3226), ts: 1 }); }
  };
  // doors: kind 'swing' (one leaf), 'double' (two leaves), 'roll' (roll-up steel shutter); see the doors section for the rest
  const addDoor = (ax, a, b, c, lo, hi, o = {}) => {
    const d = Object.assign({ id: doors.length, kind: 'swing', ax, a, b, c, lo, hi, look: 'oak', state: 0, ang: 0, v: 0, vp: '' }, o);
    doors.push(d); return d;
  };
  const DOP = (a, b, lo = FY, hi = FY + 2.15, extra = {}) => Object.assign({ a, b, bands: [[lo, hi]], kind: 'door' }, extra);
  const WOP = (a, b, lo, hi, extra = {}) => Object.assign({ a, b, bands: [[lo, hi]], kind: 'win' }, extra);
  // finishes
  const BRICK = { l: ML.FBRICK, c: [1, 1, 1], ts: 1.6 };
  const PAINT = (h, k = 1) => ({ l: ML.PAINT, c: mc(h, k), ts: 2 });
  const SALES = { l: ML.PAINT, c: mc(0xf0e6cc), ts: 2, wain: { h: FY + 1.25, l: ML.WTILE, c: mc(0x8fb89a, 0.95), ts: 0.6 }, railC: mc(0x2c4a34) };
  const TILEW = (h = FY + 2.0) => ({ l: ML.PAINT, c: mc(0xeef0ea), ts: 2, wain: { h, l: ML.WTILE, c: [1, 1, 1], ts: 0.6 }, railC: mc(0x30302c) });
  const STOCKW = { l: ML.PAINT, c: mc(0xd6d2c0), ts: 2, wain: { h: FY + 1.3, l: ML.PAINT, c: mc(0x7c8c74), ts: 2 }, rail: false };
  const OFFICE = { l: ML.PAINT, c: mc(0xe6dcc2), ts: 2, wain: { h: FY + 0.95, l: L.FLOOR, c: mc(0xb08860), ts: 1.2 }, railC: mc(0x5a3e28) };
  const OFFICEU = Object.assign({}, OFFICE, { wain: Object.assign({}, OFFICE.wain, { h: UY + 0.95 }) });
  const METALW = { l: ML.METAL, c: mc(0xe8eef0), ts: 1 };

  // ================= ground, lot, sidewalks =================
  const flat = (x0, z0, x1, z1, y, l, c, ts, seg = 0) => { if (seg) { tbox(x0, y - 0.05, z0, x1, y, z1, { l, c, ts, skip: { bottom: true, left: true, right: true, front: true, back: true } }, seg); return; }
    G.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [[x0 / ts, z1 / ts], [x1 / ts, z1 / ts], [x1 / ts, z0 / ts], [x0 / ts, z0 / ts]], c, l); };
  // fields and the town beyond the map's edge
  flat(-160, -160, 160, -40, -0.02, L.GRASS, mc(0xd0d8b8), 3); flat(-160, 46 + SZ, 160, 160, -0.02, L.GRASS, mc(0xd0d8b8), 3);
  flat(-160, -40, -40, 46 + SZ, -0.02, L.GRASS, mc(0xd0d8b8), 3); flat(40, -40, 160, 46 + SZ, -0.02, L.GRASS, mc(0xd0d8b8), 3);
  flat(-40, 19.2 + SZ, 40, 40.5 + SZ, 0, ML.ASPH, [1, 1, 1], 4, 4);                    // parking lot
  flat(-40, 40.5 + SZ, 40, 46 + SZ, 0, ML.ASPH, mc(0xc8c8c8), 4);                      // the street
  flat(-34, -16, -24, 16 + SZ, 0, ML.SLAB, [1, 1, 1], 1.5, 1.5);                 // west alley
  flat(24, -16, 32, 16 + SZ, 0, ML.SLAB, [1, 1, 1], 1.5, 1.5);                   // east walk
  flat(32, -16, 40, 19.2 + SZ, 0, L.GRASS, mc(0xd8e0b8), 3, 2); flat(-40, -16, -34, 19.2 + SZ, 0, ML.SLAB, mc(0xd0ccc4), 1.5, 2);
  flat(-40, -40, 40, -16, 0, ML.SLAB, mc(0xe0dcd4), 1.5, 2);                 // loading yard
  // the front sidewalk, a kerb's height up
  const mkLot = mark();
  tbox(-40, 0, 16, 40, FY, 19.2, { l: ML.SLAB, c: [1, 1, 1], ts: 1.5, skip: { bottom: true, back: true } }, 1.5); col(-40, -0.2, 16, 40, FY, 19.2, 'stone');
  box(-40, 0, 19.2, 40, FY, 19.38, L.CONCRETE, mc(0xd8d4cc), 1, { skip: { bottom: true } }); col(-40, -0.2, 19.2, 40, FY, 19.38, 'stone');
  // parking stalls
  for (const [z0, z1] of [[22.6, 27.6], [31.2, 36.2]]) for (let x = -36; x <= 36; x += 3) G.box(x - 0.06, 0, z0, x + 0.06, 0.012, z1, { l: -1, c: mc(0xe8e4d8, 0.9), skip: { bottom: true } });
  for (const z of [22.6, 36.2]) G.box(-36, 0, z - 0.06, 36, 0.012, z + 0.06, { l: -1, c: mc(0xe8e4d8, 0.9), skip: { bottom: true } });
  // wheel stops
  for (let x = -34.5; x <= 34.5; x += 3) { solid(x - 0.8, 0, 22.75, x + 0.8, 0.14, 22.98, 'stone', L.CONCRETE, mc(0xd0ccc4), 1); solid(x - 0.8, 0, 35.82, x + 0.8, 0.14, 36.05, 'stone', L.CONCRETE, mc(0xd0ccc4), 1); }
  shiftSince(mkLot, SZ);

  // ================= the building shell =================
  const X0 = -24, X1 = 24, Z0 = -16, Z1 = MK.Z1, T = 0.4;
  // interior floors
  const floorBox = (x0, z0, x1, z1, l, c, ts, mat = 'stone', y = FY, seg = 1.0) => { tbox(x0, y - 0.15, z0, x1, y, z1, { l, c, ts, skip: { bottom: true } }, seg); col(x0, y - 0.15, z0, x1, y, z1, mat); };
  floorBox(X0 + T, -5.9, X1 - T, Z1 - T, ML.TILE, [1, 1, 1], 1.2, 'stone', FY, 0.6);              // sales floor
  floorBox(X0 + T, Z0 + T, -14, -6.1, ML.TILE, [1.0, 0.5, 0.4], 0.9, 'stone', FY, 0.8);          // butcher's room
  floorBox(-14, Z0 + T, 10, -6.1, L.CONCRETE, mc(0xc8c4bc), 2, 'stone', FY, 0.8);            // stock room
  floorBox(10, Z0 + T, 15, -6.1, ML.LINO, [1, 1, 1], 1.2, 'stone', FY, 0.8);                // janitor + lockers
  floorBox(15, Z0 + T, 18, -6.1, ML.LINO, [1, 1, 1], 1.2, 'stone', FY, 0.8);                // corridor
  floorBox(18, Z0 + T, X1 - T, -6.1, ML.HEX, [1, 1, 1], 0.6, 'stone', FY, 0.8);                 // restrooms
  // doorway thresholds (fill the wall line under each door)
  // exterior walls
  const extOps = { S: [], N: [], W: [], E: [] };
  // south facade: side doors, two pairs of entrance doors, the long shop windows with transoms, a clerestory band
  extOps.S.push(DOP(-21.5, -20.5), DOP(-3.25, -1.25, FY, FY + 2.3), DOP(1.25, 3.25, FY, FY + 2.3), DOP(20.5, 21.5));
  extOps.S.push(WOP(-19.2, -4.4, FY + 0.55, FY + 3.6, { mull: 6, room: 'sales' }), WOP(4.4, 19.2, FY + 0.55, FY + 3.6, { mull: 6, room: 'sales' }));
  wall('x', X0, X1, Z1 - T, Z1, 0, 7.4, extOps.S, SALES, BRICK, { seg: 1.2 });
  // west wall
  extOps.W.push(DOP(19.5, 20.5));   // side doors near the front, clear of the produce tiers and the coolers
  for (const zc of [-3.2, 5, 11, 17, 23]) extOps.W.push(WOP(zc - 1.0, zc + 1.0, FY + 2.5, FY + 4.3, { mull: 2 }));
  extOps.W.push(WOP(-11.6, -10.2, FY + 2.3, FY + 3.2, { mull: 1 }));
  wall('z', Z0 + T, Z1 - T, X0, X0 + T, 0, 6.6, extOps.W, BRICK, SALES, { seg: 1.2 });
  // east wall: low part along the store, tall part along the office block
  extOps.E.push(DOP(19.5, 20.5)); for (const zc of [-3.2, 5, 11, 17, 23]) extOps.E.push(WOP(zc - 1.0, zc + 1.0, FY + 2.5, FY + 4.3, { mull: 2 }));
  wall('z', -6.1, Z1 - T, X1 - T, X1, 0, 6.6, extOps.E, SALES, BRICK, { seg: 1.2 });
  wall('z', Z0 + T, -6.1, X1 - T, X1, 0, CB, [WOP(-14.4, -13.2, FY + 2.2, FY + 3.0, { mull: 1, frost: true }), WOP(-9.4, -8.2, FY + 2.2, FY + 3.0, { mull: 1, frost: true })], TILEW(FY + 1.5), BRICK, { seg: 1.2 });
  wall('z', Z0 + T, -6.1, X1 - T, X1, CB, 6.6, [], PAINT(0xc8c8c0), BRICK, { seg: 1.2 });
  // north wall: butcher's back door, stock room door, two loading doors, staff exit; office windows above
  wall('x', X0, 10, Z0, Z0 + T, 0, 6.6, [DOP(-18.5, -17.5), WOP(-16.2, -14.8, FY + 2.3, FY + 3.2, { mull: 1 }), DOP(-12.5, -11.5), DOP(-10.2, -6.6, FY, FY + 3.2, { frame: false }), DOP(-4.6, -1.0, FY, FY + 3.2, { frame: false }), WOP(1.0, 3.2, FY + 2.8, FY + 3.8, { mull: 2 })], BRICK, STOCKW, { seg: 1.2 });
  wall('x', 10, 15, Z0, Z0 + T, 0, CB, [], BRICK, PAINT(0xc8ccb8), { seg: 1.2 }); wall('x', 15, 18, Z0, Z0 + T, 0, CB, [DOP(16.6, 17.6)], BRICK, PAINT(0xd8d0b8), { seg: 1.2 }); wall('x', 18, X1, Z0, Z0 + T, 0, CB, [], BRICK, TILEW(FY + 1.5), { seg: 1.2 });
  wall('x', 10, X1, Z0, Z0 + T, CB, 6.6, [], BRICK, PAINT(0xc8c8c0), { seg: 1.2 });
  // ---- interior walls ----
  const IW = 0.1;
  // the store's back wall (z = -6): butcher's door, two pairs of stock room doors, staff door; office windows up high
  wall('x', X0 + T, 10, -6.1 - IW, -6.1 + IW, FY, CS, [DOP(-16.8, -15.4), DOP(-11.2, -9.2), DOP(1.0, 3.0)], STOCKW, SALES, { flags: { pen: true } });
  wall('x', 10, 18, -6.1 - IW, -6.1 + IW, FY, CB, [DOP(16.35, 17.65)], PAINT(0xd4d8c4), SALES, { flags: { pen: true } }); wall('x', 18, X1 - T, -6.1 - IW, -6.1 + IW, FY, CB, [], TILEW(FY + 1.5), SALES, { flags: { pen: true } });
  wall('x', 10, X1 - T, -6.1 - IW, -6.1 + IW, CB, CS, [], PAINT(0xc8c8c0), SALES, { flags: { pen: true } });
  // butcher | stock
  wall('z', Z0 + T, -6.2, -14 - IW, -14 + IW, FY, CS, [DOP(-10.75, -9.45)], TILEW(), STOCKW, { flags: { pen: true } });
  // freezer box in the butcher's room
  wall('z', Z0 + T, -12.0, -19.6, -19.4, FY, FY + 2.85, [DOP(-14.7, -13.5)], METALW, TILEW(), { flags: { pen: false }, mat: 'metal' });
  wall('x', X0 + T, -19.4, -12.1, -11.9, FY, FY + 2.85, [], METALW, TILEW(), { mat: 'metal' });
  solid(X0 + T, FY + 2.85, Z0 + T, -19.4, FY + 3.0, -11.9, 'metal', ML.METAL, mc(0xe8eef0), 1);
  // butcher's ceiling (lower than the store's)
  tbox(X0 + T, CP, Z0 + T, -14.1, CP + 0.15, -6.2, { l: ML.PAINT, c: mc(0xf0f0ea), ts: 2, skip: { top: true } }, 1.2); col(X0 + T, CP, Z0 + T, -14.1, CP + 0.15, -6.2, 'stone');
  // the cold room in the stock room
  wall('z', Z0 + T, -11.5, 3.9, 4.1, FY, FY + 2.85, [], STOCKW, METALW, { mat: 'metal' });
  wall('x', 4.1, 10 - IW, -11.6, -11.4, FY, FY + 2.85, [DOP(6.3, 7.5)], METALW, STOCKW, { mat: 'metal' });
  solid(3.9, FY + 2.85, Z0 + T, 10 - IW, FY + 3.0, -11.4, 'metal', ML.METAL, mc(0xdde4e8), 1);
  // stock | east block (x = 10): janitor and locker doors; above the block's ceiling the wall closes the stock room
  wall('z', Z0 + T, -6.2, 10 - IW, 10 + IW, FY, CB, [DOP(-9.6, -8.4)], STOCKW, PAINT(0xd4d8c4), { flags: { pen: true } });
  wall('z', Z0 + T, -6.2, 10 - IW, 10 + IW, CB, CS, [], STOCKW, PAINT(0xc8c8c0), { flags: { pen: true } });
  // corridor west wall (x = 15)
  wall('z', Z0 + T, -6.2, 15 - IW, 15 + IW, FY, CB, [DOP(-14.6, -13.4)], PAINT(0xd8d0b8), PAINT(0xd8d0b8), { flags: { pen: true } });
  // corridor east wall (x = 18): men's and women's doors
  wall('z', Z0 + T, -6.2, 18 - IW, 18 + IW, FY, CB, [DOP(-13.6, -12.4), DOP(-9.6, -8.4)], PAINT(0xd8d0b8), TILEW(FY + 1.5), { flags: { pen: true } });
  // z = -11 dividers
  wall('x', 10 + IW, 15 - IW, -11.1, -10.9, FY, CB, [], PAINT(0xc8ccb8), PAINT(0xd4d8c4), { flags: { pen: true } });
  wall('x', 18 + IW, X1 - T, -11.1, -10.9, FY, CB, [], TILEW(FY + 1.5), TILEW(FY + 1.5), { flags: { pen: true } });
  // the back block's ceiling (janitor, lockers, corridor, restrooms): one storey, no upper floor
  tbox(10 + IW, CB, Z0 + T, X1 - T, CB + 0.2, -6.2, { l: ML.PAINT, c: mc(0xeeeae0), ts: 2, skip: { top: true } }, 1.0); col(10, CB, Z0, X1, CB + 0.2, -6.1, 'stone');
  // ---- roofs (ceilings below them) ----
  // store ceiling: pressed tin; stock room and the back block: painted (steel beams over the stock room)
  tbox(X0 + T, CS, -6.1, X1 - T, CS + 0.35, Z1 - T, { l: ML.TIN, c: mc(0xf2ead2), ts: 1.2, lt: L.CONCRETE }, 1.2); col(X0, CS, -6.1, X1, CS + 0.35, Z1, 'stone');
  tbox(X0 + T, CS, Z0 + T, X1 - T, CS + 0.35, -6.1, { l: ML.PAINT, c: mc(0xc8c8c0), ts: 2, lt: L.CONCRETE }, 1.2); col(X0, CS, Z0, X1, CS + 0.35, -6.1, 'stone');
  // parapets
  box(X0, 6.55, Z1 - 0.34, X1, 6.65, Z1 + 0.06, L.STONE, mc(0xe0d8c8), 1);
  // stone copings on the parapets, a cornice on the facade, a moulding round the store inside
  for (const [x0, z0, x1, z1, y] of [[X0 - 0.05, Z0 - 0.05, X0 + T + 0.05, Z1 - T, 6.6], [X1 - T - 0.05, -6.0, X1 + 0.05, Z1 - T, 6.6], [X0 + T + 0.05, Z0 - 0.05, 10, Z0 + T + 0.05, 6.6], [10, Z0 - 0.05, X1 - T - 0.05, Z0 + T + 0.05, 6.6], [X1 - T - 0.05, Z0 - 0.05, X1 + 0.05, -6.0, 6.6]]) box(x0, y, z0, x1, y + 0.12, z1, L.STONE, mc(0xd8d0c0), 1);
  for (const [x0, z0, x1, z1] of [[X0 + T, Z1 - T - 0.06, X1 - T, Z1 - T], [X0 + T, -6.0, X1 - T, -5.94]]) { box(x0, 4.7, z0, x1, 4.84, z1, L.PLANK, mc(0x2c4a34), 1); box(x0, CS - 0.18, z0, x1, CS, z1, L.PLANK, mc(0x2c4a34), 1); }
  for (const [z0, z1] of [[-6.1, Z1 - T]]) for (const x of [X0 + T, X1 - T - 0.06]) { box(x, 4.7, z0, x + 0.06, 4.84, z1, L.PLANK, mc(0x2c4a34), 1); box(x, CS - 0.18, z0, x + 0.06, CS, z1, L.PLANK, mc(0x2c4a34), 1); }
  box(X0 - 0.1, 7.4, Z1 - 0.4, X1 + 0.1, 7.55, Z1 + 0.12, L.STONE, mc(0xe8e0d0), 1);
  box(X0 - 0.05, 3.95, Z1 - 0.02, X1 + 0.05, 4.1, Z1 + 0.08, L.STONE, mc(0xe0d8c8), 1);
  // steel beams under the stock room ceiling, lamps hang from them
  for (let x = -12; x <= 8; x += 4) { box(x - 0.1, CS - 0.4, Z0 + T, x + 0.1, CS, -6.2, L.RUST, mc(0x6a6a60), 1); box(x - 0.01, CS - 0.41, Z0 + T, x + 0.01, CS - 0.38, -6.2, -1, mc(0x404040)); }
  // store columns, square with a capital
  for (const x of [-13.9, 0, 13.9]) for (const z of [-1.8, 8, 18]) { solid(x - 0.25, FY, z - 0.25, x + 0.25, CS - 0.3, z + 0.25, 'stone', ML.PAINT, mc(0xe8dfc8), 2, { seg: 1.0, skip: { top: true, bottom: true } }); box(x - 0.36, CS - 0.3, z - 0.36, x + 0.36, CS, z + 0.36, ML.PAINT, mc(0xe0d6bc), 1); box(x - 0.3, FY, z - 0.3, x + 0.3, FY + 0.3, z + 0.3, ML.WTILE, mc(0x5a7a62), 0.6); }

  // ================= doors =================
  // entrance pairs (oak and glass), side doors, back doors, room doors; each registered where its opening is
  const dd = (o) => addDoor(o.ax, o.a, o.b, o.c, o.lo ?? FY, o.hi ?? FY + 2.15, o);
  dd({ ax: 'x', a: -3.25, b: -1.25, c: Z1 - T / 2, hi: FY + 2.3, kind: 'double', look: 'glass', rooms: ['out', 'sales'] });
  dd({ ax: 'x', a: 1.25, b: 3.25, c: Z1 - T / 2, hi: FY + 2.3, kind: 'double', look: 'glass', rooms: ['out', 'sales'] });
  dd({ ax: 'x', a: -21.5, b: -20.5, c: Z1 - T / 2, look: 'glass', rooms: ['out', 'sales'] });
  dd({ ax: 'x', a: 20.5, b: 21.5, c: Z1 - T / 2, look: 'glass', rooms: ['out', 'sales'] });
  dd({ ax: 'z', a: 19.5, b: 20.5, c: X0 + T / 2, look: 'green', rooms: ['out', 'sales'] });
  dd({ ax: 'z', a: 19.5, b: 20.5, c: X1 - T / 2, look: 'green', rooms: ['out', 'sales'] });
  dd({ ax: 'x', a: -18.5, b: -17.5, c: Z0 + T / 2, look: 'green', rooms: ['out', 'prep'] });
  dd({ ax: 'x', a: -12.5, b: -11.5, c: Z0 + T / 2, look: 'green', rooms: ['out', 'stock'] });
  dd({ ax: 'x', a: -10.2, b: -6.6, c: Z0 + T / 2 + 0.12, hi: FY + 3.2, kind: 'roll', look: 'steel', rooms: ['out', 'stock'] });
  dd({ ax: 'x', a: -4.6, b: -1.0, c: Z0 + T / 2 + 0.12, hi: FY + 3.2, kind: 'roll', look: 'steel', rooms: ['out', 'stock'] });
  dd({ ax: 'x', a: 16.6, b: 17.6, c: Z0 + T / 2, look: 'green', hingeB: true, rooms: ['out', 'hall'] });
  dd({ ax: 'x', a: -16.8, b: -15.4, c: -6.1, look: 'white', label: 15, rooms: ['prep', 'sales'] });
  dd({ ax: 'x', a: -11.2, b: -9.2, c: -6.1, kind: 'double', look: 'cafe', rooms: ['stock', 'sales'] });
  dd({ ax: 'x', a: 1.0, b: 3.0, c: -6.1, kind: 'double', look: 'cafe', rooms: ['stock', 'sales'] });
  dd({ ax: 'x', a: 16.35, b: 17.65, c: -6.1, look: 'oak', label: 15, hingeB: true, rooms: ['hall', 'sales'] });
  dd({ ax: 'z', a: -10.75, b: -9.45, c: -14, look: 'white', rooms: ['prep', 'stock'] });
  dd({ ax: 'z', a: -14.7, b: -13.5, c: -19.5, look: 'freezer', hi: FY + 2.0, label: 7, rooms: ['freezer', 'prep'] });
  dd({ ax: 'x', a: 6.3, b: 7.5, c: -11.5, look: 'freezer', hi: FY + 2.0, label: 6, rooms: ['cooler', 'stock'] });
  dd({ ax: 'z', a: -14.6, b: -13.4, c: 15, look: 'green', label: 9, rooms: ['jan', 'hall'] });
  dd({ ax: 'z', a: -9.6, b: -8.4, c: 10, look: 'green', label: 8, rooms: ['stock', 'lock'] });
  dd({ ax: 'z', a: -13.6, b: -12.4, c: 18, look: 'white', label: 3, rooms: ['hall', 'men'] });
  dd({ ax: 'z', a: -9.6, b: -8.4, c: 18, look: 'white', label: 4, rooms: ['hall', 'women'] });
  // door plates over the doors
  const plate = (ax, a, c, y, idx, side) => { // LABELS cell idx on the face at c + side
    const u0 = (idx & 1) * 0.5, v0 = (idx >> 1) / 8, w = 0.62, h = 0.155, cc = c + side * 0.005;
    const p = (da, dy) => ax === 'x' ? [a + da, y + dy, cc] : [cc, y + dy, a + da];
    const flip = (ax === 'x') === (side > 0);
    const q = flip ? [p(-w / 2, 0), p(w / 2, 0), p(w / 2, h), p(-w / 2, h)] : [p(w / 2, 0), p(-w / 2, 0), p(-w / 2, h), p(w / 2, h)];
    const n = ax === 'x' ? [0, 0, side] : [side, 0, 0];
    G.quad(q[0], q[1], q[2], q[3], n, [[u0, v0 + 0.125], [u0 + 0.5, v0 + 0.125], [u0 + 0.5, v0], [u0, v0]], [1, 1, 1], ML.LABELS);
  };
  for (const d of doors) if (d.label != null) for (const s of [-1, 1]) {
    const thick = d.ax === 'x' ? 0.1 : 0.1; plate(d.ax, (d.a + d.b) / 2, d.c + s * thick, d.hi + 0.14, d.label, s);
  }

  // ================= signs, posters, clock =================
  const strip = (ax, a, c, y, w, h, idx, side, cell = 8) => {   // SIGNS strip idx (of 8)
    const cc = c + side * 0.004, p = (da, dy) => ax === 'x' ? [a + da, y + dy, cc] : [cc, y + dy, a + da], flip = (ax === 'x') === (side > 0);
    const q = flip ? [p(-w / 2, 0), p(w / 2, 0), p(w / 2, h), p(-w / 2, h)] : [p(w / 2, 0), p(-w / 2, 0), p(-w / 2, h), p(w / 2, h)];
    const n = ax === 'x' ? [0, 0, side] : [side, 0, 0], v0 = idx / cell, v1 = (idx + 1) / cell;
    G.quad(q[0], q[1], q[2], q[3], n, [[0, v1], [1, v1], [1, v0], [0, v0]], [1, 1, 1], ML.SIGNS);
  };
  const board = (ax, a, c, y, w, h, idx, two = true, back = 0x3a2a1c, side = 1) => {   // a signboard with a frame, both faces painted
    const t = 0.06, A = P3(ax, a - w / 2 - 0.05, y - 0.05, c - t / 2), Bq = P3(ax, a + w / 2 + 0.05, y + h + 0.05, c + t / 2);
    box(Math.min(A[0], Bq[0]), y - 0.05, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), y + h + 0.05, Math.max(A[2], Bq[2]), L.PLANK, mc(back), 1);
    strip(ax, a, c + side * t / 2, y, w, h, idx, side); if (two) strip(ax, a, c - side * t / 2, y, w, h, idx, -side);
  };
  // the store's name over the entrance, on the parapet
  board('x', 0, Z1 + 0.05, 5.75, 13.6, 1.7, 0, false, 0x5a1414);
  for (let k = 0; k < 18; k++) { const x = -6.6 + k * 0.78; GE.box(x - 0.05, 5.62, Z1 + 0.1, x + 0.05, 5.7, Z1 + 0.2, { l: -1, c: [6, 5.2, 3.6] }); GE.box(x - 0.05, 7.5, Z1 + 0.1, x + 0.05, 7.58, Z1 + 0.2, { l: -1, c: [6, 5.2, 3.6] }); }
  // department signs hanging on chains / on the back wall
  const hang = (x, z, w, idx, ax = 'x') => { const y = 3.6, h = w / 8; board(ax, ax === 'x' ? x : z, ax === 'x' ? z : x, y, w, h, idx);
    for (const s of [-0.42, 0.42]) { const p = ax === 'x' ? [x + s * w, z] : [x, z + s * w]; box(p[0] - 0.01, y + h + 0.05, p[1] - 0.01, p[0] + 0.01, CS, p[1] + 0.01, -1, mc(0x2a2a2a)); } };
  board('x', -20.2, -6.1 + IW + 0.04, 2.6, 5.0, 0.625, 1, false); board('x', -4.0, -6.1 + IW + 0.04, 2.9, 4.4, 0.55, 3, false); board('x', 6.6, -6.1 + IW + 0.04, 2.9, 4.4, 0.55, 5, false);
  for (const [x, z, ax, s] of [[-2.25, Z1 - T - 0.04, 'x', -1], [2.25, Z1 - T - 0.04, 'x', -1], [-21.35, Z1 - T - 0.04, 'x', -1], [21.35, Z1 - T - 0.04, 'x', -1]]) board(ax, x, z, FY + 2.55, 0.9, 0.2, 7, false, 0x5a1010, -1);
  for (const x of [-10.2, 2.0, 17.1]) board('x', x, -6.1 + IW + 0.04, FY + 2.35, 1.8, 0.225, 6, false);
  // posters (2x2 atlas)
  const poster = (ax, a, c, y, w, idx, side) => {
    const h = w, u0 = (idx & 1) * 0.5, v0 = (idx >> 1) * 0.5, cc = c + side * 0.006, p = (da, dy) => ax === 'x' ? [a + da, y + dy, cc] : [cc, y + dy, a + da], flip = (ax === 'x') === (side > 0);
    const q = flip ? [p(-w / 2, 0), p(w / 2, 0), p(w / 2, h), p(-w / 2, h)] : [p(w / 2, 0), p(-w / 2, 0), p(-w / 2, h), p(w / 2, h)];
    G.quad(q[0], q[1], q[2], q[3], ax === 'x' ? [0, 0, side] : [side, 0, 0], [[u0, v0 + 0.5], [u0 + 0.5, v0 + 0.5], [u0 + 0.5, v0], [u0, v0]], [1, 1, 1], ML.POSTERS);
  };
  poster('z', -1.6, X0 + T, FY + 2.55, 0.9, 0, 1); poster('z', -0.9, X1 - T, FY + 2.55, 0.9, 1, -1); poster('x', -12.9, -6.1 + IW, FY + 1.5, 0.75, 2, 1); poster('x', 12.6, -6.1 + IW, FY + 1.5, 0.75, 3, 1);
  poster('x', -20.02, Z1, FY + 0.9, 0.8, 0, 1); poster('x', 20.02, Z1, FY + 0.9, 0.8, 2, 1); poster('x', -23.0, Z1, FY + 0.9, 0.8, 3, 1);
  poster('z', -7.0, 10 - IW, FY + 1.3, 0.7, 3, -1); poster('x', 12.5, -11.0 + 0.1, FY + 1.3, 0.65, 1, 1);
  poster('z', -15.0, -14 + IW, FY + 1.6, 0.6, 1, 1); poster('x', 0.0, Z0 + T, FY + 1.3, 0.85, 0, 1);
  // the store clock over the back wall
  { const cx = -1.0, cz = -6.1 + IW, y = 4.2, m = m4trs([cx, y, cz + 0.02], 0, PI / 2, 0);
    G.cyl(0, 0, 0.42, 0, 0.08, 24, { l: -1, c: mc(0x2a2a2a), m }); GE.cyl(0, 0, 0.37, 0.081, 0.085, 24, { l: -1, c: [3.2, 3.1, 2.8], m });
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; GE.cbox(Math.cos(a) * 0.31, 0.09, Math.sin(a) * 0.31, 0.03, 0.01, k % 3 ? 0.04 : 0.08, { l: -1, c: [0.05, 0.05, 0.05], m }); }
    GE.box(-0.012, 0.088, -0.24, 0.012, 0.094, 0, { l: -1, c: [0.04, 0.04, 0.04], m: m4mul(m, m4trs([0, 0, 0], 0.9, 0, 0)) }); GE.box(-0.015, 0.088, -0.17, 0.015, 0.094, 0, { l: -1, c: [0.04, 0.04, 0.04], m: m4mul(m, m4trs([0, 0, 0], -1.9, 0, 0)) }); }

  // ================= fixtures: gondolas, counters, coolers =================
  // The sales floor (x -23.6..23.6, z -5.9..ZF) from the back: service counters on the back wall; seven double gondolas in
  // two runs with a cross aisle (aisles 2.7 m); fresh produce along the west wall; refrigerated dairy cases along the east
  // wall and frozen-food chests in front of them; six checkouts; the entrance lobby and the window displays.
  const ZF = Z1 - T;
  const GOODS = [ML.GOODS0, ML.GOODS1, ML.GOODS2, ML.GOODS3];
  const levelsY = [FY + 0.12, FY + 0.6, FY + 1.08, FY + 1.56];
  // goods on a level as one printed block (used where the goods sit behind glass or in the back rooms)
  const GTS = 0.6, goodsBlock = (x0, y0, z0, x1, z1, h, l, k, ou) => G.box(x0, y0, z0, x1, y0 + (h >= 0.55 ? 0.6 : 0.3), z1, { l, c: mc(0xf4f0e8), ts: GTS, ov: y0 / GTS + k * 0.5 + 0.5, ou });
  const cat = mkgCatalog(), D = (n) => { const i = mkgFind(n); if (i < 0) throw new Error('market: no design ' + n); return i; };
  const enamel = mc(0xece4cc), trim = mc(0x2c4a34), chrome = mc(0xc8ccd0), kick = mc(0x1c241e), white = mc(0xf2f0e8);
  // a flat outline (x, y points, counter-clockwise) given thickness along local z (z0..z1), placed by m
  const extrudeG = (g, pts, z0, z1, o) => {
    const c = o.c, l = o.l ?? -1, ts = o.ts || 1, n = pts.length, uv = (p) => [p[0] / ts, -p[1] / ts];
    for (let i = 1; i < n - 1; i++) {
      g.tri([pts[0][0], pts[0][1], z1], [pts[i][0], pts[i][1], z1], [pts[i + 1][0], pts[i + 1][1], z1], [0, 0, 1], uv(pts[0]), uv(pts[i]), uv(pts[i + 1]), c, l);
      g.tri([pts[0][0], pts[0][1], z0], [pts[i + 1][0], pts[i + 1][1], z0], [pts[i][0], pts[i][1], z0], [0, 0, -1], uv(pts[0]), uv(pts[i + 1]), uv(pts[i]), c, l);
    }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], e = [b[0] - a[0], b[1] - a[1]], L2 = Math.hypot(e[0], e[1]) || 1, nr = [e[1] / L2, -e[0] / L2, 0];
      g.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], nr, [[0, 0], [(z1 - z0) / ts, 0], [(z1 - z0) / ts, L2 / ts], [0, L2 / ts]], c, l);
    }
  };
  const extrude = (pts, z0, z1, o, m) => { const g = new Geo(); extrudeG(g, pts, z0, z1, o); G.append(g, m); };
  // an outline with rounded top corners (r), x0..x1 wide, 0..h high
  const roundTop = (x0, x1, h, r, k = 5) => { const p = [[x0, 0], [x1, 0]]; for (let i = 0; i <= k; i++) { const a = i / k * PI / 2; p.push([x1 - r + Math.cos(a) * r, h - r + Math.sin(a) * r]); } for (let i = 0; i <= k; i++) { const a = PI / 2 + i / k * PI / 2; p.push([x0 + r + Math.cos(a) * r, h - r + Math.sin(a) * r]); } return p; };
  // a signboard like board() but from the second sign sheet (aisle headers)
  const board2 = (ax, a, c, y, w, h, idx, two = true, back = 0x3a2a1c, layer = ML.SIGNS2) => {
    const t = 0.05, A = P3(ax, a - w / 2 - 0.04, y - 0.04, c - t / 2), Bq = P3(ax, a + w / 2 + 0.04, y + h + 0.04, c + t / 2);
    box(Math.min(A[0], Bq[0]), y - 0.04, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), y + h + 0.04, Math.max(A[2], Bq[2]), L.PLANK, mc(back), 1);
    for (const side of two ? [1, -1] : [1]) {
      const cc = c + side * (t / 2 + 0.004), p = (da, dy) => ax === 'x' ? [a + da, y + dy, cc] : [cc, y + dy, a + da], flip = (ax === 'x') === (side > 0);
      const q = flip ? [p(-w / 2, 0), p(w / 2, 0), p(w / 2, h), p(-w / 2, h)] : [p(w / 2, 0), p(-w / 2, 0), p(-w / 2, h), p(w / 2, h)];
      G.quad(q[0], q[1], q[2], q[3], ax === 'x' ? [0, 0, side] : [side, 0, 0], [[0, (idx + 1) / 8], [1, (idx + 1) / 8], [1, idx / 8], [0, idx / 8]], [1, 1, 1], layer);
    }
  };

  // a quad whose corners are wound so it faces n
  const quadN = (q, n, uv, c, l, g = G) => { const e1 = vsub(q[1], q[0]), e2 = vsub(q[2], q[0]); if (vdot(vcross(e1, e2), n) < 0) { q = [q[1], q[0], q[3], q[2]]; uv = [uv[1], uv[0], uv[3], uv[2]]; } g.quad(q[0], q[1], q[2], q[3], n, uv, c, l); };
  // a rounded box running along x (rbox runs along z): its section rounded in y-z
  const RXM = m4trs([0, 0, 0], PI / 2, 0, 0);
  const rboxX = (x0, y0, z0, x1, y1, z1, n, o, g = G) => g.rbox(-z1, y0, x0, -z0, y1, x1, n, Object.assign({}, o, { m: o.m ? m4mul(o.m, RXM) : RXM }));
  // ---- appliances and counter things ----
  const steel = mc(0xd0d4d6), blk = mc(0x1c1c1c), cream = mc(0xeee6d0), red = mc(0x8e1c16);
  // an electric meat slicer: red enamel base, a round blade guarded on top, the sliding carriage and its handle
  const slicer = (x, y, z, yaw) => { const g = new Geo(), m = m4trs([x, y, z], yaw, 0, 0);
    g.rbox(-0.26, 0, -0.17, 0.26, 0.09, 0.17, 6, { l: ML.METAL, c: red, seg: 10 }); g.rbox(-0.2, 0.09, -0.16, 0.02, 0.2, -0.02, 5, { l: ML.METAL, c: red, seg: 10 });
    const bm = m4trs([0.02, 0.27, -0.06], 0, 0, PI / 2);
    g.cyl(0, 0, 0.16, -0.012, 0.012, 20, { l: -1, c: mc(0xe8ecee), m: bm }); g.cyl(0, 0, 0.17, 0.012, 0.03, 20, { l: ML.METAL, c: steel, m: m4mul(bm, m4trs([0, 0, 0], 0, 0, 0)) });
    g.cyl(0, 0, 0.04, -0.06, -0.012, 10, { l: -1, c: steel, m: bm });
    g.box(0.05, 0.12, -0.02, 0.26, 0.14, 0.16, { l: ML.METAL, c: steel }); g.box(0.07, 0.14, 0.0, 0.24, 0.2, 0.02, { l: ML.METAL, c: steel });
    g.cyl(0, 0, 0.015, 0, 0.14, 6, { l: -1, c: blk, m: m4trs([0.16, 0.2, 0.08], 0, 0, 0) }); g.sphere(0.16, 0.35, 0.08, 0.025, 0.025, 0.025, 8, { l: -1, c: blk });
    G.append(g, m); colM(m, -0.26, 0, -0.17, 0.26, 0.45, 0.17, 'metal', { pen: true }); hum.push({ p: [x, y + 0.2, z], k: 'motor' }); };
  // a dial scale: white enamel body, a round glass dial facing the customer (+z), a steel pan on top
  const dialScale = (x, y, z, yaw) => { const g = new Geo(), m = m4trs([x, y, z], yaw, 0, 0);
    g.rbox(-0.17, 0, -0.14, 0.17, 0.1, 0.14, 6, { l: ML.METAL, c: cream, seg: 10 }); g.box(-0.05, 0.1, -0.05, 0.05, 0.2, 0.05, { l: ML.METAL, c: cream });
    const dm = m4trs([0, 0.32, 0], 0, PI / 2, 0); g.cyl(0, 0, 0.13, -0.05, 0.05, 20, { l: ML.METAL, c: cream, m: dm });
    g.cyl(0, 0, 0.11, 0.05, 0.052, 20, { l: -1, c: mc(0xf8f4e8), m: dm }); g.box(-0.004, 0.32, 0.053, 0.004, 0.41, 0.056, { l: -1, c: red });
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.box(Math.cos(a) * 0.095 - 0.003, 0.32 + Math.sin(a) * 0.095 - 0.003, 0.0525, Math.cos(a) * 0.095 + 0.003, 0.32 + Math.sin(a) * 0.095 + 0.003, 0.054, { l: -1, c: blk }); }
    g.cyl(0, 0, 0.16, 0.45, 0.47, 16, { l: -1, c: steel, r1: 0.18 }); g.box(-0.02, 0.2, -0.02, 0.02, 0.45, 0.02, { l: -1, c: steel });
    G.append(g, m); colM(m, -0.18, 0, -0.15, 0.18, 0.48, 0.15, 'metal', { pen: true }); };
  // the produce department's hanging scale: chain, round dial, a steel scoop pan
  const hangScale = (x, z) => { const y = FY + 1.55;
    box(x - 0.006, y + 0.42, z - 0.006, x + 0.006, CS, z + 0.006, -1, mc(0x303030));
    const dm = m4trs([x, y + 0.28, z], 0, PI / 2, 0); G.cyl(0, 0, 0.14, -0.04, 0.04, 18, { l: ML.METAL, c: cream, m: dm }); G.cyl(0, 0, 0.12, 0.04, 0.042, 18, { l: -1, c: mc(0xf8f4e8), m: dm });
    G.cyl(0, 0, 0.12, -0.042, -0.04, 18, { l: -1, c: mc(0xf8f4e8), m: m4mul(dm, m4trs([0, 0, 0], 0, PI, 0)) });
    for (const s of [-1, 1]) box(x - 0.003, y + 0.28, z + s * 0.043, x + 0.003, y + 0.37, z + s * 0.046, -1, red);
    box(x - 0.004, y + 0.03, z - 0.004, x + 0.004, y + 0.14, z + 0.004, -1, steel);
    G.lathe([[0.01, y - 0.06], [0.15, y - 0.03], [0.2, y + 0.04], [0.19, y + 0.045]], 14, { l: -1, c: steel, m: m4trs([x, 0, z], 0, 0, 0) });
    col(x - 0.2, y - 0.06, z - 0.2, x + 0.2, y + 0.45, z + 0.2, 'metal', { thin: true, pen: true, noBullet: true }); };
  // a penny scale by the door: red enamel column on a platform, a round head with a big dial and a mirror
  const pennyScale = (x, z, yaw) => { const g = new Geo(), m = m4trs([x, FY, z], yaw, 0, 0);
    g.rbox(-0.3, 0, -0.32, 0.3, 0.12, 0.32, 6, { l: ML.METAL, c: mc(0x2a2a2a), seg: 10 }); g.box(-0.26, 0.12, -0.28, 0.26, 0.125, 0.18, { l: -1, c: mc(0x4a3a2a) });
    g.rbox(-0.12, 0.12, 0.18, 0.12, 1.35, 0.3, 6, { l: ML.METAL, c: red, seg: 10 });
    const hm = m4trs([0, 1.6, 0.24], 0, PI / 2, 0); g.cyl(0, 0, 0.27, -0.08, 0.08, 22, { l: ML.METAL, c: red, m: hm }); g.cyl(0, 0, 0.22, -0.081, -0.08, 22, { l: -1, c: mc(0xf6f0dc), m: m4mul(hm, m4trs([0, 0, 0], 0, PI, 0)) });
    g.box(-0.005, 1.6, 0.155, 0.005, 1.78, 0.158, { l: -1, c: blk }); g.box(-0.1, 1.15, 0.177, 0.1, 1.3, 0.18, { l: -1, c: mc(0x9aa8b0) });
    G.append(g, m); colM(m, -0.3, 0, -0.32, 0.3, 1.9, 0.32, 'metal', { pen: true }); };
  // a soda cooler: a red enamel chest on legs, a hinged lid, a bottle opener, bottles standing in the ice water
  const sodaCooler = (x, z, yaw) => { const g = new Geo(), m = m4trs([x, FY, z], yaw, 0, 0);
    for (const [a, b] of [[-0.55, -0.28], [0.55, -0.28], [-0.55, 0.28], [0.55, 0.28]]) g.box(a - 0.03, 0, b - 0.03, a + 0.03, 0.2, b + 0.03, { l: -1, c: blk });
    rboxX(-0.65, 0.2, -0.35, 0.65, 0.88, 0.35, 7, { l: ML.METAL, c: red, seg: 12 }, g);
    g.box(-0.6, 0.88, -0.3, 0.6, 0.89, 0.3, { l: -1, c: mc(0x6a8a9a) });
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const bx = -0.5 + i * 0.14, bz = -0.2 + j * 0.13; g.cyl(bx, bz, 0.03, 0.89, 0.97, 6, { l: -1, c: mc(0x3a6a4a), open: true }); g.cyl(bx, bz, 0.014, 0.97, 1.03, 6, { l: -1, c: mc(0x3a6a4a) }); }
    g.box(-0.66, 0.89, -0.36, 0.66, 0.92, -0.3, { l: ML.METAL, c: steel }); g.box(-0.66, 0.89, -0.36, 0.66, 1.4, -0.33, { l: ML.METAL, c: red });
    g.box(-0.45, 0.55, 0.351, 0.45, 0.75, 0.355, { l: -1, c: mc(0xf2ead6) }); for (let k = 0; k < 3; k++) g.box(-0.4, 0.58 + k * 0.05, 0.355, 0.4, 0.6 + k * 0.05, 0.358, { l: -1, c: red });
    g.box(0.5, 0.6, 0.35, 0.58, 0.66, 0.39, { l: -1, c: steel });
    G.append(g, m); colM(m, -0.66, 0, -0.36, 0.66, 1.4, 0.36, 'metal', { pen: true }); hum.push({ p: [x, FY + 0.4, z], k: 'chest' }); };
  // a cathedral radio: an arched wooden cabinet, cloth grille behind fretwork, a lit dial and two knobs (front = +z)
  const radio = (x, y, z, yaw) => { const m = m4trs([x, y, z], yaw, 0, 0);
    extrude(roundTop(-0.17, 0.17, 0.42, 0.16, 6), -0.11, 0.11, { l: L.PLANK, c: mc(0x5a3418), ts: 0.4 }, m);
    const g = new Geo(); extrudeG(g, roundTop(-0.12, 0.12, 0.36, 0.11, 5).map(p => [p[0], p[1] + 0.0]), 0.111, 0.113, { l: L.CLOTH, c: mc(0xb89a6a), ts: 0.2 });
    for (const xx of [-0.06, 0, 0.06]) g.box(xx - 0.008, 0.16, 0.113, xx + 0.008, 0.34, 0.118, { l: L.PLANK, c: mc(0x4a2a12), ts: 0.3 });
    g.box(-0.13, 0.04, 0.113, 0.13, 0.15, 0.118, { l: L.PLANK, c: mc(0x4a2a12), ts: 0.3 });
    for (const xx of [-0.08, 0.08]) g.cyl(0, 0, 0.018, 0, 0.02, 8, { l: -1, c: mc(0x2a1a10), m: m4trs([xx, 0.08, 0.118], 0, PI / 2, 0) });
    G.append(g, m); GE.cyl(0, 0, 0.022, 0, 0.003, 10, { l: -1, c: [3.2, 2.4, 1.2], m: m4mul(m, m4trs([0, 0.1, 0.118], 0, PI / 2, 0)) });
    colM(m, -0.17, 0, -0.11, 0.17, 0.42, 0.11, 'wood', { pen: true }); };
  // ---- the goods: every front-row facing is one entry (drawn in 3D up close, as a flat card farther off) ----
  // PROD: { d: design, p: [x, y, z] bottom centre, yaw (front = local +z turned by yaw), s: [w, h, d] }
  // RUNS: facings of one design side by side on one shelf: culling, light and level of detail go by run
  const PROD = [], RUNS = [];
  const yawOf2 = (n) => Math.atan2(n[0], n[2]);
  const dims = (d) => d.k === 'box' || d.k === 'sack' ? [d.size[0], d.size[1], d.size[2]] : [d.size[0], d.size[1], d.size[0]];
  const lidCol = (d) => d.k === 'can' ? mc(0xc8c4bc) : d.k === 'jar' ? mc(0xc8a050) : d.plain ? mc(0xe8e2d0) : mc(d.c, 0.75);
  // fill a shelf front from a0 to a1 along A (unit), front line through O, goods facing Nout; depth = room behind the front
  const stock = (O, A, Nout, a0, a1, depth, gap, pool, opt = {}) => {
    let a = a0, guard = 0;
    while (a < a1 - 0.05 && guard++ < 200) {
      const fits = pool.filter(i => cat[i].size[1] <= gap - 0.015 && dims(cat[i])[2] <= depth + 0.01);
      if (!fits.length) return;
      const big = opt.big ? fits.filter(i => cat[i].size[1] >= 0.12) : fits, di = rp(big.length ? big : fits), d = cat[di], [w, h, pd] = dims(d);
      const pitch = w + (d.k === 'box' || d.k === 'sack' ? 0.006 : 0.003);
      const n = Math.min(opt.n || (2 + Math.floor(R() * 6)), Math.floor((a1 - a) / pitch));
      if (n < 1) { a += 0.05; continue; }
      const stack = h < 0.12 && h * 2 + 0.012 <= gap - 0.015 ? 2 : 1, i0 = PROD.length, rl = n * pitch, yaw = yawOf2(Nout);
      for (let k = 0; k < n; k++) for (let st = 0; st < stack; st++) {
        const ac = a + pitch * (k + 0.5), c = vmad(vmad(O, A, ac), Nout, -pd / 2 - 0.004);
        PROD.push({ d: di, p: [c[0], O[1] + st * (h + 0.002), c[2]], yaw: yaw + rr(-0.035, 0.035), s: [w, h, pd] });
      }
      // the rows behind the front one: their tops (lids / carton tops) and, in the gaps, their dark fronts
      const hb = h * stack * 0.985, fb = pd + 0.008, bb = depth;
      if (bb - fb > 0.03) {
        const P0 = vmad(vmad(O, A, a), Nout, -fb), P1 = vmad(vmad(O, A, a + rl), Nout, -fb), P2 = vmad(vmad(O, A, a + rl), Nout, -bb), P3q = vmad(vmad(O, A, a), Nout, -bb);
        const y1 = O[1] + hb, top = [P0, P1, P2, P3q].map(p => [p[0], y1, p[2]]);
        const tl = d.k === 'can' || d.k === 'jar' || d.k === 'bottle' ? ML.LIDS : -1, tc = tl === ML.LIDS ? lidCol(d) : mc(d.c, 0.8), ts = Math.max(0.03, w) * 8;
        quadN(top, [0, 1, 0], top.map(p => [p[0] / ts, p[2] / ts]), tc, tl);
        quadN([[P0[0], O[1], P0[2]], [P1[0], O[1], P1[2]], [P1[0], y1, P1[2]], [P0[0], y1, P0[2]]], Nout, [[0, 0], [1, 0], [1, 1], [0, 1]], mc(d.c, 0.32), -1);
      }
      const ends = [vmad(O, A, a), vmad(vmad(O, A, a + rl), Nout, -Math.max(pd, depth))];
      RUNS.push({ i0, i1: PROD.length, mn: [Math.min(ends[0][0], ends[1][0]) - 0.02, O[1], Math.min(ends[0][2], ends[1][2]) - 0.02], mx: [Math.max(ends[0][0], ends[1][0]) + 0.02, O[1] + h * stack, Math.max(ends[0][2], ends[1][2]) + 0.02],
        lp: vadd(vmad(vmad(O, A, a + rl / 2), Nout, 0.06), [0, h * 0.6, 0]), n: Nout });
      a += rl + (R() < 0.18 ? 0.025 : 0.004);
    }
  };
  // price moulding on a shelf edge: a dark green channel with paper tickets (a quad on its face)
  const priceStrip = (x, y0, y1, za, zb, s, row) => {
    const v0 = row / 16 + 0.002, v1 = (row + 1) / 16 - 0.002, u = (z) => (s > 0 ? -z : z) / 0.5 + row * 0.37;
    const p = s > 0 ? [[x, y0, zb], [x, y0, za], [x, y1, za], [x, y1, zb]] : [[x, y0, za], [x, y0, zb], [x, y1, zb], [x, y1, za]];
    G.quad(p[0], p[1], p[2], p[3], [s, 0, 0], [[u(p[0][2]), v1], [u(p[1][2]), v1], [u(p[2][2]), v0], [u(p[3][2]), v0]], [1, 1, 1], ML.PRICE);
  };
  // ---- the gondola ----
  // enamelled steel shelves cantilevered from a centre wall, green uprights every bay with brackets under each shelf,
  // a price moulding on every shelf edge, a dark kick plinth, end panels with rounded tops and a chrome top rail
  const LV = [FY + 0.15, FY + 0.56, FY + 0.93, FY + 1.28, FY + 1.6], LD = [0.56, 0.46, 0.43, 0.4, 0.36], GH = FY + 1.95;
  const gondola2 = (cx, z0, z1, pools, one = 0) => {
    const sides = one ? [one] : [-1, 1], len = z1 - z0, nb = Math.max(1, Math.round(len / 1.22)), bw = len / nb;
    const Bx = (s, d0, d1, y0, y1, za, zb, l, c, o = {}) => box(Math.min(cx + s * d0, cx + s * d1), y0, za, Math.max(cx + s * d0, cx + s * d1), y1, zb, l, c, 1, o);
    box(cx - 0.025, FY + 0.12, z0, cx + 0.025, GH, z1, ML.METAL, enamel, 1, { skip: { bottom: true } });   // the centre wall
    for (const s of sides) {
      Bx(s, 0.025, LD[0] - 0.035, FY, FY + 0.12, z0 + 0.035, z1 - 0.035, ML.METAL, kick, { skip: { top: true, bottom: true } });
      for (let li = 0; li < 5; li++) {
        const y = LV[li], d = LD[li];
        Bx(s, 0.025, d, y - (li ? 0.022 : 0.03), y, z0, z1, ML.METAL, enamel, { skip: { bottom: li === 0 } });
        Bx(s, d, d + 0.014, y - 0.045, y + 0.012, z0, z1, -1, trim, { skip: s > 0 ? { right: true } : { left: true } });
        priceStrip(cx + s * (d + 0.0141), y - 0.043, y + 0.01, z0, z1, s, Math.floor(R() * 16));
        // the goods on it (front just behind the moulding)
        const gap = li < 4 ? LV[li + 1] - 0.022 - y : 0.4, pool = pools[li % pools.length];
        stock([cx + s * (d - 0.012), y, 0], [0, 0, 1], [s, 0, 0], z0 + 0.03, z1 - 0.03, d - 0.04, gap, pool, { big: li === 0 });
      }
      for (let k = 1; k < nb; k++) {   // uprights and the brackets under the shelves
        const z = z0 + k * bw;
        Bx(s, 0.025, 0.06, FY + 0.12, GH, z - 0.02, z + 0.02, ML.METAL, trim);
        for (let li = 1; li < 5; li++) Bx(s, 0.06, LD[li] - 0.05, LV[li] - 0.075, LV[li] - 0.022, z - 0.005, z + 0.005, -1, trim);
      }
    }
    // chrome top rail, end panels (rounded tops, green kick), shelf talkers
    G.cyl(0, 0, 0.032, 0, len, 10, { l: -1, c: chrome, m: m4trs([cx, GH + 0.03, z0], 0, PI / 2, 0) });
    const xa = one ? Math.min(0, one * (LD[0] + 0.03)) : -0.62, xb = one ? Math.max(0, one * (LD[0] + 0.03)) : 0.62;
    for (const [ze, s] of [[z0, -1], [z1, 1]]) {
      const m = m4trs([cx, FY, ze], 0, 0, 0), za = s > 0 ? 0 : -0.035, zb = s > 0 ? 0.035 : 0;
      extrude(roundTop(xa, xb, GH - FY + 0.09, 0.16), za, zb, { l: ML.METAL, c: enamel }, m);
      box(cx + xa + 0.01, FY, ze + (s > 0 ? 0.035 : -0.045), cx + xb - 0.01, FY + 0.13, ze + (s > 0 ? 0.045 : -0.035), ML.METAL, kick, 1);
    }
    col(cx + xa, FY, z0 - 0.04, cx + xb, GH + 0.07, z1 + 0.04, 'wood', { pen: true });
  };
  // an end display in front of a gondola end: a stepped stand of goods facing the aisle (s = +1 faces +z)
  const endcap = (cx, ze, s, pool) => {
    const steps = [[FY + 0.42, 0.42], [FY + 0.72, 0.28], [FY + 1.02, 0.14]], zb = ze + s * 0.05, zf = ze + s * 0.6;
    for (const [y, d] of steps) {
      const zFront = zb + s * d + s * 0.02;
      box(cx - 0.56, y - 0.3, Math.min(zb, zFront), cx + 0.56, y, Math.max(zb, zFront), L.PLANK, mc(0x7a5636), 1, { skip: { bottom: true } });
      stock([cx - 0.54, y, zFront - s * 0.012], [1, 0, 0], [0, 0, s], 0, 1.08, 0.12, 0.34, pool, { n: 12 });
    }
    box(cx - 0.6, FY, Math.min(zb, zf), cx + 0.6, FY + 0.12, Math.max(zb, zf), ML.METAL, kick, 1, { skip: { bottom: true } });
    col(cx - 0.6, FY, Math.min(zb, zf), cx + 0.6, FY + 1.05, Math.max(zb, zf), 'wood', { pen: true });
  };
  // the seven gondolas, two runs each, a cross aisle between; each gondola has its department (header sign over its ends)
  const pools = {
    canned: [['VICTORY BEANS', 'LAKESIDE PEAS', 'OHIO SWEET CORN', 'RED BARN TOMATOES', 'HARVEST PUMPKIN'], ['GOLDEN VALLEY PEACHES', 'ORCHARD APPLE JUICE', 'LAKESIDE PEAS', 'VICTORY BEANS']],
    soups: [['SUNRISE TOMATO SOUP', 'PACIFIC PINK SALMON', 'EAGLE CORNED BEEF', 'FARMSTEAD PORK & BEANS'], ['BLUEBIRD EVAPORATED MILK', 'SUNRISE TOMATO SOUP', 'FARMSTEAD PORK & BEANS']],
    cereal: [['CRISPY WHEAT FLAKES', 'RAISIN BRAN', 'MORNING OATS'], ['PRAIRIE CRACKERS', 'CRISPY WHEAT FLAKES', 'MORNING OATS', 'RAISIN BRAN']],
    coffee: [['OLD MILL COFFEE', 'COCOA ROYAL', 'HILLTOP TEA'], ['HILLTOP TEA', 'CHOCOLATE PUDDING', 'RUBY GELATIN', 'COCOA ROYAL']],
    baking: [['KITCHEN QUEEN FLOUR', 'PURE CANE SUGAR', 'YELLOW CORNMEAL', 'LONG GRAIN RICE'], ['HEARTH BAKING SODA', 'CORN STARCH', 'MOUNTAIN SALT', 'PURE VANILLA', 'GOLDEN GRAIN MACARONI']],
    soap: [['BRIGHT DAY LAUNDRY', 'SNOWDROP SOAP FLAKES'], ['SNOWDROP SOAP FLAKES', 'STARLIGHT MATCHES', 'BRIGHT DAY LAUNDRY']],
    jams: [['CROCK PICKLES', 'TANGY KETCHUP', 'CONCORD GRAPE JUICE'], ["GRANDMA'S JAM", 'SUNNY MAYONNAISE', 'GOOBER PEANUT BUTTER', 'CLOVER HONEY', 'TANGY KETCHUP']],
  };
  const P = (names) => names.map(D);
  const GX = [-11.7, -7.8, -3.9, 0, 3.9, 7.8, 11.7], RUN_Z = [[-0.5, 6.7], [9.3, 16.5]];
  const dept = [['canned', 0], ['soups', 1], ['cereal', 2], ['coffee', 3], ['baking', 4], ['soap', 5], ['jams', 6]];
  GX.forEach((x, gi) => {
    const [key, sign] = dept[gi], pl = pools[key], lv = [P(pl[0]), P(pl[1]), P(pl[1]), P(pl[0]), P(pl[1])];
    for (const [z0, z1] of RUN_Z) {
      gondola2(x, z0, z1, lv);
      board2('x', x, z1 + 0.02, GH + 0.16, 1.1, 0.1375, sign, true, 0x2a3a2c);
      board2('x', x, z0 - 0.02, GH + 0.16, 1.1, 0.1375, sign, true, 0x2a3a2c);
      for (const s of [-1, 1]) box(x - 0.012, GH + 0.09, (s > 0 ? z1 : z0) - 0.012, x + 0.012, GH + 0.16, (s > 0 ? z1 : z0) + 0.012, -1, chrome);
    }
    // end displays on the cross aisle and the front aisle, can pyramids on the back aisle
    endcap(x, RUN_Z[0][1] + 0.04, 1, P(pl[gi & 1]));
    endcap(x, RUN_Z[1][1] + 0.04, 1, P(pl[(gi + 1) & 1]));
  });
  // numbered aisle signs hanging over the cross aisle, both faces painted
  [-15.2, ...GX.slice(0, 6).map((x, k) => (x + GX[k + 1]) / 2), 14.9].forEach((x, k) => {
    const y = 3.3; board2('x', x, 8.0, y, 1.6, 0.2, k, true, 0x1e3a62, ML.AISLES);
    for (const s of [-0.62, 0.62]) box(x + s - 0.006, y + 0.24, 8.0 - 0.006, x + s + 0.006, CS, 8.0 + 0.006, -1, mc(0x2a2a2a)); });

  // ---- service counters on the back wall ----
  // butcher's display case: enamel base, sloped glass, meat on trays behind it; the slicer and a dial scale on the back counter
  { const x0 = -23.0, x1 = -17.4, z0 = -4.5, z1 = -3.6;
    rboxX(x0, FY, z0, x1, FY + 0.85, z1, 8, { l: ML.METAL, c: mc(0xe4e0d4), seg: 14 }); col(x0, FY, z0, x1, FY + 0.85, z1, 'metal', { pen: true });
    box(x0, FY + 0.85, z0, x1, FY + 0.9, z1, ML.METAL, mc(0xb8b8b0), 1); box(x0, FY + 0.9, z0 + 0.05, x1, FY + 1.3, z0 + 0.12, ML.METAL, mc(0xd0d0c8), 1);
    box(x0, FY + 0.06, z1, x1, FY + 0.12, z1 + 0.012, -1, chrome);
    for (let x = x0 + 0.2; x < x1 - 0.4; x += 0.55) { box(x, FY + 0.9, z0 + 0.2, x + 0.45, FY + 0.93, z1 - 0.1, ML.METAL, mc(0xe8e8e0), 1);
      for (let k = 0; k < 3; k++) G.rbox(x + 0.04 + k * 0.13, FY + 0.93, z0 + 0.26, x + 0.15 + k * 0.13, FY + 0.97 + R() * 0.03, z1 - 0.16, 4, { l: L.CLOTH, c: rp([mc(0xb04040), mc(0xc86060), mc(0xe0a090), mc(0xa03030)]), seg: 8 }); }
    panesExtra.push([[x0, FY + 0.92, z1 - 0.02], [x1, FY + 0.92, z1 - 0.02], [x1, FY + 1.3, z0 + 0.1], [x0, FY + 1.3, z0 + 0.1]]);
    col(x0, FY + 0.85, z0, x1, FY + 1.3, z1, 'glass', { noBullet: true });
    solid(-23.2, FY, -5.8, -19.0, FY + 0.92, -5.2, 'wood', L.FLOOR, mc(0x9a7656), 1, {}, { pen: true });
    slicer(-22.4, FY + 0.92, -5.5, 0.3); dialScale(-20.0, FY + 0.92, -5.45, 0);
  }
  // dairy & cheese case on the back wall: upright, enamel, glass front, goods behind
  { const x0 = -8.4, x1 = 0.4, z0 = -5.95, z1 = -5.05;
    box(x0 + 0.06, FY + 0.3, z0, x1 - 0.06, FY + 1.85, z0 + 0.12, ML.METAL, mc(0xe4e0d4), 1, { skip: { back: true } }); box(x0, FY, z0, x1, FY + 0.3, z1, ML.METAL, mc(0xdcd8cc), 1, { skip: { bottom: true, back: true } }); box(x0, FY + 1.85, z0, x1, FY + 2.05, z1, ML.METAL, mc(0xdcd8cc), 1, { skip: { back: true } });
    for (const x of [x0, x1 - 0.06]) box(x, FY + 0.3, z0, x + 0.06, FY + 1.85, z1, ML.METAL, mc(0xd8d4c8), 1, { skip: { back: true, top: true, bottom: true } });
    for (let li = 0; li < 3; li++) { const y0 = FY + 0.3 + li * 0.52; box(x0 + 0.06, y0, z0 + 0.12, x1 - 0.06, y0 + 0.02, z1 - 0.1, ML.METAL, mc(0xc0c0b8), 1);
      stock([x0 + 0.08, y0 + 0.02, z1 - 0.14], [1, 0, 0], [0, 0, 1], 0, x1 - x0 - 0.16, 0.6, 0.48, P(['MILK', 'BUTTER', 'CHEESE', 'EGGS'])); }
    panesExtra.push([[x0, FY + 0.3, z1 - 0.04], [x1, FY + 0.3, z1 - 0.04], [x1, FY + 1.85, z1 - 0.04], [x0, FY + 1.85, z1 - 0.04]]);
    col(x0, FY, z0, x1, FY + 2.05, z1, 'metal', { pen: true });
    GE.box(x0 + 0.1, FY + 1.8, z1 - 0.14, x1 - 0.1, FY + 1.84, z1 - 0.1, { l: -1, c: [3.5, 3.6, 3.8] });
    hum.push({ p: [(x0 + x1) / 2, FY + 0.15, z1], k: 'case' });
  }
  // bakery racks (wood) with loaves
  { const x0 = 3.6, x1 = 9.6, z0 = -5.95, z1 = -5.25;
    box(x0 + 0.05, FY, z0, x1 - 0.05, FY + 1.9, z0 + 0.06, L.FLOOR, mc(0x9a7656), 1, { skip: { back: true, left: true, right: true, bottom: true } });
    for (let li = 0; li < 4; li++) { const y = FY + 0.2 + li * 0.45; box(x0 + 0.05, y, z0 + 0.06, x1 - 0.05, y + 0.03, z1, L.FLOOR, mc(0x8a6646), 1, { skip: { left: true, right: true, back: true } });
      for (let x = x0 + 0.15; x < x1 - 0.2; x += rr(0.22, 0.3)) G.rbox(x, y + 0.03, z0 + 0.12, x + 0.18, y + 0.15, z1 - 0.08, 4, { l: L.HAY, c: rp([mc(0xc89050), mc(0xb07838), mc(0xe0b070)]), seg: 8 }); }
    for (const x of [x0, x1 - 0.05]) box(x, FY, z0, x + 0.05, FY + 1.9, z1, L.FLOOR, mc(0x7a5636), 1, { skip: { back: true, bottom: true } });
    col(x0, FY, z0, x1, FY + 1.9, z1, 'wood', { pen: true });
  }
  // chest freezers (enamel, chrome lid rails) along the back east
  for (const [x0, x1] of [[10.6, 15.6], [18.4, 23.0]]) {
    rboxX(x0, FY, -5.85, x1, FY + 0.9, -4.95, 8, { l: ML.METAL, c: mc(0xdcd8cc), seg: 14 }); col(x0, FY, -5.85, x1, FY + 0.9, -4.95, 'metal', { pen: true });
    box(x0 + 0.08, FY + 0.1, -4.95, x1 - 0.08, FY + 0.2, -4.944, -1, mc(0x2a4a7a), 1); box(x0 + 0.08, FY + 0.6, -4.95, x1 - 0.08, FY + 0.63, -4.942, -1, chrome, 1);
    box(x0 + 0.05, FY + 0.9, -5.8, x1 - 0.05, FY + 0.93, -5.0, ML.METAL, mc(0xb8bcc0), 1);
    panesExtra.push([[x0 + 0.08, FY + 0.935, -5.0], [x1 - 0.08, FY + 0.935, -5.0], [x1 - 0.08, FY + 0.935, -5.8], [x0 + 0.08, FY + 0.935, -5.8]]);
    goodsBlock(x0 + 0.1, FY + 0.5, -5.75, x1 - 0.1, -5.05, 0.4, ML.GOODS1, 1, x0);
    box(x0 + 0.3, FY + 0.24, -4.95, x1 - 0.3, FY + 0.4, -4.94, -1, mc(0x5a5a58));   // compressor grille
    hum.push({ p: [(x0 + x1) / 2, FY + 0.2, -4.9], k: 'chest' });
  }

  // ---- fresh produce along the west wall: stepped bins under a green canopy, tables and barrels in front ----
  // fruit lie in heaps and are only seen from above: a dome from a little under the middle up (no hidden underside);
  // a bin is a shaded mound in the fruit's colour with one loose layer of fruit on it
  const FRA = [-0.12, 0.22, 0.5].map(t => t * PI), FRA4 = [-0.15, 0.1, 0.32, 0.5].map(t => t * PI);
  const fruit = (g, cx, cy, cz, rx, ry, rz, o, hq = false) => g.loft((hq ? FRA4 : FRA).map(a => ({ y: cy + Math.sin(a) * ry, rx: Math.max(1e-5, Math.cos(a) * rx), rz: Math.max(1e-5, Math.cos(a) * rz), ox: cx, oz: cz })), hq ? 7 : 5, o);
  // apples, green apples, oranges, potatoes, lettuce, onions, beets, lemons, tomatoes: colour, radius, stretch
  const FRUIT = [[0xa82a1c, 0.075, 1], [0x7aa040, 0.072, 1], [0xd8801c, 0.07, 1], [0x8a6a40, 0.06, 1.4], [0x5e9038, 0.1, 1.05], [0xc0945a, 0.055, 1], [0x5a1828, 0.05, 1], [0xd0b834, 0.055, 1.25], [0xb82c18, 0.062, 1]];
  const bin = (g, m, w, d, k, hq = false) => {   // a sloped wooden bin of one fruit, w wide (x), d deep (z), in g's frame m
    const [c, r, sx] = FRUIT[k % FRUIT.length], col0 = mc(c, 0.82), y0 = 0.05, hh = r * 1.1;
    g.box(-w / 2, 0, -d / 2, w / 2, y0, d / 2, { l: L.PLANK, c: mc(0x6a4a2a), ts: 1, m, skip: { bottom: true } });
    for (const s of [-1, 1]) g.box(s * w / 2 - 0.015, 0, -d / 2, s * w / 2 + 0.015, 0.12, d / 2, { l: L.PLANK, c: mc(0x5a3a22), ts: 1, m, skip: { bottom: true } });
    const H = (u, v) => y0 + 0.004 + hh * Math.pow(Math.sin(PI * u) * Math.sin(PI * v), 0.6), nx = 4, nz = 2, mcol = [col0[0] * 0.62, col0[1] * 0.62, col0[2] * 0.62];
    const P = (i, j) => { const u = i / nx, v = j / nz; return [-w / 2 + 0.016 + u * (w - 0.032), H(u, v), -d / 2 + v * d]; };
    const mg = new Geo();
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const A = P(i, j), Bq = P(i + 1, j), C = P(i + 1, j + 1), Dq = P(i, j + 1); mg.quad(A, Dq, C, Bq, [0, 1, 0], [[0, 0], [0, 1], [1, 1], [1, 0]], mcol, -1); }
    g.append(mg, m);
    const sp = r * 2.1, cx = Math.max(1, Math.floor((w - 0.04) / (sp * Math.min(sx, 1.2)))), cz = Math.max(1, Math.floor(d / sp));
    for (let i = 0; i < cx; i++) for (let j = 0; j < cz; j++) {
      const u = (i + 0.5 + rr(-0.15, 0.15)) / cx, v = (j + 0.5 + rr(-0.15, 0.15)) / cz, x = -w / 2 + 0.02 + u * (w - 0.04), z = -d / 2 + v * d, a = rr(0, PI), ca = Math.cos(a), sa = Math.sin(a);
      const fm = sx > 1.01 ? m4mul(m, m4trs([x, 0, z], a, 0, 0)) : m, fx = sx > 1.01 ? 0 : x, fz = sx > 1.01 ? 0 : z;
      const k2 = rr(0.85, 1.1), kc = [col0[0] * k2 * rr(0.95, 1.05), col0[1] * k2 * rr(0.95, 1.05), col0[2] * k2];
      fruit(g, fx, H(u, v) + r * 0.25, fz, r * sx, r * 0.93, r, { l: -1, c: kc, m: fm }, hq);
    }
    if (hq) { g.box(-0.05, 0.12, d / 2 - 0.004, 0.05, 0.18, d / 2, { l: -1, c: mc(0xf2ead6), m }); g.box(-0.05, 0.165, d / 2 + 0.0002, 0.05, 0.172, d / 2 + 0.0012, { l: -1, c: mc(0xa01818), m }); }
  };
  { const x0 = X0 + T, zA = -1.0, zB = 16.0, g = new Geo();
    for (let t = 0; t < 3; t++) {   // three tiers stepping back to the wall
      const y = FY + 0.62 + t * 0.32, xf = x0 + 1.25 - t * 0.38;
      g.box(x0, FY, zA, xf, y - 0.06, zB, { l: L.PLANK, c: mc(0x6a4a30), ts: 1, skip: { bottom: true, left: true, front: true, back: true } });
      for (let z = zA + 0.05, k = t * 3; z < zB - 0.6; z += 0.78, k++) bin(g, m4trs([xf - 0.2, y - 0.06, z + 0.37], -PI / 2, -0.25, 0), 0.72, 0.36, k);
    }
    g.box(x0, FY, zA - 0.04, x0 + 1.3, FY + 1.7, zA, { l: L.PLANK, c: mc(0x5a3a22), ts: 1 }); g.box(x0, FY, zB, x0 + 1.3, FY + 1.7, zB + 0.04, { l: L.PLANK, c: mc(0x5a3a22), ts: 1 });
    G.append(g, IDM); col(x0, FY, zA - 0.04, x0 + 1.3, FY + 1.6, zB + 0.04, 'wood', { pen: true });
    // a green canopy on brackets over the bins, with the department's sign
    box(x0, 2.55, zA - 0.04, x0 + 1.15, 2.61, zB + 0.04, L.PLANK, trim, 1); box(x0 + 1.15, 2.3, zA - 0.04, x0 + 1.21, 2.61, zB + 0.04, L.PLANK, trim, 1);
    board('z', (zA + zB) / 2, x0 + 1.24, 2.62, 6.0, 0.75, 2, false, 0x2f5a30, 1);
    for (let z = zA + 2; z < zB; z += 4) GE.box(x0 + 0.5, 2.5, z, x0 + 0.56, 2.55, z + 1.2, { l: -1, c: [4, 4, 3.4] });
  }
  const produce = (cx, cz, yaw) => {   // a table of bins, both sides sloping down to the aisle
    const g = new Geo(), m = m4trs([cx, FY, cz], yaw, 0, 0);
    rboxX(-1.3, 0, -0.8, 1.3, 0.6, 0.8, 6, { l: L.PLANK, c: mc(0x7a5a3a), seg: 12 }, g);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) bin(g, m4trs([-0.97 + i * 0.65, 0.6, s * 0.4], s > 0 ? 0 : PI, 0.22, 0), 0.62, 0.76, i * 2 + (s > 0 ? 1 : 0) + Math.floor(R() * 3), true);
    g.box(-1.32, 0.6, -0.05, 1.32, 0.95, 0.05, { l: L.PLANK, c: mc(0x5a3a22), ts: 1 });
    G.append(g, m); colM(m, -1.3, 0, -0.8, 1.3, 0.95, 0.8, 'wood', { pen: true });
  };
  for (const z of [1.8, 7.9, 14.0]) produce(-18.4, z, PI / 2);
  for (const [x, z] of [[-15.7, 3.4], [-15.7, 4.4], [-15.7, 11.4], [-15.7, 12.4]]) {
    G.cyl(x, z, 0.36, FY, FY + 0.8, 14, { l: L.PLANK, c: mc(0x8a6a44), r1: 0.33 }); for (const y of [0.15, 0.62]) G.cyl(x, z, 0.37, FY + y, FY + y + 0.04, 14, { l: L.RUST, c: mc(0x5a5a50) });
    { const bc = rp([mc(0xa02018, 0.85), mc(0x7a9a38, 0.85), mc(0xc87a1c, 0.85)]); G.cyl(x, z, 0.3, FY + 0.74, FY + 0.76, 12, { l: -1, c: [bc[0] * 0.6, bc[1] * 0.6, bc[2] * 0.6] }); for (let k = 0; k < 11; k++) { const a = k / 11 * TAU * 1.7, rd = k < 7 ? 0.21 : 0.08; fruit(G, x + Math.cos(a) * rd, FY + 0.78, z + Math.sin(a) * rd, 0.08, 0.075, 0.08, { l: -1, c: [bc[0] * rr(0.88, 1.08), bc[1] * rr(0.88, 1.08), bc[2] * rr(0.88, 1.08)] }, true); } }
    col(x - 0.36, FY, z - 0.36, x + 0.36, FY + 0.85, z + 0.36, 'wood', { pen: true });
  }
  for (const z of [1.8, 7.9, 14.0]) hangScale(-18.4, z + 1.25);

  // ---- refrigerated dairy cases along the east wall: white enamel, three glass doors each, wire shelves of milk,
  // butter, cheese and eggs, a lit sign panel on top and the compressor grille below ----
  const reachIn = (z0, z1) => {
    const x1 = X1 - T, x0 = x1 - 0.82, yT = FY + 2.1, n = 3, w = (z1 - z0) / n, yb = FY + 0.34, yt = yT - 0.2, xi = x0 + 0.06, enam = mc(0xe4e0d4), liner = mc(0xc8ccc8);
    // the cabinet round the opening: base with the compressor grille, a rounded header, sides, the back
    box(x0, FY, z0, x1, yb, z1, ML.METAL, enam, 1, { skip: { bottom: true } });
    G.rbox(x0, yt, z0, x1, yT, z1, 6, { l: ML.METAL, c: enam, seg: 12 });
    for (const [za, zb] of [[z0, z0 + 0.05], [z1 - 0.05, z1]]) box(x0, yb, za, x1, yt, zb, ML.METAL, enam, 1, { skip: { bottom: true, top: true } });
    box(x1 - 0.05, yb, z0 + 0.05, x1, yt, z1 - 0.05, ML.METAL, liner, 1, { skip: { top: true, bottom: true, front: true, back: true, right: true } });
    col(x0, FY, z0, x1, yT + 0.36, z1, 'metal', { pen: true });
    box(x0 - 0.012, FY + 0.03, z0 + 0.1, x0, FY + 0.28, z1 - 0.1, -1, mc(0x4a4a48), 1, { skip: { bottom: true, right: true } });   // grille
    for (let k = 0; k < 9; k++) box(x0 - 0.018, FY + 0.05 + k * 0.025, z0 + 0.12, x0 - 0.012, FY + 0.06 + k * 0.025, z1 - 0.12, -1, chrome, 1, { skip: { right: true } });
    GE.box(x0 + 0.04, yt - 0.03, z0 + 0.1, x0 + 0.07, yt - 0.005, z1 - 0.1, { l: -1, c: [3.6, 3.7, 3.9] });   // the light tube inside, behind the header
    for (let k = 0; k < n; k++) {
      const za = z0 + k * w + 0.05, zb = za + w - 0.1;
      // the door: a chrome frame round its glass, a long handle
      box(x0 - 0.04, yb - 0.04, za - 0.02, x0 - 0.005, yt + 0.04, za + 0.02, -1, chrome, 1); box(x0 - 0.04, yb - 0.04, zb - 0.02, x0 - 0.005, yt + 0.04, zb + 0.02, -1, chrome, 1);
      box(x0 - 0.04, yb - 0.04, za + 0.02, x0 - 0.005, yb, zb - 0.02, -1, chrome, 1); box(x0 - 0.04, yt, za + 0.02, x0 - 0.005, yt + 0.04, zb - 0.02, -1, chrome, 1);
      box(x0 - 0.075, (yb + yt) / 2 - 0.25, zb - 0.1, x0 - 0.045, (yb + yt) / 2 + 0.25, zb - 0.07, -1, chrome, 1);
      for (const y of [(yb + yt) / 2 - 0.25, (yb + yt) / 2 + 0.22]) box(x0 - 0.045, y, zb - 0.095, x0 - 0.04, y + 0.03, zb - 0.075, -1, chrome, 1);
      panesExtra.push([[x0 - 0.022, yb, zb - 0.02], [x0 - 0.022, yb, za + 0.02], [x0 - 0.022, yt, za + 0.02], [x0 - 0.022, yt, zb - 0.02]]);
      for (let li = 0; li < 4; li++) { const y = yb + li * 0.4;
        if (li) { for (let q = 0; q < 6; q++) box(xi, y - 0.006, za + 0.04 + q * (w - 0.18) / 5, x1 - 0.06, y, za + 0.046 + q * (w - 0.18) / 5, -1, chrome, 1); box(xi, y - 0.014, za, xi + 0.012, y, zb, -1, chrome, 1); }
        stock([xi + 0.03, y, za + 0.04], [0, 0, 1], [-1, 0, 0], 0, zb - za - 0.08, 0.62, 0.36, P(li === 3 ? ['EGGS', 'CHEESE'] : li === 0 ? ['MILK'] : ['MILK', 'BUTTER', 'CHEESE'])); }
    }
    for (let k = 1; k < n; k++) box(x0, yb, z0 + k * w - 0.03, x0 + 0.06, yt, z0 + k * w + 0.03, ML.METAL, enam, 1, { skip: { top: true, bottom: true } });   // mullions
    col(x0 - 0.04, yb, z0, x0, yt, z1, 'glass', { noBullet: true });
    // sign panel
    box(x0 + 0.1, yT, z0 + 0.05, x1, yT + 0.36, z1 - 0.05, ML.METAL, trim, 1, { skip: { bottom: true } });
    strip('z', (z0 + z1) / 2, x0 + 0.1, yT + 0.04, z1 - z0 - 0.3, (z1 - z0 - 0.3) / 8, 3, -1);
    hum.push({ p: [x0 - 0.1, FY + 0.15, (z0 + z1) / 2], k: 'case' });
  };
  for (let k = 0; k < 6; k++) reachIn(-0.4 + k * 2.6, -0.4 + k * 2.6 + 2.5);
  // frozen-food chests in front of them: two long enamel chests back to back with sliding glass lids
  for (const [zA, zB] of [[1.2, 6.2], [9.0, 14.0]]) for (const s of [-1, 1]) {
    const x0 = s < 0 ? 17.0 : 17.95, x1 = x0 + 0.95;
    G.rbox(x0, FY, zA, x1, FY + 0.88, zB, 7, { l: ML.METAL, c: mc(0xdcd8cc), seg: 14 }); col(x0, FY, zA, x1, FY + 0.9, zB, 'metal', { pen: true });
    const xo = s < 0 ? x0 : x1, so = s < 0 ? -1 : 1;
    box(Math.min(xo, xo + so * 0.006), FY + 0.1, zA + 0.08, Math.max(xo, xo + so * 0.006), FY + 0.2, zB - 0.08, -1, mc(0x2a4a7a), 1);   // enamel band
    box(Math.min(xo, xo + so * 0.008), FY + 0.6, zA + 0.08, Math.max(xo, xo + so * 0.008), FY + 0.63, zB - 0.08, -1, chrome, 1);
    box(Math.min(xo, xo + so * 0.009), FY + 0.42, (zA + zB) / 2 - 0.12, Math.max(xo, xo + so * 0.009), FY + 0.5, (zA + zB) / 2 + 0.12, -1, mc(0xb89048), 1);   // maker's plate
    for (const [a0, a1] of [[x0, x0 + 0.05], [x1 - 0.05, x1]]) box(a0, FY + 0.88, zA, a1, FY + 0.92, zB, -1, chrome, 1, { skip: { bottom: true } });
    for (const z of [zA, zB - 0.05]) box(x0 + 0.05, FY + 0.88, z, x1 - 0.05, FY + 0.92, z + 0.05, -1, chrome, 1, { skip: { bottom: true } });
    goodsBlock(x0 + 0.1, FY + 0.45, zA + 0.1, x1 - 0.1, zB - 0.1, 0.4, ML.GOODS1, 1, zA * 3 + s);
    panesExtra.push([[x0 + 0.08, FY + 0.915, zB - 0.08], [x1 - 0.08, FY + 0.915, zB - 0.08], [x1 - 0.08, FY + 0.915, zA + 0.08], [x0 + 0.08, FY + 0.915, zA + 0.08]]);
    box(s < 0 ? x0 - 0.01 : x1, FY + 0.05, zA + 0.3, s < 0 ? x0 : x1 + 0.01, FY + 0.22, zA + 1.2, -1, mc(0x5a5a58));
    if (s < 0) hum.push({ p: [x0 - 0.1, FY + 0.2, zA + 0.8], k: 'chest' });
  }
  board2('x', 17.95, 6.25 + 0.04, 1.45, 1.9, 0.2375, 7, true, 0x22406a); board2('x', 17.95, 13.96, 1.45, 1.9, 0.2375, 7, true, 0x22406a);
  for (const z of [6.27, 13.96]) for (const s of [-0.8, 0.8]) box(17.95 + s - 0.01, FY + 0.88, z - 0.01, 17.95 + s + 0.01, 1.45, z + 0.01, -1, chrome);

  // ---- checkouts: rounded counters with a cash register, bag shelf, lane light and the cashier's stool ----
  const register = (x, y, z, yaw) => { const g = new Geo(), brass = mc(0x8a6a34), m = m4trs([x, y, z], yaw, 0, 0);
    g.rbox(-0.22, 0, -0.2, 0.22, 0.14, 0.2, 6, { l: ML.METAL, c: brass, seg: 10 }); g.box(-0.2, 0.14, -0.18, 0.2, 0.3, 0.06, { l: ML.METAL, c: mc(0x7a5a2a) });
    g.rbox(-0.18, 0.3, -0.16, 0.18, 0.44, -0.02, 6, { l: -1, c: brass, seg: 10 }); g.box(-0.14, 0.44, -0.1, 0.14, 0.52, -0.06, { l: -1, c: mc(0xf0e8d0) });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.cyl(-0.12 + i * 0.08, 0.0, 0.018, 0.16 + j * 0.05, 0.18 + j * 0.05, 8, { l: -1, c: mc(0xf0ece0), m: m4trs([0, 0, 0.06 + j * 0.05], 0, 0, 0) });
    g.box(0.2, 0.1, -0.02, 0.24, 0.32, 0.02, { l: -1, c: mc(0x3a3a3a) }); g.cyl(0, 0, 0.03, 0, 0.04, 8, { l: -1, c: mc(0x3a3a3a), m: m4trs([0.22, 0.34, 0], 0, 0, PI / 2) });
    G.append(g, m); };
  const CZ0 = 19.4, CZ1 = 21.9;
  for (const x of [-18, -13, -8, 8, 13, 18]) {
    G.rbox(x - 0.42, FY, CZ0, x + 0.42, FY + 0.92, CZ1, 8, { l: L.PLANK, c: mc(0x8a6444), seg: 14 }); col(x - 0.42, FY, CZ0, x + 0.42, FY + 0.92, CZ1, 'wood', { pen: true });
    box(x - 0.44, FY, CZ0 + 0.04, x + 0.44, FY + 0.1, CZ1 - 0.04, -1, mc(0x2a2420));
    box(x - 0.42, FY + 0.92, CZ0, x + 0.42, FY + 0.95, CZ1, ML.METAL, mc(0x404040), 1);
    register(x, FY + 0.95, CZ1 - 0.5, x < 0 ? -PI / 2 : PI / 2);
    box(x - 0.3, FY + 0.95, CZ0 + 0.1, x + 0.3, FY + 0.97, CZ0 + 0.9, L.PLANK, mc(0x7a5a3a), 1);
    for (let k = 0; k < 4; k++) box(x - 0.2, FY + 0.97 + k * 0.004, CZ0 + 1.0 + k * 0.03, x + 0.2, FY + 0.973 + k * 0.004, CZ0 + 1.25 + k * 0.03, -1, mc(0xc8a878));   // paper bags
    const sx = x + (x < 0 ? 0.8 : -0.8);
    G.cyl(sx, CZ1 - 0.3, 0.18, FY + 0.65, FY + 0.7, 12, { l: L.LEATHER, c: mc(0x7a2a20) }); G.cyl(sx, CZ1 - 0.3, 0.03, FY, FY + 0.65, 6, { l: -1, c: mc(0x6a6a6a) }); G.cyl(sx, CZ1 - 0.3, 0.2, FY, FY + 0.02, 12, { l: -1, c: mc(0x6a6a6a) });
    box(x - 0.02, FY + 0.95, CZ1 - 0.1, x + 0.02, FY + 1.95, CZ1 - 0.06, -1, mc(0x2a2a2a)); box(x - 0.33, FY + 1.95, CZ1 - 0.11, x + 0.33, FY + 2.13, CZ1 - 0.05, L.PLANK, mc(0x22406a), 1);
    plate('x', x, CZ1 - 0.05, FY + 1.962, 13, 1); plate('x', x, CZ1 - 0.11, FY + 1.962, 13, -1);
    GE.sphere(x, FY + 2.2, CZ1 - 0.08, 0.06, 0.06, 0.06, 8, { l: -1, c: [5, 4.4, 3] });
    // a candy and gum rack at the lane
    const rx = x + (x < 0 ? -0.62 : 0.62);
    box(rx - 0.14, FY, CZ0 + 0.3, rx + 0.14, FY + 1.1, CZ0 + 0.9, L.PLANK, mc(0x5a3a22), 1, { skip: { bottom: true } }); col(rx - 0.14, FY, CZ0 + 0.3, rx + 0.14, FY + 1.1, CZ0 + 0.9, 'wood', { pen: true });
    for (let k = 0; k < 3; k++) stock([rx + (x < 0 ? 0.14 : -0.14), FY + 0.35 + k * 0.25, CZ0 + 0.32], [0, 0, 1], [x < 0 ? 1 : -1, 0, 0], 0, 0.56, 0.24, 0.22, P(['STARLIGHT MATCHES', 'RUBY GELATIN', 'CHOCOLATE PUDDING', 'HEARTH BAKING SODA']), { n: 5 });
  }
  hum.push({ p: [-13, FY + 2.2, CZ1], k: 'neon' }); hum.push({ p: [13, FY + 2.2, CZ1], k: 'neon' });

  // ---- the entrance lobby: nested carts, baskets, a gumball machine, a penny scale, the soda cooler, a newspaper rack ----
  const cart = (g, m, k = 0) => { const ch = mc(0xb8bcc0), sz = 1 + k * 0.045, sy = 1 + k * 0.012;   // nested carts are a hair bigger each (no faces in one plane)
    for (const s of [-1, 1]) { g.box(-0.42, 0.12 * sy, s * 0.26 * sz - 0.015, 0.42, 0.15 * sy, s * 0.26 * sz + 0.015, { l: -1, c: ch, m }); g.box(0.4, 0.12 * sy, s * 0.26 * sz - 0.015, 0.43, 1.0 * sy, s * 0.26 * sz + 0.015, { l: -1, c: ch, m }); g.box(-0.43, 0.12 * sy, s * 0.26 * sz - 0.015, -0.4, 0.95 * sy, s * 0.26 * sz + 0.015, { l: -1, c: ch, m }); }
    g.cyl(0, 0, 0.022, -0.3 * sz, 0.3 * sz, 8, { l: -1, c: mc(0x8a2a20), m: m4mul(m, m4trs([0.45, 1.0 * sy, 0], 0, PI / 2, 0)) });
    for (const y of [0.45, 0.85]) { g.box(-0.4, y * sy, -0.26 * sz, 0.4, y * sy + 0.025, 0.26 * sz, { l: -1, c: ch, m }); for (let q = -3; q <= 3; q++) g.box(-0.4, (y - 0.25) * sy, q * 0.075 * sz - 0.006, 0.4, y * sy, q * 0.075 * sz + 0.006, { l: -1, c: ch, m }); }
    for (const [a, b] of [[-0.38, -0.24], [-0.38, 0.24], [0.38, -0.24], [0.38, 0.24]]) g.cyl(0, 0, 0.06, -0.02, 0.02, 10, { l: -1, c: mc(0x202020), m: m4mul(m, m4trs([a, 0.06, b * sz], 0, PI / 2, 0)) });
  };
  { const g = new Geo(); for (let i = 0; i < 5; i++) cart(g, m4trs([-6.6 + i * 0.34, FY + i * 0.009, ZF - 2.0 + i * 0.012], 0.02, 0, 0), i); G.append(g, IDM); col(-7.1, FY, ZF - 2.35, -4.75, FY + 1.05, ZF - 1.65, 'metal', { pen: true });
    const g2 = new Geo(); cart(g2, m4trs([0, 0, 0], 0, 0, 0)); const m = m4trs([6.0, FY, ZF - 3.4], 0.7, 0, 0); G.append(g2, m); colM(m, -0.45, 0, -0.3, 0.47, 1.02, 0.3, 'metal', { pen: true }); }
  for (let i = 0; i < 5; i++) G.box(-1.0, FY + i * 0.16, ZF - 1.0, -0.4, FY + i * 0.16 + 0.15, ZF - 0.5, { l: L.PLANK, c: mc(0x8a6a44), ts: 0.5 }); col(-1.0, FY, ZF - 1.0, -0.4, FY + 0.8, ZF - 0.5, 'wood', { pen: true });
  { G.cyl(4.0, ZF - 0.6, 0.06, FY, FY + 0.85, 8, { l: -1, c: mc(0xa02018) }); G.sphere(4.0, FY + 1.05, ZF - 0.6, 0.2, 0.2, 0.2, 14, { l: -1, c: mc(0xd8e0e0) }); G.cyl(4.0, ZF - 0.6, 0.12, FY + 0.82, FY + 0.88, 12, { l: -1, c: mc(0xa02018) });
    for (let k = 0; k < 40; k++) { const a = R() * TAU, r = R() * 0.15, y = FY + 0.93 + R() * 0.22; G.sphere(4.0 + Math.cos(a) * r, y, ZF - 0.6 + Math.sin(a) * r, 0.022, 0.022, 0.022, 5, { l: -1, c: rp([mc(0xd02020), mc(0x2050c0), mc(0xe8c020), mc(0x30a040), mc(0xf0f0f0)]) }); }
    col(3.8, FY, ZF - 0.8, 4.2, FY + 1.25, ZF - 0.4, 'metal'); }
  pennyScale(-4.6, ZF - 0.7, PI); sodaCooler(8.6, ZF - 2.6, -PI / 2);
  // window displays inside the shop windows: platforms with pyramids of cans and towers of cartons
  for (const [x0, x1] of [[-18.9, -4.7], [4.7, 18.9]]) {
    solid(x0, FY, ZF - 1.0, x1, FY + 0.47, ZF, 'wood', L.FLOOR, mc(0x6a4a30), 1, { skip: { bottom: true, front: true } }, { pen: true });
    for (let x = x0 + 0.9; x < x1 - 1.2; x += 2.4) {
      const di = D(rp(['GOLDEN VALLEY PEACHES', 'RED BARN TOMATOES', 'VICTORY BEANS', 'SUNRISE TOMATO SOUP', 'LAKESIDE PEAS'])), d = cat[di], [w, h] = dims(d);
      for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 4 - lv; i++) PROD.push({ d: di, p: [x + (i - (3 - lv) / 2) * (w + 0.004), FY + 0.47 + lv * (h + 0.002), ZF - 0.55], yaw: rr(-0.05, 0.05), s: [w, h, w] });
      RUNS.push({ i0: PROD.length - 10, i1: PROD.length, mn: [x - 0.25, FY + 0.45, ZF - 0.65], mx: [x + 0.25, FY + 0.95, ZF - 0.45], lp: [x, FY + 0.7, ZF - 0.3], n: [0, 0, 1] });
      const bi = D(rp(['CRISPY WHEAT FLAKES', 'SNOWDROP SOAP FLAKES', 'BRIGHT DAY LAUNDRY', 'RAISIN BRAN'])), bd = cat[bi], [bw, bh, bdp] = dims(bd);
      for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 3 - lv; i++) PROD.push({ d: bi, p: [x + 1.2 + (i - (2 - lv) / 2) * (bw + 0.01), FY + 0.47 + lv * (bh + 0.003), ZF - 0.5], yaw: rr(-0.06, 0.06), s: [bw, bh, bdp] });
      RUNS.push({ i0: PROD.length - 6, i1: PROD.length, mn: [x + 0.8, FY + 0.45, ZF - 0.6], mx: [x + 1.6, FY + 0.45 + bh * 3, ZF - 0.4], lp: [x + 1.2, FY + 0.8, ZF - 0.3], n: [0, 0, 1] });
    }
  }
  // the service desk by the east door: a rounded counter, a register, a cathedral radio, the telephone
  rboxX(19.2, FY, ZF - 3.4, 23.3, FY + 1.05, ZF - 2.6, 8, { l: L.FLOOR, c: mc(0x7a5636), seg: 14 }); col(19.2, FY, ZF - 3.4, 23.3, FY + 1.05, ZF - 2.6, 'wood', { pen: true });
  register(22.4, FY + 1.05, ZF - 3.0, PI); radio(20.3, FY + 1.05, ZF - 3.05, PI); box(19.5, FY + 1.05, ZF - 3.3, 19.8, FY + 1.2, ZF - 3.1, -1, mc(0x1a1a1a));
  hum.push({ p: [20.3, FY + 1.3, ZF - 3.0], k: 'radio' });
  // ceiling: pendant globes over the store (the baked light comes from these), fans
  for (const x of [-21.6, -17.4, -13.9, -9.75, -5.85, -1.95, 1.95, 5.85, 9.75, 13.9, 17.4, 21.6]) for (const z of [-3.6, 1.4, 6.2, 11.0, 15.8, 20.6]) {
    box(x - 0.012, 4.55, z - 0.012, x + 0.012, CS, z + 0.012, -1, mc(0x2a2a2a)); G.cyl(x, z, 0.07, 4.47, 4.56, 10, { l: -1, c: mc(0x8a7a5a) });
    GE.sphere(x, 4.27, z, 0.21, 0.21, 0.21, 10, { l: -1, c: [5.2, 4.7, 3.8] });
    lamps.push({ p: [x, 4.27, z], i: 1.55, r: 3.2, room: 'sales' });
  }
  for (const [x, z] of [[-5.85, 8.0], [5.85, 8.0], [-5.85, 18.0], [5.85, 18.0], [-17.4, 8.0], [17.4, 8.0]]) { fans.push({ p: [x, CS - 0.55, z], a: R() * TAU }); box(x - 0.015, CS - 0.5, z - 0.015, x + 0.015, CS, z + 0.015, -1, mc(0x2a2a2a)); hum.push({ p: [x, CS - 0.6, z], k: 'fan' }); }

  // ================= back rooms =================
  // butcher's room: steel tables, block, band saw, sink, a meat rail with hams and sides of beef
  // steel work tables on legs, a shelf below with enamel trays
  const steelTable = (x0, z0, x1, z1) => { const st = mc(0xd8dcdc); box(x0, FY + 0.86, z0, x1, FY + 0.9, z1, ML.METAL, st, 1); box(x0 + 0.06, FY + 0.22, z0 + 0.06, x1 - 0.06, FY + 0.25, z1 - 0.06, ML.METAL, mc(0xb8bcbc), 1);
    for (const x of [x0 + 0.04, x1 - 0.08]) for (const z of [z0 + 0.04, z1 - 0.08]) box(x, FY, z, x + 0.04, FY + 0.86, z + 0.04, -1, mc(0x9a9e9e));
    for (let x = x0 + 0.2; x < x1 - 0.4; x += 0.6) box(x, FY + 0.9, z0 + 0.15, x + 0.4, FY + 0.95, z0 + 0.45, -1, mc(0xf0eee8));
    col(x0, FY + 0.82, z0, x1, FY + 0.9, z1, 'metal', { pen: true }); col(x0, FY, z0, x1, FY + 0.3, z1, 'metal', { pen: true }); };
  steelTable(-17.6, -13.0, -15.4, -11.6); steelTable(-22.8, -10.0, -20.4, -8.8);
  solid(-15.6, FY, -8.4, -14.6, FY + 0.85, -7.4, 'wood', L.STOCK, mc(0xc89a6a), 0.5, {}, { pen: true });
  solid(-15.0, FY, -14.6, -14.3, FY + 1.9, -13.6, 'metal', ML.METAL, mc(0x7a9a8a), 1); box(-15.2, FY + 1.0, -14.4, -14.3, FY + 1.05, -13.8, -1, mc(0x8a8a8a));
  solid(-22.6, FY, -6.6, -21.2, FY + 0.88, -6.2, 'metal', ML.METAL, mc(0xe8e8e0), 1); box(-22.4, FY + 0.88, -6.55, -21.4, FY + 0.95, -6.25, -1, mc(0xc0c0c0));
  box(-23.6, CP - 0.12, -7.3, -14.2, CP - 0.08, -7.2, -1, mc(0x6a6a6a));
  const meat = (x, z, y, big) => { const g = new Geo(); g.lathe(big ? [[0.02, 0], [0.16, -0.15], [0.24, -0.6], [0.2, -1.1], [0.08, -1.3], [0.01, -1.35]] : [[0.02, 0], [0.09, -0.1], [0.14, -0.35], [0.1, -0.55], [0.01, -0.6]], 8, { l: L.CLOTH, c: big ? mc(0x8a3a30) : mc(0x9a5040) }); g.box(-0.01, 0, -0.01, 0.01, 0.12, 0.01, { l: -1, c: mc(0x707070) }); G.append(g, m4trs([x, y, z], R() * TAU, 0, 0)); };
  for (let x = -23.0; x < -15; x += rr(0.6, 1.1)) meat(x, -7.25, CP - 0.22, R() < 0.4);
  // the freezer inside: shelves of boxes, hanging sides
  for (let z = -15.2; z < -12.6; z += 0.9) for (const y of [FY, FY + 0.6, FY + 1.2]) G.box(-23.4, y, z, -22.8, y + rr(0.3, 0.5), z + 0.7, { l: ML.CARTON, c: mc(0xdde6ee), ts: 0.6 });
  col(-23.5, FY, -15.4, -22.7, FY + 1.7, -12.4, 'wood', { pen: true });
  for (let x = -22; x < -20; x += 0.7) meat(x, -13.2, FY + 2.6, true);
  // stock room: a long rack on the west wall, two free-standing racks, pallets, sacks, a receiving desk
  const rack = (x0, z0, x1, z1, levels = [FY + 0.15, FY + 1.35, FY + 2.55], top = FY + 3.6) => {
    const ax = (x1 - x0) > (z1 - z0), len = ax ? x1 - x0 : z1 - z0;
    for (let s = 0; s <= len + 0.01; s += len / Math.max(1, Math.round(len / 2.4))) { const p = ax ? [x0 + s, z0] : [x0, z0 + s];
      for (const o of [0, 1]) { const q = ax ? [p[0], o ? z1 - 0.08 : z0] : [o ? x1 - 0.08 : x0, p[1]]; box(q[0] - (ax ? 0.04 : 0), FY, q[1], q[0] + (ax ? 0.04 : 0.08), top, q[1] + (ax ? 0.08 : 0.08), -1, mc(0x4a5a4c)); } }
    for (const y of levels) {
      box(x0, y - 0.1, z0, x1, y, z1, -1, mc(0x6e7262)); box(x0, y, z0 + 0.02, x1, y + 0.02, z1 - 0.02, L.PLANK, mc(0x9a7a5a), 1);
      let s = 0.08; while (s < len - 0.4) { const w = rr(0.5, 1.1); if (s + w > len - 0.05) break; const h = rr(0.4, 1.0), d = (ax ? z1 - z0 : x1 - x0) - rr(0.1, 0.25);
        const k = R(); const l = k < 0.62 ? ML.CARTON : k < 0.85 ? L.SANDBAG : L.CRATE, o = { l, c: l === L.SANDBAG ? mc(0xe8dcc0) : l === ML.CARTON ? [1, 1, 1] : mc(0xe8d8b8), ts: l === L.CRATE ? 0.8 : 0.6, ou: rr(0, 4), ov: rr(0, 4) };
        if (ax) G.box(x0 + s, y + 0.02, z0 + 0.05, x0 + s + w, y + 0.02 + h, z0 + 0.05 + d, o);
        else G.box(x0 + 0.05, y + 0.02, z0 + s, x0 + 0.05 + d, y + 0.02 + h, z0 + s + w, o);
        s += w + rr(0.04, 0.2); }
    }
    col(x0, FY, z0, x1, top, z1, 'metal', { pen: true });
  };
  rack(-13.85, -14.3, -12.75, -11.4); rack(-13.85, -8.8, -12.75, -7.2);   // a gap for the butcher's door rack(-8.2, -12.3, -1.4, -11.2); rack(-7.8, -9.7, -0.9, -8.6);
  const pallet = (x, z, h, yaw = 0) => { const g = new Geo(), m = m4trs([x, FY, z], yaw, 0, 0); g.box(-0.6, 0, -0.5, 0.6, 0.14, 0.5, { l: L.PLANK, c: mc(0xa08060), ts: 0.6 });
    if (h > 0) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const hh = h * rr(0.7, 1); g.box(-0.58 + i * 0.58, 0.14, -0.48 + j * 0.48, -0.02 + i * 0.58, 0.14 + hh, -0.02 + j * 0.48, R() < 0.6 ? { l: ML.CARTON, c: [1, 1, 1], ts: 0.6, ou: rr(0, 4), ov: rr(0, 4) } : { l: L.SANDBAG, c: mc(0xe8dcc0), ts: 0.7 }); }
    G.append(g, m); colM(m, -0.6, 0, -0.5, 0.6, 0.14 + h, 0.5, 'wood', { pen: true }); };
  pallet(-11.0, -13.0, 1.2, 0.1); pallet(-11.2, -10.4, 0.8, -0.05); pallet(1.8, -14.4, 1.0, 0.2); pallet(2.4, -12.4, 0.6, 1.4); pallet(6.0, -9.6, 1.3, 0.05); pallet(8.2, -9.4, 0.9, -0.1); pallet(-4.5, -14.0, 0.0, 0.3);
  solid(4.6, FY, -7.4, 6.4, FY + 0.78, -6.6, 'wood', L.FLOOR, mc(0x7a5a3a), 1, {}, { pen: true }); box(5.1, FY + 0.78, -7.2, 5.5, FY + 0.8, -6.9, -1, mc(0xe8e0d0));
  // hand truck
  { const g = new Geo(); g.box(-0.25, 0, -0.03, 0.25, 1.3, 0.03, { l: -1, c: mc(0x8a2a20) }); g.box(-0.28, 0, 0, 0.28, 0.04, 0.3, { l: -1, c: mc(0x6a6a6a) }); for (const s of [-1, 1]) g.cyl(0, 0, 0.13, -0.04, 0.04, 10, { l: -1, c: mc(0x1a1a1a), m: m4trs([s * 0.28, 0.13, -0.1], 0, 0, PI / 2) }); const m = m4trs([0.0, FY, -7.6], 0.4, -0.25, 0); G.append(g, m); }
  // cold room shelves with milk crates
  for (let z = -15.2; z < -12; z += 1.1) for (const y of [FY, FY + 0.45, FY + 0.9, FY + 1.35]) { G.box(8.9, y, z, 9.8, y + 0.32, z + 0.9, { l: ML.GOODS2, c: mc(0xf0f0f0), ts: 1, ov: y + 0.5 }); }
  col(8.85, FY, -15.4, 9.85, FY + 1.7, -11.8, 'metal', { pen: true });
  for (let x = 4.6; x < 8.2; x += 1.25) pallet(x + 0.3, -14.9, 0.7, 0);
  // janitor's closet: mop sink, steel shelf, buckets, water heater
  solid(10.2, FY, -15.5, 11.2, FY + 0.45, -14.6, 'stone', L.CONCRETE, mc(0xd0d0c8), 1); G.cyl(12.0, -15.0, 0.3, FY, FY + 1.6, 14, { l: ML.METAL, c: mc(0x8a9a8a) }); col(11.7, FY, -15.3, 12.3, FY + 1.6, -14.7, 'metal');
  solid(13.2, FY, -15.5, 14.8, FY + 1.9, -15.0, 'metal', ML.METAL, mc(0x8a9080), 1, {}, { pen: true });
  for (const [x, z] of [[13.0, -12.0], [13.6, -11.7]]) { G.cyl(x, z, 0.18, FY, FY + 0.32, 10, { l: ML.METAL, c: mc(0x9aa0a0), r1: 0.2 }); }
  for (let k = 0; k < 3; k++) { const m = m4trs([10.25 + k * 0.12, FY, -12.0], 0, 0.06 - k * 0.05, 0); G.cyl(0, 0, 0.015, 0, 1.4, 6, { l: L.PLANK, c: mc(0x9a7a5a), m }); }
  // lockers, a bench, a coffee table
  for (let i = 0; i < 9; i++) { const z = -10.7 + i * 0.5; box(14.35, FY, z, 14.9, FY + 1.9, z + 0.48, ML.METAL, mc(0x6a7a62), 1); box(14.33, FY + 1.5, z + 0.1, 14.35, FY + 1.7, z + 0.38, -1, mc(0x3a3a3a)); box(14.32, FY + 0.95, z + 0.4, 14.35, FY + 1.05, z + 0.44, -1, mc(0xb0b0a0)); }
  col(14.35, FY, -10.7, 14.9, FY + 1.9, -6.2, 'metal', { pen: true });
  solid(12.0, FY + 0.38, -9.6, 12.5, FY + 0.45, -6.9, 'wood', L.FLOOR, mc(0x8a6a48), 1); for (const z of [-9.4, -7.1]) box(12.05, FY, z - 0.05, 12.45, FY + 0.38, z + 0.05, L.FLOOR, mc(0x6a4a30), 1); col(12.0, FY, -9.6, 12.5, FY + 0.45, -6.9, 'wood', { pen: true });
  solid(10.3, FY, -7.0, 11.2, FY + 0.75, -6.3, 'wood', L.FLOOR, mc(0x7a5a3a), 1, {}, { pen: true }); G.cyl(10.6, -6.6, 0.08, FY + 0.75, FY + 0.98, 10, { l: -1, c: mc(0xb0a890) });
  // corridor: a time clock, a fire extinguisher
  box(17.82, FY + 1.3, -7.6, 17.9, FY + 1.75, -7.2, -1, mc(0x4a4a40)); G.cyl(17.75, -11.4, 0.09, FY + 0.6, FY + 1.15, 10, { l: -1, c: mc(0xb01810) });
  // restrooms: stalls with doors, toilets, urinals, sinks under mirrors
  const toilet = (x, z, yaw) => { const g = new Geo(), m = m4trs([x, FY, z], yaw, 0, 0); g.cyl(0, 0.05, 0.16, 0, 0.38, 12, { l: -1, c: mc(0xf4f4f0), r1: 0.2 }); g.box(-0.2, 0.38, -0.3, 0.2, 0.75, -0.14, { l: -1, c: mc(0xf0f0ea) }); g.cyl(0, 0.07, 0.21, 0.38, 0.41, 14, { l: -1, c: mc(0x1a1a1a) }); G.append(g, m); colM(m, -0.22, 0, -0.3, 0.22, 0.45, 0.28, 'stone'); };
  const sink = (x, z, yaw) => { const g = new Geo(), m = m4trs([x, FY, z], yaw, 0, 0); g.box(-0.28, 0.72, -0.22, 0.28, 0.86, 0.0, { l: -1, c: mc(0xf4f4f0) }); g.cyl(0, -0.15, 0.05, 0, 0.72, 8, { l: -1, c: mc(0xf0f0ea) }); g.box(-0.02, 0.86, -0.2, 0.02, 1.0, -0.17, { l: -1, c: mc(0xc0c0c0) });
    g.box(-0.32, 1.08, -0.012, 0.32, 1.72, 0.0, { l: -1, c: mc(0x3a3a3a) }); g.box(-0.29, 1.11, -0.02, 0.29, 1.69, -0.012, { l: ML.METAL, c: mc(0xc4d0d8, 1.25) }); G.append(g, m); colM(m, -0.28, 0.6, -0.22, 0.28, 0.9, 0.0, 'stone'); };
  const stall = (o) => { // o: ax of the front ('x' front along x at c), range a..b, depth to back wall
    box(o.p0[0], FY + 0.12, o.p0[1], o.p1[0], FY + 2.0, o.p1[1], ML.METAL, mc(0xc8c0a8), 1); col(o.p0[0], FY, o.p0[1], o.p1[0], FY + 2.0, o.p1[1], 'metal', { thin: true, pen: true }); };
  // men's: two stalls on the north wall (fronts at z = -14.05), urinals, three sinks
  stall({ p0: [20.47, Z0 + T], p1: [20.53, -14.05] }); stall({ p0: [22.02, Z0 + T], p1: [22.08, -14.05] });
  stall({ p0: [20.47, -14.08], p1: [20.75, -14.02] }); stall({ p0: [21.6, -14.08], p1: [22.3, -14.02] }); stall({ p0: [23.15, -14.08], p1: [X1 - T, -14.02] });
  toilet(21.28, -15.25, 0); toilet(22.84, -15.25, 0);
  for (const x of [18.8, 19.7]) {   // wall-hung porcelain urinals with their flush pipes
    const zw = Z0 + T; G.cyl(x, zw, 0.19, FY + 0.45, FY + 1.2, 14, { l: -1, c: mc(0xf4f4ee) }); G.cyl(x, zw + 0.02, 0.14, FY + 0.55, FY + 1.12, 12, { l: -1, c: mc(0xd8dcd8) });
    G.cyl(x, zw + 0.05, 0.015, FY + 1.2, FY + 1.75, 6, { l: -1, c: mc(0xc0c4c8) }); G.cyl(x, zw + 0.06, 0.04, FY + 1.75, FY + 1.85, 8, { l: -1, c: mc(0xc0c4c8) });
    col(x - 0.19, FY + 0.45, zw, x + 0.19, FY + 1.2, zw + 0.19, 'stone'); }
  for (const x of [19.4, 20.8, 22.2]) sink(x, -11.12, 0);
  dd({ ax: 'x', a: 20.75, b: 21.6, c: -14.05, hi: FY + 1.95, lo: FY + 0.12, look: 'stall', rooms: ['men', 'men'] });
  dd({ ax: 'x', a: 22.3, b: 23.15, c: -14.05, hi: FY + 1.95, lo: FY + 0.12, look: 'stall', rooms: ['men', 'men'] });
  // women's: two stalls on the east wall (fronts at x = 22.05)
  stall({ p0: [22.05, -9.38], p1: [X1 - T, -9.32] }); stall({ p0: [22.05, -7.83], p1: [X1 - T, -7.77] });
  stall({ p0: [22.02, -10.9], p1: [22.08, -10.65] }); stall({ p0: [22.02, -9.38], p1: [22.08, -9.1] }); stall({ p0: [22.02, -7.83], p1: [22.08, -6.2] });
  toilet(23.25, -10.1, -PI / 2); toilet(23.25, -8.55, -PI / 2);
  dd({ ax: 'z', a: -10.65, b: -9.38, c: 22.05, hi: FY + 1.95, lo: FY + 0.12, look: 'stall', rooms: ['women', 'women'] });
  dd({ ax: 'z', a: -9.1, b: -7.83, c: 22.05, hi: FY + 1.95, lo: FY + 0.12, look: 'stall', rooms: ['women', 'women'] });
  for (const x of [19.2, 20.6]) sink(x, -10.88, PI);
  box(19.0, FY, -6.6, 20.4, FY + 0.45, -6.2, L.LEATHER, mc(0x8a4a4a), 1); col(19.0, FY, -6.6, 20.4, FY + 0.45, -6.2, 'wood', { pen: true });
  // ceiling lights of the back rooms (enamel dome lights or plain bulbs)
  const dome = (x, y, z, room, i = 1.2, r = 2.6) => { G.cyl(x, z, 0.2, y - 0.05, y, 12, { l: -1, c: mc(0xe8e4d8) }); GE.lathe([[0.18, y - 0.05], [0.16, y - 0.12], [0.08, y - 0.17], [0.01, y - 0.18]], 10, { l: -1, c: [4.6, 4.2, 3.4], m: m4trs([x, 0, z], 0, 0, 0) }); lamps.push({ p: [x, y - 0.15, z], i, r, room }); };
  const shade = (x, y, z, room, i = 1.4, r = 3.2) => { box(x - 0.01, y, z - 0.01, x + 0.01, CS - 0.4, z + 0.01, -1, mc(0x2a2a2a)); G.lathe([[0.03, y + 0.05], [0.1, y], [0.32, y - 0.2], [0.34, y - 0.22]], 12, { l: ML.METAL, c: mc(0x2e4a3a), m: m4trs([x, 0, z], 0, 0, 0) }); G.lathe([[0.33, y - 0.21], [0.3, y - 0.19], [0.09, y - 0.005], [0.02, y + 0.04]], 12, { l: -1, c: mc(0xf0ece0), m: m4trs([x, 0, z], 0, 0, 0) }); GE.sphere(x, y - 0.12, z, 0.08, 0.08, 0.08, 8, { l: -1, c: [6, 5.4, 4] }); lamps.push({ p: [x, y - 0.2, z], i, r, room }); };
  dome(-19, CP, -9.5, 'prep', 1.3, 3.0); dome(-16.5, CP, -13.5, 'prep', 1.1, 2.6); dome(-21.5, FY + 2.85, -13.8, 'freezer', 0.5, 2.0);
  for (const [x, z] of [[-11, -8.6], [-11, -13.4], [-4.4, -7.4], [-4.4, -13.6], [1.8, -8.2], [6.8, -8.6], [1.8, -13.2]]) shade(x, 4.2, z, 'stock', 1.35, 3.2);
  dome(7.0, FY + 2.85, -13.6, 'cooler', 0.6, 2.2); dome(12.5, CB, -13.3, 'jan', 0.9, 2.2); dome(12.5, CB, -8.5, 'lock', 1.1, 2.6);
  dome(17.2, CB, -9.5, 'hall', 0.9, 2.4); dome(16.5, CB, -14.0, 'hall', 0.8, 2.2);
  dome(21.0, CB, -13.3, 'men', 1.1, 2.6); dome(21.0, CB, -8.5, 'women', 1.1, 2.6);

  // ================= outside =================
  // canopy over the entrance, striped awnings over the shop windows (all of the street front is laid out for z = 16 and moved forward)
  const Z1o = 16, mkFront = mark();
  { solid(-5.0, 3.72, Z1o, 5.0, 3.86, 18.3, 'metal', ML.METAL, mc(0x6a1a14), 1, {}, { noBullet: true }); box(-5.0, 3.6, 18.3, 5.0, 3.88, 18.34, ML.METAL, mc(0x5a1410), 1);
    for (const x of [-4.8, 4.8]) { G.cyl(x, 18.15, 0.06, FY, 3.72, 8, { l: -1, c: mc(0x2a2a2a) }); col(x - 0.07, FY, 18.08, x + 0.07, 3.72, 18.22, 'metal', { thin: true }); }
    for (let x = -4.4; x <= 4.4; x += 2.2) GE.sphere(x, 3.64, 17.2, 0.12, 0.08, 0.12, 8, { l: -1, c: [5, 4.5, 3.5] }); }
  for (const [x0, x1] of [[-19.4, -5.2], [5.2, 19.4]]) {
    for (let x = x0, k = 0; x < x1 - 0.01; x += 0.5, k++) { const xa = x, xb = Math.min(x + 0.5, x1), c = k & 1 ? mc(0xf0e8d8) : mc(0x9a2018);
      G.poly4([xa, 3.62, Z1o + 0.02], [xb, 3.62, Z1o + 0.02], [xb, 2.95, 17.6], [xa, 2.95, 17.6], c, L.CLOTH, 1); G.poly4([xb, 3.6, Z1o + 0.02], [xa, 3.6, Z1o + 0.02], [xa, 2.93, 17.6], [xb, 2.93, 17.6], c, L.CLOTH, 1);
      G.poly4([xa, 2.95, 17.6], [xb, 2.95, 17.6], [xb, 2.65, 17.62], [xa, 2.65, 17.62], c, L.CLOTH, 1); }
    col(x0, 2.65, Z1o, x1, 3.62, 17.62, 'cloth', { noBullet: true, thin: true });
  }
  // street lamps, hydrant, mailbox, newspaper box, bench, trash can, bicycle, sandwich board
  const lampPost = (x, z) => { G.cyl(x, z, 0.16, FY, FY + 0.5, 10, { l: -1, c: mc(0x2a3a2a), r1: 0.1 }); G.cyl(x, z, 0.07, FY + 0.5, 4.6, 8, { l: -1, c: mc(0x2a3a2a) }); G.cyl(x, z, 0.14, 4.6, 4.7, 10, { l: -1, c: mc(0x2a3a2a) });
    GE.sphere(x, 4.95, z, 0.26, 0.3, 0.26, 12, { l: -1, c: [4.4, 4.2, 3.6] }); G.lathe([[0.02, 5.32], [0.3, 5.22], [0.06, 5.18]], 10, { l: -1, c: mc(0x2a3a2a), m: m4trs([x, 0, z], 0, 0, 0) }); col(x - 0.12, 0, z - 0.12, x + 0.12, 4.7, z + 0.12, 'metal', { thin: true }); };
  for (const x of [-30, -12, 12, 30]) lampPost(x, 18.8);
  { G.cyl(26.5, 18.6, 0.13, FY, FY + 0.6, 10, { l: -1, c: mc(0xb02018) }); G.sphere(26.5, FY + 0.62, 18.6, 0.13, 0.1, 0.13, 8, { l: -1, c: mc(0xb02018) }); G.cyl(0, 0, 0.05, -0.12, 0.12, 6, { l: -1, c: mc(0xb02018), m: m4trs([26.5, FY + 0.45, 18.6], 0, PI / 2, 0) }); col(26.35, 0, 18.45, 26.65, FY + 0.72, 18.75, 'metal'); }
  { const m = m4trs([-26, FY, 18.4], 0, 0, 0); G.box(-0.3, 0.3, -0.25, 0.3, 1.1, 0.25, { l: -1, c: mc(0x2a4a7a), m }); G.cyl(0, 0, 0.3, 0, 0.5, 12, { l: -1, c: mc(0x2a4a7a), m: m4mul(m, m4trs([0, 1.1, 0], 0, PI / 2, 0)) }); for (const s of [-1, 1]) G.box(s * 0.25 - 0.03, 0, -0.2, s * 0.25 + 0.03, 0.3, 0.2, { l: -1, c: mc(0x1a2a4a), m }); col(-26.3, 0, 18.15, -25.7, FY + 1.4, 18.65, 'metal'); }
  { G.box(-6.3, FY, 18.3, -5.7, FY + 1.1, 18.8, { l: -1, c: mc(0x3a6a3a) }); G.box(-6.25, FY + 0.7, 18.79, -5.75, FY + 1.0, 18.81, { l: L.CLOTH, c: mc(0xe8e0cc), ts: 0.3 }); col(-6.3, 0, 18.3, -5.7, FY + 1.1, 18.8, 'metal'); }
  { const g = new Geo(); g.box(-0.9, 0.42, -0.22, 0.9, 0.47, 0.22, { l: L.PLANK, c: mc(0x6a8a4a), ts: 1 }); g.box(-0.9, 0.5, 0.2, 0.9, 0.85, 0.24, { l: L.PLANK, c: mc(0x6a8a4a), ts: 1 }); for (const s of [-0.8, 0.8]) g.box(s - 0.04, 0, -0.2, s + 0.04, 0.5, 0.2, { l: -1, c: mc(0x2a2a2a) }); const m = m4trs([12, FY, 18.75], PI, 0, 0); G.append(g, m); colM(m, -0.9, 0, -0.24, 0.9, 0.85, 0.24, 'wood', { pen: true }); }
  for (const [x, z] of [[8, 18.7]]) { G.cyl(x, z, 0.26, x === 8 ? FY : 0, (x === 8 ? FY : 0) + 0.85, 12, { l: ML.METAL, c: mc(0x5a6a5a), r1: 0.28 }); col(x - 0.27, 0, z - 0.27, x + 0.27, 1.0, z + 0.27, 'metal'); }
  // a delivery bicycle on its stand by the kerb: tyres and rims as rings, wire spokes, a black tube frame, a wicker basket
  { const g = new Geo(), m = m4trs([-12.6, FY, 18.3], 0.1, 0, 0), fr = mc(0x1c2620), tyre = mc(0x181818), rim = mc(0xa0a4a8);
    const tube = (a, b, r, c, seg = 6) => { const d = vsub(b, a), len = vlen(d), Y = vscale(d, 1 / len), up = Math.abs(Y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], X = vnorm(vcross(up, Y)), Z = vcross(X, Y);
      g.cyl(0, 0, r, 0, len, seg, { l: -1, c, open: true, m: [X[0], X[1], X[2], 0, Y[0], Y[1], Y[2], 0, Z[0], Z[1], Z[2], 0, a[0], a[1], a[2], 1] }); };
    const ring = (cx, cy, R, r, c, nu = 22, nv = 5) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const P = (ii, jj) => { const u = ii / nu * TAU, v = jj / nv * TAU, k = R + r * Math.cos(v); return [[cx + k * Math.cos(u), cy + k * Math.sin(u), r * Math.sin(v)], [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)]]; };
      const A = P(i, j), B = P(i + 1, j), C = P(i + 1, j + 1), D = P(i, j + 1);
      g.vert(A[0], A[1], [0, 0], c, -1); g.vert(B[0], B[1], [0, 0], c, -1); g.vert(C[0], C[1], [0, 0], c, -1); g.vert(A[0], A[1], [0, 0], c, -1); g.vert(C[0], C[1], [0, 0], c, -1); g.vert(D[0], D[1], [0, 0], c, -1); } };
    const W = 0.34, fx = -0.56, rx = 0.56;
    for (const x of [fx, rx]) { ring(x, W, W - 0.02, 0.022, tyre); ring(x, W, W - 0.05, 0.008, rim, 22, 4);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; tube([x, W, (k & 1 ? 0.025 : -0.025)], [x + Math.cos(a) * (W - 0.05), W + Math.sin(a) * (W - 0.05), 0], 0.0025, rim, 3); }
      tube([x, W, -0.05], [x, W, 0.05], 0.018, rim, 8); }
    const bb = [0.05, 0.3, 0], seat = [0.22, 0.84, 0], head = [-0.4, 0.84, 0], headLo = [-0.45, 0.68, 0];
    tube(bb, seat, 0.016, fr); tube(bb, headLo, 0.017, fr); tube(seat, head, 0.015, fr); tube(head, headLo, 0.02, fr);
    for (const z of [-0.035, 0.035]) { tube([bb[0], bb[1], z * 0.6], [rx, W, z], 0.009, fr); tube([seat[0], seat[1] - 0.03, z * 0.5], [rx, W, z], 0.008, fr); tube([headLo[0], headLo[1], z * 0.5], [fx, W, z], 0.011, fr); }
    tube([0.24, 0.84, 0], [0.25, 0.92, 0], 0.012, rim); g.box(0.14, 0.92, -0.08, 0.36, 0.96, 0.08, { l: L.LEATHER, c: mc(0x3a2a1a), ts: 0.3 });
    tube([-0.4, 0.84, 0], [-0.38, 0.97, 0], 0.012, rim); tube([-0.34, 0.97, -0.26], [-0.38, 0.97, 0.26], 0.011, rim);
    for (const z of [-0.27, 0.27]) tube([-0.33, 0.97, z * 0.97], [-0.28, 0.97, z], 0.017, tyre);
    tube([bb[0], bb[1], 0], [bb[0], bb[1], 0.09], 0.05, rim, 10); tube([bb[0], bb[1], 0.09], [bb[0] + 0.1, bb[1] - 0.12, 0.09], 0.008, fr); tube([bb[0] + 0.14, 0.17, 0.08], [bb[0] + 0.06, 0.17, 0.08], 0.02, tyre);
    tube([0.25, 0.3, 0.03], [0.35, 0.0, 0.16], 0.008, fr);   // the stand
    g.box(-0.84, 0.66, -0.17, -0.5, 0.86, 0.17, { l: L.PLANK, c: mc(0x9a7a4a), ts: 0.4 }); tube([-0.5, 0.7, 0], [-0.42, 0.76, 0], 0.008, fr);
    G.append(g, m); colM(m, -0.9, 0, -0.2, 0.9, 0.95, 0.2, 'metal', { thin: true, pen: true }); }
  { const g = new Geo(), m = m4trs([4.6, FY, 17.3], 0.3, 0, 0); for (const s of [-1, 1]) g.box(-0.4, 0, -0.02, 0.4, 1.0, 0.02, { l: L.PLANK, c: mc(0x2a2a2a), ts: 1, m: m4trs([0, 0, s * 0.18], 0, s * 0.2, 0) }); G.append(g, m); colM(m, -0.4, 0, -0.3, 0.4, 1.0, 0.3, 'wood', { pen: true }); }
  // the newspaper rack by the door
  { const g = new Geo(); g.box(-0.5, 0, -0.25, 0.5, 1.2, 0.25, { l: L.PLANK, c: mc(0x4a5a3a), ts: 1 }); for (let i = 0; i < 4; i++) g.box(-0.46, 0.3 + i * 0.22, 0.16, 0.46, 0.5 + i * 0.22, 0.3, { l: L.CLOTH, c: mc(0xe8e0cc), ts: 0.3, m: m4trs([0, 0, 0], 0, -0.3, 0) }); const m = m4trs([6.6, FY, 16.75], 0, 0, 0); G.append(g, m); colM(m, -0.5, 0, -0.3, 0.5, 1.2, 0.3, 'wood', { pen: true }); }
  shiftSince(mkFront, SZ);
  for (const z of [-26, -20]) lampPost(-30, z); lampPost(28, -24); lampPost(29, 6); lampPost(29, 6 + SZ + 4);
  for (const [x, z] of [[-27.5, -9.0], [30.6, 13.8]]) { G.cyl(x, z, 0.26, 0, 0.85, 12, { l: ML.METAL, c: mc(0x5a6a5a), r1: 0.28 }); col(x - 0.27, 0, z - 0.27, x + 0.27, 1.0, z + 0.27, 'metal'); }
  // 1940s cars in the lot, a delivery truck at the dock, a panel van in the alley
  const car = (x, z, yaw, paint) => {
    const g = new Geo(), m = m4trs([x, 0, z], yaw, 0, 0), c = mc(paint), chrome = mc(0xd0d4d8), dark = mc(0x1a1a1a), glass = mc(0x2a3540);
    // a 1940s sedan: rounded body lofted from the trunk to the grille, a fastback cabin, glass band, fenders, running boards
    g.loftZ([{ z: -2.45, w: 0.7, h: 0.2, y: 0.62, n: 3 }, { z: -2.25, w: 0.84, h: 0.28, y: 0.66, n: 4 }, { z: -1.3, w: 0.88, h: 0.3, y: 0.7, n: 5 }, { z: 1.0, w: 0.88, h: 0.29, y: 0.7, n: 5 }, { z: 1.95, w: 0.74, h: 0.25, y: 0.68, n: 4 }, { z: 2.45, w: 0.5, h: 0.2, y: 0.64, n: 3 }], 16, { l: ML.METAL, c, cap0: true, cap1: true });
    g.loftZ([{ z: -1.75, w: 0.7, h: 0.04, y: 0.98, n: 4 }, { z: -1.2, w: 0.74, h: 0.28, y: 1.18, n: 4 }, { z: 0.35, w: 0.74, h: 0.3, y: 1.2, n: 4 }, { z: 0.85, w: 0.72, h: 0.04, y: 0.99, n: 4 }], 14, { l: ML.METAL, c, cap0: true, cap1: true });
    g.loftZ([{ z: -1.15, w: 0.748, h: 0.15, y: 1.26, n: 6 }, { z: 0.5, w: 0.748, h: 0.15, y: 1.26, n: 6 }], 14, { l: -1, c: glass, cap0: true, cap1: true });
    g.poly4([-0.66, 1.05, 0.88], [0.66, 1.05, 0.88], [0.62, 1.38, 0.5], [-0.62, 1.38, 0.5], glass, -1);
    g.poly4([0.62, 1.38, -1.42], [-0.62, 1.38, -1.42], [-0.6, 1.08, -1.72], [0.6, 1.08, -1.72], glass, -1);
    for (const s of [-1, 1]) g.box(s * 0.86 - 0.08, 0.3, -1.15, s * 0.86 + 0.08, 0.36, 1.0, { l: -1, c: dark });
    for (let k = -3; k <= 3; k++) g.box(k * 0.06 - 0.012, 0.5, 2.42, k * 0.06 + 0.012, 0.8, 2.5, { l: -1, c: chrome });
    for (const [a, b] of [[-0.88, 1.55], [0.88, 1.55], [-0.88, -1.6], [0.88, -1.6]]) { g.sphere(a * 0.95, 0.62, b, 0.2, 0.32, 0.62, 10, { l: ML.METAL, c }); g.cyl(0, 0, 0.36, -0.12, 0.12, 14, { l: -1, c: dark, m: m4trs([a * 0.92, 0.36, b], 0, 0, -Math.sign(a) * PI / 2) }); g.cyl(0, 0, 0.18, 0.12, 0.13, 10, { l: -1, c: chrome, m: m4trs([a * 0.92, 0.36, b], 0, 0, -Math.sign(a) * PI / 2) }); }
    for (const s of [-1, 1]) { g.box(-0.95, 0.4, s * 2.5 - 0.06, 0.95, 0.52, s * 2.5 + 0.06, { l: -1, c: chrome }); g.sphere(s * 0.62, 0.86, 1.62, 0.11, 0.11, 0.1, 8, { l: -1, c: mc(0xfff4d0) }); g.sphere(s * 0.7, 0.72, -2.35, 0.05, 0.08, 0.04, 6, { l: -1, c: mc(0xa01818) }); }
    G.append(g, m); colM(m, -0.92, 0, -2.5, 0.92, 1.0, 2.5, 'metal'); colM(m, -0.75, 1.0, -1.15, 0.75, 1.52, 0.75, 'metal');
  };
  const mkCars = mark();
  car(-28.5, 25.4, PI, 0x22344a); car(-19.5, 25.2, PI + 0.04, 0x6a1c18); car(-7.5, 25.5, PI, 0x2f3d2a); car(10.5, 25.3, PI - 0.05, 0x1a1a1a);
  car(-22.5, 33.6, 0.02, 0x8a7a5a); car(4.5, 33.4, -0.03, 0x3a4a5a); car(25.5, 33.8, 0.0, 0x5a3a2a); car(31.5, 25.6, PI, 0xb8b0a0);
  shiftSince(mkCars, SZ);
  const truck = (x, z, yaw, paint, box2) => {
    const g = new Geo(), m = m4trs([x, 0, z], yaw, 0, 0), c = mc(paint), dark = mc(0x1a1a1a), chrome = mc(0xc8ccd0);
    g.box(-1.0, 0.5, -3.4, 1.0, 0.8, 2.6, { l: -1, c: dark });
    g.rbox(-1.0, 0.8, 1.2, 1.0, 2.25, 2.4, 4, { l: ML.METAL, c, seg: 12 }); g.rbox(-0.9, 0.7, 2.3, 0.9, 1.6, 3.5, 5, { l: ML.METAL, c, seg: 12 });
    g.box(-0.85, 1.6, 2.36, 0.85, 2.05, 2.42, { l: -1, c: mc(0x2a3540) });
    g.box(-1.15, 0.85, -3.5, 1.15, 3.1, 1.1, { l: box2 ? ML.METAL : L.PLANK, c: box2 ? mc(0xe8e0cc) : mc(0x8a6a44), ts: 1 });
    if (box2) { const v0 = 0 / 8, v1 = 1 / 8; for (const s of [-1, 1]) { const xx = s * 1.155, p = (zz, y) => [xx, y, zz]; const q = s > 0 ? [p(0.8, 1.9), p(-3.2, 1.9), p(-3.2, 2.4), p(0.8, 2.4)] : [p(-3.2, 1.9), p(0.8, 1.9), p(0.8, 2.4), p(-3.2, 2.4)]; g.quad(q[0], q[1], q[2], q[3], [s, 0, 0], [[0, v1], [1, v1], [1, v0], [0, v0]], [1, 1, 1], ML.SIGNS); } }
    for (const [a, b] of [[-1.0, 2.6], [1.0, 2.6], [-1.0, -1.6], [1.0, -1.6], [-1.0, -2.6], [1.0, -2.6]]) { g.cyl(0, 0, 0.48, -0.14, 0.14, 14, { l: -1, c: dark, m: m4trs([a, 0.48, b], 0, 0, -Math.sign(a) * PI / 2) }); g.cyl(0, 0, 0.22, 0.14, 0.15, 10, { l: -1, c: chrome, m: m4trs([a, 0.48, b], 0, 0, -Math.sign(a) * PI / 2) }); }
    g.box(-1.1, 0.45, 3.5, 1.1, 0.6, 3.6, { l: -1, c: chrome });
    G.append(g, m); colM(m, -1.15, 0, -3.5, 1.15, 3.1, 1.1, 'metal'); colM(m, -1.0, 0, 1.1, 1.0, 2.25, 3.6, 'metal');
  };
  truck(-8.4, -21.0, PI, 0x2a4a3a, true); truck(-29.0, 3.0, 0.0, 0x5a1a1a, false); truck(27.5, -22.0, -PI / 2 + 0.1, 0x3a3a3a, false);
  // dock: bumpers under the doors, a leveler plate, pallets and drums in the yard
  for (const x of [-10.2, -6.6, -4.6, -1.0]) solid(x - 0.15, 0, Z0 - 0.25, x + 0.15, 0.5, Z0, 'stone', L.RUST, mc(0x2a2a2a), 1);
  for (const [x, z, h, y] of [[-17.5, -20, 1.1, 0.4], [-19.0, -20.2, 0.6, -0.2], [3.5, -20.5, 1.2, 0.1], [5.0, -21.4, 0, 0.5], [12.0, -24.0, 0.9, 0.2], [-22, -28, 1.2, 0.0], [17.5, -29.5, 0.8, 0.3]]) pallet(x, z, h, y);
  for (const [x, z] of [[-24.5, -18.6], [-25.2, -19.0], [-24.6, -19.5], [8.6, -18.8], [9.3, -18.6]]) { G.cyl(x, z, 0.3, 0, 0.9, 12, { l: L.OLIVE, c: rp([mc(0x5a6a4a), mc(0x7a3a2a), mc(0x3a4a5a)]) }); for (const y of [0.15, 0.75]) G.cyl(x, z, 0.31, y, y + 0.04, 12, { l: L.RUST, c: mc(0x5a5048) }); col(x - 0.3, 0, z - 0.3, x + 0.3, 0.92, z + 0.3, 'metal'); }
  // dumpsters and trash in the alley
  for (const [x, z] of [[-31.5, -11.0], [-31.5, -13.6]]) { solid(x - 0.9, 0, z - 1.1, x + 0.9, 1.3, z + 1.1, 'metal', L.OLIVE, mc(0x4a6a4a), 1); box(x - 0.95, 1.3, z - 1.15, x + 0.95, 1.38, z + 1.15, L.RUST, mc(0x3a4a3a), 1); }
  for (const [x, z, s] of [[-27, -14.5, 0.9], [-26.2, -15.2, 0.7], [-27.6, 10.5, 1.0], [-26.6, 11.2, 0.8], [26.2, -14.6, 0.8]]) { const yaw = R() * 0.6; const g = new Geo(); g.cbox(0, s / 2, 0, s, s, s, R() < 0.5 ? { l: L.CRATE, c: mc(0xd8c8a8), ts: s } : { l: ML.CARTON, c: mc(0xc8c0b0), ts: 0.6, ou: rr(0, 4) }); const m = m4trs([x, 0, z], yaw, 0, 0); G.append(g, m); colM(m, -s / 2, 0, -s / 2, s / 2, s, s / 2, 'wood', { pen: true }); }
  // neighbours: brick walls of the buildings next door (west, east), a board fence at the back, a hedge along the street
  const neighbour = (x0, x1, z0, z1, h, brick, face) => {
    tbox(x0, 0, z0, x1, h, z1, { l: brick, c: [1, 1, 1], ts: 1.6 }, 2.0); col(x0, -1, z0, x1, 14, z1, 'stone');
    const fx = face > 0 ? x1 : x0;
    for (let z = z0 + 2.5; z < z1 - 1.5; z += 3.5) for (let y = 1.0; y < h - 2; y += 3.3) { const t = 0.02 * face;
      G.box(Math.min(fx, fx + t * 4), y, z, Math.max(fx, fx + t * 4), y + 1.6, z + 1.1, { l: -1, c: mc(0x22282e) });
      G.box(Math.min(fx, fx + t * 6), y - 0.12, z - 0.1, Math.max(fx, fx + t * 6), y, z + 1.2, { l: L.STONE, c: mc(0xd8d0c0), ts: 1 }); }
    box(face > 0 ? x1 - 0.1 : x0 - 0.2, h, z0, face > 0 ? x1 + 0.2 : x0 + 0.1, h + 0.25, z1, L.STONE, mc(0xd8d0c0), 1);
  };
  neighbour(-48, -34, -40, 20 + SZ, 11, ML.FBRICK, 1); neighbour(34, 48, -40, 2, 9, L.BRICK, -1); neighbour(40, 48, 2, 20 + SZ, 9, L.BRICK, -1);
  for (let x = -34; x < 34; x += 2.5) { box(x, 0, -34.1, x + 2.45, 2.3, -33.95, L.PLANK, mc(0x8a7a60), 1); } col(-34, -1, -34.6, 34, 6, -33.95, 'wood');
  const mkStreet = mark();
  for (let x = -40; x < 40; x += 2.2) { G.box(x, 0, 40.0, x + 2.2, 1.0, 41.0, { l: L.HEDGE, c: mc(0xc8d0b0), ts: 2 }); G.lathe([[0.2, 0.8], [1.3, 1.0], [1.2, 1.45], [0.6, 1.75], [0.05, 1.85]], 7, { l: L.HEDGE, c: mc(0xc8d0a8), m: m4trs([x + 1.1, 0, 40.5], R() * TAU, 0, 0) }); }
  col(-40, -1, 39.8, 40, 6, 41.2, 'hedge');
  // trees on the east lawn and along the street, houses across the street
  const tree = (x, z, sc) => { const g = new Geo(), h = 3.6 * sc; g.cyl(0, 0, 0.24 * sc, 0, h, 8, { l: L.PLANK, c: mc(0x6a5848), r1: 0.15 * sc });
    g.lathe([[0.2, h * 0.65], [2.2 * sc, h * 0.95], [2.5 * sc, h * 1.25], [1.8 * sc, h * 1.55], [0.1, h * 1.75]], 9, { l: L.HEDGE, c: mc(0xd8e0b0) }); const m = m4trs([x, 0, z], R() * TAU, 0, 0); G.append(g, m); colM(m, -0.24 * sc, 0, -0.24 * sc, 0.24 * sc, h, 0.24 * sc, 'wood'); };
  tree(-37, 30, 1.2); tree(37, 30, 1.1);
  for (let k = 0; k < 7; k++) { const x = -48 + k * 16, h = 6 + (k % 3), g = new Geo(); g.box(-5, 0, -4, 5, h, 4, { l: L.PLASTER, c: rp([mc(0xe8dcc6), mc(0xd8e0e8), mc(0xf0e8d0)]), ts: 2 });
    G.append(g, m4trs([x, 0, 56], 0, 0, 0)); G.poly4([x - 5.4, h, 52], [x + 5.4, h, 52], [x + 5.4, h + 3, 56], [x - 5.4, h + 3, 56], mc(0x6a4a3a), L.ROOF, 2); G.poly4([x + 5.4, h, 60], [x - 5.4, h, 60], [x - 5.4, h + 3, 56], [x + 5.4, h + 3, 56], mc(0x6a4a3a), L.ROOF, 2);
    for (let i = -1; i <= 1; i++) G.box(x + i * 3 - 0.6, 1.2, 51.98, x + i * 3 + 0.6, 2.6, 52.0, { l: -1, c: mc(0x22282e) }); }
  shiftSince(mkStreet, SZ);
  tree(33.0, -12.5, 1.0); tree(36.5, 6, 1.0); tree(35.5, 15.5, 0.9); tree(36.0, 22.5, 1.05);
  // a bus stop on the east walk
  { const g = new Geo(); g.box(-0.04, 0, -0.04, 0.04, 2.6, 0.04, { l: -1, c: mc(0x2a2a2a) }); g.box(-0.3, 2.2, -0.02, 0.3, 2.6, 0.02, { l: -1, c: mc(0xd8c040) }); G.append(g, m4trs([30.2, 0, 15.0], 0, 0, 0)); col(30.15, 0, 14.95, 30.25, 2.6, 15.05, 'metal', { thin: true }); }
  // ---- rooms: where light is baked (amb = light from windows / the rest of the building, tint) ----
  const rooms = [
    { id: 'freezer', a: [X0 + T, FY - 0.2, Z0 + T], b: [-19.5, FY + 2.85, -12.0], amb: 0.32, tint: [0.82, 0.92, 1.05] },
    { id: 'cooler', a: [4.0, FY - 0.2, Z0 + T], b: [10, FY + 2.85, -11.5], amb: 0.32, tint: [0.85, 0.92, 1.05] },
    { id: 'prep', a: [X0 + T, FY - 0.2, Z0 + T], b: [-14, CP, -6.1], amb: 0.42, tint: [0.95, 0.97, 1.0] },
    { id: 'stock', a: [-14, FY - 0.2, Z0 + T], b: [10, CS, -6.1], amb: 0.38, tint: [0.95, 0.95, 0.95] },
    { id: 'jan', a: [10, FY - 0.2, Z0 + T], b: [15, CB, -11.0], amb: 0.3, tint: [1, 1, 1] },
    { id: 'lock', a: [10, FY - 0.2, -11.0], b: [15, CB, -6.1], amb: 0.32, tint: [1, 1, 1] },
    { id: 'men', a: [18, FY - 0.2, Z0 + T], b: [X1 - T, CB, -11.0], amb: 0.42, tint: [0.95, 0.98, 1.02] },
    { id: 'women', a: [18, FY - 0.2, -11.0], b: [X1 - T, CB, -6.1], amb: 0.42, tint: [0.95, 0.98, 1.02] },
    { id: 'hall', a: [15, FY - 0.2, Z0 + T], b: [18, CB, -6.1], amb: 0.34, tint: [1, 1, 1] },
    { id: 'sales', a: [X0 + T, FY - 0.2, -6.1], b: [X1 - T, CS, Z1 - T], amb: 0.4, tint: [1.0, 0.97, 0.92] },
  ];
  rooms.forEach(r => r.lamps = lamps.filter(l => l.room === r.id));
  // spawns: team A in the parking lot (facing the store), team B in the loading yard
  const spawns = { A: [], B: [] };
  for (const [x, z] of [[-24, 30], [-12, 29.5], [0, 30], [12, 29.5], [24, 30], [-32, 37.5], [32, 37.5]]) spawns.A.push({ p: [x, 0, z + SZ], yaw: 0 });
  for (const [x, z] of [[-26, -30], [-14, -30.5], [-1, -30], [12, -30.5], [24, -30], [-30, -22], [30, -14]]) spawns.B.push({ p: [x, 0, z], yaw: PI });
  return { G, GE, B, doors, panes, panesExtra, lamps, fans, rooms, spawns, hum, prod: PROD, runs: RUNS, bounds: [-33.6, -33.6, 39.6, 39.6 + SZ] };
}
