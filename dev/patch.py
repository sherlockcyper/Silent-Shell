import sys
D='/home/user/ss/dev/'
s=open(D+'index.orig.html').read()
def R(a,b,cnt=1):
    global s
    n=s.count(a)
    if n!=cnt: print('FAIL',n,repr(a[:100])); sys.exit(1)
    s=s.replace(a,b)
mod='\n'.join(open(D+f).read() for f in ['m1_tex.js','m1b_goods_tex.js','m2_build.js','m3_rt.js','m4_goods.js','m5_audio.js','m6_refl.js'])
R("// ---- end 05b_forest.js ----\n", "// ---- end 05b_forest.js ----\n\n"+mod+"\n")
# collision: boxes switched off (open doors, broken panes) are not there
R("for (const b of GRID.cells[z * GRID.nx + x]) if (b.q !== QSTAMP) { b.q = QSTAMP; out.push(b); }",
  "for (const b of GRID.cells[z * GRID.nx + x]) if (b.q !== QSTAMP && !b.off) { b.q = QSTAMP; out.push(b); }")
# maps
R("names: { village: 'قرية سان-لوران', hurtgen: 'غابة هورتغن' } };","names: { village: 'قرية سان-لوران', hurtgen: 'غابة هورتغن', market: 'سوبر ماركت ليبرتي' } };")
R("    terr: TERR.on, light: LIGHT_VP };","    terr: TERR.on, light: LIGHT_VP, tex: TEXARR };")
R("  TERR.on = s.terr; LIGHT_VP = s.light; FOR.on = name === 'hurtgen';","  TERR.on = s.terr; LIGHT_VP = s.light; FOR.on = name === 'hurtgen'; if (s.tex) TEXARR = s.tex;")
R("  else if (name === 'hurtgen') { await buildForest(prog);","  else if (name === 'market') { await buildMarket(prog); TEXARR = MKT.tex; LIGHT_VP = MKT.lightVP; FOR.on = false; }\n  else if (name === 'hurtgen') { if (MKT.baseTex) TEXARR = MKT.baseTex; await buildForest(prog);")
R("  MAPS.cur = name;\n  if (name !== 'hurtgen') forestSound(false);","  MAPS.cur = name; MKT.on = name === 'market'; MKT.gcol = null;\n  if (name !== 'hurtgen') forestSound(false);")
R("const wantMap = () => (GAME.mode === 'pvp' || GAME.mode === 'ffa' || GAME.mode === 'explore') ? (GAME.opts.map === 'hurtgen' ? 'hurtgen' : 'village') : 'village';",
  "const wantMap = () => GAME.mode === 'online' ? (NET.cfg && NET.cfg.map === 'market' ? 'market' : 'village') : (GAME.mode === 'pvp' || GAME.mode === 'ffa' || GAME.mode === 'explore') ? (GAME.opts.map === 'hurtgen' ? 'hurtgen' : GAME.opts.map === 'market' ? 'market' : 'village') : 'village';")
R("  showScr('load'); const bar = $('loadBar'), txt = $('loadTxt');\n  try {","  showScr('load'); const bar = $('loadBar'), txt = $('loadTxt'); MAPS.busy = true;\n  try {")
R("GAME.opts.map = 'village'; await useMap('village'); }\n  cb();","GAME.opts.map = 'village'; await useMap('village'); }\n  MAPS.busy = false; cb();")
R("""  const f = MAPS.cur === 'hurtgen' || GAME.opts.map === 'hurtgen', sub = document.querySelector('#menu .hero .sub'), tg = document.querySelector('#menu .hero .tagline');
  if (sub) sub.textContent = f ? 'HÜRTGENWALD · ALLEMAGNE · NOVEMBRE 1944' : 'SAINT-LAURENT · NORMANDIE · JUIN 1944';
  if (tg && !tg.dataset.v) tg.dataset.v = tg.textContent;
  if (tg) tg.textContent = f ? 'غابة صنوبر كثيفة على حدود ألمانيا مزّقتها المدفعية، يغطيها ضباب الصباح. منشرة مهجورة يدور دولابها في الجدول، وخنادق وحفر قذائف بين جذوع الأشجار المحطّمة.' : tg.dataset.v;""",
"""  const m = GAME.opts.map === 'market' || GAME.opts.map === 'hurtgen' ? GAME.opts.map : MAPS.cur, f = m === 'hurtgen', mk = m === 'market', sub = document.querySelector('#menu .hero .sub'), tg = document.querySelector('#menu .hero .tagline');
  if (sub) sub.textContent = mk ? 'LIBERTY SUPER MARKET · OHIO · JULY 1944' : f ? 'HÜRTGENWALD · ALLEMAGNE · NOVEMBRE 1944' : 'SAINT-LAURENT · NORMANDIE · JUIN 1944';
  if (tg && !tg.dataset.v) tg.dataset.v = tg.textContent;
  if (tg) tg.textContent = mk ? 'سوبر ماركت أمريكي كبير من زمن الحرب: ممرات رفوف وعدادات وثلاجات، مخزن بأبواب تحميل، غرفة جزار وثلاجة تجميد، غرفة عمال وحمامات. الأبواب تُفتح وتُغلق، والزجاج يتحطم بالرصاص.' : f ? 'غابة صنوبر كثيفة على حدود ألمانيا مزّقتها المدفعية، يغطيها ضباب الصباح. منشرة مهجورة يدور دولابها في الجدول، وخنادق وحفر قذائف بين جذوع الأشجار المحطّمة.' : tg.dataset.v;""")
