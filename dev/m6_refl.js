// ---- the store's polished floor: a real mirror image, blurred by the glaze ----
// Before the main pass the store is drawn once more, mirrored in the floor plane (y = MK.FY), into a small texture
// (a third of the screen on a computer, a quarter on a phone; only what lies within REFL.dist). Its own copy of the
// lit shader drops everything under the floor (a plain projection: an oblique near plane skews the far plane and made
// whole shelves pop in and out of the mirror). The floor tile's shader (LIT_FS, layer ML.TILE, faces
// pointing up at floor height) reads it at its own pixel: Fresnel (a weak mirror seen from above, a strong one at a
// glancing angle), a vertical smear (lamps stretch into long soft streaks, as on waxed tiles), matte grout and worn
// walkways (the tile's alpha), and the lamps' bright cores kept bright. Skipped whenever the camera is outside the
// building or the floor is not in view.
const REFL = { enabled: true, on: false, fb: null, tex: null, depth: null, w: 0, h: 0, p: new Float32Array(4), s: new Float32Array(4), zero: new Float32Array(4), bind: null,
  scale: 0.34, scalePhone: 0.25, dist: 26, distPhone: 17, k: 1, vp: new Float32Array(16), proj: new Float32Array(16), mir: new Float32Array(16), view: new Float32Array(16) };
function reflTarget(w, h) {
  if (REFL.fb && REFL.w === w && REFL.h === h) return;
  if (REFL.fb) { gl.deleteFramebuffer(REFL.fb); gl.deleteTexture(REFL.tex); gl.deleteRenderbuffer(REFL.depth); }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texStorage2D(gl.TEXTURE_2D, 4, gl.RGBA8, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  Object.assign(REFL, { fb, tex: t, depth: d, w, h });
}
function reflOff() { REFL.on = false; REFL.p[0] = 0; REFL.bind = null; }
function mktReflPass() {
  if (!(MKT.on && MKT.ready) || !R.w || !REFL.enabled) { if (REFL.on) reflOff(); return; }
  const c = CAM.p, FY = MK.FY, phone = IS_TOUCH;
  // only from inside the building, above the floor, with some of the floor in view
  const inside = c[0] > -24 && c[0] < 24 && c[2] > -16 && c[2] < MK.Z1 && c[1] > FY + 0.2 && c[1] < MK.CS;
  if (!inside || !boxInView(CAM.vp, [-24, FY - 0.01, -6.1], [24, FY + 0.01, MK.Z1])) { reflOff(); return; }
  // graphics quality: low = a short, coarse mirror; high = a sharper, longer one
  const q = GAME.opts.quality, qs = q === 'low' ? 0.7 : q === 'high' ? 1.35 : 1, qd = q === 'low' ? 0.6 : q === 'high' ? 1.3 : 1;
  const sc = (phone ? REFL.scalePhone : REFL.scale) * qs, w = Math.max(64, Math.round(R.w * sc)), h = Math.max(64, Math.round(R.h * sc));
  reflTarget(w, h);
  // mirror in y = FY, then the eye; the clip plane keeps what the mirror shows (mirrored points below the floor)
  const M = REFL.mir; M.set([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * FY, 0, 1]);
  const V = m4mul(CAM.view, M, REFL.view);
  const VP = m4mul(CAM.proj, V, REFL.vp), cm = [c[0], 2 * FY - c[1], c[2]];
  // draw: no floor sampling while its own texture is the target
  REFL.bind = null; REFL.p[0] = 0;
  gl.bindFramebuffer(gl.FRAMEBUFFER, REFL.fb); gl.viewport(0, 0, w, h);
  gl.clearColor(0.36, 0.33, 0.28, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.frontFace(gl.CW);
  if (!REFL.prog) REFL.prog = program(LIT_VS, LIT_FS.replace('uniform float uHurt;', 'uniform float uHurt; uniform float uClipY;').replace('void main(){\n', 'void main(){\n  if (vW.y < uClipY) discard;\n'));
  const u = REFL.prog.u; gl.useProgram(REFL.prog.p); setLitUniforms(u, VP); gl.uniform3fv(u.uCam, cm); gl.uniform1f(u.uClipY, FY - 0.004);
  gl.uniformMatrix4fv(u.uModel, false, IDM); gl.uniform3fv(u.uTint, [1, 1, 1]); gl.uniform1f(u.uEmis, 0);
  const mesh = W.mesh, D = (phone ? REFL.distPhone : REFL.dist) * qd;
  gl.bindVertexArray(mesh.vao);
  if (mesh.chunks) {
    for (const ch of mesh.chunks) {
      if (ch.mn[1] > MK.CS + 0.5 || ch.mx[1] < FY - 0.05) continue;
      const dx = Math.max(ch.mn[0] - c[0], 0, c[0] - ch.mx[0]), dz = Math.max(ch.mn[2] - c[2], 0, c[2] - ch.mx[2]);
      if (dx * dx + dz * dz > D * D || !boxInView(VP, ch.mn, ch.mx)) continue;
      gl.drawArrays(gl.TRIANGLES, ch.first, ch.count);
    }
  } else gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  // the doors, the soldiers
  for (const d of DYN) if (!d.vm && !d.shadowOnly && !d.bones && !d.ch && !d.mesh.gun) drawLit(u, d.mesh, d.m, d.tint, d.emis);
  if (P.char && DYN.some(d => d.ch && !d.shadowOnly && !d.vm)) { const uc = setCharUniforms(VP); for (const d of DYN) if (d.ch && !d.shadowOnly && !d.vm) drawChar(uc, d); }
  gl.frontFace(gl.CCW);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, REFL.tex); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0);   // the glaze's blur
  // the floor reads it from now on
  REFL.on = true; REFL.bind = REFL.tex;
  REFL.p[0] = 1; REFL.p[1] = ML.TILE; REFL.p[2] = FY; REFL.p[3] = REFL.k;
  REFL.s[0] = 1 / R.w; REFL.s[1] = 1 / R.h; REFL.s[2] = 0; REFL.s[3] = 0.011;
}
