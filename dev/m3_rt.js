// ---- light, baked into the vertex colours ----
// Inside, a surface's colour is multiplied by the light of its room: what comes in by the windows and the open store
// (amb), plus each ceiling lamp of that room (warm, falling off with distance, shadowed by what stands between).
// Floors under counters and shelves and along the walls get a contact shadow. Where the sun itself falls inside through
// a window the shader adds it, so there the factor is eased back to keep the sunlit patch at the outdoor brightness.
const MKTL = { gain: 1.1, lampTint: [1.0, 0.86, 0.64], occl: 0.3, sunComp: true, outAO: 0.62 };
function mktRoomAt(rooms, p) { for (const r of rooms) if (p[0] >= r.a[0] && p[0] <= r.b[0] && p[1] >= r.a[1] && p[1] <= r.b[1] && p[2] >= r.a[2] && p[2] <= r.b[2]) return r; return null; }
const mktSkipL = (b) => b.pane != null || b.door || b.noBullet && b.mat === 'glass';
function mktLightAt(p, n, rooms) {
  const room = mktRoomAt(rooms, p), ny = n[1];
  if (!room) {
    // outdoors: under the canopy / awnings / truck beds darker, contact shadow where the ground meets a wall
    let k = 1;
    const up = raycast(p, [0, 1, 0], 7, { skip: mktSkipL }); if (up) k *= up.t < 4.5 ? MKTL.outAO : 0.75;
    if (ny > 0.9 && p[1] < 0.3) { let occ = 0; for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { const h = raycast([p[0], p[1] + 0.2, p[2]], d, 0.9, { skip: mktSkipL }); if (h) occ += 1 - h.t / 0.9; } k *= 1 - Math.min(occ, 2) * 0.17; }
    else if (Math.abs(ny) < 0.3 && p[1] < 0.6) k *= 0.8 + 0.2 * p[1] / 0.6;
    return [k, k, k];
  }
  // ambient of the room; the store gets more of it toward the shop windows
  let amb = room.amb; if (room.id === 'sales') amb *= 1 + 0.5 * clamp((p[2] - MK.Z1 + 12) / 11, 0, 1);
  const L = [amb * room.tint[0], amb * room.tint[1], amb * room.tint[2]], T = MKTL.lampTint;
  const ls = [];
  for (const l of room.lamps) {
    const d = vsub(l.p, p), dd = vlen(d); if (dd > l.r * 3.4) continue;
    const ld = vscale(d, 1 / Math.max(dd, 1e-3)), nl = vdot(n, ld);
    let c = l.i * (Math.max(0, nl) * 0.75 + 0.25) / (1 + dd * dd / (l.r * l.r));
    if (nl < -0.2) c *= 0.4;
    ls.push([c, ld, dd]);
  }
  ls.sort((a, b) => b[0] - a[0]);
  for (let i = 0; i < ls.length; i++) { let [c, ld, dd] = ls[i]; if (i < 4 && dd > 0.6) { const h = raycast(p, ld, dd - 0.35, { skip: mktSkipL }); if (h) c *= MKTL.occl; } L[0] += c * T[0]; L[1] += c * T[1]; L[2] += c * T[2]; }
  let k = MKTL.gain;
  // contact shadows
  if (ny > 0.7) {
    const up = raycast(p, [0, 1, 0], 2.4, { skip: mktSkipL }); if (up && up.t < 2.3) k *= 0.42 + 0.48 * up.t / 2.3;
    let occ = 0; for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { const h = raycast([p[0], p[1] + 0.15, p[2]], d, 0.7, { skip: mktSkipL }); if (h) occ += 1 - h.t / 0.7; }
    k *= 1 - Math.min(occ, 2) * 0.2;
  } else if (Math.abs(ny) < 0.4) {
    const dn = raycast(p, [0, -1, 0], 0.6, { skip: mktSkipL }); if (dn) k *= 0.72 + 0.28 * dn.t / 0.6;
    const up = raycast(p, [0, 1, 0], 0.4, { skip: mktSkipL }); if (up) k *= 0.86 + 0.14 * up.t / 0.4;
  } else if (ny < -0.7) k *= 0.92;
  let out = [L[0] * k, L[1] * k, L[2] * k];
  // a patch the sun reaches through a window: the shader adds the sun, so blend the factor toward 1 there
  const nd = vdot(n, ENV.sunDir);
  if (MKTL.sunComp && nd > 0.02 && !raycast(p, ENV.sunDir, 70, { skip: mktSkipL })) {
    const hy = ny * 0.5 + 0.5;
    out = out.map((x, i) => { const H = lerp(ENV.gnd[i], ENV.sky[i], hy) * 0.8, S = ENV.sunCol[i] * nd; return (x * H + S) / (H + S); });
  }
  return out;
}
function mktBake(v, rooms) {
  const S = VSTRIDE, cache = new Map();
  for (let i = 0; i < v.length; i += S) {
    if (v[i + 11] === -2) { v[i + 11] = -1; continue; }   // marked: keeps its colour (lit signs)
    if (v[i + 11] <= -100) { v[i + 11] = -100 - v[i + 11]; continue; }   // marked, textured: keeps its colour (goods cards, lit per run)
    const n = [v[i + 3], v[i + 4], v[i + 5]];
    const key = Math.round(v[i] * 40) + ',' + Math.round(v[i + 1] * 40) + ',' + Math.round(v[i + 2] * 40) + ',' + Math.round(n[0] * 3) + ',' + Math.round(n[1] * 3) + ',' + Math.round(n[2] * 3);
    let k = cache.get(key);
    if (!k) { k = mktLightAt([v[i] + n[0] * 0.05, v[i + 1] + n[1] * 0.05, v[i + 2] + n[2] * 0.05], n, rooms); cache.set(key, k); }
    v[i + 8] *= k[0]; v[i + 9] *= k[1]; v[i + 10] *= k[2];
  }
  return cache.size;
}