# menu chips
R("  if (GAME.opts.map !== 'hurtgen') GAME.opts.map = 'village';\n  chips($('mapS'), [['village', 'قرية سان-لوران'], ['hurtgen', 'غابة هورتغن']], 'map'); mapMenuText();",
  "  if (GAME.opts.map !== 'hurtgen' && GAME.opts.map !== 'market') GAME.opts.map = 'village';\n  chips($('mapS'), [['village', 'قرية سان-لوران'], ['hurtgen', 'غابة هورتغن'], ['market', 'سوبر ماركت ليبرتي']], 'map'); mapMenuText();")
R("const k = MAPS.cur === 'hurtgen' ? 'غابة هورتغن' : 'قرية سان-لوران';","const k = MAPS.names[MAPS.cur] || 'قرية سان-لوران';")
# menu camera: outside the store, sweeping along its front
R("  const a = MENU.t * 0.05 + 2.2, r = FOR.on ? 9 : 24,","  if (MKT.on) { mktTick(dt); const s = Math.sin(MENU.t * 0.045); CAM.p = [s * 21, 6.2 + Math.sin(MENU.t * 0.11) * 0.8, 37 + MK.SZ - Math.abs(s) * 4]; const lk = vsub([s * 6, 3.0, 6 + MK.SZ], CAM.p); CAM.yaw = yawOf(lk); CAM.pitch = Math.atan2(lk[1], Math.hypot(lk[0], lk[2])); CAM.roll = 0; ENV.hurt = 0; renderScene(false, dt); return; }\n  const a = MENU.t * 0.05 + 2.2, r = FOR.on ? 9 : 24,")
# footsteps, bullet ground
R("  if (FOR.on) return forestSurface(p);\n","  if (FOR.on) return forestSurface(p);\n  if (MKT.on) return mktSurface(p);\n")
R("best = { t: tg, n: [0, 1, 0], box: null, exit: tg + 5, mat: Math.abs(p[2]) < 5 && Math.abs(p[0]) < 36 ? 'cobble' : 'dirt' };",
  "best = { t: tg, n: [0, 1, 0], box: null, exit: tg + 5, mat: MKT.on ? (p[0] > 32 ? 'dirt' : 'cobble') : Math.abs(p[2]) < 5 && Math.abs(p[0]) < 36 ? 'cobble' : 'dirt' };")
