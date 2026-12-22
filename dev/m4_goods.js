// ---- the goods on the shelves, in 3D ----
// Every facing on a shelf front is a real can, carton, jar, bottle or sack (one shape per kind, scaled and labelled per
// design, drawn instanced). Up close (MKGD.R) the shapes are drawn; at any distance a flat card of each facing's label,
// part of the store's static mesh and lit like it, stands inside the shape, so far away the shelves still read as full
// and near by the card is hidden in the can. The rows behind the front one are their tops only (built in mktGeometry).
const MKGD = { R: 6.5, Rphone: 5.0, protos: null, kinds: ['can', 'box', 'sack', 'jar', 'bottle'], data: null, runs: null, grid: null, key: '', n: 0, drawn: 0, prog: null };
const GOODS_VS = LIT_VS
  .replace('layout(location=3) in vec3 aCol; layout(location=4) in float aLayer;',
    'layout(location=3) in vec3 aCol; layout(location=4) in float aLayer;\nlayout(location=5) in vec4 iA; layout(location=6) in vec4 iB; layout(location=7) in vec4 iC; layout(location=8) in vec4 iD; layout(location=9) in vec4 iE;')
  .replace('vec4 wp = uModel*vec4(aPos,1.0);\n  vec3 n = normalize(mat3(uModel)*aNrm);\n  vW = wp.xyz; vN = n; vUV = aUV; vC = aCol; vL = aLayer;',
    `float cy = cos(iA.w), sy = sin(iA.w); vec3 q = aPos*iB.xyz, mn = aNrm/iB.xyz;
  vec4 wp = vec4(iA.xyz + vec3(cy*q.x + sy*q.z, q.y, -sy*q.x + cy*q.z), 1.0);
  vec3 n = normalize(vec3(cy*mn.x + sy*mn.z, mn.y, -sy*mn.x + cy*mn.z));
  vW = wp.xyz; vN = n; vUV = aUV; vL = aLayer; vC = aCol*iC.rgb;
  if (aLayer < -2.5) { if (aLayer > -3.5 && iB.w > -0.5) { vL = iB.w; vUV = iD.xy + aUV*iD.zw; } else { vL = -1.0; vC *= iE.rgb; } }`);
