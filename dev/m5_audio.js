// ---- the store's sounds: recorded doors and the shop bell, the hum of its machines, the sound of its rooms ----
// Doors: recordings (CC0: qubodup "Door Set", "100 CC0 wood and metal SFX"), a set per kind of door. The shop's glass
// doors also ring the bell on its spring over the door (a bell made here: partials of a small cast bell, struck again
// and again as it bounces). Machines: refrigerated cases, freezers and the soda cooler hum and tick, ceiling fans
// whoosh, the lane lights buzz, a radio plays dance music on the service desk; the nearest few are heard where they
// stand. Rooms: the reverb follows the room you stand in (its size from the walls around you), so a shot in the hall
// booms and rolls, in a washroom it rings bright and short, in a small room it is a tight slap.
const MKAU = { R: 12, n: 4, nPhone: 3, live: [], t: 0, bus: null, built: false, tone: null };
const DOOR_SND = {
  glass: ['mkdGlassOpen', 'mkdGlassClose', 1.0, 6],
  oak: ['mkdWoodOpen', 'mkdWoodClose', 1.0, 5], green: ['mkdWoodOpen', 'mkdWoodClose', 1.0, 5], white: ['mkdWoodOpen', 'mkdWoodClose', 0.95, 5],
  cafe: ['mkdLightOpen', 'mkdLightClose', 1.0, 5], stall: ['mkdLightOpen', 'mkdLightClose', 0.8, 4],
  freezer: ['mkdMetalOpen', 'mkdMetalClose', 1.0, 6], steel: ['mkdMetalOpen', 'mkdMetalClose', 1.0, 6]
};
// ev: 'open' (from shut), 'swing' (open the other way), 'close' (the latch arrives)
function mktDoorSnd(d, ev) {
  const S = DOOR_SND[d.look], have = S && AU.buf[S[0]];
  const pos = d.ctr, rate = d.look === 'stall' ? 1.15 : d.look === 'white' ? 1.04 : 1;
  if (!have) {   // the synthesized set (before the recordings are decoded)
    if (ev === 'close') sfx(d.look === 'freezer' ? 'mktLatchHeavy' : 'mktDoorClose', { pos, vol: 0.9, ref: 5, rate });
    else sfx(d.look === 'freezer' ? 'mktLatchHeavy' : 'mktDoorOpen', { pos, vol: ev === 'open' ? 0.9 : 0.6, ref: 5, rate });
    return;
  }
  const [o, c, v, ref] = S;
  if (ev === 'close') sfx(c, { pos, vol: v, ref, rate: rate * rand(0.97, 1.03), norand: true, rev: 0.25, pri: 2 });
  else sfx(o, { pos, vol: ev === 'open' ? v : v * 0.7, ref, rate: rate * rand(0.97, 1.03), norand: true, rev: 0.2, pri: 2 });
  // the bell over a shop door: rings on every swing, softer as the door shuts
  if (d.look === 'glass' && AU.buf.mkdBellOpen) {
    const bp = d.ax === 'x' ? [(d.a + d.b) / 2, d.hi + 0.12, d.c - 0.25] : [d.c, d.hi + 0.12, (d.a + d.b) / 2];
    sfx(ev === 'close' ? 'mkdBellClose' : 'mkdBellOpen', { pos: bp, vol: ev === 'close' ? 0.55 : 0.8, ref: 6, rate: rand(0.99, 1.01), norand: true, rev: 0.35, pri: 2, delay: ev === 'close' ? 0 : 0.06 });
  }
}