# drawing
R("  drawGrenades(); drawCasings(); drawArrows();\n","  drawGrenades(); drawCasings(); drawArrows(); if (MKT.on) mktDraw();\n")
R("  if (FOR.on && FOR.ready) forestDrawWater();\n","  if (FOR.on && FOR.ready) forestDrawWater();\n  if (MKT.on && MKT.ready) { mktDrawGoods(); mktDrawGlass(); }\n")
R("    else if (d.m) add(d.m[12], d.m[13], d.m[14], 1.6);","    else if (d.m) { if (d.shC) add(d.shC[0], d.shC[1], d.shC[2], d.shR); else add(d.m[12], d.m[13], d.m[14], 1.6); }")
R("function updateWorld(dt) {\n  const now = GAME.now;\n","function updateWorld(dt) {\n  const now = GAME.now;\n  if (MKT.on) mktTick(dt);\n")
# bullets break glass (ours, and the ones fired by other players online)
R("    const ch = rayCharacters(origin, d, wh ? wh.t : maxT, shooter);\n    if (HELM.list.length)","    const ch = rayCharacters(origin, d, wh ? wh.t : maxT, shooter);\n    if (MKT.on) mktGlassRay(origin, d, ch ? ch.t : wh ? wh.t : maxT);\n    if (HELM.list.length)")
R("  const wh = raycast(eye, d, 200, { bullet: true }), ch = rayCharacters(eye, d, wh ? wh.t : 200, e);\n","  const wh = raycast(eye, d, 200, { bullet: true }), ch = rayCharacters(eye, d, wh ? wh.t : 200, e);\n  if (MKT.on) mktGlassRay(eye, d, ch ? ch.t : wh ? wh.t : 200, false);\n")
# E opens doors
R("      case 'KeyI': hxInspect(); break;\n","      case 'KeyI': hxInspect(); break;\n      case 'KeyE': IN.useE = true; break;\n")
# a new match / round: doors shut, windows whole
R("  PLY.shots = PLY.hits = PLY.heads = 0;\n  hudReset();\n}","  PLY.shots = PLY.hits = PLY.heads = 0;\n  if (MKT.on) mktReset();\n  hudReset();\n}")
R("  NET.rd = rd; NET.roundEnd = null; GAME.over = false;\n","  NET.rd = rd; NET.roundEnd = null; GAME.over = false; if (MKT.on) mktReset();\n")
# minimap
R("  if (FOR.on) { drawForestMinimap(c); return; }\n  c.fillStyle = 'rgba(40,46,30,0.9)'; c.fillRect(0, 0, 300, 208);\n  c.fillStyle = 'rgba(120,115,100,0.55)'; let a = mmXY(-36, -5), b = mmXY(36, 5); c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);\n",
  "  if (FOR.on) { drawForestMinimap(c); return; }\n  if (MKT.on) mktMinimapBg(c); else {\n  c.fillStyle = 'rgba(40,46,30,0.9)'; c.fillRect(0, 0, 300, 208);\n  c.fillStyle = 'rgba(120,115,100,0.55)'; let a = mmXY(-36, -5), b = mmXY(36, 5); c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }\n")
R("    if (bx.max[1] < 0.8 || bx.mat === 'hedge' || bx.noBullet) continue;","    if (bx.max[1] < 0.8 || bx.mat === 'hedge' || bx.noBullet || bx.off || (MKT.on && bx.min[1] > 3.3)) continue;")
# ---- online: the room's map, the doors and windows ----
R("  NET.cfg = { m: NET.mode, lim: GAME.opts.limit, t: GAME.opts.time, hp: 150 };","  NET.cfg = { m: NET.mode, lim: GAME.opts.limit, t: GAME.opts.time, hp: 150, map: NET.map === 'market' ? 'market' : 'village' };")
R("const c = q.cfg; NET.cfg = { m: c.m === 'duel' ? 'duel' : 'ffa', lim: clamp(c.lim | 0, 1, 100), t: clamp(c.t | 0, 60, 3600), hp: clamp(c.hp | 0, 100, 300) };",
  "const c = q.cfg; NET.cfg = { m: c.m === 'duel' ? 'duel' : 'ffa', lim: clamp(c.lim | 0, 1, 100), t: clamp(c.t | 0, 60, 3600), hp: clamp(c.hp | 0, 100, 300), map: c.map === 'market' ? 'market' : 'village' };")
R("  if (rd > NET.rd) netNewRound(rd);\n","  if (rd > NET.rd) netNewRound(rd);\n  if (q.md && rd === NET.rd) mktNetIn(q.md, rec.peer);\n")
R("cfg: NET.adopted ? NET.cfg : null, s, e: NET.out.map(x => x.a) };","cfg: NET.adopted ? NET.cfg : null, s, e: NET.out.map(x => x.a) };\n  if (MKT.on) { const md = mktNetOut(); if (md) pres.md = md; }")
R("  $('lim').textContent = 'حتى ' + c.lim;\n}","  $('lim').textContent = 'حتى ' + c.lim;\n  netMapCheck();\n}\n// the room plays the map of whoever set its rules: if ours differs, load theirs and come back in on it\nfunction netMapCheck() {\n  const want = NET.cfg && NET.cfg.map === 'market' ? 'market' : 'village';\n  if (!NET.active || want === MAPS.cur || MAPS.busy || GAME.state === 'menu') return;\n  switchMapThen(want, () => { if (!NET.active) return; showScr(null); $('hud').classList.add('on'); if (GAME.state === 'play' || GAME.state === 'end') respawnPlayer(); hudMsg('خريطة الغرفة: ' + MAPS.names[want], false); });\n}")
R("  if (NET.sendT <= 0) { NET.sendT = 0.05; netPublish(); }\n","  if (NET.sendT <= 0) { NET.sendT = 0.05; netPublish(); if (GAME.state === 'play') netMapCheck(); }\n")
R("r: NET.active ? NET.code : null, m: NET.active ? c.m || NET.mode : null, rd: NET.active ? NET.rd : 0 })","r: NET.active ? NET.code : null, m: NET.active ? c.m || NET.mode : null, mp: NET.active ? c.map || 'village' : null, rd: NET.active ? NET.rd : 0 })")
R("const m = q.m === 'duel' ? 'duel' : 'ffa', r = R.get(q.r) || { code: q.r, m, n: 0, names: [], mine: false };","const m = q.m === 'duel' ? 'duel' : 'ffa', r = R.get(q.r) || { code: q.r, m, mp: q.mp === 'market' ? 'market' : 'village', n: 0, names: [], mine: false };")
R("m.textContent = (r.m === 'duel' ? 'مواجهة 1 ضد 1' : 'الكل ضد الكل') + ' · ' + r.n + '/' + NET_MAX[r.m];","m.textContent = (r.m === 'duel' ? 'مواجهة 1 ضد 1' : 'الكل ضد الكل') + ' · ' + MAPS.names[r.mp] + ' · ' + r.n + '/' + NET_MAX[r.m];")
R("bt.onclick = () => { NET.mode = r.m; netJoin(r.code, false); };","bt.onclick = () => { NET.mode = r.m; NET.map = r.mp; netJoin(r.code, false); };")
R("  $('netMode').onclick = () => { NET.mode = GAME.opts.netMode; };\n",
  "  $('netMode').onclick = () => { NET.mode = GAME.opts.netMode; };\n  if (GAME.opts.netMap !== 'market') GAME.opts.netMap = 'village'; NET.map = GAME.opts.netMap;\n  chips($('netMap'), [['village', 'قرية سان-لوران'], ['market', 'سوبر ماركت ليبرتي']], 'netMap');\n  $('netMap').onclick = () => { NET.map = GAME.opts.netMap; };\n")
