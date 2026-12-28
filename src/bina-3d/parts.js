// The BINA watch, part by part, laid out like slide 14 of the final presentation.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const FONT = 'Kanit, "Segoe UI", sans-serif';
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.userData = { x, w, h }; return t;
}
const std = o => new T.MeshStandardMaterial(o), phys = o => new T.MeshPhysicalMaterial(o);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
function rr(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false); return s;
}
function slab(w, h, d, r, b = .012, bs = 3, c = 14) {
  const g = new T.ExtrudeGeometry(rr(w, h, r), { depth: Math.max(d - 2 * b, 1e-4), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: bs, curveSegments: c }); g.translate(0, 0, -(d - 2 * b) / 2); return toCreasedNormals(g, .7);
}
function ring(w, h, r, t, d, b = .01, bs = 3, c = 18) {
  const s = rr(w - 2 * b, h - 2 * b, r - b); s.holes.push(rr(w - 2 * t + 2 * b, h - 2 * t + 2 * b, Math.max(r - t + b, .01)));
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(d - 2 * b, 1e-4), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: 0, bevelSegments: bs, curveSegments: c }); g.translate(0, 0, -(d - 2 * b) / 2); return toCreasedNormals(g, .7);
}
function face(w, h, r, c = 14) { const g = new T.ShapeGeometry(rr(w, h, r), c), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; }
const box = (w, h, d, r = 0) => r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d);
function band(pts, width, thick, n = 72, closed = false) {   // a strap swept along a curve in the YZ plane
  const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(0, p[0], p[1])), closed, 'centripetal'), pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, P = c.getPointAt(t), g = c.getTangentAt(t), ny = -g.z, nz = g.y, w = (typeof width === 'function' ? width(t) : width) / 2, h = thick / 2, b = h * .8;
    [[-w, -h + b * .6], [-w, h - b * .6], [-w + b, h], [w - b, h], [w, h - b * .6], [w, -h + b * .6], [w - b, -h], [-w + b, -h]].forEach(([a, q], j) => { pos.push(a, P.y + ny * q, P.z + nz * q); uv.push(j / 7, t * 8); });
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < 8; j++) { const a = i * 8 + j, b = i * 8 + (j + 1) % 8; idx.push(a, b, a + 8, b, b + 8, a + 8); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return toCreasedNormals(g, .8);
}
const M4 = new T.Matrix4();
function many(geo, mat, list) { const m = new T.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => { M4.makeScale(sx, sy, sz).setPosition(x, y, z); m.setMatrixAt(i, M4); }); m.computeBoundingSphere(); return m; }

/* ---------- what the watch shows: 410 by 502, the real screen ---------- */
export function screenTexture() {
  const t = canvasTex(410, 502, () => {}); const x = t.userData.x;
  t.userData.paint = v => {
    x.fillStyle = '#00a7a4'; x.fillRect(0, 0, 410, 502); if (v && v.readyState >= 2) { const s = 336 / v.videoHeight, w = v.videoWidth * s, h = v.videoHeight * s; x.drawImage(v, 205 - w / 2, 370 - h, w, h); }
    x.fillStyle = '#062a2b'; x.fillRect(0, 368, 410, 134); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '600 46px "IBM Plex Sans Arabic", Tahoma, sans-serif'; x.direction = 'rtl'; x.fillText('السلام عليكم', 205, 425); x.direction = 'ltr'; x.fillStyle = '#a6e6de'; x.font = `400 25px ${FONT}`; x.fillText('As-salamu alaykum', 205, 464);
    for (let i = 0; i < 8; i++) { x.fillStyle = i === 7 ? '#fff' : 'rgba(255,255,255,.75)'; x.beginPath(); x.roundRect(130 + i * 17, 18, i === 7 ? 28 : 9, 9, 5); x.fill(); } t.needsUpdate = true;
  }; t.userData.paint(null); return t;
}
const plate = (w, h, bg, draw) => canvasTex(w, h, (x, W, H) => { x.fillStyle = bg; x.fillRect(0, 0, W, H); x.textAlign = 'center'; draw(x, W, H); });