if (!GOODS_VS.includes('iA.w')) throw new Error('goods shader patch failed');
// the shapes, 1 m wide, high and deep (origin at the bottom centre, label toward +z); layer -3 = the design's label,
// -4 = the design's colour, others as usual
function mktGoodsProtos() {
  const P = {}, seg = 10, lidC = [0.86, 0.85, 0.82], LU = (i) => [((i & 7) + 0.5) / 8, ((i >> 3) + 0.5) / 8];
  // a round body from y0 to y1 (radius r0 at y0, r1 at y1), label v from v0 to v1, front of the wrap at u = uf
  const band = (g, y0, y1, r0, r1, l, c, v0, v1, uf, segs = seg) => {
    for (let i = 0; i < segs; i++) {
      const a0 = i / segs * TAU - PI, a1 = (i + 1) / segs * TAU - PI;   // from the back round to the back, front (a = 0) in the middle
      const p = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r], nn = (a) => vnorm([Math.sin(a), (r0 - r1) / Math.max(1e-4, y1 - y0) * 0.5, Math.cos(a)]);
      const u0 = uf + a0 / TAU, u1 = uf + a1 / TAU;
      const A = p(a0, r0, y0), B = p(a1, r0, y0), C = p(a1, r1, y1), D = p(a0, r1, y1);
      g.vert(A, nn(a0), [u0, v1], c, l); g.vert(B, nn(a1), [u1, v1], c, l); g.vert(C, nn(a1), [u1, v0], c, l);
      g.vert(A, nn(a0), [u0, v1], c, l); g.vert(C, nn(a1), [u1, v0], c, l); g.vert(D, nn(a0), [u0, v0], c, l);
    }
  };
  const disc = (g, y, r, l, c, uvc, ur, segs = seg) => {
    for (let i = 0; i < segs; i++) { const a0 = i / segs * TAU, a1 = (i + 1) / segs * TAU;
      g.tri([0, y, 0], [Math.sin(a0) * r, y, Math.cos(a0) * r], [Math.sin(a1) * r, y, Math.cos(a1) * r], [0, 1, 0], uvc, [uvc[0] + Math.sin(a0) * ur, uvc[1] + Math.cos(a0) * ur], [uvc[0] + Math.sin(a1) * ur, uvc[1] + Math.cos(a1) * ur], c, l); }
  };
  { // can: the labelled wrap (its rims are painted on it), a lid pressed a little into the top, the rolled rim round it
    const g = new Geo();
    band(g, 0, 0.965, 0.5, 0.5, -3, [1, 1, 1], 0.03, 1.0, 0.31);
    band(g, 0.965, 1.0, 0.5, 0.48, -1, lidC, 0, 0, 0);
    disc(g, 0.985, 0.48, ML.LIDS, [1, 1, 1], LU(9), 0.055);
    P.can = g; }
  { // carton: printed front, the sides and top in the design's colour (a little darker), no back or bottom (never seen)
    const g = new Geo(), F = -3, S = -4;
    g.quad([-0.5, 0, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [-0.5, 1, 0.5], [0, 0, 1], [[0, 1], [1, 1], [1, 0], [0, 0]], [1, 1, 1], F);
    g.quad([-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5], [-0.5, 1, -0.5], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.9, 0.9, 0.9], S);
    g.quad([0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, -0.5], [0.5, 1, 0.5], [1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.72, 0.72, 0.72], S);
    g.quad([-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5], [-1, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.72, 0.72, 0.72], S);
    P.box = g; }
  { // sack: a paper bag, printed front bulging out, sides pinched in at the top, the top folded over
    const g = new Geo(), F = -3, S = -4, nx = 3, ny = 4;
    const fp = (i, j) => { const u = i / nx, v = j / ny, bul = Math.sin(u * PI) * (0.6 + 0.4 * Math.sin(v * PI)) * 0.09, pin = v > 0.8 ? (v - 0.8) * 0.5 : 0; return [(u - 0.5) * (1 - pin * 0.3), v * 0.94, 0.5 + bul - pin]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const A = fp(i, j), B = fp(i + 1, j), C = fp(i + 1, j + 1), D = fp(i, j + 1), n = vnorm(vcross(vsub(B, A), vsub(D, A)));
      g.quad(A, B, C, D, n, [[i / nx, 1 - j / ny], [(i + 1) / nx, 1 - j / ny], [(i + 1) / nx, 1 - (j + 1) / ny], [i / nx, 1 - (j + 1) / ny]], [1, 1, 1], F); }
    for (const s of [-1, 1]) { const x = s * 0.5, q = [[x, 0, 0.5], [x, 0, -0.5], [x * 0.97, 0.94, -0.45], [x * 0.97, 0.94, 0.42]]; if (s < 0) q.reverse(); g.quad(q[0], q[1], q[2], q[3], [s, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.7, 0.7, 0.7], S); }
    g.quad([-0.485, 0.94, 0.42], [0.485, 0.94, 0.42], [0.485, 1.0, -0.1], [-0.485, 1.0, -0.1], vnorm([0, 1, 0.12]), [[0, 0], [1, 0], [1, 1], [0, 1]], [0.85, 0.85, 0.85], S);
    g.quad([-0.485, 1.0, -0.1], [0.485, 1.0, -0.1], [0.485, 0.94, -0.45], [-0.485, 0.94, -0.45], vnorm([0, 1, -0.3]), [[0, 0], [1, 0], [1, 1], [0, 1]], [0.8, 0.8, 0.8], S);
    P.sack = g; }
  { // jar: glass body with its paper label (the wrap), a rounded shoulder, a gold screw lid
    const g = new Geo(), gold = [0.78, 0.6, 0.3];
    band(g, 0, 0.8, 0.5, 0.5, -3, [1, 1, 1], 0.0, 1.0, 0.25);
    band(g, 0.8, 0.86, 0.5, 0.44, -4, [0.75, 0.75, 0.75], 0, 0, 0);
    band(g, 0.86, 1.0, 0.45, 0.45, -1, gold, 0, 0, 0);
    disc(g, 1.0, 0.45, -1, [0.86, 0.7, 0.38], [0, 0], 0);
    P.jar = g; }
  { // bottle: body with the label, shoulder, neck, a crimped cap
    const g = new Geo();
    band(g, 0, 0.58, 0.5, 0.5, -3, [1, 1, 1], 0.15, 0.95, 0.25);
    band(g, 0.58, 0.74, 0.5, 0.2, -4, [0.8, 0.8, 0.8], 0, 0, 0, 8);
    band(g, 0.74, 0.93, 0.2, 0.18, -4, [0.8, 0.8, 0.8], 0, 0, 0, 8);
    band(g, 0.93, 1.0, 0.22, 0.22, -1, [0.82, 0.8, 0.74], 0, 0, 0, 8);
    disc(g, 1.0, 0.22, -1, [0.86, 0.84, 0.78], [0, 0], 0, 8);
    P.bottle = g; }
  return P;
}
// the labels' cells in the texture
function mktGoodsUV(d) {
  if (d.k === 'can') return { L: d.L, u0: d.uv[0], v0: d.uv[1], us: d.uv[2], vs: d.uv[3] };
  if (d.k === 'box' || d.k === 'sack') return { L: d.L, u0: d.uv[0] + 0.004, v0: d.uv[1] + 0.004, us: d.uv[2] - 0.008, vs: d.uv[3] - 0.008 };
  return { L: d.L, u0: d.uv[0], v0: d.uv[1], us: d.uv[2], vs: d.uv[3] };
}
// before the light is baked: each run's light, the instance table, and the far cards added to the store's mesh
function mktGoodsPrep(geo) {
  const cat = mkgCatalog(), prod = geo.prod, runs = geo.runs, F = 20, D = new Float32Array(prod.length * F);
  const v = geo.G.v, keep = (l) => l < 0 ? -2 : -100 - l;   // marked so the bake keeps the colour given here
  const card = (q, n, uv, c, l) => { const e1 = vsub(q[1], q[0]), e2 = vsub(q[2], q[0]); if (vdot(vcross(e1, e2), n) < 0) { q = [q[1], q[0], q[3], q[2]]; uv = [uv[1], uv[0], uv[3], uv[2]]; }
    const t = [[0, 1, 2], [0, 2, 3]]; for (const tr of t) for (const k of tr) v.push(q[k][0], q[k][1], q[k][2], n[0], n[1], n[2], uv[k][0], uv[k][1], c[0], c[1], c[2], keep(l)); };
  for (const r of runs) {
    const lc = mktLightAt(r.lp, r.n, geo.rooms); r.light = lc;
    for (let i = r.i0; i < r.i1; i++) {
      const it = prod[i], d = cat[it.d], tx = mktGoodsUV(d), o = i * F, dc = mc(d.c);
      D.set([it.p[0], it.p[1], it.p[2], it.yaw, it.s[0], it.s[1], it.s[2], d.plain ? -1 : tx.L, lc[0], lc[1], lc[2], MKGD.kinds.indexOf(d.k === 'sack' ? 'sack' : d.k), tx.u0, tx.v0, tx.us, tx.vs, dc[0], dc[1], dc[2], 0], o);
      // its card: a flat label inside the shape (through a round thing's axis, just behind a carton's face)
      const c = Math.cos(it.yaw), s = Math.sin(it.yaw), W = (x, y, z) => [it.p[0] + c * x + s * z, it.p[1] + y, it.p[2] - s * x + c * z], n = [s, 0, c];
      const [w, h, dp] = it.s, round = d.k === 'can' || d.k === 'jar' || d.k === 'bottle';
      const lab = d.plain ? -1 : tx.L, col = d.plain ? [dc[0] * lc[0], dc[1] * lc[1], dc[2] * lc[2]] : lc;
      if (round) {
        const hw = w * 0.42, du = d.k === 'can' ? 0.15 : 0.13, uf = d.k === 'can' ? 0.31 : 0.25, top = d.k === 'bottle' ? h * 0.6 : h * 0.97;
        const uv = (u, vv) => [tx.u0 + u * tx.us, tx.v0 + vv * tx.vs];
        const vb = d.k === 'bottle' ? 0.95 : 1.0, vt = d.k === 'bottle' ? 0.95 - 0.8 * (0.6 / 0.58) : d.k === 'can' ? 0.06 : 0.03;
        card([W(-hw, 0.004, 0), W(hw, 0.004, 0), W(hw, top, 0), W(-hw, top, 0)], n, [uv(uf - du, vb), uv(uf + du, vb), uv(uf + du, vt), uv(uf - du, vt)], col, lab);
        if (d.k === 'bottle') { const nw = w * 0.16; card([W(-nw, top, 0), W(nw, top, 0), W(nw, h * 0.985, 0), W(-nw, h * 0.985, 0)], n, [[0, 0], [0, 0], [0, 0], [0, 0]], [dc[0] * lc[0] * 0.8, dc[1] * lc[1] * 0.8, dc[2] * lc[2] * 0.8], -1); }
      } else {
        const z = dp / 2 - 0.002, x = w / 2 - 0.002, uv = (u, vv) => [tx.u0 + u * tx.us, tx.v0 + vv * tx.vs];
        card([W(-x, 0.003, z), W(x, 0.003, z), W(x, h * (d.k === 'sack' ? 0.8 : 1) - 0.003, z), W(-x, h * (d.k === 'sack' ? 0.8 : 1) - 0.003, z)], n, [uv(0, 1), uv(1, 1), uv(1, 0), uv(0, 0)], col, lab);
      }
    }
  }
  MKGD.data = D; MKGD.runs = runs; MKGD.prod = prod;
  // runs by 4 m cells (x, z) for the near search
  const G = new Map(), key = (i, j) => i * 1000 + j;
  runs.forEach((r, k) => { for (let i = Math.floor(r.mn[0] / 4); i <= Math.floor(r.mx[0] / 4); i++) for (let j = Math.floor(r.mn[2] / 4); j <= Math.floor(r.mx[2] / 4); j++) { const kk = key(i, j); if (!G.has(kk)) G.set(kk, []); G.get(kk).push(k); } });
  MKGD.grid = G; MKGD.gkey = key; MKGD.key = ''; MKGD.mark = new Uint32Array(runs.length); MKGD.stamp = 0;
}
// GPU side: one mesh per shape, one instance buffer per shape (refilled when the camera moves)
function mktGoodsGL() {
  if (!MKGD.prog) MKGD.prog = program(GOODS_VS, LIT_FS);
  if (MKGD.protos) return;
  const P = mktGoodsProtos(); MKGD.protos = {};
  for (const k of MKGD.kinds) {
    const data = new Float32Array(P[k].v), mesh = makeMesh(data);
    gl.bindVertexArray(mesh.vao);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, 4096 * 80, gl.DYNAMIC_DRAW);
    for (let a = 0; a < 5; a++) { gl.enableVertexAttribArray(5 + a); gl.vertexAttribPointer(5 + a, 4, gl.FLOAT, false, 80, a * 16); gl.vertexAttribDivisor(5 + a, 1); }
    gl.bindVertexArray(null);
    MKGD.protos[k] = { mesh, ib, cap: 4096, n: 0, buf: new Float32Array(4096 * 20) };
  }
}
function mktGoodsGather() {
  const c = CAM.p, M = CAM.vp, R = (R_isPhone() ? MKGD.Rphone : MKGD.R), R2 = R * R;
  const key = c.map(x => Math.round(x * 8)).join(',') + ',' + M.slice(0, 12).map(x => Math.round(x * 64)).join(',');
  if (key === MKGD.key) return; MKGD.key = key;
  const pr = MKGD.protos, D = MKGD.data, runs = MKGD.runs, mark = MKGD.mark, st = ++MKGD.stamp;
  for (const k in pr) pr[k].n = 0;
  const i0 = Math.floor((c[0] - R) / 4), i1 = Math.floor((c[0] + R) / 4), j0 = Math.floor((c[2] - R) / 4), j1 = Math.floor((c[2] + R) / 4);
  let tot = 0;
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const L = MKGD.grid.get(MKGD.gkey(i, j)); if (!L) continue;
    for (const k of L) {
      if (mark[k] === st) continue; mark[k] = st;
      const r = runs[k], dx = Math.max(r.mn[0] - c[0], 0, c[0] - r.mx[0]), dy = Math.max(r.mn[1] - c[1], 0, c[1] - r.mx[1]), dz = Math.max(r.mn[2] - c[2], 0, c[2] - r.mx[2]);
      if (dx * dx + dy * dy + dz * dz > R2) continue;
      if (!boxInView(M, r.mn, r.mx)) continue;
      const kind = MKGD.kinds[D[r.i0 * 20 + 11]], p = pr[kind], n = r.i1 - r.i0;
      if (p.n + n > p.cap) { let cap = p.cap; while (cap < p.n + n) cap *= 2; const nb = new Float32Array(cap * 20); nb.set(p.buf.subarray(0, p.n * 20)); p.buf = nb; p.cap = cap; p.grow = true; }
      p.buf.set(D.subarray(r.i0 * 20, r.i1 * 20), p.n * 20); p.n += n; tot += n;
    }
  }
  for (const k in pr) { const p = pr[k]; if (!p.n) continue; gl.bindBuffer(gl.ARRAY_BUFFER, p.ib);
    if (p.grow) { gl.bufferData(gl.ARRAY_BUFFER, p.buf.byteLength, gl.DYNAMIC_DRAW); p.grow = false; }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, p.buf, 0, p.n * 20); }
  MKGD.n = tot;
}
const R_isPhone = () => IS_TOUCH;
function mktDrawGoods() {
  if (!MKGD.data || !MKGD.data.length) return;
  mktGoodsGL(); mktGoodsGather();
  const pg = MKGD.prog, u = pg.u; gl.useProgram(pg.p); setLitUniforms(u, CAM.vp);
  gl.uniformMatrix4fv(u.uModel, false, IDM); gl.uniform3fv(u.uTint, [1, 1, 1]); gl.uniform1f(u.uEmis, 0);
  let tris = 0;
  for (const k of MKGD.kinds) { const p = MKGD.protos[k]; if (!p.n) continue; gl.bindVertexArray(p.mesh.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, p.mesh.count, p.n); tris += p.n * p.mesh.count / 3; }
  MKGD.drawn = tris;
  gl.bindVertexArray(null); gl.useProgram(P.lit.p);
}