R("$('netNew').onclick = () => { need(); NET.mode = GAME.opts.netMode; netJoin(netCode(), true); };","$('netNew').onclick = () => { need(); NET.mode = GAME.opts.netMode; NET.map = GAME.opts.netMap; netJoin(netCode(), true); };")
R("    need(); NET.mode = GAME.opts.netMode;\n    if (NET.kind === 'peer') { netQuickPeer(); return; }\n    const r = netRooms().find(x => x.m === NET.mode && x.n < NET_MAX[x.m] && !x.mine);",
  "    need(); NET.mode = GAME.opts.netMode; NET.map = GAME.opts.netMap;\n    if (NET.kind === 'peer') { netQuickPeer(); return; }\n    const r = netRooms().find(x => x.m === NET.mode && x.mp === NET.map && x.n < NET_MAX[x.m] && !x.mine);")
R("    if (r) NET.mode = r.m;\n    netJoin(c, !r);","    if (r) { NET.mode = r.m; NET.map = r.mp; } else NET.map = GAME.opts.netMap;\n    netJoin(c, !r);")
R("    if (NET.kind === 'peer') { netJoin(c, false); return; }","    if (NET.kind === 'peer') { NET.map = GAME.opts.netMap; netJoin(c, false); return; }")
R("const code = 'q' + (NET.mode === 'duel' ? 'd' : 'f') + String(i).padStart(2, '0');","const code = 'q' + (NET.mode === 'duel' ? 'd' : 'f') + String(i + (NET.map === 'market' ? 50 : 0)).padStart(2, '0');")
R("""  <div class="sec"><h3>الطور</h3><div class="chips" id="netMode"></div></div>\n""","""  <div class="sec"><h3>الطور</h3><div class="chips" id="netMode"></div></div>\n  <div class="sec"><h3>الخريطة</h3><div class="chips" id="netMap"></div></div>\n""")
R("""<div class="sec"><h3>الخريطة <small style="font-weight:400;color:var(--dim)">(للمواجهة والكل ضد الكل والاستكشاف الحر)</small></h3>""","""<div class="sec"><h3>الخريطة <small style="font-weight:400;color:var(--dim)">(للمواجهة والكل ضد الكل والاستكشاف الحر)</small></h3>""")
# test hook
R("window.__G = { hitMarker,","window.__G = { netTick, lobbyRoom, mktTick, MKDRY, gunshot, TAILV: () => TAILV, REFL, mktReflPass, moveChar, GLIDE, mktGeometry, mktRng, ML, L, MK, MKGD, ROOMAC, MKAU, mktDoorSnd, mktHumTick, mkgCatalog, mktDrawGoods, mktLightAt, glc: () => gl, AMB: () => AMB, walkable, floorAt, aabbHit, buildNav, MKT, MKTL, DOORK, mktDoorToggle, mktReset, mktNetOut, mktNetIn, mktBreak, mktGlassRay, buildMarket, wantMap, hitMarker,")
a="      if (!free(x, t, z)) continue;\n"; assert s.count(a)==1
s=s.replace(a,a+"      if (MKT.navB && aabbHit(x - 0.01, t + 0.01, z - 0.01, x + 0.01, t + 0.05, z + 0.01)) continue;   // the store: no points under its floors\n")
a="if (x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2] && b.max[1] <= g0 + 4.1) tops.push(b.max[1]);"; assert s.count(a)==1
s=s.replace(a,"if ((MKT.navB ? x >= b.min[0] && x <= b.max[0] && z >= b.min[2] && z <= b.max[2] : x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2]) && b.max[1] <= g0 + 4.1) tops.push(b.max[1]);   // the store's floors meet on whole metres: a point on the seam stands on them")
a="      const fl = floorAt(x, z, t + 0.01, 0);\n"; assert s.count(a)==1
s=s.replace(a,"      const fl = floorAt(x, z, t + 0.01, MKT.navB ? 0.02 : 0);\n")
# the store's sounds: recorded doors and the shop bell in the sound library; rooms with their own reverb; machines
import json as _json
snd=_json.load(open(D+'mkt_snd.json'))
a="const SND_DATA = {"; assert s.count(a)==1
s=s.replace(a, a+''.join('"%s":"%s",' % (k, v) for k, v in snd.items()))
a="    const convIn = ctx.createConvolver(); convIn.buffer = makeRoomIR(ctx, 0.7); const revInO = ctx.createGain(); revInO.gain.value = 0.75;\n    AU.revIn = ctx.createGain(); AU.revIn.connect(convIn); convIn.connect(revInO); revInO.connect(master);\n"; assert s.count(a)==1, 'convIn'
s=s.replace(a,"    roomAcBuild(ctx, master);   // indoor reverb: follows the room (two convolvers, crossfaded)\n")
a="    echoProbe(hits, indoor, now);\n"; assert s.count(a)==1, 'probe'
s=s.replace(a,"    echoProbe(hits, indoor, now); roomAcProbe(indoor, hits, up, now);\n")
a="function updateAmbience(dt) {\n  if (!AU.ok || !AMB) return;\n"; assert s.count(a)==1, 'amb'
s=s.replace(a, a+"  mktHumTick(dt);\n")
# gunfire inside the store: the same report and tail as out in the open, but dry (person's choice 2026-12-22: no
# echo taps, no reverb, no indoor lowpass; the open-air tail keeps its first punch and is cut before it rolls)
a="function gunshot(snd, o = {}) {\n  if (!AU.ok) return;\n  const ind = AMB ? AMB.indoor : 0,"; assert s.count(a)==1, 'gs'
s=s.replace(a,"const MKDRY = { hold: 0.3, fade: 0.09 };\nfunction gunshot(snd, o = {}) {\n  if (!AU.ok) return;\n  const dry = !!(MKT.on && AMB && AMB.indoor), ind = dry ? 0 : AMB ? AMB.indoor : 0,")
a="rev: 0.22, echo: ECHO.sendBot,"; assert s.count(a)==1, 'botrev'
s=s.replace(a,"rev: dry ? 0 : 0.22, echo: dry ? 0 : ECHO.sendBot,")
a="rev: ind ? 0.35 : 0.04, echo: ind ? 0.25 : (rec ? ECHO.sendRec : ECHO.send),"; assert s.count(a)==1, 'plrev'
s=s.replace(a,"rev: dry ? 0 : ind ? 0.35 : 0.04, echo: dry ? 0 : ind ? 0.25 : (rec ? ECHO.sendRec : ECHO.send),")
a="""    : sfx(snd + '_tail', { vol: tv, norand: true, lp: ind ? 2200 : 0, rev: ind ? 0.25 : 0, bus, pri });
}"""; assert s.count(a)==1, 'tailp'
s=s.replace(a,"""    : sfx(snd + '_tail', { vol: tv, norand: true, lp: ind ? 2200 : 0, rev: ind ? 0.25 : 0, bus, pri });
  if (dry && TAILV[key] && TAILV[key]._g) { try { TAILV[key]._g.gain.setTargetAtTime(0, at + MKDRY.hold, MKDRY.fade); TAILV[key].stop(at + MKDRY.hold + MKDRY.fade * 8); } catch (e) { } }
}""")
# the polished store floor: a mirrored pass (m6_refl.js) read by the floor tile in LIT_FS
R("uniform float uHurt;\nuniform vec4 uVML;\nin vec3 vW;","uniform float uHurt;\nuniform vec4 uVML;\nuniform sampler2D uRefl; uniform vec4 uReflP, uReflS;\nin vec3 vW;")
R("""  col = mix(col, col*col*(3.0-2.0*col), 0.2);   // gentle contrast curve: crisper, less washed out
  o = vec4(col, 1.0);
}`;""","""  col = mix(col, col*col*(3.0-2.0*col), 0.2);   // gentle contrast curve: crisper, less washed out
  // the store's waxed floor: its mirror image (m6_refl.js), smeared along the view by the glaze, strong at a glancing
  // angle (Fresnel), none in the grout; the lamps' bright cores stay bright (they are far brighter than white)
  if (uReflP.x > 0.5 && abs(vL - uReflP.y) < 0.5 && n.y > 0.9 && abs(vW.y - uReflP.z) < 0.03) {
    vec2 sc = gl_FragCoord.xy*uReflS.xy, jy = vec2(0.0, uReflS.w), jx = vec2(uReflS.z, 0.0);
    float ndv = max(dot(n, v), 0.0), F = 0.05 + 0.95*pow(1.0 - ndv, 5.0), gls = tx.a*tx.a;
    // a soft, steady picture: deep in the mip chain (no crawling pixels when the camera moves), smeared along the view
    vec3 r = textureLod(uRefl, sc, 1.7).rgb*0.3 + (textureLod(uRefl, sc + jy, 2.0).rgb + textureLod(uRefl, sc - jy, 2.0).rgb)*0.2
           + (textureLod(uRefl, sc + 2.2*jy, 2.4).rgb + textureLod(uRefl, sc - 2.2*jy, 2.4).rgb)*0.15;
    float k = clamp((0.05 + 0.5*pow(1.0 - ndv, 3.0))*uReflP.w*gls, 0.0, 0.4);
    // the lamps: their small bright cores, found in a sharper level and stretched into streaks
    float hl = 0.0; for (int i = -2; i <= 2; i++) hl += smoothstep(0.8, 1.0, dot(textureLod(uRefl, sc + jy*float(i)*0.9, 0.7).rgb, vec3(0.333)))*(0.3 - 0.06*abs(float(i)));
    col = mix(col, r, k) + hl*vec3(1.0, 0.9, 0.74)*(0.1 + F*2.2)*gls*uReflP.w;
  }
  o = vec4(col, 1.0);
}`;""")
R("""  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
""","""  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace('[0]', '')] = gl.getUniformLocation(p, info.name); }
  if (u.uRefl) { gl.useProgram(p); gl.uniform1i(u.uRefl, 7); }   // the floor mirror has unit 7 to itself
""")
R("""  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, SHADOW.tex); gl.uniform1i(u.uShadow, 1);
}""","""  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, SHADOW.tex); gl.uniform1i(u.uShadow, 1);
  if (u.uReflP) { gl.uniform4fv(u.uReflP, u === P.lit.u ? REFL.p : REFL.zero); gl.uniform4fv(u.uReflS, REFL.s); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, REFL.bind); gl.activeTexture(gl.TEXTURE0); }
}""")
R("""  gl.viewport(0, 0, R.w, R.h);
  gl.clearColor(0.5, 0.5, 0.5, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);""","""  mktReflPass();
  gl.viewport(0, 0, R.w, R.h);
  gl.clearColor(0.5, 0.5, 0.5, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);""")