function boardTexture() {
  const W = 860, H = 1040, X = u => (u + .43) / .86 * W, Y = v => (.52 - v) / 1.04 * H, S = W / .86;
  return canvasTex(W, H, x => {
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0f7263'); g.addColorStop(.6, '#0b5a4f'); g.addColorStop(1, '#0a4f46'); x.fillStyle = g; x.fillRect(0, 0, W, H); const r = rng(12); x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < 150; i++) { let a = (r() * 4 | 0) * Math.PI / 2, px = r() * W, py = r() * H; x.strokeStyle = r() < .5 ? 'rgba(74,205,180,.34)' : 'rgba(3,48,42,.5)'; x.lineWidth = 2 + r() * 2.4; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 3 + r() * 3; k++) { const L = 18 + r() * 92; px += Math.cos(a) * L; py += Math.sin(a) * L; x.lineTo(px, py); a += (r() < .5 ? 1 : -1) * Math.PI / 4; } x.stroke(); x.fillStyle = '#d9a83c'; x.beginPath(); x.arc(px, py, 5.4, 0, 7); x.fill(); x.fillStyle = '#0a3a33'; x.beginPath(); x.arc(px, py, 2.4, 0, 7); x.fill(); }
    // bus lines that run into the chip
    x.strokeStyle = 'rgba(110,232,205,.5)'; x.lineWidth = 2.6; for (let i = 0; i < 13; i++) { const u = -.19 + i * .0225; x.beginPath(); x.moveTo(X(u), Y(.27)); x.lineTo(X(u), Y(.33 + (i % 5) * .016)); x.lineTo(X(u + .06), Y(.4 + (i % 5) * .012)); x.stroke(); } for (let i = 0; i < 11; i++) { const u = -.15 + i * .025; x.beginPath(); x.moveTo(X(u), Y(-.09)); x.lineTo(X(u), Y(-.13)); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.72)'; x.lineWidth = 3.4; const sq = (u, v, w, h) => x.strokeRect(X(u - w / 2), Y(v + h / 2), w * S, h * H / 1.04); sq(-.05, .09, .41, .4); sq(-.3, .29, .19, .33); sq(-.3, .03, .19, .2); sq(.25, .33, .24, .16); sq(.03, .455, .42, .1); sq(.33, -.21, .17, .15); sq(-.345, -.14, .17, .15);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `500 30px ${FONT}`; x.fillText('BAT', X(.27), Y(.43)); x.fillText('MIC1', X(-.33), Y(-.265)); x.fillText('MIC2', X(.33), Y(-.335)); x.fillText('USB', X(-.23), Y(-.31));
  });
}