// ---- doors ----
// A door: an opening in a wall (ax, a..b along the wall, c across it, lo..hi), one or two leaves hinged at its ends,
// or a roll-up shutter. d.st is where it is going (0 shut, +1 / -1 swung open toward +/- across the wall), d.o where it is.
// Its colliders are switched at once when it is told to move, so a door opening never traps anybody.
const DOORK = { reach: 2.6, swing: 2.3, roll: 0.7, bump: 0.8, botR: 1.05, slowFrom: 4.0, slowRun: 0.72, slowSprint: 0.5, knock: 0.035 };
const DOOR_LOOK = {
  oak: { l: ML.DOOR, c: () => mc(0xa87850), t: 0.045, mat: 'wood' },
  green: { l: ML.DOOR, c: () => mc(0x58745a), t: 0.05, mat: 'wood' },
  white: { l: ML.DOOR, c: () => mc(0xe2ddd0), t: 0.045, mat: 'wood' },
  cafe: { l: ML.METAL, c: () => mc(0xd8cdb0), t: 0.05, mat: 'wood', win: 'port' },
  glass: { l: L.PLANK, c: () => mc(0x4a3626), t: 0.05, mat: 'wood', win: 'full' },
  freezer: { l: ML.METAL, c: () => mc(0xe8ecee), t: 0.12, mat: 'metal' },
  stall: { l: ML.METAL, c: () => mc(0xc8c0a8), t: 0.025, mat: 'metal' },
  steel: { l: ML.METAL, c: () => mc(0x7a8478), t: 0.06, mat: 'metal' }
};
// one leaf, hinge at the local origin, leaf along +x (w), up +y (h), its faces toward +/-z
function mktLeafGeo(look, w, h, push) {
  const g = new Geo(), Lk = DOOR_LOOK[look], c = Lk.c(), t = Lk.t, glassG = new Geo();
  const face = (x0, x1, y0, y1, z, s, l, cc, uv) => {
    const n = [0, 0, s], A = [x0, y0, z], B = [x1, y0, z], C = [x1, y1, z], D = [x0, y1, z];
    if (s > 0) g.quad(A, B, C, D, n, uv(A, B, C, D), cc, l); else g.quad(B, A, D, C, n, uv(B, A, D, C), cc, l);
  };
  const uvDoor = (...P) => P.map(p => [p[0] / w, 1 - p[1] / h]);
  const gap = 0.006;
  if (look === 'glass') {
    // a store door: oak frame round one big pane, push bar, brass kick plate
    const st = 0.11, top = 0.12, bot = 0.32;
    g.box(gap, 0, -t / 2, st, h, t / 2, { l: L.PLANK, c, ts: 1 }); g.box(w - st, 0, -t / 2, w - gap, h, t / 2, { l: L.PLANK, c, ts: 1 });
    g.box(st, h - top, -t / 2, w - st, h, t / 2, { l: L.PLANK, c, ts: 1 }); g.box(st, 0, -t / 2, w - st, bot, t / 2, { l: L.PLANK, c, ts: 1 });
    g.box(st, h * 0.56, -t / 2, w - st, h * 0.56 + 0.07, t / 2, { l: L.PLANK, c, ts: 1 });
    for (const s of [-1, 1]) { g.box(0.03, 0.02, s * t / 2, w - 0.03, 0.24, s * (t / 2 + 0.004), { l: -1, c: mc(0xc8a050) }); g.box(st + 0.04, 1.0, s * (t / 2), w - st - 0.04, 1.04, s * (t / 2 + 0.045), { l: -1, c: mc(0xc8c4b8) }); }
    glassG.quad([st, bot, 0], [w - st, bot, 0], [w - st, h * 0.56, 0], [st, h * 0.56, 0], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.55, 0.62, 0.6], 0.1);
    glassG.quad([st, h * 0.56 + 0.07, 0], [w - st, h * 0.56 + 0.07, 0], [w - st, h - top, 0], [st, h - top, 0], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.55, 0.62, 0.6], 0.1);
    // "PUSH" plate
    g.box(w * 0.5 - 0.1, 1.25, t / 2, w * 0.5 + 0.1, 1.31, t / 2 + 0.003, { l: -1, c: mc(0xc8a050) });
  } else if (look === 'steel') {
    // roll-up shutter: horizontal slats, a bottom bar with a handle (drawn hanging from the top: y from -h to 0)
    g.box(0, -h, -t / 2, w, 0, t / 2, { l: ML.METAL, c, ts: 1 });
    for (let y = -h + 0.1; y < -0.02; y += 0.1) for (const s of [-1, 1]) g.box(0, y - 0.012, s * t / 2, w, y + 0.012, s * (t / 2 + 0.012), { l: ML.METAL, c: mc(0x5e6a5e), ts: 1 });
    g.box(0, -h, -t / 2 - 0.02, w, -h + 0.08, t / 2 + 0.02, { l: -1, c: mc(0x3a3a36) });
    for (const s of [-1, 1]) g.box(w / 2 - 0.12, -h + 0.18, s * (t / 2 + 0.02), w / 2 + 0.12, -h + 0.21, s * (t / 2 + 0.06), { l: -1, c: mc(0x8a8a80) });
  } else {
    g.box(gap, 0, -t / 2, w - gap, h, t / 2, { l: Lk.l === ML.DOOR ? L.PLANK : Lk.l, c, ts: 1, skip: Lk.l === ML.DOOR ? { front: true, back: true } : {} });
    if (Lk.l === ML.DOOR) { face(gap, w - gap, 0, h, t / 2, 1, ML.DOOR, c, uvDoor); face(gap, w - gap, 0, h, -t / 2, -1, ML.DOOR, c, uvDoor); }
    if (look === 'cafe') {   // swing doors into the back: steel kick plate, a round-cornered porthole at eye height
      for (const s of [-1, 1]) { g.box(0.03, 0.03, s * t / 2, w - 0.03, 0.45, s * (t / 2 + 0.003), { l: ML.METAL, c: mc(0xb8bcc0), ts: 1 }); g.box(w / 2 - 0.2, 1.22, s * t / 2, w / 2 + 0.2, 1.72, s * (t / 2 + 0.012), { l: -1, c: mc(0x3a3a3a) }); }
      glassG.quad([w / 2 - 0.17, 1.25, 0], [w / 2 + 0.17, 1.25, 0], [w / 2 + 0.17, 1.69, 0], [w / 2 - 0.17, 1.69, 0], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.5, 0.56, 0.55], 0.12);
    }
    if (look === 'freezer') {   // heavy insulated door: strap hinges and a big chrome latch handle
      for (const y of [0.35, h - 0.35]) for (const s of [-1, 1]) g.box(-0.02, y - 0.05, s * t / 2, 0.38, y + 0.05, s * (t / 2 + 0.02), { l: -1, c: mc(0xb8bcc0) });
      for (const s of [-1, 1]) { g.box(w - 0.2, 0.9, s * t / 2, w - 0.12, 1.2, s * (t / 2 + 0.05), { l: -1, c: mc(0xd0d4d8) }); g.box(w - 0.34, 1.1, s * (t / 2 + 0.03), w - 0.1, 1.15, s * (t / 2 + 0.07), { l: -1, c: mc(0xd8dce0) }); }
      g.box(gap, 0, -t / 2 - 0.004, w - gap, 0.02, t / 2 + 0.004, { l: -1, c: mc(0x202020) });
    }
    if (look === 'stall') { for (const s of [-1, 1]) g.box(w - 0.14, 0.95, s * t / 2, w - 0.06, 1.0, s * (t / 2 + 0.015), { l: -1, c: mc(0x8a8a80) }); }
    else if (look !== 'freezer') {   // knob and rose on both faces, brass
      for (const s of [-1, 1]) { const z0 = s * t / 2, m = m4trs([w - 0.075, 0.98, z0], 0, s * PI / 2, 0); g.cyl(0, 0, 0.032, 0, 0.012, 10, { l: -1, c: mc(0xb89048), m }); g.sphere(w - 0.075, 0.98, z0 + s * 0.055, 0.03, 0.03, 0.026, 10, { l: -1, c: mc(0xc8a050) }); g.cyl(0, 0, 0.01, 0.01, 0.05, 6, { l: -1, c: mc(0xb89048), m }); }
      for (const y of [0.25, h - 0.3]) g.box(-0.012, y, -t / 2 - 0.004, 0.012, y + 0.1, t / 2 + 0.004, { l: -1, c: mc(0x6a5a40) });
    }
  }
  return { mesh: g.build(), glass: glassG.v.length ? glassG.build() : null, push };
}
function mktDoorsInit(doors) {
  const cache = new Map();
  for (const d of doors) {
    const Lk = DOOR_LOOK[d.look], t = Lk.t, w = d.b - d.a, h = d.hi - d.lo;
    d.o = 0; d.st = 0; d.v = 0; d.by = ''; d.snd = 0;
    d.leaves = [];
    const mkLeaf = (hinge, dir, lw) => {
      const key = d.look + ':' + lw.toFixed(3) + ':' + h.toFixed(3); let G = cache.get(key); if (!G) cache.set(key, G = mktLeafGeo(d.look, lw, h));
      // base yaw so that local +x runs from the hinge along the opening
      const yaw = d.ax === 'x' ? (dir > 0 ? 0 : PI) : (dir > 0 ? -PI / 2 : PI / 2);
      d.leaves.push({ hinge, dir, w: lw, yaw, G, m: m4() });
    };
    if (d.kind === 'double') { mkLeaf(d.a, 1, w / 2); mkLeaf(d.b, -1, w / 2); }
    else if (d.kind === 'roll') { const key = 'roll:' + w.toFixed(3) + ':' + h.toFixed(3); let G = cache.get(key); if (!G) cache.set(key, G = mktLeafGeo('steel', w, h)); d.leaves.push({ hinge: d.a, dir: 1, w, yaw: d.ax === 'x' ? 0 : -PI / 2, G, m: m4() }); }
    else if (d.hingeB) mkLeaf(d.b, -1, w);   // hung on the far jamb (so it folds back against the wall it opens beside)
    else mkLeaf(d.a, 1, w);
    // colliders: shut (one box over the opening) and swung open to either side (one per leaf)
    const P = (a, c) => d.ax === 'x' ? [a, c] : [c, a];
    const bx = (a0, c0, a1, c1, extra) => { const p = P(a0, c0), q = P(a1, c1); return { min: [Math.min(p[0], q[0]), d.lo, Math.min(p[1], q[1])], max: [Math.max(p[0], q[0]), d.hi, Math.max(p[1], q[1])], mat: Lk.mat, door: d, off: true, pen: Lk.mat === 'wood', thin: true, ...extra }; };
    const tt = Math.max(t, 0.06) / 2;
    d.shut = [bx(d.a, d.c - tt, d.b, d.c + tt)];
    d.open = { 1: [], [-1]: [] };
    if (d.kind !== 'roll') for (const s of [1, -1]) for (const lf of d.leaves) {
      const a0 = lf.hinge - lf.dir * 0.06, a1 = lf.hinge + lf.dir * 0.02;   // the open leaf stands against the jamb: keep the doorway's width clear
      d.open[s].push(bx(Math.min(a0, a1), s > 0 ? d.c + 0.05 : d.c - 0.05 - lf.w, Math.max(a0, a1), s > 0 ? d.c + 0.05 + lf.w : d.c - 0.05));
    }
    d.boxes = [...d.shut, ...d.open[1], ...d.open[-1]];
    d.ctr = d.ax === 'x' ? [(d.a + d.b) / 2, (d.lo + d.hi) / 2, d.c] : [d.c, (d.lo + d.hi) / 2, (d.a + d.b) / 2];
    d.nrm = d.ax === 'x' ? [0, 0, 1] : [1, 0, 0];
  }
}
// which way a leaf turns for a door going open to side s: the yaw that puts its free end on that side of the wall
function mktLeafAng(d, lf, s) {
  // turning +90 deg (yaw + PI/2) takes local +x from (cos y, -sin y) to (cos(y + PI/2), -sin(y + PI/2)) = (-sin y, -cos y)
  const side = d.ax === 'x' ? -Math.cos(lf.yaw) : -Math.sin(lf.yaw);   // across-wall component of the free end after +90
  return side * s > 0 ? 1 : -1;
}
function mktDoorBoxes(d) {
  for (const b of d.boxes) b.off = true;
  if (d.st === 0) for (const b of d.shut) b.off = false;
  else for (const b of d.open[d.st]) b.off = false;
}
function mktDoorMats(d) {
  const k = Math.abs(d.o), s = Math.sign(d.o) || 1;
  for (const lf of d.leaves) {
    const p = d.ax === 'x' ? [lf.hinge, d.lo, d.c] : [d.c, d.lo, lf.hinge];
    if (d.kind === 'roll') {
      const m = m4trs([p[0], d.hi, p[2]], lf.yaw, 0, 0), q = Math.max(0.04, 1 - k);
      m[4] *= q; m[5] *= q; m[6] *= q; lf.m = m;
    } else lf.m = m4trs(p, lf.yaw + mktLeafAng(d, lf, s) * k * PI / 2 * 0.96, 0, 0);
  }
}
const mktOverlap = (b, x) => b.p[0] + b.r > x.min[0] && b.p[0] - b.r < x.max[0] && b.p[2] + b.r > x.min[2] && b.p[2] - b.r < x.max[2] && b.p[1] < x.max[1] && b.p[1] + b.h > x.min[1];
// is anybody standing where the shut door would be?
function mktDoorBlocked(d) {
  const b = d.shut[0];
  for (const e of ENTS) { if (!e.alive) continue; const p = e.body.p, r = e.body.r || 0.3;
    if (p[0] + r > b.min[0] && p[0] - r < b.max[0] && p[2] + r > b.min[2] && p[2] - r < b.max[2] && p[1] < b.max[1] && p[1] + 1.7 > b.min[1]) return true; }
  return false;
}
// open (away from the point `from`) or shut a door; local = our own act (sent online)
function mktDoorSet(d, st, local, force) {
  if (st === d.st) return false;
  if (st === 0 && !force && mktDoorBlocked(d)) return false;
  const was = d.st; d.st = st; mktDoorBoxes(d);
  if (local) { d.v = MKT.ver = Math.max(MKT.ver, d.v) + 1; d.by = NET.me || ''; }
  mktSounds();
  if (d.kind === 'roll') sfx('mktShutter', { pos: d.ctr, vol: 1.0, ref: 6, rate: st ? 1 : 0.92 });
  else if (st !== 0) mktDoorSnd(d, was === 0 ? 'open' : 'swing');
  d.snd = st === 0 ? 1 : 0;   // the latch clicks when it arrives
  return true;
}
function mktDoorToggle(d, from, local = true) {
  if (d.st !== 0) return mktDoorSet(d, 0, local);
  const side = from ? (vdot(vsub(from, d.ctr), d.nrm) > 0 ? -1 : 1) : 1;   // swing away from whoever opens it
  return mktDoorSet(d, d.kind === 'roll' ? 1 : side, local);
}
// the door in front of an eye (what E / the door button acts on)
function mktDoorAhead(eye, fwd) {
  const h = raycast(eye, fwd, DOORK.reach, { skip: (b) => b.pane != null || b.mat === 'cloth' });
  if (h && h.box && h.box.door) return h.box.door;
  let best = null, bd = 1.6;
  for (const d of MKT.doors) {
    const v = vsub(d.ctr, eye); v[1] *= 0.5; const dist = vlen(v); if (dist > bd + 0.6) continue;
    const ah = vdot(vnorm(v), fwd); if (ah < 0.45) continue;
    const dd = dist - ah * 0.6; if (dd < bd) { bd = dd; best = d; }
  }
  if (best && !losClear(eye, vmad(best.ctr, vnorm(vsub(eye, best.ctr)), 0.25))) return null;
  return best;
}
function mktReset() {
  for (const d of MKT.doors) { d.st = 0; d.o = 0; d.v = 0; d.by = ''; d.snd = 0; mktDoorBoxes(d); mktDoorMats(d); }
  for (const p of MKT.panes) { if (p.broken) { p.broken = false; p.box.off = false; MKT.glassDirty = true; } }
  MKT.ver = 0; MKT.broke = [];
}
// ---- glass ----
const GLASS_VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=3) in vec3 aCol; layout(location=4) in float aA;
uniform mat4 uVP, uModel; out vec3 vW; out vec3 vN; out vec4 vC;
void main(){ vec4 wp = uModel*vec4(aPos,1.0); vW = wp.xyz; vN = mat3(uModel)*aNrm; vC = vec4(aCol, aA); gl_Position = uVP*wp; }`;
const GLASS_FS = `#version 300 es
precision highp float; in vec3 vW; in vec3 vN; in vec4 vC; out vec4 o;
uniform vec3 uCam, uSky, uHor, uFog, uSun, uIn; uniform float uFogDen;
void main(){
  vec3 v = normalize(uCam - vW), n = normalize(vN); if (dot(n, v) < 0.0) n = -n;
  float c = max(dot(n, v), 0.0), fr = 0.05 + 0.95*pow(1.0 - c, 5.0);
  vec3 r = reflect(-v, n);
  bool inside = uCam.x > -23.6 && uCam.x < 23.6 && uCam.z > -15.6 && uCam.z < 25.6 && uCam.y < 6.6;
  vec3 env = inside ? uIn*(0.8 + 0.4*smoothstep(-0.3, 0.3, r.y)) : mix(uHor, uSky, smoothstep(-0.15, 0.55, r.y));
  float sp = inside ? 0.0 : pow(max(dot(r, uSun), 0.0), 260.0);
  vec3 col = mix(vC.rgb, env, clamp(fr*1.4, 0.0, 1.0)) + sp*vec3(1.0, 0.94, 0.82)*1.6;
  float a = clamp(vC.a + fr*0.7 + sp, 0.0, 0.9);
  float f = 1.0 - exp(-length(vW - uCam)*uFogDen); col = mix(col, uFog, f);
  o = vec4(col, a);
}`;
function mktGlassMesh() {
  const g = new Geo(), tint = [0.5, 0.58, 0.56];
  for (const p of MKT.panes) {
    if (p.broken) continue;
    const A = p.ax === 'x' ? [p.a, p.lo, p.c] : [p.c, p.lo, p.a], B = p.ax === 'x' ? [p.b, p.lo, p.c] : [p.c, p.lo, p.b], C = p.ax === 'x' ? [p.b, p.hi, p.c] : [p.c, p.hi, p.b], D = p.ax === 'x' ? [p.a, p.hi, p.c] : [p.c, p.hi, p.a];
    g.quad(A, B, C, D, p.ax === 'x' ? [0, 0, 1] : [1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], p.frost ? [0.8, 0.84, 0.82] : tint, p.frost ? 0.72 : 0.07);
  }
  for (const q of MKT.panesExtra) { const n = vnorm(vcross(vsub(q[1], q[0]), vsub(q[2], q[0]))); g.quad(q[0], q[1], q[2], q[3], n, [[0, 0], [1, 0], [1, 1], [0, 1]], [0.62, 0.68, 0.66], 0.05); }
  if (MKT.glass) { gl.deleteBuffer(MKT.glass.vbo); gl.deleteVertexArray(MKT.glass.vao); }
  MKT.glass = g.v.length ? g.build() : null; MKT.glassDirty = false;
}
function mktDrawGlass() {
  if (!P.glass) P.glass = program(GLASS_VS, GLASS_FS);
  if (MKT.glassDirty) mktGlassMesh();
  const u = P.glass.u; gl.useProgram(P.glass.p);
  gl.uniformMatrix4fv(u.uVP, false, CAM.vp); gl.uniform3fv(u.uCam, CAM.p); gl.uniform3fv(u.uSun, ENV.sunDir); gl.uniform1f(u.uFogDen, ENV.fogDen);
  if (!MKT.gcol) MKT.gcol = { sky: toneMap(ENV.zen.map(x => x * 2.2)), hor: toneMap(ENV.hor), fog: fogSRGB(), inn: [0.34, 0.3, 0.24] };
  gl.uniform3fv(u.uSky, MKT.gcol.sky); gl.uniform3fv(u.uHor, MKT.gcol.hor); gl.uniform3fv(u.uFog, fogSRGB()); gl.uniform3fv(u.uIn, MKT.gcol.inn);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
  if (MKT.glass) { gl.uniformMatrix4fv(u.uModel, false, IDM); gl.bindVertexArray(MKT.glass.vao); gl.drawArrays(gl.TRIANGLES, 0, MKT.glass.count); }
  for (const d of MKT.doors) for (const lf of d.leaves) if (lf.G.glass) { gl.uniformMatrix4fv(u.uModel, false, lf.m); gl.bindVertexArray(lf.G.glass.vao); gl.drawArrays(gl.TRIANGLES, 0, lf.G.glass.count); }
  gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE);
  gl.useProgram(P.lit.p);
}
// a bullet's path through the panes it crosses: each one shatters (and can be climbed through after)
function mktGlassRay(o, d, maxT, local = true) {
  if (!MKT.on) return;
  let from = o, left = maxT;
  for (let k = 0; k < 4; k++) {
    const h = raycast(from, d, left, { skip: (b) => b.pane == null });
    if (!h || !h.box) return;
    mktBreak(MKT.panes[h.box.pane], h.p, d, local);
    from = vmad(h.p, d, 0.05); left -= h.t + 0.05; if (left <= 0) return;
  }
}
function mktBreak(p, at, dir, local) {
  if (!p || p.broken) return;
  p.broken = true; p.box.off = true; MKT.glassDirty = true; if (local) MKT.broke.push(p.id);
  mktSounds();
  const c = at || (p.ax === 'x' ? [(p.a + p.b) / 2, (p.lo + p.hi) / 2, p.c] : [p.c, (p.lo + p.hi) / 2, (p.a + p.b) / 2]);
  sfx('mktGlass', { pos: c, vol: 1, ref: 4, rev: 0.3 });
  const area = (p.b - p.a) * (p.hi - p.lo), n = Math.min(60, 14 + Math.round(area * 10));
  for (let i = 0; i < n; i++) {
    const q = p.ax === 'x' ? [rand(p.a, p.b), rand(p.lo, p.hi), p.c] : [p.c, rand(p.lo, p.hi), rand(p.a, p.b)];
    const v = vadd(vscale(dir || [0, 0, 1], rand(0.5, 3)), [rand(-0.8, 0.8), rand(-0.5, 1.2), rand(-0.8, 0.8)]);
    spawnP({ p: q, v, life: rand(0.7, 1.6), s0: rand(0.02, 0.06), s1: rand(0.015, 0.04), spr: SPR.CHUNK, c: [0.78, 0.86, 0.86, 0.85], g: 11, drag: 0.3, vr: rand(-18, 18) });
  }
  // shards lying on the floor below
  const fl = p.lo - 0.4, nn = p.ax === 'x' ? [0, 0, 1] : [1, 0, 0];
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const q = p.ax === 'x' ? [rand(p.a, p.b), 0, p.c + s * rand(0.2, 1.4)] : [p.c + s * rand(0.2, 1.4), 0, rand(p.a, p.b)]; q[1] = floorAt(q[0], q[2], Math.max(fl, 0.2) + 0.5) + 0.01; if (Math.random() < 0.7) addDecal(q, [0, 1, 0], rand(0.03, 0.07), SPR.CHUNK, [0.8, 0.88, 0.9, 0.7]); }
}
// ---- sounds of the store, made once (doors, the shutter, glass) ----
function mktSounds() {
  if (!AU.ok || !AU.ctx || AU.buf.mktDoorOpen) return;
  const ctx = AU.ctx, nz = () => Math.random() * 2 - 1;
  const creak = (sec, f0, f1, k) => mkBuf(ctx, sec, (d, sr, n) => {
    const bp = BP(f0, 6, sr), bp2 = BP(f0 * 2.7, 8, sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / n, f = lerp(f0, f1, t) * (1 + 0.06 * Math.sin(i / sr * 40)), pulse = Math.max(0, Math.sin(ph)); ph += TAU * f / sr * 0.25;
      d[i] = (bp(nz() * pulse) * 2 + bp2(nz() * pulse)) * Math.min(1, t * 8) * Math.pow(1 - t, 1.2) * k; }
  });
  const latch = (sec, f, heavy) => mkBuf(ctx, sec, (d, sr, n) => { const bp = BP(f, 3, sr), lp = LP(heavy ? 900 : 2600, sr);
    for (let i = 0; i < n; i++) { const t = i / sr; let x = 0; for (const t0 of [0, heavy ? 0.06 : 0.035]) if (t >= t0) x += Math.exp(-(t - t0) * (heavy ? 60 : 110)) * nz(); d[i] = bp(x) * 1.6 + lp(x) * (heavy ? 1.4 : 0.6) + Math.exp(-t * 18) * Math.sin(t * TAU * (heavy ? 70 : 110)) * 0.6; } });
  AU.buf.mktDoorOpen = [0, 1, 2].map(k => { const a = creak(0.55 + k * 0.1, 380 + k * 70, 520 + k * 40, 0.7), b = latch(0.18, 2400, false), sr = ctx.sampleRate, out = ctx.createBuffer(1, a.length, sr), o = out.getChannelData(0), A = a.getChannelData(0), Bd = b.getChannelData(0); for (let i = 0; i < a.length; i++) o[i] = A[i] * 0.55 + (i < Bd.length ? Bd[i] : 0); return out; });
  AU.buf.mktDoorClose = [0, 1].map(k => latch(0.35, 1500 + k * 300, true));
  AU.buf.mktLatchHeavy = [latch(0.5, 900, true)];
  AU.buf.mktShutter = [mkBuf(ctx, 2.2, (d, sr, n) => { const bp = BP(1800, 2, sr), lp = LP(400, sr); for (let i = 0; i < n; i++) { const t = i / sr, rat = Math.max(0, Math.sin(t * TAU * 26)) ** 8, env = Math.min(1, t * 6) * Math.min(1, (2.2 - t) * 2); d[i] = (bp(nz()) * (0.25 + rat) + lp(nz()) * 2) * env; } })];
  AU.buf.mktGlass = [0, 1, 2].map(k => mkBuf(ctx, 1.4, (d, sr, n) => {
    const hp = HP(2500, sr); const pings = Array.from({ length: 70 }, () => [Math.random() * 0.9 ** 1, 2500 + Math.random() * 7000, 0.2 + Math.random()]);
    for (let i = 0; i < n; i++) { const t = i / sr; let x = hp(nz()) * Math.exp(-t * 9) * 1.2 + nz() * Math.exp(-t * 40);
      for (const [t0, f, a] of pings) if (t > t0 && t < t0 + 0.08) x += Math.sin((t - t0) * TAU * f) * Math.exp(-(t - t0) * 60) * a * 0.5 * Math.exp(-t0 * 2);
      d[i] = x; }
  }));
}
// ---- per frame: doors swing, lamps' fans turn, the door under the crosshair, bots open what is in their way ----
function mktTick(dt) {
  if (!MKT.on || !MKT.ready) return;
  for (const d of MKT.doors) {
    if (d.o !== d.st) {
      const sp = (d.kind === 'roll' ? DOORK.roll : DOORK.swing) * (d.look === 'freezer' ? 0.7 : 1);
      const was = d.o; d.o = d.o < d.st ? Math.min(d.st, d.o + sp * dt) : Math.max(d.st, d.o - sp * dt);
      if (d.st === 0 && d.snd && Math.abs(d.o) < 0.06) { d.snd = 0; if (d.kind !== 'roll') mktDoorSnd(d, 'close'); }
      mktDoorMats(d);
    }
  }
  for (const f of MKT.fans) f.a = (f.a + dt * 5.2) % TAU;
  const pe = PLY.ent;
  if (GAME.state === 'play' && pe && pe.alive) {
    const eye = eyeOf(pe), fwd = CAM.fwd || dirYP(PLY.yaw, PLY.pitch), d = mktDoorAhead(eye, fwd);
    MKT.near = d;
    if (IN.useE) { IN.useE = false; if (d) mktDoorToggle(d, eye); }
    // walking into a shut swing door pushes it open
    const b = pe.body, sp = Math.hypot(b.v[0], b.v[2]);
    if (sp > 0.6) for (const dd of MKT.doors) {
      if (dd.st !== 0 || dd.kind === 'roll') continue;
      const rel = vsub(b.p, dd.ctr), across = vdot(rel, dd.nrm), along = dd.ax === 'x' ? rel[0] : rel[2];
      if (Math.abs(across) > DOORK.bump || Math.abs(along) > (dd.b - dd.a) / 2 || b.p[1] > dd.hi - 0.5 || b.p[1] < dd.lo - 0.6) continue;
      const into = -Math.sign(across) * vdot([b.v[0] / sp, 0, b.v[2] / sp], dd.nrm);
      if (into > 0.6) { mktDoorToggle(dd, b.p);
        // shouldering a door open at a run costs a little speed, and the view gives a small knock
        if (sp > DOORK.slowFrom) { const k = sp > 7 ? DOORK.slowSprint : DOORK.slowRun; b.v[0] *= k; b.v[2] *= k; PLY.landV = (PLY.landV || 0) - DOORK.knock * (sp / 8.6); sfx('cloth', { vol: 0.45, rate: 0.9 }); } }
    }
    // a door shut by someone else onto us: step out of it
    for (const dd of MKT.doors) if (dd.st === 0 && mktOverlap(b, dd.shut[0])) { const s = Math.sign(vdot(vsub(b.p, dd.ctr), dd.nrm)) || 1; const q = vmad(b.p, dd.nrm, s * 0.45); b.p[0] = q[0]; b.p[2] = q[2]; }
  } else { MKT.near = null; IN.useE = false; }
  // bots (and the soldiers walking about behind the menu) open the doors in their way
  for (const e of ENTS) {
    if (!e.isBot || !e.alive) continue;
    const b = e.body, sp = Math.hypot(b.v[0], b.v[2]); if (sp < 0.2) continue;
    for (const dd of MKT.doors) {
      if (dd.st !== 0) continue;
      const rel = vsub(b.p, dd.ctr), across = vdot(rel, dd.nrm), along = dd.ax === 'x' ? rel[0] : rel[2];
      if (Math.abs(across) > DOORK.botR || Math.abs(along) > (dd.b - dd.a) / 2 + 0.2 || Math.abs(b.p[1] - dd.lo) > 0.8) continue;
      if (-Math.sign(across) * vdot([b.v[0] / sp, 0, b.v[2] / sp], dd.nrm) > 0.2) mktDoorToggle(dd, b.p, !NET.active);
    }
  }
  const bt = MKT.btn; if (bt) { const on = !!MKT.near && GAME.state === 'play'; if (bt._on !== on) { bt._on = on; bt.style.display = on ? 'flex' : 'none'; } }
  const tip = MKT.tip; if (tip) { const txt = MKT.near && !IS_TOUCH ? (MKT.near.st ? 'E — أغلق الباب' : 'E — افتح الباب') : ''; if (tip._t !== txt) { tip._t = txt; tip.textContent = txt; tip.style.display = txt ? 'block' : 'none'; } }
}
// what the store adds to the frame's draw list: the doors, the lit lamp globes, the fans
function mktDraw() {
  if (!MKT.on || !MKT.ready) return;
  for (const d of MKT.doors) for (const lf of d.leaves) {
    const roll = d.kind === 'roll', inside = d.look === 'stall' || d.look === 'freezer' || d.look === 'cafe' || roll;
    DYN.push({ mesh: lf.G.mesh, m: lf.m, noShadow: inside || !d.sun, shC: d.ctr, shR: 1.5 });
  }
  if (MKT.em) DYN.push({ mesh: MKT.em, m: IDM, emis: 1.1, noShadow: true });
  if (MKT.fanMesh) for (const f of MKT.fans) DYN.push({ mesh: MKT.fanMesh, m: m4trs(f.p, f.a, 0, 0), noShadow: true });
}
function mktFanMesh() {
  const g = new Geo(), dk = mc(0x3a2a1c), br = mc(0x8a6a3a);
  g.cyl(0, 0, 0.12, -0.12, 0.05, 12, { l: -1, c: br }); g.cyl(0, 0, 0.02, 0.05, 0.5, 6, { l: -1, c: dk });
  for (let k = 0; k < 4; k++) g.box(0.12, -0.04, -0.07, 0.75, -0.025, 0.07, { l: L.PLANK, c: mc(0x6a4a2a), ts: 1, m: m4trs([0, 0, 0], k * PI / 2, 0, 0.08) });
  return g.build();
}
// the door button on phones and the prompt on desktop
function mktUI() {
  if (MKT.btn || !document.getElementById('touch')) return;
  const b = document.createElement('div'); b.className = 'tb'; b.id = 'bDoor'; b.setAttribute('aria-label', 'باب');
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 21.5V3.5h10.5v18"/><path d="M15.5 5.5l4 1.6v13.2l-4 1.2"/><circle class="f" cx="12.6" cy="12.6" r="1.2"/><path d="M3 21.5h18"/></svg>';
  b.style.cssText = 'width:13vmin;height:13vmin;right:44vmin;bottom:40vmin;display:none;background:rgba(150,120,60,.34)';
  b._down = () => { IN.useE = true; }; $('touch').appendChild(b); MKT.btn = b;
  const t = document.createElement('div'); t.id = 'doorTip';
  t.style.cssText = 'position:fixed;left:50%;top:58%;transform:translateX(-50%);font:800 14px Cairo,sans-serif;color:#f3ecd8;text-shadow:0 1px 3px #000;background:#0006;border:1px solid #f3ecd833;border-radius:8px;padding:2px 10px;pointer-events:none;display:none;z-index:11';
  ($('hud') || document.body).appendChild(t); MKT.tip = t;
}
// ---- online: doors and broken panes travel in our presence; the newest act on each door wins ----
function mktNetOut() {
  if (!MKT.on) return null;
  const dv = []; for (const d of MKT.doors) if (d.v > 0) dv.push([d.id, d.st, d.v]);
  const br = []; for (const p of MKT.panes) if (p.broken) br.push(p.id);
  return dv.length || br.length ? { d: dv, g: br } : null;
}
function mktNetIn(q, peer) {
  if (!MKT.on || !q || typeof q !== 'object') return;
  if (Array.isArray(q.d)) for (const it of q.d) {
    if (!Array.isArray(it)) continue;
    const d = MKT.doors[it[0] | 0], st = clamp(it[1] | 0, -1, 1), v = it[2] | 0; if (!d || (d.kind === 'roll' && st < 0)) continue;
    if (v > d.v || (v === d.v && st !== d.st && String(peer) > String(d.by || NET.me || ''))) {
      d.v = v; d.by = peer; MKT.ver = Math.max(MKT.ver, v);
      if (st !== d.st) mktDoorSet(d, st, false, true);
    }
  }
  if (Array.isArray(q.g)) for (const id of q.g) { const p = MKT.panes[id | 0]; if (p && !p.broken) mktBreak(p, null, null, false); }
}

// ---- building it ----
async function buildMarket(prog) {
  const ve = MAPS.st.village && MAPS.st.village.env; if (ve) Object.assign(ENV, JSON.parse(JSON.stringify(ve)));
  const step = (f) => new Promise(r => setTimeout(() => { f(); r(); }, 16));
  const t0 = performance.now(), R = mktRng(1944);
  let canv, geo, cnt;
  if (!MKT.tex) {
    prog && prog(0.05, 'سوبر ماركت ليبرتي · رسم الخامات…');
    await step(() => { canv = mktTextures(R); });
    await step(() => { MKT.baseTex = MKT.baseTex || TEXARR; MKT.tex = mktTexArray(canv); });
  }
  prog && prog(0.3, 'بناء المتجر والغرف…');
  await step(() => { geo = mktGeometry(mktRng(44)); });
  prog && prog(0.5, 'الأبواب والزجاج…');
  const old = { boxes: W.boxes, bounds: W.bounds, grid: Object.assign({}, GRID), nav: { nodes: NAV.nodes, grid: NAV.grid, ok: NAV.ok }, terr: TERR.on };
  await step(() => {
    mktDoorsInit(geo.doors);
    MKT.doors = geo.doors; MKT.panes = geo.panes; MKT.panesExtra = geo.panesExtra; MKT.fans = geo.fans; MKT.lamps = geo.lamps; MKT.rooms = geo.rooms;
    // the world: walls + door boxes (all off for now, so the navigation runs through every doorway)
    W.boxes = geo.B.concat(...geo.doors.map(d => d.boxes)); W.bounds = geo.bounds; TERR.on = false;
    buildGrid();
  });
  prog && prog(0.62, 'إضاءة المتجر (مصابيح السقف والظلال)…');
  await step(() => { mktGoodsPrep(geo); MKT.hum = geo.hum; cnt = mktBake(geo.G.v, geo.rooms); });
  prog && prog(0.85, 'طرق الجنود بين الممرات…');
  await step(() => {
    W.mesh = worldChunked(geo.G.v); MKT.em = geo.GE.build(); MKT.fanMesh = mktFanMesh(); MKT.glassDirty = true;
    W.spawns = geo.spawns; W.emitters = []; W.decals = [];
    MKT.navB = true; buildNav(); MKT.navB = false;
    for (const d of MKT.doors) { mktDoorBoxes(d); mktDoorMats(d); }
    // a door under the roof can never throw a shadow the sun would show: only doors the sun can reach are drawn into the
    // shadow map each frame (the shadow of the building itself is drawn once and kept)
    for (const d of MKT.doors) {
      d.sun = false;
      const tg = d.ax === 'x' ? [1, 0, 0] : [0, 0, 1], w = (d.b - d.a) / 2;
      for (const s of [1, -1]) for (const o of [0.3, 0.9, 1.6]) for (const u of [-0.8, 0, 0.8]) for (const hy of [0.15, 0.55, 0.95]) {
        if (d.sun) break;
        const p = vmad(vmad(d.ctr, d.nrm, s * o), tg, u * w); p[1] = lerp(d.lo, d.hi, hy);
        if (!raycast(p, ENV.sunDir, 80, { skip: (b) => b.door || b.pane != null })) d.sun = true;
      }
    }
    // the sun's square fitted round the store and its lot
    const L = ENV.sunDir, c = [0, 2, 0], eye = vmad(c, L, 90), view = m4lookAt(eye, c, [0, 1, 0]);
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const x of [-36, 42]) for (const y of [-1, 12]) for (const z of [-36, 42 + MK.SZ]) { const p = m4xf(view, [x, y, z]); for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i]); mx[i] = Math.max(mx[i], p[i]); } }
    MKT.lightVP = m4mul(m4ortho(mn[0], mx[0], mn[1], mx[1], -mx[2] - 5, -mn[2] + 5), view);
    MKT.ready = true; MKT.ver = 0; MKT.broke = [];
  });
  mktUI();
  MKT.stats = { ms: Math.round(performance.now() - t0), tris: W.mesh.count / 3, bakePts: cnt, boxes: W.boxes.length, nav: NAV.nodes.length, doors: MKT.doors.length, panes: MKT.panes.length };
  console.log('market', MKT.stats);
  prog && prog(1, '');
}
// the store's footsteps outside: the lot and walks are hard, the lawn soft
function mktSurface(p) {
  const x = p[0], z = p[2];
  if (x > 32 && z > -16 && z < 19.2 + MK.SZ) return 'grass';
  if (z > 46 + MK.SZ || z < -40 || x < -40 || x > 40) return 'grass';
  return 'stone';
}
// the little map's ground: the lot, the walks, the store's floor (walls and fixtures are drawn over it from the boxes)
function mktMinimapBg(c) {
  c.fillStyle = 'rgba(46,52,36,0.92)'; c.fillRect(0, 0, 300, 208);
  const R = (x0, z0, x1, z1, col) => { const a = mmXY(x0, z0), b = mmXY(x1, z1); c.fillStyle = col; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); };
  const S = MK.SZ, F = MK.Z1;
  R(-40, 19.2 + S, 40, 41 + S, 'rgba(70,70,68,0.9)'); R(-40, F, 40, 19.2 + S, 'rgba(150,146,136,0.85)'); R(-40, -40, 40, -16, 'rgba(120,118,110,0.85)'); R(-34, -16, -24, F, 'rgba(120,118,110,0.85)'); R(24, -16, 32, F, 'rgba(120,118,110,0.85)');
  R(-24, -16, 24, F, 'rgba(176,166,140,0.9)'); R(-24, -6, 24, F, 'rgba(196,186,156,0.92)');
}
// ---- end 05c_market.js ----