# the player glides around the corners of furniture instead of stopping dead on them
R("""function moveChar(b, dt) {
  const h = b.h, out = { landed: 0, stepped: 0, hitWall: false };""","""// GLIDE: walking into the end of a counter, a barrel, a cart or a door edge turns the push into a sideways glide round
// it, when the way round is clear and the edge is within GLIDE.edge of the body; a long wall or shelf side met head-on
// still stops (walked into at an angle the body already slides along it, axis by axis)
const GLIDE = { edge: 0.55, k: 1.0 };
function moveChar(b, dt, glide = false) {
  const h = b.h, out = { landed: 0, stepped: 0, hitWall: false };""")
R("""    // slide: clamp to box face
    if (mv > 0) b.p[ax] = Math.min(b.p[ax] + mv, hit.min[ax] - b.r - 0.001); else b.p[ax] = Math.max(b.p[ax] + mv, hit.max[ax] + b.r + 0.001);
    if (charCollide(b, b.p[0], b.p[1], b.p[2], h)) b.p[ax] = np[ax] - mv; // safety revert
    b.v[ax] = 0; out.hitWall = true;""","""    // glide round the near edge of what was hit
    let glided = false;
    if (glide) {
      const pa = 2 - ax, c = b.p[pa], dl = c - (hit.min[pa] - b.r), dh = (hit.max[pa] + b.r) - c;
      const need = dl < dh ? -(dl + 0.003) : dh + 0.003, vs = b.v[pa];
      if (Math.abs(need) < GLIDE.edge && !(vs * need < 0 && Math.abs(vs) > Math.abs(b.v[ax]) * 0.35)) {
        const tp = [b.p[0], b.p[1], b.p[2]]; tp[pa] += need; const tf = tp.slice(); tf[ax] += mv;
        if (!charCollide(b, tp[0], tp[1], tp[2], h) && !charCollide(b, tf[0], tf[1], tf[2], h)) {
          const st = Math.sign(need) * Math.min(Math.abs(need), Math.abs(mv) * GLIDE.k), sp = [b.p[0], b.p[1], b.p[2]]; sp[pa] += st;
          if (!charCollide(b, sp[0], sp[1], sp[2], h)) { b.p[pa] = sp[pa]; glided = true; }
        }
      }
    }
    // slide: clamp to box face
    if (mv > 0) b.p[ax] = Math.min(b.p[ax] + mv, hit.min[ax] - b.r - 0.001); else b.p[ax] = Math.max(b.p[ax] + mv, hit.max[ax] + b.r + 0.001);
    if (charCollide(b, b.p[0], b.p[1], b.p[2], h)) b.p[ax] = np[ax] - mv; // safety revert
    if (!glided) b.v[ax] = 0; out.hitWall = true;""")