export function buildWatch(screenTex) {
  const P = {}, gold = () => std({ color: 0xe0ac44, metalness: 1, roughness: .3 }), chipM = () => std({ color: 0x15181a, roughness: .5, metalness: .15 }), tin = () => std({ color: 0xcfd4d5, metalness: 1, roughness: .3 });

  /* front glass */ {
    const g = new T.Group(), outer = mesh(slab(1.0, 1.18, .05, .29, .02, 5, 20), phys({ color: 0xd6efe8, roughness: .04, clearcoat: 1, transparent: true, opacity: .2, depthWrite: false })); g.add(outer);
    g.add(mesh(ring(.955, 1.135, .27, .058, .014, .005, 2, 20), std({ color: 0x0b0d0c, roughness: .42, metalness: 0, envMapIntensity: .55 }), 0, 0, -.004));
    const tint = mesh(face(.85, 1.03, .215), phys({ color: 0x9fc3b4, roughness: .05, clearcoat: 1, transparent: true, opacity: .2, side: T.DoubleSide, depthWrite: false }), 0, 0, .002); g.add(tint);
    const st = canvasTex(256, 310, (x, w, h) => { x.clearRect(0, 0, w, h); const q = x.createLinearGradient(0, 0, w, h * .8); q.addColorStop(0, 'rgba(255,255,255,.62)'); q.addColorStop(.3, 'rgba(255,255,255,.1)'); q.addColorStop(.301, 'rgba(255,255,255,0)'); q.addColorStop(.42, 'rgba(255,255,255,0)'); q.addColorStop(.421, 'rgba(255,255,255,.2)'); q.addColorStop(.55, 'rgba(255,255,255,.03)'); q.addColorStop(.551, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, w, h); });
    const shine = mesh(face(.96, 1.14, .275), new T.MeshBasicMaterial({ map: st, transparent: true, opacity: .55, depthWrite: false, toneMapped: false }), 0, 0, .027); g.add(shine); g.userData = { tint, shine, outer }; P.glass = g;
  }
  /* touch screen */ {
    const g = new T.Group(); g.add(mesh(slab(.95, 1.13, .055, .275, .014, 4, 20), std({ color: 0x17130f, roughness: .28, metalness: .35 }))); g.add(mesh(ring(.955, 1.135, .277, .014, .03, .005, 2, 20), std({ color: 0x4a4540, roughness: .3, metalness: .85 }), 0, 0, .002));
    g.add(mesh(face(.835, 1.02, .2), new T.MeshBasicMaterial({ map: screenTex, toneMapped: false }), 0, 0, .0285));
    g.add(mesh(band([[-.42, -.03], [-.55, -.034], [-.635, -.06], [-.64, -.11], [-.56, -.14], [-.4, -.145]], .36, .012, 30), std({ color: 0xe08a28, roughness: .45 }))); P.screen = g;
  }
  /* main board, with the chip, the microphones and the memory card */ {
    const g = new T.Group(); g.add(mesh(slab(.86, 1.04, .034, .24, .006, 2, 18), std({ color: 0x0a4a41, roughness: .55 }))); g.add(mesh(face(.856, 1.036, .238, 18), std({ map: boardTexture(), roughness: .46, metalness: .08 }), 0, 0, .0175));
    const Z = .018, put = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
    put(mesh(box(.36, .07, .05, .008), std({ color: 0xf0ede2, roughness: .6 })), .03, .455, Z + .025); put(mesh(box(.33, .024, .052), std({ color: 0x1a1a1a, roughness: .6 })), .03, .438, Z + .026);
    put(mesh(box(.18, .115, .08, .01), std({ color: 0xf3f0e6, roughness: .55 })), .25, .325, Z + .04); put(mesh(box(.1, .03, .082), std({ color: 0x17191a })), .235, .305, Z + .041);
    for (const [x, y] of [[-.35, .4], [-.235, .385]]) put(mesh(box(.1, .085, .06, .014), std({ color: 0x4e585a, roughness: .6 })), x, y, Z + .03);
    const chips = [[-.3, .275, .15, .14], [-.3, .03, .13, .13], [.24, .175, .18, .14], [.215, -.002, .1, .085], [.215, -.095, .09, .075]], pins = []; chips.forEach(([x, y, w, h]) => { put(mesh(box(w, h, .036, .006), chipM()), x, y, Z + .018); const n = Math.max(4, Math.round(h / .02)); for (let i = 0; i < n; i++) { const v = y - h / 2 + (i + .5) * h / n; pins.push([x - w / 2 - .008, v, Z + .006], [x + w / 2 + .008, v, Z + .006]); } });
    put(mesh(box(.13, .05, .045, .008), std({ color: 0xbfe2ea, roughness: .5 })), .255, .075, Z + .022);
    // ESP32-S3
    const et = plate(512, 512, '#15181a', (x, W) => { x.fillStyle = '#f4f6f6'; x.font = `600 98px ${FONT}`; x.fillText('ESP32-S3', W / 2, 272); x.fillStyle = '#a5adb0'; x.font = `400 45px ${FONT}`; x.fillText('Wi-Fi + Bluetooth', W / 2, 340); x.beginPath(); x.arc(58, 58, 15, 0, 7); x.fill(); }), esp = new T.Group(); esp.add(mesh(box(.33, .32, .055, .01), chipM())); esp.add(mesh(new T.PlaneGeometry(.318, .308), std({ map: et, roughness: .5, metalness: .1 }), 0, 0, .0282)); put(esp, -.05, .09, Z + .028);
    for (let i = 0; i < 14; i++) { const u = -.148 + i * .0228; pins.push([-.05 + u, .09 + .168, Z + .006, .8, 1.5], [-.05 + u, .09 - .168, Z + .006, .8, 1.5], [-.05 - .173, .09 + u * .96, Z + .006, 1.5, .8], [-.05 + .173, .09 + u * .96, Z + .006, 1.5, .8]); }
    g.add(many(box(.014, .012, .012), gold(), pins));
    // microphones
    const mics = [[-.345, -.14], [.33, -.21]].map(([x, y]) => { const m = new T.Group(); m.add(mesh(box(.115, .092, .042, .01), gold())); m.add(mesh(new T.CircleGeometry(.014, 18), std({ color: 0x0b0b0b }), .02, 0, .0215)); return put(m, x, y, Z + .021); });
    // microSD slot, card and USB
    const st = plate(420, 350, '#c4cacb', (x, W, H) => { x.fillStyle = '#17191a'; x.fillRect(26, 34, W - 52, 14); x.fillRect(26, H - 48, W - 52, 14); x.font = `700 68px ${FONT}`; x.fillText('microSD', W / 2, H / 2 + 24); }), slot = new T.Group(); slot.add(mesh(box(.34, .285, .05, .012), tin())); slot.add(mesh(face(.325, .27, .02), std({ map: st, metalness: .75, roughness: .36 }), 0, 0, .0256)); put(slot, .04, -.31, Z + .025);
    const ct = plate(300, 330, '#12938a', (x, W, H) => { x.fillStyle = '#fff'; x.font = `800 128px ${FONT}`; x.fillText('64', W / 2, H - 96); x.font = `600 64px ${FONT}`; x.fillText('GB', W / 2, H - 28); }), card = new T.Group(); card.add(mesh(box(.26, .29, .022, .008), std({ color: 0x0f8078, roughness: .5 }))); card.add(mesh(face(.255, .285, .012), std({ map: ct, roughness: .5 }), 0, 0, .0114)); put(card, .045, -.46, Z + .016);
    put(mesh(box(.2, .18, .075, .02), tin()), -.27, -.42, Z + .036); put(mesh(box(.15, .02, .04), std({ color: 0x141414 })), -.27, -.509, Z + .036);
    const r = rng(5), caps = [], res = []; for (const [u, v, w, h, n] of [[-.4, .16, .2, .05, 6], [-.38, -.05, .06, .07, 5], [-.17, -.2, .05, .16, 9], [.36, .0, .05, .16, 9], [.33, .23, .1, .03, 4], [-.05, .345, .3, .03, 8], [.33, -.36, .08, .1, 9], [.12, .29, .08, .03, 4], [-.32, -.24, .12, .04, 5], [.2, .4, .02, .06, 3]]) for (let i = 0; i < n; i++) { const a = [u + r() * w, v + (r() - .5) * h, Z + .009, r() < .5 ? 1 : .6, r() < .5 ? 1 : .6]; const to = r() < .5 ? caps : res; if (a[0] + a[3] * .015 < .425 && !(a[0] > .35 && a[1] < -.33) && ![[.27, .44], [-.33, -.255], [.33, -.325], [-.23, -.3]].some(q => Math.abs(a[0] - q[0]) < .075 && Math.abs(a[1] - q[1]) < .034)) to.push(a); }
    g.add(many(box(.03, .018, .018, .003), std({ color: 0xc59a6a, roughness: .6 }), caps), many(box(.03, .018, .014, .003), std({ color: 0x141617, roughness: .5 }), res));
    g.userData = { esp, mics, card, slot }; P.board = g;
  }
  /* battery */ {
    const g = new T.Group(), bt = plate(700, 640, '#e9eceb', (x, W, H) => { x.fillStyle = '#12938a'; x.fillRect(0, 0, W, 150); x.fillStyle = '#fff'; x.font = `600 86px ${FONT}`; x.fillText('Lithium', W / 2, 106); x.fillStyle = '#15302f'; x.font = `700 190px ${FONT}`; x.fillText('3.7 V', W / 2, 392); x.font = `400 62px ${FONT}`; x.fillText('rechargeable', W / 2, 545); x.fillStyle = '#d23a2c'; x.font = `600 92px ${FONT}`; x.fillText('+', 72, 556); x.fillStyle = '#15302f'; x.fillText('–', W - 70, 556); });
    g.add(mesh(slab(.72, .64, .1, .05, .03, 5), std({ color: 0xd9dddc, metalness: .55, roughness: .34 }))); g.add(mesh(face(.67, .59, .03), std({ map: bt, roughness: .5 }), 0, 0, .0508)); g.add(mesh(box(.6, .13, .034, .01), std({ color: 0xe9a62c, roughness: .45 }), 0, .352, 0)); g.add(mesh(box(.17, .1, .075, .012), std({ color: 0xf4f1e7, roughness: .55 }), -.17, .455, .012));
    for (const [c, k] of [[0xc7321f, 0], [0x17191a, .035]]) g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.09, .465 - k * .6, .012), new T.Vector3(-.02 + k, .478 - k * .4, .014), new T.Vector3(.03 + k, .43, .012), new T.Vector3(.05 + k, .36, .004)]), 24, .013, 8), std({ color: c, roughness: .5 })));
    P.battery = g;
  }
  /* speaker */ {
    const g = new T.Group(); g.add(mesh(slab(.66, .33, .14, .09, .03, 5), std({ color: 0x1b1e20, roughness: .48, metalness: .2 }))); g.add(mesh(ring(.5, .21, .1, .024, .026, .008, 3), tin(), 0, 0, .07)); g.add(mesh(slab(.3, .09, .03, .044, .01, 3), gold(), 0, 0, .074)); P.speaker = g;
  }
  /* case and strap */ {
    const g = new T.Group(), shell = std({ color: 0x1f2427, metalness: .5, roughness: .36 }), rub = std({ color: 0x24292c, roughness: .74, metalness: .05 }); g.add(mesh(ring(1.04, 1.22, .31, .07, .27, .034, 6, 22), shell)); g.add(mesh(slab(1.02, 1.2, .05, .3, .014, 3, 22), shell, 0, 0, -.13)); g.add(mesh(face(.55, .68, .1), std({ color: 0x12a096, roughness: .5 }), 0, 0, -.1035));
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const b = mesh(new T.CylinderGeometry(.05, .055, .09, 24), std({ color: 0x15191b, roughness: .5 }), sx * .335, sy * .425, -.065); b.rotation.x = Math.PI / 2; const s = mesh(new T.CylinderGeometry(.031, .031, .092, 24), gold(), sx * .335, sy * .425, -.062), h = mesh(new T.CylinderGeometry(.013, .013, .094, 16), std({ color: 0x0b0d0e }), sx * .335, sy * .425, -.0615); s.rotation.x = h.rotation.x = Math.PI / 2; g.add(b, s, h); }
    for (const y of [.18, -.2]) g.add(mesh(box(.075, .2, .13, .03), shell, .545, y, -.005)); for (const s of [-1, 1]) g.add(mesh(box(.72, .15, .19, .05), shell, 0, s * .635, -.045));
    const loop = [[.6, -.05], [.78, -.11], [.88, -.32], [.86, -.64], [.68, -.94], [.36, -1.12], [0, -1.17], [-.36, -1.12], [-.68, -.94], [-.86, -.64], [-.88, -.32], [-.78, -.11], [-.6, -.05]]; g.add(mesh(band(loop, t => .66 - .1 * Math.sin(Math.PI * t), .075, 90), rub)); g.add(mesh(box(.68, .17, .13, .03), shell, 0, -.02, -1.17)); g.add(mesh(box(.5, .012, .1, .005), rub, 0, .72, -.03)); P.case = g;
  }
  return P;
}

export { slab, ring, face, box, mesh, std, phys, band, many, plate, rr, FONT };