// ---- machines ----
function mktHumSounds() {
  if (MKAU.built || !AU.ok || !AU.ctx) return; MKAU.built = true;
  const ctx = AU.ctx, B = AU.buf, n1 = () => Math.random() * 2 - 1;
  // a refrigerated case: the compressor (60-cycle motor and its harmonics, slightly unsteady), the condenser fan's
  // air, a faint relay tick now and then
  B.mktHumCase = mkLoop(ctx, 6, (d, sr, n) => { const bp = BP(520, 0.7, sr), lo = LP(1800, sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, w = 1 + 0.004 * Math.sin(TAU * 0.37 * t); ph += TAU * 60 * w / sr;
      const m = Math.sin(ph) * 0.35 + Math.sin(ph * 2 + 0.4) * 0.55 + Math.sin(ph * 3 + 1.1) * 0.22 + Math.sin(ph * 4 + 2) * 0.12 + Math.sin(ph * 6) * 0.05;
      d[i] = m * (0.85 + 0.15 * Math.sin(TAU * 1.7 * t)) + lo(bp(n1())) * 1.6; } });
  // a chest freezer: a deeper, rougher motor with a rattle in its housing
  B.mktHumChest = mkLoop(ctx, 5, (d, sr, n) => { const lo = LP(900, sr), bp = BP(240, 2, sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * 30 / sr; const thump = Math.pow(Math.max(0, Math.sin(ph)), 6);
      d[i] = (Math.sin(ph * 2) * 0.5 + Math.sin(ph * 4 + 0.7) * 0.4 + Math.sin(ph * 8) * 0.12) * (0.8 + 0.2 * Math.sin(TAU * 0.9 * t)) + bp(n1()) * thump * 2.2 + lo(n1()) * 0.35; } });
  // a ceiling fan: four blades turning slowly (the air in pulses), a small motor hum
  B.mktFan = mkLoop(ctx, 6, (d, sr, n) => { const bp = BP(380, 0.6, sr), bp2 = BP(1100, 0.9, sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * 120 / sr; const bl = 0.55 + 0.45 * Math.pow(Math.sin(PI * 3.3 * t), 2);
      d[i] = (bp(n1()) * 2.2 + bp2(n1()) * 0.5) * bl + Math.sin(ph) * 0.06; } });
  // the lane lights' ballasts
  B.mktBuzz = mkLoop(ctx, 3, (d, sr, n) => { let ph = 0; const bp = BP(2400, 3, sr);
    for (let i = 0; i < n; i++) { ph += TAU * 120 / sr; const s = Math.sin(ph); d[i] = Math.sign(s) * Math.pow(Math.abs(s), 0.3) * 0.25 + Math.sin(ph * 3) * 0.2 + bp(n1()) * 0.15; } });
  // the radio on the service desk: a little swing band on an AM station (walking bass, chord stabs on the off-beats,
  // brushes on the snare), through a small speaker, with the station's crackle and a slow fade in and out
  B.mktRadio = mkLoop(ctx, 12.8, (d, sr, n) => {
    const beat = 0.4, prog = [[130.8, [261.6, 329.6, 392.0, 440.0]], [110.0, [277.2, 329.6, 392.0, 440.0]], [146.8, [293.7, 349.2, 440.0, 523.3]], [98.0, [293.7, 349.2, 392.0, 493.9]]];
    const walk = [0, 4, 7, 9], hp = HP(280, sr), lp = LP(2600, sr), lp2 = LP(3400, sr), crk = BP(3000, 0.8, sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr, b = Math.floor(t / beat), tb = t - b * beat, bar = Math.floor(b / 4) % 4, [root, ch] = prog[bar];
      const bf = root * Math.pow(2, walk[b % 4] / 12); let y = Math.sin(TAU * bf * t) * Math.exp(-tb * 5) * 0.9 + Math.sin(TAU * bf * 2 * t) * Math.exp(-tb * 8) * 0.25;
      // chord stabs on the "and" of 2 and 4 (swung), a muted brass-like tone
      const st = (b % 2 === 1) ? tb - beat * 0.66 : -1;
      if (st >= 0) { let c = 0; for (const f of ch) { const p = (f * t) % 1; c += (p * 2 - 1) * 0.6 + Math.sin(TAU * f * t) * 0.4; } y += c * 0.18 * Math.exp(-st * 7) * Math.min(1, st * 80); }
      // a clarinet-ish melody line (a few held notes)
      const mel = [523.3, 587.3, 659.3, 587.3, 523.3, 440.0, 493.9, 523.3][Math.floor(t / (beat * 2)) % 8], mt = (t % (beat * 2)) / (beat * 2);
      y += (Math.sin(TAU * mel * t) + 0.3 * Math.sin(TAU * mel * 3 * t)) * 0.22 * Math.min(1, mt * 12) * (1 - mt * 0.5) * (1 + 0.04 * Math.sin(TAU * 5.5 * t));
      // brushes: swung eighths
      const sw = (tb < beat * 0.66 ? tb : tb - beat * 0.66); y += n1() * 0.12 * Math.exp(-sw * 30) * (b % 2 ? 1.3 : 0.8);
      let x = lp(hp(y)); x = Math.tanh(x * 1.6) * 0.8;
      x = x * (0.92 + 0.08 * Math.sin(TAU * 0.21 * t)) + crk(n1()) * 0.05 + (Math.random() < 0.0004 ? n1() * 0.6 : 0) + lp2(n1()) * 0.03;
      d[i] = x;
    }
  });
  // the hall itself: air, the distant mix of its machines, a far-off street
  B.mktTone = mkLoop(ctx, 8, (d, sr, n) => { const lo = LP(220, sr), lo2 = LP(700, sr); let ph = 0;
    for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * 120 / sr; d[i] = lo(n1()) * 2.4 + lo2(n1()) * 0.5 + Math.sin(ph) * 0.03 * (1 + 0.3 * Math.sin(TAU * 0.13 * t)); } });
}
const HUMK = { case: ['mktHumCase', 0.28, 2.2], chest: ['mktHumChest', 0.25, 1.8], fan: ['mktFan', 0.18, 2.5], neon: ['mktBuzz', 0.05, 1.5], radio: ['mktRadio', 0.4, 2.5] };
function mktHumTick(dt) {
  if (!AU.ok || !AMB || !MKT.on || !MKT.ready || !MKT.hum) { if (MKAU.live.length) mktHumStop(); return; }
  mktHumSounds();
  MKAU.t -= dt; if (MKAU.t > 0) return; MKAU.t = 0.5;
  const ctx = AU.ctx, now = ctx.currentTime;
  if (!MKAU.bus) { MKAU.bus = ctx.createGain(); MKAU.bus.gain.value = ambLevel() * AMBMIX.mkt; MKAU.bus.connect(AU.master); }
  const c = CAM.p, N = IS_TOUCH ? MKAU.nPhone : MKAU.n, room = mktRoomAt(MKT.rooms, c), inStore = room && room.id === 'sales';
  const near = MKT.hum.filter(h => HUMK[h.k]).map(h => ({ h, d: vdist(h.p, c) })).filter(e => e.d < MKAU.R).sort((a, b) => a.d - b.d).slice(0, N);
  // keep the ones still near, fade out the rest, start the new ones
  for (const L of MKAU.live) { if (!L.dead && !near.some(e => e.h === L.h)) { L.g.gain.setTargetAtTime(0, now, 0.3); L.dead = now + 1.5; } }   // once: a far machine stops after its fade
  MKAU.live = MKAU.live.filter(L => { if (L.dead && now > L.dead) { try { L.src.stop(); } catch (e) { } return false; } return true; });
  for (const e of near) {
    let L = MKAU.live.find(L => L.h === e.h && !L.dead);
    const [buf, vol, ref] = HUMK[e.h.k], occl = !losClear(c, e.h.p), v = vol * (occl ? 0.55 : 1);
    if (!L) {
      const src = ctx.createBufferSource(); src.buffer = AU.buf[buf]; src.loop = true; src.playbackRate.value = rand(0.97, 1.03);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 12000; const g = ctx.createGain(); g.gain.value = 0;
      const pn = ctx.createPanner(); pn.panningModel = 'equalpower'; pn.distanceModel = 'inverse'; pn.refDistance = ref; pn.rolloffFactor = 1.3;
      if (pn.positionX) { pn.positionX.value = e.h.p[0]; pn.positionY.value = e.h.p[1]; pn.positionZ.value = e.h.p[2]; } else pn.setPosition(e.h.p[0], e.h.p[1], e.h.p[2]);
      src.connect(lp); lp.connect(g); g.connect(pn); pn.connect(MKAU.bus); src.start(0, Math.random() * src.buffer.duration);
      L = { h: e.h, src, g, lp }; MKAU.live.push(L);
    }
    L.g.gain.setTargetAtTime(v, now, 0.4); L.lp.frequency.setTargetAtTime(occl ? 1500 : 12000, now, 0.3);
  }
  // the hall's own tone while inside the store
  if (!MKAU.tone && AU.buf.mktTone) { const src = ctx.createBufferSource(); src.buffer = AU.buf.mktTone; src.loop = true; const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(MKAU.bus); src.start(); MKAU.tone = { src, g }; }
  if (MKAU.tone) MKAU.tone.g.gain.setTargetAtTime(inStore ? 0.035 : room ? 0.018 : 0, now, 0.6);
}
function mktHumStop() {
  const now = AU.ctx ? AU.ctx.currentTime : 0;
  for (const L of MKAU.live) { try { L.g.gain.setTargetAtTime(0, now, 0.1); L.src.stop(now + 0.5); } catch (e) { } }
  MKAU.live = [];
  if (MKAU.tone) { try { MKAU.tone.g.gain.setTargetAtTime(0, now, 0.1); MKAU.tone.src.stop(now + 0.5); } catch (e) { } MKAU.tone = null; }
}