R("""    const res = moveChar(b, dt);
    if (b.onGround) PLY.coyote = 0.1;""","""    const res = moveChar(b, dt, true);
    if (b.onGround) PLY.coyote = 0.1;""")
# online: never a dead button. Status next to the buttons too (on a phone the top line is scrolled away);
# the claude.ai room falls back to WebRTC (PeerJS) when it is not offered; PeerJS from our own file first, then two
# CDNs; a room that cannot reach the signalling server says so after 15 s instead of waiting for ever
R("""<button class="btn" id="netJoinCode">انضمام بالرمز</button></div>""","""<button class="btn" id="netJoinCode">انضمام بالرمز</button></div>
  <p id="netSt2" class="nst"></p>""")
R("""  st.classList.toggle('bad', NET.ok === false);
  for (const id of ['netQuick', 'netNew', 'netJoinCode']) $(id).disabled = !NET.ok;""","""  st.classList.toggle('bad', NET.ok === false);
  { const s2 = $('netSt2'); if (s2) { s2.textContent = NET.status || (NET.ok === false ? st.textContent : ''); s2.classList.toggle('bad', NET.ok === false); } }
  for (const id of ['netQuick', 'netNew', 'netJoinCode']) { $(id).disabled = false; $(id).style.opacity = NET.ok ? '' : '0.6'; }""")
