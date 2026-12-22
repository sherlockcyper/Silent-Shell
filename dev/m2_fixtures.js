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
  const extrude = (pts, z0, z1, o, m) => {
    const g = new Geo(), c = o.c, l = o.l ?? -1, ts = o.ts || 1, n = pts.length, uv = (p) => [p[0] / ts, -p[1] / ts];
    for (let i = 1; i < n - 1; i++) {
      g.tri([pts[0][0], pts[0][1], z1], [pts[i][0], pts[i][1], z1], [pts[i + 1][0], pts[i + 1][1], z1], [0, 0, 1], uv(pts[0]), uv(pts[i]), uv(pts[i + 1]), c, l);
      g.tri([pts[0][0], pts[0][1], z0], [pts[i + 1][0], pts[i + 1][1], z0], [pts[i][0], pts[i][1], z0], [0, 0, -1], uv(pts[0]), uv(pts[i + 1]), uv(pts[i]), c, l);
    }
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n], e = [b[0] - a[0], b[1] - a[1]], L2 = Math.hypot(e[0], e[1]) || 1, nr = [e[1] / L2, -e[0] / L2, 0];
      g.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], nr, [[0, 0], [(z1 - z0) / ts, 0], [(z1 - z0) / ts, L2 / ts], [0, L2 / ts]], c, l);
    }
    G.append(g, m);
  };
  // an outline with rounded top corners (r), x0..x1 wide, 0..h high
  const roundTop = (x0, x1, h, r, k = 5) => { const p = [[x0, 0], [x1, 0]]; for (let i = 0; i <= k; i++) { const a = i / k * PI / 2; p.push([x1 - r + Math.cos(a) * r, h - r + Math.sin(a) * r]); } for (let i = 0; i <= k; i++) { const a = PI / 2 + i / k * PI / 2; p.push([x0 + r + Math.cos(a) * r, h - r + Math.sin(a) * r]); } return p; };
  // a signboard like board() but from the second sign sheet (aisle headers)
  const board2 = (ax, a, c, y, w, h, idx, two = true, back = 0x3a2a1c) => {
    const t = 0.05, A = P3(ax, a - w / 2 - 0.04, y - 0.04, c - t / 2), Bq = P3(ax, a + w / 2 + 0.04, y + h + 0.04, c + t / 2);
    box(Math.min(A[0], Bq[0]), y - 0.04, Math.min(A[2], Bq[2]), Math.max(A[0], Bq[0]), y + h + 0.04, Math.max(A[2], Bq[2]), L.PLANK, mc(back), 1);
    for (const side of two ? [1, -1] : [1]) {
      const cc = c + side * (t / 2 + 0.004), p = (da, dy) => ax === 'x' ? [a + da, y + dy, cc] : [cc, y + dy, a + da], flip = (ax === 'x') === (side > 0);
      const q = flip ? [p(-w / 2, 0), p(w / 2, 0), p(w / 2, h), p(-w / 2, h)] : [p(w / 2, 0), p(-w / 2, 0), p(-w / 2, h), p(w / 2, h)];
      G.quad(q[0], q[1], q[2], q[3], ax === 'x' ? [0, 0, side] : [side, 0, 0], [[0, (idx + 1) / 8], [1, (idx + 1) / 8], [1, idx / 8], [0, idx / 8]], [1, 1, 1], ML.SIGNS2);
    }
  };

  // ---- the goods: every front-row facing is one entry (drawn in 3D up close, as a flat card farther off) ----
  // PROD: { d: design, p: [x, y, z] bottom centre, yaw (front = local +z turned by yaw), s: [w, h, d] }
  // RUNS: facings of one design side by side on one shelf: culling, light and level of detail go by run
  const PROD = [], RUNS = [];
  const yawOf2 = (n) => Math.atan2(n[0], n[2]);
  const dims = (d) => d.k === 'box' || d.k === 'sack' ? [d.size[0], d.size[1], d.size[2]] : [d.size[0], d.size[1], d.size[0]];
  const lidCol = (d) => d.k === 'can' ? mc(0xc8c4bc) : d.k === 'jar' ? mc(0xc8a050) : d.k === 'bottle' ? mc(0xb03020) : mc(d.c, 0.85);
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
        const up = vcross(A, Nout)[1] > 0;   // keep the top quad counter-clockwise from above
        const tl = d.k === 'can' || d.k === 'jar' || d.k === 'bottle' ? ML.LIDS : -1, tc = tl === ML.LIDS ? lidCol(d) : mc(d.c, 0.8), ts = Math.max(0.3, w * 8);
        const tq = up ? top : [top[1], top[0], top[3], top[2]];
        G.quad(tq[0], tq[1], tq[2], tq[3], [0, 1, 0], tq.map(p => [p[0] / ts, p[2] / ts]), tc, tl);
        const f = [[P0[0], O[1], P0[2]], [P1[0], O[1], P1[2]], [P1[0], y1, P1[2]], [P0[0], y1, P0[2]]];
        const fq = up ? [f[1], f[0], f[3], f[2]] : f;
        G.quad(fq[0], fq[1], fq[2], fq[3], Nout, [[0, 0], [1, 0], [1, 1], [0, 1]], mc(d.c, 0.32), -1);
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
  // aisle numbers hanging over the aisles at the front (both faces)
  for (let k = 0; k < 6; k++) { const x = (GX[k] + GX[k + 1]) / 2, y = 3.35, z = RUN_Z[1][1] - 0.6;
    const idx = 10 + (k % 3); plate('x', x, z + 0.03, y, idx, 1); plate('x', x, z - 0.03, y, idx, -1); box(x - 0.33, y - 0.02, z - 0.025, x + 0.33, y + 0.175, z + 0.025, L.PLANK, mc(0x22406a), 1);
    for (const s of [-0.25, 0.25]) box(x + s - 0.006, y + 0.175, z - 0.006, x + s + 0.006, CS, z + 0.006, -1, mc(0x2a2a2a)); }

  // ---- service counters on the back wall ----
  // butcher's display case: enamel base, sloped glass, meat on trays behind it; the slicer and a dial scale on the back counter
  { const x0 = -23.0, x1 = -17.4, z0 = -4.5, z1 = -3.6;
    G.rbox(x0, FY, z0, x1, FY + 0.85, z1, 8, { l: ML.METAL, c: mc(0xf0ece0), seg: 14, m: null }); col(x0, FY, z0, x1, FY + 0.85, z1, 'metal', { pen: true });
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
    box(x0, FY, z0, x1, FY + 2.05, z0 + 0.12, ML.METAL, mc(0xf0eee6), 1); box(x0, FY, z0, x1, FY + 0.3, z1, ML.METAL, mc(0xe8e4d8), 1); box(x0, FY + 1.85, z0, x1, FY + 2.05, z1, ML.METAL, mc(0xe8e4d8), 1);
    for (const x of [x0, x1 - 0.06]) box(x, FY, z0, x + 0.06, FY + 2.05, z1, ML.METAL, mc(0xe0dcd0), 1);
    for (let li = 0; li < 3; li++) { const y0 = FY + 0.3 + li * 0.52; box(x0 + 0.06, y0, z0 + 0.12, x1 - 0.06, y0 + 0.02, z1 - 0.1, ML.METAL, mc(0xc0c0b8), 1);
      stock([x0 + 0.08, y0 + 0.02, z1 - 0.14], [1, 0, 0], [0, 0, 1], 0, x1 - x0 - 0.16, 0.6, 0.48, P(['MILK', 'BUTTER', 'CHEESE', 'EGGS'])); }
    panesExtra.push([[x0, FY + 0.3, z1 - 0.04], [x1, FY + 0.3, z1 - 0.04], [x1, FY + 1.85, z1 - 0.04], [x0, FY + 1.85, z1 - 0.04]]);
    col(x0, FY, z0, x1, FY + 2.05, z1, 'metal', { pen: true });
    GE.box(x0 + 0.1, FY + 1.8, z1 - 0.14, x1 - 0.1, FY + 1.84, z1 - 0.1, { l: -1, c: [3.5, 3.6, 3.8] });
    hum.push({ p: [(x0 + x1) / 2, FY + 0.15, z1], k: 'case' });
  }
  // bakery racks (wood) with loaves
  { const x0 = 3.6, x1 = 9.6, z0 = -5.95, z1 = -5.25;
    box(x0, FY, z0, x1, FY + 1.9, z0 + 0.06, L.FLOOR, mc(0x9a7656), 1);
    for (let li = 0; li < 4; li++) { const y = FY + 0.2 + li * 0.45; box(x0, y, z0, x1, y + 0.03, z1, L.FLOOR, mc(0x8a6646), 1);
      for (let x = x0 + 0.15; x < x1 - 0.2; x += rr(0.22, 0.3)) G.rbox(x, y + 0.03, z0 + 0.12, x + 0.18, y + 0.15, z1 - 0.08, 4, { l: L.HAY, c: rp([mc(0xc89050), mc(0xb07838), mc(0xe0b070)]), seg: 8 }); }
    for (const x of [x0, x1 - 0.05]) box(x, FY, z0, x + 0.05, FY + 1.9, z1, L.FLOOR, mc(0x7a5636), 1);
    col(x0, FY, z0, x1, FY + 1.9, z1, 'wood', { pen: true });
  }
  // chest freezers (enamel, chrome lid rails) along the back east
  for (const [x0, x1] of [[10.6, 15.6], [18.4, 23.0]]) {
    G.rbox(x0, FY, -5.85, x1, FY + 0.9, -4.95, 8, { l: ML.METAL, c: mc(0xf2f0e8), seg: 14 }); col(x0, FY, -5.85, x1, FY + 0.9, -4.95, 'metal', { pen: true });
    box(x0 + 0.05, FY + 0.9, -5.8, x1 - 0.05, FY + 0.93, -5.0, ML.METAL, mc(0xb8bcc0), 1);
    panesExtra.push([[x0 + 0.08, FY + 0.935, -5.0], [x1 - 0.08, FY + 0.935, -5.0], [x1 - 0.08, FY + 0.935, -5.8], [x0 + 0.08, FY + 0.935, -5.8]]);
    goodsBlock(x0 + 0.1, FY + 0.5, -5.75, x1 - 0.1, -5.05, 0.4, ML.GOODS1, 1, x0);
    box(x0 + 0.3, FY + 0.05, -4.951, x1 - 0.3, FY + 0.2, -4.94, -1, mc(0x5a5a58));   // compressor grille
    hum.push({ p: [(x0 + x1) / 2, FY + 0.2, -4.9], k: 'chest' });
  }

  // ---- fresh produce along the west wall: stepped bins under a green canopy, tables and barrels in front ----
  const FRA = [-0.2, 0.08, 0.3, 0.5].map(t => t * PI);
  const fruit = (g, cx, cy, cz, rx, ry, rz, o) => g.loft(FRA.map(a => ({ y: cy + Math.sin(a) * ry, rx: Math.max(1e-5, Math.cos(a) * rx), rz: Math.max(1e-5, Math.cos(a) * rz), ox: cx, oz: cz })), 6, o);
  const FRUIT = [[0xc0301a, 0.075], [0x3a7a2a, 0.09], [0xe0a020, 0.07], [0x8a5a2a, 0.06], [0x6a8a2a, 0.08], [0xd06020, 0.075], [0x9a2a4a, 0.05], [0xe8d040, 0.06]];
  const bin = (g, m, w, d, k) => {   // a sloped wooden bin of one fruit, w wide (x), d deep (z), in g's frame m
    const [c, r] = FRUIT[k % FRUIT.length], col0 = mc(c);
    g.box(-w / 2, 0, -d / 2, w / 2, 0.05, d / 2, { l: L.PLANK, c: mc(0x6a4a2a), ts: 1, m });
    for (const s of [-1, 1]) g.box(s * w / 2 - 0.015, 0, -d / 2, s * w / 2 + 0.015, 0.12, d / 2, { l: L.PLANK, c: mc(0x5a3a22), ts: 1, m });
    const n = Math.round(w * d / (r * r) * 0.55);
    for (let q = 0; q < n; q++) fruit(g, rr(-w / 2 + r, w / 2 - r), 0.05 + r * 0.8 + R() * 0.02, rr(-d / 2 + r, d / 2 - r), r, r * 0.93, r, { l: -1, c: [col0[0] * rr(0.85, 1.1), col0[1] * rr(0.85, 1.1), col0[2] * rr(0.85, 1.1)], m });
  };
  { const x0 = X0 + T, zA = -1.0, zB = 16.0, g = new Geo();
    for (let t = 0; t < 3; t++) {   // three tiers stepping back to the wall
      const y = FY + 0.62 + t * 0.32, xf = x0 + 1.25 - t * 0.38;
      g.box(x0, FY, zA, xf, y - 0.06, zB, { l: L.PLANK, c: mc(0x6a4a30), ts: 1, skip: { bottom: true } });
      for (let z = zA + 0.05, k = t * 3; z < zB - 0.6; z += 0.78, k++) bin(g, m4trs([xf - 0.2, y - 0.06, z + 0.37], -PI / 2, -0.25, 0), 0.72, 0.36, k);
    }
    g.box(x0, FY, zA - 0.04, x0 + 1.3, FY + 1.7, zA, { l: L.PLANK, c: mc(0x5a3a22), ts: 1 }); g.box(x0, FY, zB, x0 + 1.3, FY + 1.7, zB + 0.04, { l: L.PLANK, c: mc(0x5a3a22), ts: 1 });
    G.append(g, IDM); col(x0, FY, zA - 0.04, x0 + 1.3, FY + 1.6, zB + 0.04, 'wood', { pen: true });
    // a green canopy on brackets over the bins, with the department's sign
    box(x0, 2.55, zA - 0.04, x0 + 1.15, 2.61, zB + 0.04, L.PLANK, trim, 1); box(x0 + 1.12, 2.3, zA - 0.04, x0 + 1.18, 2.61, zB + 0.04, L.PLANK, trim, 1);
    board('z', (zA + zB) / 2, x0 + 1.21, 2.62, 6.0, 0.75, 2, false, 0x2f5a30, 1);
    for (let z = zA + 2; z < zB; z += 4) GE.box(x0 + 0.5, 2.5, z, x0 + 0.56, 2.55, z + 1.2, { l: -1, c: [4, 4, 3.4] });
  }
  const produce = (cx, cz, yaw) => {   // a table of bins, both sides sloping down to the aisle
    const g = new Geo(), m = m4trs([cx, FY, cz], yaw, 0, 0);
    g.rbox(-1.3, 0, -0.8, 1.3, 0.6, 0.8, 6, { l: L.PLANK, c: mc(0x7a5a3a), seg: 12 });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) bin(g, m4trs([-0.97 + i * 0.65, 0.6, s * 0.4], 0, s * 0.22, 0), 0.62, 0.76, i * 2 + (s > 0 ? 1 : 0) + Math.floor(R() * 3));
    g.box(-1.32, 0.6, -0.05, 1.32, 0.95, 0.05, { l: L.PLANK, c: mc(0x5a3a22), ts: 1 });
    G.append(g, m); colM(m, -1.3, 0, -0.8, 1.3, 0.95, 0.8, 'wood', { pen: true });
  };
  for (const z of [1.8, 7.9, 14.0]) produce(-18.4, z, PI / 2);
  for (const [x, z] of [[-15.7, 3.4], [-15.7, 4.4], [-15.7, 11.4], [-15.7, 12.4]]) {
    G.cyl(x, z, 0.36, FY, FY + 0.8, 14, { l: L.PLANK, c: mc(0x8a6a44), r1: 0.33 }); for (const y of [0.15, 0.62]) G.cyl(x, z, 0.37, FY + y, FY + y + 0.04, 14, { l: L.RUST, c: mc(0x5a5a50) });
    for (let k = 0; k < 9; k++) fruit(G, x + rr(-0.2, 0.2), FY + 0.82, z + rr(-0.2, 0.2), 0.08, 0.075, 0.08, { l: -1, c: rp([mc(0xb02018), mc(0xc83020), mc(0x9a1a10), mc(0x7aa030)]) });
    col(x - 0.36, FY, z - 0.36, x + 0.36, FY + 0.85, z + 0.36, 'wood', { pen: true });
  }
  for (const z of [1.8, 7.9, 14.0]) hangScale(-18.4, z + 1.0);
  hang(-18.4, 8.0, 3.2, 2, 'z');

  // ---- refrigerated dairy cases along the east wall: white enamel, three glass doors each, wire shelves of milk,
  // butter, cheese and eggs, a lit sign panel on top and the compressor grille below ----
  const reachIn = (z0, z1) => {
    const x1 = X1 - T, x0 = x1 - 0.82, yT = FY + 2.1, n = 3, w = (z1 - z0) / n;
    G.rbox(x0, FY, z0, x1, yT, z1, 9, { l: ML.METAL, c: white, seg: 14, m: null }); col(x0, FY, z0, x1, yT + 0.36, z1, 'metal', { pen: true });
    box(x0 - 0.012, FY + 0.02, z0 + 0.1, x0, FY + 0.28, z1 - 0.1, -1, mc(0x6a6a66));   // grille
    for (let k = 0; k < 9; k++) box(x0 - 0.016, FY + 0.05 + k * 0.025, z0 + 0.12, x0 - 0.012, FY + 0.06 + k * 0.025, z1 - 0.12, -1, chrome);
    // the opening: an inner box we look into through the doors
    const xi = x0 + 0.06, yb = FY + 0.34, yt = yT - 0.16;
    box(xi, yb - 0.01, z0 + 0.06, x1 - 0.05, yb, z1 - 0.06, ML.METAL, mc(0xd8d8d0), 1);
    for (let k = 0; k < n; k++) {
      const za = z0 + k * w + 0.05, zb = za + w - 0.1;
      box(x0 - 0.04, yb - 0.04, za - 0.02, x0 - 0.005, yt + 0.04, za + 0.02, -1, chrome); box(x0 - 0.04, yb - 0.04, zb - 0.02, x0 - 0.005, yt + 0.04, zb + 0.02, -1, chrome);
      box(x0 - 0.04, yb - 0.04, za, x0 - 0.005, yb, zb, -1, chrome); box(x0 - 0.04, yt, za, x0 - 0.005, yt + 0.04, zb, -1, chrome);
      box(x0 - 0.07, (yb + yt) / 2 - 0.25, zb - 0.09, x0 - 0.04, (yb + yt) / 2 + 0.25, zb - 0.06, -1, chrome);   // handle
      panesExtra.push([[x0 - 0.022, yb, zb], [x0 - 0.022, yb, za], [x0 - 0.022, yt, za], [x0 - 0.022, yt, zb]]);
      for (let li = 0; li < 4; li++) { const y = yb + li * 0.4;
        if (li) for (let q = 0; q < 6; q++) box(xi, y - 0.006, za + 0.04 + q * (w - 0.18) / 5, x1 - 0.06, y, za + 0.046 + q * (w - 0.18) / 5, -1, chrome);
        if (li) box(xi, y - 0.012, za, xi + 0.012, y, zb, -1, chrome);
        stock([xi + 0.03, y, za + 0.04], [0, 0, 1], [-1, 0, 0], 0, zb - za - 0.08, 0.62, 0.36, P(li === 3 ? ['EGGS', 'CHEESE'] : li === 0 ? ['MILK'] : ['MILK', 'BUTTER', 'CHEESE'])); }
    }
    col(x0 - 0.04, yb, z0, x0, yt, z1, 'glass', { noBullet: true });
    // sign panel
    box(x0 + 0.1, yT, z0 + 0.05, x1, yT + 0.36, z1 - 0.05, ML.METAL, trim, 1);
    strip('z', (z0 + z1) / 2, x0 + 0.1, yT + 0.04, z1 - z0 - 0.3, (z1 - z0 - 0.3) / 8, 3, -1);
    GE.box(x0 + 0.06, yT - 0.05, z0 + 0.1, x0 + 0.1, yT - 0.02, z1 - 0.1, { l: -1, c: [3.8, 3.9, 4.1] });
    hum.push({ p: [x0 - 0.1, FY + 0.15, (z0 + z1) / 2], k: 'case' });
  };
  for (let k = 0; k < 6; k++) reachIn(-0.4 + k * 2.6, -0.4 + k * 2.6 + 2.5);
  // frozen-food chests in front of them: two long enamel chests back to back with sliding glass lids
  for (const [zA, zB] of [[1.2, 6.2], [9.0, 14.0]]) for (const s of [-1, 1]) {
    const x0 = s < 0 ? 17.0 : 17.95, x1 = x0 + 0.95;
    G.rbox(x0, FY, zA, x1, FY + 0.88, zB, 7, { l: ML.METAL, c: white, seg: 14 }); col(x0, FY, zA, x1, FY + 0.9, zB, 'metal', { pen: true });
    box(x0 + 0.05, FY + 0.88, zA + 0.05, x1 - 0.05, FY + 0.91, zB - 0.05, -1, chrome);
    goodsBlock(x0 + 0.1, FY + 0.45, zA + 0.1, x1 - 0.1, zB - 0.1, 0.4, ML.GOODS1, 1, zA * 3 + s);
    panesExtra.push([[x0 + 0.08, FY + 0.915, zB - 0.08], [x1 - 0.08, FY + 0.915, zB - 0.08], [x1 - 0.08, FY + 0.915, zA + 0.08], [x0 + 0.08, FY + 0.915, zA + 0.08]]);
    box(s < 0 ? x0 - 0.01 : x1, FY + 0.05, zA + 0.3, s < 0 ? x0 : x1 + 0.01, FY + 0.22, zA + 1.2, -1, mc(0x5a5a58));
    if (s < 0) hum.push({ p: [x0 - 0.1, FY + 0.2, zA + 0.8], k: 'chest' });
  }
  board2('x', 17.95, 6.25 + 0.04, 1.45, 1.9, 0.2375, 7, true, 0x22406a); board2('x', 17.95, 13.96, 1.45, 1.9, 0.2375, 7, true, 0x22406a);
  for (const z of [6.27, 13.96]) for (const s of [-0.8, 0.8]) box(17.95 + s - 0.01, FY + 0.88, z - 0.01, 17.95 + s + 0.01, 1.45, z + 0.01, -1, chrome);
  hang(22.0, 8.0, 3.2, 3, 'z');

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
  { const g = new Geo(); for (let i = 0; i < 5; i++) cart(g, m4trs([-6.6 + i * 0.34, FY + i * 0.004, ZF - 2.0], 0.02, 0, 0), i); G.append(g, IDM); col(-7.1, FY, ZF - 2.35, -4.75, FY + 1.05, ZF - 1.65, 'metal', { pen: true });
    const g2 = new Geo(); cart(g2, m4trs([0, 0, 0], 0, 0, 0)); const m = m4trs([6.0, FY, ZF - 3.4], 0.7, 0, 0); G.append(g2, m); colM(m, -0.45, 0, -0.3, 0.47, 1.02, 0.3, 'metal', { pen: true }); }
  for (let i = 0; i < 5; i++) G.box(-1.0, FY + i * 0.16, ZF - 1.0, -0.4, FY + i * 0.16 + 0.15, ZF - 0.5, { l: L.PLANK, c: mc(0x8a6a44), ts: 0.5 }); col(-1.0, FY, ZF - 1.0, -0.4, FY + 0.8, ZF - 0.5, 'wood', { pen: true });
  { G.cyl(4.0, ZF - 0.6, 0.06, FY, FY + 0.85, 8, { l: -1, c: mc(0xa02018) }); G.sphere(4.0, FY + 1.05, ZF - 0.6, 0.2, 0.2, 0.2, 14, { l: -1, c: mc(0xd8e0e0) }); G.cyl(4.0, ZF - 0.6, 0.12, FY + 0.82, FY + 0.88, 12, { l: -1, c: mc(0xa02018) });
    for (let k = 0; k < 40; k++) { const a = R() * TAU, r = R() * 0.15, y = FY + 0.93 + R() * 0.22; G.sphere(4.0 + Math.cos(a) * r, y, ZF - 0.6 + Math.sin(a) * r, 0.022, 0.022, 0.022, 5, { l: -1, c: rp([mc(0xd02020), mc(0x2050c0), mc(0xe8c020), mc(0x30a040), mc(0xf0f0f0)]) }); }
    col(3.8, FY, ZF - 0.8, 4.2, FY + 1.25, ZF - 0.4, 'metal'); }
  pennyScale(-4.6, ZF - 0.7, PI); sodaCooler(8.6, ZF - 2.6, -PI / 2);
  // window displays inside the shop windows: platforms with pyramids of cans and towers of cartons
  for (const [x0, x1] of [[-18.9, -4.7], [4.7, 18.9]]) {
    solid(x0, FY, ZF - 1.0, x1, FY + 0.45, ZF, 'wood', L.FLOOR, mc(0x6a4a30), 1, {}, { pen: true });
    for (let x = x0 + 0.9; x < x1 - 1.2; x += 2.4) {
      const di = D(rp(['GOLDEN VALLEY PEACHES', 'RED BARN TOMATOES', 'VICTORY BEANS', 'SUNRISE TOMATO SOUP', 'LAKESIDE PEAS'])), d = cat[di], [w, h] = dims(d);
      for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 4 - lv; i++) PROD.push({ d: di, p: [x + (i - (3 - lv) / 2) * (w + 0.004), FY + 0.45 + lv * (h + 0.002), ZF - 0.55], yaw: PI + rr(-0.05, 0.05), s: [w, h, w] });
      RUNS.push({ i0: PROD.length - 10, i1: PROD.length, mn: [x - 0.25, FY + 0.45, ZF - 0.65], mx: [x + 0.25, FY + 0.95, ZF - 0.45], lp: [x, FY + 0.7, ZF - 0.3], n: [0, 0, 1] });
      const bi = D(rp(['CRISPY WHEAT FLAKES', 'SNOWDROP SOAP FLAKES', 'BRIGHT DAY LAUNDRY', 'RAISIN BRAN'])), bd = cat[bi], [bw, bh, bdp] = dims(bd);
      for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 3 - lv; i++) PROD.push({ d: bi, p: [x + 1.2 + (i - (2 - lv) / 2) * (bw + 0.01), FY + 0.45 + lv * (bh + 0.003), ZF - 0.5], yaw: PI + rr(-0.06, 0.06), s: [bw, bh, bdp] });
      RUNS.push({ i0: PROD.length - 6, i1: PROD.length, mn: [x + 0.8, FY + 0.45, ZF - 0.6], mx: [x + 1.6, FY + 0.45 + bh * 3, ZF - 0.4], lp: [x + 1.2, FY + 0.8, ZF - 0.3], n: [0, 0, 1] });
    }
  }
  // the service desk by the east door: a rounded counter, a register, a cathedral radio, the telephone
  G.rbox(19.2, FY, ZF - 3.4, 23.3, FY + 1.05, ZF - 2.6, 8, { l: L.FLOOR, c: mc(0x7a5636), seg: 14 }); col(19.2, FY, ZF - 3.4, 23.3, FY + 1.05, ZF - 2.6, 'wood', { pen: true });
  register(22.4, FY + 1.05, ZF - 3.0, PI); radio(20.3, FY + 1.05, ZF - 3.05, PI); box(19.5, FY + 1.05, ZF - 3.3, 19.8, FY + 1.2, ZF - 3.1, -1, mc(0x1a1a1a));
  hum.push({ p: [20.3, FY + 1.3, ZF - 3.0], k: 'radio' });
  // ceiling: pendant globes over the store (the baked light comes from these), fans
  for (const x of [-21.6, -17.4, -13.9, -9.75, -5.85, -1.95, 1.95, 5.85, 9.75, 13.9, 17.4, 21.6]) for (const z of [-3.6, 1.4, 6.2, 11.0, 15.8, 20.6]) {
    box(x - 0.012, 4.55, z - 0.012, x + 0.012, CS, z + 0.012, -1, mc(0x2a2a2a)); G.cyl(x, z, 0.07, 4.47, 4.56, 10, { l: -1, c: mc(0x8a7a5a) });
    GE.sphere(x, 4.27, z, 0.21, 0.21, 0.21, 10, { l: -1, c: [5.2, 4.7, 3.8] });
    lamps.push({ p: [x, 4.27, z], i: 1.55, r: 3.2, room: 'sales' });
  }
  for (const [x, z] of [[-5.85, 8.0], [5.85, 8.0], [-5.85, 18.0], [5.85, 18.0], [-17.4, 8.0], [17.4, 8.0]]) { fans.push({ p: [x, CS - 0.55, z], a: R() * TAU }); box(x - 0.015, CS - 0.5, z - 0.015, x + 0.015, CS, z + 0.015, -1, mc(0x2a2a2a)); hum.push({ p: [x, CS - 0.6, z], k: 'fan' }); }
  // department signs hanging over the back aisle
  hang(-4.0, -2.6, 3.2, 3); hang(6.6, -2.6, 3.2, 5); hang(-20.2, -2.6, 3.6, 1);