// ---- the sound of rooms ----
// Two convolvers crossfade when the room changes. Each impulse response is made for the room: early reflections at the
// distances the probe measured (each from its side), then a dense tail whose highs die faster than its lows, as long
// as the room's reverberation time. Class by size (and by the store's room, where we know it).
const ROOMAC = { cls: '', want: '', since: 0, a: null, b: null, ga: null, gb: null, cur: 0, k: 1, tail: 0.35, irs: {} };
const ROOM_CLS = {
  closet: { rt: 0.35, hf: 6000, er: 1.0, lvl: 0.7, k: 0.75, tail: 0.15 },
  small: { rt: 0.5, hf: 5000, er: 0.9, lvl: 0.8, k: 0.9, tail: 0.2 },
  room: { rt: 0.75, hf: 4200, er: 0.8, lvl: 0.85, k: 1.0, tail: 0.25 },
  tile: { rt: 1.05, hf: 7500, er: 1.0, lvl: 0.95, k: 1.25, tail: 0.25 },
  stock: { rt: 1.2, hf: 3800, er: 0.75, lvl: 0.95, k: 1.3, tail: 0.3 },
  hall: { rt: 1.9, hf: 3600, er: 0.6, lvl: 1.0, k: 1.6, tail: 0.42 }
};
function roomAcBuild(ctx, master) {
  AU.revIn = ctx.createGain();
  const eq1 = ctx.createBiquadFilter(); eq1.type = 'lowshelf'; eq1.frequency.value = 160; eq1.gain.value = 3;   // the room's body
  const eq2 = ctx.createBiquadFilter(); eq2.type = 'highshelf'; eq2.frequency.value = 7000; eq2.gain.value = -3;
  const out = ctx.createGain(); out.gain.value = 0.8;
  ROOMAC.a = ctx.createConvolver(); ROOMAC.b = ctx.createConvolver(); ROOMAC.a.normalize = false; ROOMAC.b.normalize = false;
  ROOMAC.ga = ctx.createGain(); ROOMAC.gb = ctx.createGain(); ROOMAC.ga.gain.value = 1; ROOMAC.gb.gain.value = 0;
  ROOMAC.a.buffer = roomIR(ctx, 'room', null); ROOMAC.cls = 'room'; ROOMAC.cur = 0;
  AU.revIn.connect(ROOMAC.a); AU.revIn.connect(ROOMAC.b); ROOMAC.a.connect(ROOMAC.ga); ROOMAC.b.connect(ROOMAC.gb);
  ROOMAC.ga.connect(eq1); ROOMAC.gb.connect(eq1); eq1.connect(eq2); eq2.connect(out); out.connect(master);
}
function roomIR(ctx, cls, dists) {
  const C = ROOM_CLS[cls], sr = ctx.sampleRate, n = Math.floor(sr * Math.min(2.6, C.rt * 1.25)), b = ctx.createBuffer(2, n, sr);
  const L = b.getChannelData(0), Rr = b.getChannelData(1);
  // early reflections: one per measured wall (round trip), panned to its side, plus a few second-order ones
  const er = [];
  if (dists) dists.forEach((d, i) => { if (d > 0.4 && d < 30) { const a = i / dists.length * TAU; er.push([2 * d / 343, Math.cos(a), 1 / (1 + d * 0.25)]); er.push([2 * d / 343 * 1.9 + 0.003, -Math.cos(a) * 0.5, 0.45 / (1 + d * 0.3)]); } });
  for (let k = 0; k < 10; k++) er.push([rand(0.004, Math.min(0.06, C.rt * 0.08)), rand(-1, 1), rand(0.3, 0.7)]);
  for (const [t, pan, a] of er) { const i = Math.floor(t * sr); if (i >= n - 4) continue; const g = a * C.er * (Math.random() < 0.5 ? -1 : 1);
    L[i] += g * Math.sqrt(0.5 * (1 - pan)) * 1.2; Rr[i] += g * Math.sqrt(0.5 * (1 + pan)) * 1.2; L[i + 1] += g * 0.4 * Math.sqrt(0.5 * (1 - pan)); Rr[i + 1] += g * 0.4 * Math.sqrt(0.5 * (1 + pan)); }
  // late tail: decorrelated noise, -60 dB at rt, highs lost faster than lows, builds up over the first 15-40 ms
  const dec = 6.9 / C.rt, bu = Math.min(0.04, C.rt * 0.03);
  for (const [ch, seed] of [[L, 0], [Rr, 1]]) {
    let y = 0, a = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; if ((i & 63) === 0) { const fc = 300 + C.hf * Math.exp(-t / (C.rt * 0.35)); a = 1 - Math.exp(-TAU * fc / sr); }
      y += a * ((Math.random() * 2 - 1) - y);
      ch[i] += y * Math.exp(-t * dec) * Math.min(1, t / bu) * 0.55;
    }
  }
  // the same loudness for every room, then the room's own level
  let e = 0; for (let i = 0; i < n; i++) e += L[i] * L[i] + Rr[i] * Rr[i];
  const k = C.lvl * 0.9 / Math.sqrt(e / 2 || 1); for (let i = 0; i < n; i++) { L[i] *= k; Rr[i] *= k; }
  return b;
}
// called by the probe (four times a second): which room, how big
function roomAcProbe(indoor, hits, up, now) {
  if (!ROOMAC.a) return;
  let cls = ROOMAC.cls;
  if (indoor) {
    const ds = hits.map(h => h ? h.t : 30).sort((a, b) => a - b), med = ds[ds.length >> 1], h = up ? up.t : 3;
    const room = MKT.on && MKT.ready ? mktRoomAt(MKT.rooms, CAM.p) : null;
    if (room) cls = room.id === 'sales' ? 'hall' : room.id === 'stock' || room.id === 'prep' ? 'stock' : room.id === 'men' || room.id === 'women' ? 'tile' : room.id === 'freezer' || room.id === 'cooler' || room.id === 'jan' ? 'closet' : 'room';
    else cls = med < 2.2 ? 'closet' : med < 3.6 ? 'small' : med < 7 || h < 3.2 ? 'room' : 'stock';
  }
  ROOMAC.k = ROOM_CLS[cls].k; ROOMAC.tail = ROOM_CLS[cls].tail;
  if (cls === ROOMAC.cls) { ROOMAC.want = ''; return; }
  if (ROOMAC.want !== cls) { ROOMAC.want = cls; ROOMAC.since = now; return; }
  if (now - ROOMAC.since < 0.4) return;   // stood there a moment: swap
  const ctx = AU.ctx, dists = hits.map(h => h ? h.t : 0), ir = roomIR(ctx, cls, dists);
  // the silent one of the pair is replaced by a fresh convolver with the new room (some browsers refuse a second buffer)
  const useB = !ROOMAC.cur, old = useB ? ROOMAC.b : ROOMAC.a, gIn = useB ? ROOMAC.gb : ROOMAC.ga, gOut = useB ? ROOMAC.ga : ROOMAC.gb;
  const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = ir;
  try { AU.revIn.disconnect(old); old.disconnect(); } catch (e) { }
  AU.revIn.connect(conv); conv.connect(gIn); if (useB) ROOMAC.b = conv; else ROOMAC.a = conv;
  gIn.gain.cancelScheduledValues(now); gOut.gain.cancelScheduledValues(now);
  gIn.gain.setTargetAtTime(1, now, 0.12); gOut.gain.setTargetAtTime(0, now, 0.12);
  ROOMAC.cur ^= 1; ROOMAC.cls = cls; ROOMAC.want = '';
}
const MKT_SND_CREDITS = 'Store doors: qubodup "Door Set", rubberduck "100 CC0 wood and metal SFX" (CC0) – OpenGameArt.org; shop bell and machine hums synthesized in game';