R("""      const api = await window.claude.use('room');
      if (!api) { NET.ok = false; return false; }""","""      let api = null;
      try { api = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 6000))]); } catch (e) { api = null; }
      if (!api) {   // no claude.ai room here (another app, an old client): WebRTC rooms instead
        if (!(await loadPeerJS())) { NET.ok = false; NET.status = 'تعذّر الاتصال بخدمة اللعب أونلاين. تأكد من الإنترنت ثم أعد فتح اللعبة.'; return false; }
        NET.api = peerApi(); NET.kind = 'peer'; NET.ok = true; NET.status = ''; return true;
      }""")
R("""    const s = document.createElement('script'); s.src = PEERJS_URL; s.async = true;
    s.onload = () => res(!!window.Peer); s.onerror = () => { loadPeerJS.p = null; res(false); };
    document.head.appendChild(s); setTimeout(() => res(!!window.Peer), 12000);""","""    const srcs = ['peerjs.min.js', PEERJS_URL, 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'];
    const next = (i) => {
      if (window.Peer) { res(true); return; }
      if (i >= srcs.length) { loadPeerJS.p = null; res(false); return; }
      const s = document.createElement('script'); s.src = srcs[i]; s.async = true; let over = false;
      const go = () => { if (over) return; over = true; clearTimeout(t); if (window.Peer) res(true); else next(i + 1); };
      const t = setTimeout(go, 8000); s.onload = go; s.onerror = go; document.head.appendChild(s);
    };
    next(0);""")
R("""    const peer = asHost ? new P(peerId(name), { config: PEER_ICE, debug: 0 }) : new P({ config: PEER_ICE, debug: 0 });""",
  """    const peer = asHost ? new P(peerId(name), { config: PEER_ICE, debug: 0 }) : new P({ config: PEER_ICE, debug: 0 });
    if (asHost) setTimeout(() => fail('upstream_error', 'timeout'), 15000);   // the signalling server never answered""")
R("""unsupported: 'متصفحك لا يدعم اللعب أونلاين (WebRTC).' };""","""unsupported: 'متصفحك لا يدعم اللعب أونلاين (WebRTC).', upstream_error: 'تعذّر الوصول إلى خادم الاتصال. تحقق من الإنترنت أو جرّب شبكة أخرى (Wi-Fi) ثم أعد المحاولة.' };""")
# online on claude.ai: the match is played inside the lobby itself (players carry the room code in their presence),
# because a named room's join() can hang on some clients with no answer. Inside the claude.ai frame WebRTC/WebSocket
# are blocked, so when the room is not offered we say so and point to the web site instead of trying PeerJS
R("""      if (!api) {   // no claude.ai room here (another app, an old client): WebRTC rooms instead
        if (!(await loadPeerJS())) { NET.ok = false; NET.status = 'تعذّر الاتصال بخدمة اللعب أونلاين. تأكد من الإنترنت ثم أعد فتح اللعبة.'; return false; }
        NET.api = peerApi(); NET.kind = 'peer'; NET.ok = true; NET.status = ''; return true;
      }
      NET.api = api; NET.ok = true;""","""      if (!api) {   // claude.ai could not give us a room (signed out, public link): the frame blocks WebRTC too
        NET.ok = false; NET.siteHint = true;
        NET.status = 'اللعب أونلاين داخل claude.ai يحتاج أن تكون مسجّل الدخول. للعب مع صديق افتحا اللعبة من الموقع (الرابط بالأسفل).';
        return false;
      }
      NET.api = api; NET.ok = true; NET.kind = 'claude';
      try { api.onConnection((c) => { NET.lobbyConn = c; netRoomsUI(); }, () => { }); } catch (e) { }""")
R("""  try { R = await NET.api.join('fl44-' + code, { create }); }""","""  try { R = NET.kind === 'claude' ? lobbyRoom(NET.api, code) : await NET.api.join('fl44-' + code, { create }); }""")
R("""function netLeave(silent) {""","""// a match room made of the lobby: its members are the lobby peers whose presence names this room's code
function lobbyRoom(api, code) {
  const mine = (p) => p.sameTab || !!(p.presence && p.presence.r === code);
  let members = new Set(), subs = [], over = false;
  const keep = (u) => { subs.push(u); return u; };
  return {
    name: code,
    presence: (p) => over ? Promise.resolve() : api.presence(p),
    peers: () => api.peers().filter(mine),
    onPeers: (f, onErr) => keep(api.onPeers((ch) => {
      if (over) return;
      const ps = ch.peers.filter(mine), now = new Set(ps.map(p => p.peer));
      const joined = ps.filter(p => !members.has(p.peer));
      const left = [...members].filter(id => !now.has(id)).map(id => ({ peer: id }));
      members = now;
      f({ peers: ps, joined, left, updated: ch.updated.filter(mine) });
    }, onErr)),
    connected: () => api.connected(),
    onConnection: (f, onErr) => keep(api.onConnection(f, onErr)),
    emit: async () => { }, on: () => () => { },
    leave: async () => {
      if (over) return; over = true;
      for (const u of subs) { try { u(); } catch (e) { } } subs = [];
      await api.presence({ s: null, e: null, md: null, cfg: null, u: null, w: null, o: null, k: null, d: null, j: null }).catch(() => { });
    },
  };
}
function netLeave(silent) {""")
R("""  while (JSON.stringify(pres).length > 3800 && pres.e.length) pres.e.shift();""","""  while (JSON.stringify(pres).length > 3600 && pres.e.length) pres.e.shift();""")
R("""  <button class="btn" id="netBack">رجوع</button>""","""  <p class="nhelp" id="netSiteP">صديقك لا يستخدم Claude؟ افتحا اللعبة معاً من الموقع: <a id="netSite" href="https://sherlockcyper.github.io/Silent-Shell/" target="_blank" rel="noopener" dir="ltr" style="color:var(--acc,#e8c170)">sherlockcyper.github.io/Silent-Shell</a> ثم «إنشاء غرفة جديدة» وأرسل له الرمز.</p>
  <button class="btn" id="netBack">رجوع</button>""")
R("""  $('netRoomsSec').style.display = NET.kind === 'peer' ? 'none' : '';""","""  $('netRoomsSec').style.display = NET.kind === 'peer' ? 'none' : '';
  { const sp = $('netSiteP'); if (sp) sp.style.display = NET.kind === 'peer' ? 'none' : ''; }
  if (NET.ok && NET.kind === 'claude' && NET.api && !NET.api.connected() && !NET.status) st.textContent = 'جارٍ الاتصال بخادم اللعب…';""")
# depth precision: the world's near plane at 10 cm (the weapon is drawn with its own projection after a depth clear),
# 2.5x finer depth everywhere, so surfaces a few millimetres apart (signs, plates, trims) stop flickering at a distance
a="near: 0.04, far: 420,"; assert s.count(a)==1
s=s.replace(a,"near: 0.1, far: 420,")
open('/home/user/ss/index.html','w').write(s); print('patched', len(s))
