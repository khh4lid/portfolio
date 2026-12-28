// BINA watch viewer. Opens the watch into its parts, lets you turn it, and brings one part forward at a time.
import * as T from 'three';
import { buildWatch, screenTexture, canvasTex } from './parts.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const ORDER = ['glass', 'screen', 'esp', 'mics', 'card', 'battery', 'speaker', 'case'];
// part it belongs to, middle of the close-up, height of the close-up, how it is turned, where the dots sit
const ITEM = {
  glass: { on: 'glass', c: [0, 0, 0], h: 1.34, r: [.06, .62, 0], dot: [[.02, -.44, .03]] },
  screen: { on: 'screen', c: [0, -.04, 0], h: 1.42, r: [.04, .44, 0], dot: [[.0, -.43, .03]], dw: [[0, .4, .03]] },
  esp: { on: 'board', c: [-.05, .1, 0], h: 1.0, wide: [0, -.05, 1.4], r: [.1, .4, 0], dot: [[-.05, .19, .075]] },
  mics: { on: 'board', c: [0, -.17, 0], h: 1.02, wide: [0, -.06, 1.4], r: [.08, .34, 0], dot: [[-.345, -.14, .06], [.33, -.21, .06]] },
  card: { on: 'board', c: [.03, -.42, 0], h: .86, wide: [0, -.12, 1.28], r: [.1, .4, 0], dot: [[.135, -.625, .03]] },
  battery: { on: 'battery', c: [0, .05, 0], h: 1.12, r: [.08, .5, 0], dot: [[.0, .352, .03]] },
  speaker: { on: 'speaker', c: [0, 0, 0], h: .86, r: [.12, .5, 0], dot: [[0, -.03, .1]] },
  case: { on: 'case', c: [0, 0, -.5], h: 1.95, r: [.16, -.72, 0], dot: [[.2, -.6, .1]] }
};
const PARTS = ['glass', 'screen', 'board', 'battery', 'speaker', 'case'];
const SHUT = { glass: [0, .15], screen: [0, .09], board: [0, .0], battery: [.17, -.05], speaker: [-.34, -.045], case: [0, 0] };        // y, z
const OPEN = { glass: [0, 2.16], screen: [0, 1.08], board: [0, 0], battery: [.27, -1.06], speaker: [-.33, -1.0], case: [0, -2.14] };

function studio(renderer) {
  const s = new T.Scene(), g = new T.BoxGeometry(10, 10, 10, 1, 4, 1), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 5; col.push(...(y > 0 ? [lerp(.34, .8, y), lerp(.4, .88, y), lerp(.42, .92, y)] : [lerp(.34, .1, -y), lerp(.4, .15, -y), lerp(.42, .17, -y)])); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })));
  for (const [x, y, z, w, h, k, c] of [[0, 4.9, 1, 6, 5, 5, 0xffffff], [-4.9, 1.2, 1.5, 4, 5, 5, 0xf2ffff], [4.9, 1.6, -1, 2, 6, 5, 0xd8fffb], [2.5, .5, 4.9, 1.4, 5, 2.4, 0xffffff], [-1.5, -1, 4.9, 6, 1, .9, 0xbff5ee]]) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, .02); pm.dispose(); return rt.texture;
}

export default function mount(root, { onReady, still = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], stage = $('.wx-stage'), canvas = $('.wx-stage canvas'), svg = $('.wx-lines');
  const R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.06; R.setClearColor(0, 0);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, .5, 60), G = new T.Group(); scene.add(G); scene.environment = studio(R); scene.environmentIntensity = 1.0;
  const key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(-3, 4, 6); const rim = new T.DirectionalLight(0x8ffff0, 2.4); rim.position.set(4, 3, -4); const warm = new T.DirectionalLight(0xffc79f, .4); warm.position.set(5, -2, 3); scene.add(key, rim, warm);
  const tex = screenTexture(), W = buildWatch(tex); for (const n of PARTS) G.add(W[n]);
  // every part fades on its own
  const mats = {}; for (const n of PARTS) { const set = new Set(); W[n].traverse(o => { if (o.isMesh) set.add(o.material); }); mats[n] = [...set].map(m => { const q = { m, o: m.opacity, d: m.depthWrite }; if (!m.transparent) m.transparent = true; return q; }); W[n].userData.a = 1; } W.glass.traverse(o => { o.renderOrder = 6; });
  const alpha = (n, a) => { if (Math.abs(W[n].userData.a - a) < .002) return; W[n].userData.a = a; W[n].visible = a > .004; for (const { m, o, d } of mats[n]) { m.opacity = o * a; m.depthWrite = d && a > .6; } };
  const pt = canvasTex(128, 128, x => { x.strokeStyle = '#ff7a1a'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.stroke(); }), pings = ['esp', 'mics', 'card'].flatMap(id => (id === 'esp' ? [[-.05, .09, .1]] : id === 'card' ? [[.045, -.55, .05]] : ITEM[id].dot).map(d => { const s = new T.Sprite(new T.SpriteMaterial({ map: pt, transparent: true, depthTest: false, toneMapped: false })); s.position.set(d[0], d[1], d[2] + .02); s.userData = { id, s: id === 'esp' ? .5 : id === 'card' ? .4 : .19 }; s.renderOrder = 9; W.board.add(s); return s; }));
  // corner points of every part, used to frame the picture and to place the labels
  const corners = {}; { for (const n of PARTS) { W[n].updateMatrixWorld(true); const all = []; W[n].traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const q = o.geometry.attributes.position, st = Math.max(1, Math.floor(q.count / 60)); for (let i = 0; i < q.count; i += st) all.push(new T.Vector3().fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld)); }); const keep = new Set(), D = new T.Vector3(); for (let i = 0; i < 90; i++) { const a = i * 2.399963, y = 1 - (i + .5) / 45, r = Math.sqrt(1 - y * y); D.set(Math.cos(a) * r, y, Math.sin(a) * r); let best = null, bv = -1e9; for (const v of all) { const d = v.dot(D); if (d > bv) { bv = d; best = v; } } keep.add(best); } corners[n] = [...keep]; } const f = (x, y, z) => [[-x, -y], [x, -y], [-x, y], [x, y]].map(q => new T.Vector3(q[0], q[1], z)); corners.body = [...f(.52, .7, .12), ...f(.52, .7, -.13)]; }

  let w = 1, h = 1, tall = false, open = 0, k = 0, sel = null, spin = 0, vs = 0, tip = 0, drag = null, hov = null, seen = false, vis = false, raf = 0, last = 0, t = 0, vt = 0, dpr = Math.min(devicePixelRatio || 1, 2), slow = 0; const F = {}; ORDER.forEach(i => { F[i] = 0; });
  const cams = { a: { x: 0, y: 0, d: 9 }, b: { x: 0, y: 0, d: 12 } }, V = new T.Vector3(), tan = () => Math.tan(cam.fov * Math.PI / 360);
  const poseShut = (s, sw) => [.1 + sw[1], -.52 + s + sw[0], 0], poseOpen = (s, sw) => tall ? [-.96 + sw[1] * .5, -.12, .07 + s + sw[0]] : [.13 + sw[1] * .6, -.8 + s + sw[0] * .7, 0];
  const gap = () => tall ? .8 : 1;
  function place(q, s = 0, sw = [0, 0]) {        // q: 0 shut, 1 open
    const a = poseShut(s, sw), b = poseOpen(s, sw); G.rotation.set(lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q));
    for (const n of PARTS) { const u = clamp(q * 1.28 - { glass: 0, screen: .05, board: .1, speaker: .16, battery: .16, case: .22 }[n]), e = ease(u); W[n].position.set(0, lerp(SHUT[n][0], OPEN[n][0], e), lerp(SHUT[n][1], OPEN[n][1] * gap(), e)); W[n].quaternion.identity(); W[n].scale.setScalar(1); }
    W.board.userData.card.position.y = lerp(-.36, -.505, ease(q)); G.updateMatrixWorld(true);
  }
  function frame(q, box) {                       // find the camera that shows everything inside box: [left, right, bottom, top] in -1..1
    place(q); const c = { x: 0, y: 0, d: 10 }, T2 = tan(); const list = q ? PARTS : ['case', 'glass'];
    for (let i = 0; i < 24; i++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const n of list) for (const p of corners[n]) { V.copy(p).applyMatrix4(W[n].matrixWorld); const z = (c.d - V.z) * T2, X = (V.x - c.x) / (z * cam.aspect), Y = (V.y - c.y) / z; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
      const s = Math.max((x1 - x0) / (box[1] - box[0]), (y1 - y0) / (box[3] - box[2])); c.x += ((x0 + x1) / 2 - (box[0] + box[1]) / 2) * c.d * T2 * cam.aspect * .8; c.y += ((y0 + y1) / 2 - (box[2] + box[3]) / 2) * c.d * T2 * .8; c.d *= lerp(1, s, .8); }
    return c;
  }
  function size() {
    w = stage.clientWidth || 1; h = stage.clientHeight || 1; tall = w / h < 1.05; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = tall ? 22 : 20; cam.updateProjectionMatrix(); svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    const px = n => n / h * 2, sx = n => n / w * 2; cams.a = frame(0, [-.7, .7, -1 + px(tall ? 84 : 58), 1 - px(tall ? 30 : 34)]); cams.b = tall ? frame(1, [-1 + sx(Math.min(96, w * .2)), 1 - sx(Math.min(96, w * .2)), -1 + px(78), 1 - px(18)]) : frame(1, [-1 + sx(Math.max(24, w * .03)), 1 - sx(Math.max(18, w * .025)), -1 + px(Math.min(128, h * .235)), 1 - px(Math.min(38, h * .07))]);
    labels.forEach(l => { l.w = l.el.offsetWidth; l.h = l.el.offsetHeight; });
  }

  /* ---- labels ---- */
  const NS = 'http://www.w3.org/2000/svg', labels = $$('.wx-labels [data-p]').map(el => { const id = el.dataset.p, it = ITEM[id], g = document.createElementNS(NS, 'g'); g.dataset.p = id; const ls = it.dot.slice(0, 1).map(() => { const p = document.createElementNS(NS, 'path'); g.append(p); return p; }), ds = it.dot.map(() => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 5); g.append(c); return c; }); svg.append(g); return { id, el, it, g, ls, ds, w: 0, h: 0 }; });
  // wide: which side of the part, extra x and y. tall: which edge of the picture
  const WIDE = { glass: [1, 0, 18], screen: [-1, -6, 20], esp: [-1, 0, 26], mics: [1, -.78, 42], card: [1, -.3, 20], battery: [-1, 0, 22], speaker: [1, 0, 26], case: [1, -34, 16] }, TALL = { glass: 1, screen: -1, esp: 1, mics: -1, card: 1, battery: -1, speaker: 1, case: -1 };
  const toPx = p => { p.project(cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; };
  function layLabels(show) {
    const was = root.classList.contains('lab'); root.classList.toggle('lab', show); if (!show) return; const done = [];
    for (const l of labels) {
      const o = W[l.it.on], dots = (!tall && l.it.dw || l.it.dot).map(d => toPx(o.localToWorld(V.set(...d)).clone())); let x, y, off = 0;
      if (tall) { const s = TALL[l.id]; x = s > 0 ? w - 8 - l.w : 8; y = dots[0][1] - l.h / 2; for (const q of done) if (q.s === s && Math.abs(q.y - y) < l.h + 5) y = q.y + (l.h + 6); y = clamp(y, 8, h - 60 - l.h); l.s = s; }
      else { const [s, dx, dy] = WIDE[l.id]; let x0 = 1e5, x1 = -1e5, y0 = 1e5, y1 = -1e5; for (const c of (l.id === 'case' ? corners.body : corners[l.it.on])) { const [X, Y] = toPx(o.localToWorld(V.copy(c)).clone()); x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } const mid = l.id === 'battery' || l.id === 'esp' || l.id === 'speaker' || l.id === 'screen' ? dots[0][0] : (x0 + x1) / 2; x = Math.abs(dx) < 1 && dx ? dots[0][0] + dx * l.w : mid - l.w / 2 + dx; const base = s > 0 ? y1 + dy : y0 - dy - l.h, m = l.id === 'speaker' ? 60 : was && l.push ? 46 : 10; y = base; l.push = false;        // once stepped aside, a label stays there while the watch sways
        for (const q of done) if (x < q.x + q.w + m && q.x < x + l.w + m && y < q.y + q.h + 6 && q.y < y + l.h + 6) { y = s > 0 ? q.y + q.h + 8 : q.y - l.h - 8; l.push = true; } x = clamp(x, 8, w - l.w - 8); y = clamp(y, 10, h - l.h - 62); l.off = was ? lerp(l.off || 0, y - base, .14) : y - base; off = base + l.off - y; }
      l.x = x; l.y = y; done.push(l); y += off; l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      dots.forEach(([X, Y], i) => { let ex, ey; if (tall) { ex = l.s > 0 ? x - 3 : x + l.w + 3; ey = y + l.h / 2; } else { ex = clamp(X, x + 6, x + l.w - 6); ey = Y < y ? y - 3 : y + l.h + 2; } l.ls[i]?.setAttribute('d', `M${X.toFixed(1)} ${Y.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}`); l.ds[i].setAttribute('cx', X.toFixed(1)); l.ds[i].setAttribute('cy', Y.toFixed(1)); });
    }
  }

  /* ---- one part up close ---- */
  const inv = new T.Matrix4(), A = new T.Matrix4(), B = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler(), p1 = new T.Vector3(), s1 = new T.Vector3();
  function closeUps(C) {
    const hh = C.d * tan(), hw = hh * cam.aspect; inv.copy(G.matrixWorld).invert(); const near = {}; let any = 0;
    for (const id of ORDER) { const f = ease(F[id]); any = Math.max(any, f); if (f < .001) continue; const it = ITEM[id], o = W[it.on], tw = tall ? .96 * hh : 1.36 * hh, g = !tall && it.wide, s = Math.min(tw, tall ? 1.5 * hw : 1.1 * hw) / (g ? g[2] : it.h);
      e1.set(it.r[0] + (still ? 0 : Math.sin(t * .8) * .03) + tip, it.r[1] + (still ? 0 : Math.sin(t * .55) * .12) + spin, it.r[2]); q1.setFromEuler(e1); A.compose(p1.set(C.x + (tall ? 0 : -.36 * hw), C.y + (tall ? .33 : .05) * hh, 1.2), q1, s1.setScalar(s)); B.makeTranslation(-(g ? g[0] : it.c[0]), -(g ? g[1] : it.c[1]), -it.c[2]); A.multiply(B).premultiply(inv); A.decompose(p1, q1, s1);
      o.position.lerp(p1, f); o.quaternion.slerp(q1, f); o.scale.lerp(s1, f); near[it.on] = Math.max(near[it.on] || 0, f); if (id === 'card') W.board.userData.card.position.y = lerp(-.505, -.56, f); }
    for (const n of PARTS) alpha(n, any > .001 ? clamp(lerp(1, near[n] ? 1 : n === 'glass' ? 0 : .05, near[n] ? near[n] : any)) : 1); for (const p of pings) { const f = ease(F[p.userData.id]); p.visible = f > .02; const u = still ? .5 : (t * .7) % 1; p.scale.setScalar(p.userData.s * lerp(.9, 1.25, u)); p.material.opacity = f * (1 - u) * .95; } G.updateMatrixWorld(true); return any;
  }

  function step(dt) {
    t += dt; k = still ? open : damp(k, open, 2.6, dt); if (Math.abs(k - open) < .0006) k = open; for (const i of ORDER) { F[i] = still ? +(sel === i) : damp(F[i], sel === i ? 1 : 0, sel === i ? 5 : 7, dt); if (F[i] < .0008) F[i] = 0; }
    if (!drag) { spin += vs; vs *= Math.exp(-3.4 * dt); const home = Math.round(spin / (Math.PI * 2)) * Math.PI * 2; if (Math.abs(vs) < .004) spin = damp(spin, k > .4 || sel ? 0 : home, k > .4 || sel ? 2.4 : .9, dt); tip = damp(tip, 0, 1.4, dt); }
    const sw = still ? [0, 0] : [Math.sin(t * .6) * lerp(.2, .06, k), Math.sin(t * .47) * lerp(.04, .02, k)], e = ease(clamp(k)); place(k, spin, sw); const z = ease(clamp(k * 1.15)), C = { x: lerp(cams.a.x, cams.b.x, z), y: lerp(cams.a.y, cams.b.y, z), d: lerp(cams.a.d, cams.b.d, z) }; cam.position.set(C.x, C.y, C.d); cam.updateMatrixWorld(true); const any = closeUps(C);
    const gu = W.glass.userData; gu.tint.material.opacity = (.0 + .24 * e) * W.glass.userData.a; gu.shine.material.opacity = (.1 + .5 * e) * W.glass.userData.a; gu.outer.material.opacity = (.03 + .17 * e) * W.glass.userData.a; layLabels(k > .93 && any < .04 && Math.abs(spin) < (root.classList.contains('lab') ? .2 : .1));
    vt += dt; if (vt > 1 / 15) { vt = 0; tex.userData.paint(video); } R.render(scene, cam);
  }
  function loop(now) { raf = 0; if (!vis || document.hidden) return; const dt = Math.min(.05, (now - last) / 1000 || .016); slow = lerp(slow, now - last > 30 ? 1 : 0, .03); if (slow > .8 && dpr > 1) { dpr = Math.max(1, dpr - .34); slow = 0; size(); } last = now; step(dt); raf = requestAnimationFrame(loop); }
  const wake = () => { if (!raf && vis) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  /* ---- controls ---- */
  const toggle = $('.wx-toggle'), info = $('.wx-info'), chips = $$('.wx-chips [data-p]'), text = id => $(`.wx-text [data-p="${id}"]`);
  const setOpen = v => { open = v ? 1 : 0; if (!v) pick(null); root.classList.toggle('is-open', !!v); toggle.querySelector('span:last-child').textContent = v ? 'Put it together' : 'Take it apart'; toggle.setAttribute('aria-pressed', String(!!v)); wake(); };
  function pick(id) {
    sel = id && id !== sel ? id : null; if (sel && !open) { setOpen(1); sel = id; } root.classList.toggle('is-near', !!sel); chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.p === sel))); spin = Math.max(-.6, Math.min(.6, spin));
    if (sel) { const d = text(sel); info.querySelector('.wx-n').textContent = `${ORDER.indexOf(sel) + 1} / ${ORDER.length}`; info.querySelector('h4').textContent = d.querySelector('b').textContent; info.querySelector('.wx-s').textContent = d.querySelector('i').textContent; info.querySelector('p').textContent = d.querySelector('span').textContent; const c = chips.find(q => q.dataset.p === sel), bar = c.parentElement; if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: c.offsetLeft - (bar.clientWidth - c.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); } wake();
  }
  const go = d => pick(ORDER[(ORDER.indexOf(sel) + d + ORDER.length) % ORDER.length]);
  toggle.addEventListener('click', () => { seen = true; setOpen(!open); }); chips.forEach(c => c.addEventListener('click', () => { seen = true; pick(c.dataset.p); })); labels.forEach(l => { l.el.addEventListener('click', () => pick(l.id)); l.el.addEventListener('pointerenter', () => hover(l.id)); l.el.addEventListener('pointerleave', () => hover(null)); });
  $('.wx-prev').addEventListener('click', () => go(-1)); $('.wx-next').addEventListener('click', () => go(1)); $('.wx-all').addEventListener('click', () => pick(null)); document.addEventListener('keydown', e => { if (e.key === 'Escape' && sel && vis && !document.querySelector('.sheet.open')) pick(null); });
  const hover = id => { if (id === hov) return; hov = id; labels.forEach(l => { l.el.classList.toggle('hot', l.id === id); l.g.classList.toggle('hot', l.id === id); }); canvas.style.cursor = id ? 'pointer' : ''; };

  /* ---- pointer: turn it, or press a part ---- */
  const ray = new T.Raycaster(), N = new T.Vector2(); const hit = e => { if (k < .9 || sel) return null; const b = canvas.getBoundingClientRect(); N.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(N, cam); const r = ray.intersectObjects(PARTS.map(n => W[n]), true).find(q => !q.object.isSprite); if (!r) return null; let o = r.object; while (o.parent !== G) o = o.parent; const n = PARTS.find(q => W[q] === o); if (n !== 'board') return n; const l = o.worldToLocal(r.point.clone()), near = [['esp', -.05, .09, .24], ['mics', -.345, -.14, .13], ['mics', .33, -.21, .13], ['card', .04, -.42, .24]].map(q => [q[0], Math.hypot(l.x - q[1], l.y - q[2]) - q[3]]).sort((a, c) => a[1] - c[1])[0]; return near[0]; };
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; vs = 0; canvas.setPointerCapture(e.pointerId); root.classList.add('held'); });
  canvas.addEventListener('pointermove', e => { if (!drag) { if (e.pointerType === 'mouse') hover(hit(e)); return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); const lim = k > .4 || sel ? 1.15 : 99, damping = Math.abs(spin) > lim * .6 && Math.sign(dx) === Math.sign(spin) ? .35 : 1; spin = clamp(spin + dx * .0085 * damping, -lim, lim); vs = dx * .0085 * .5; if (e.pointerType === 'mouse') tip = clamp(tip + dy * .004, -.4, .4); });
  const up = e => { if (!drag) return; const tap = drag.m < 7; drag = null; root.classList.remove('held'); if (tap && e.type === 'pointerup') { vs = 0; if (!open) { seen = true; setOpen(1); } else if (sel) pick(null); else { const n = hit(e); if (n) pick(n); } } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => hover(null));

  const video = document.createElement('video'); Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', src: root.dataset.clip }); video.setAttribute('playsinline', '');
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); vis = false; root.classList.remove('is-live'); });
  new ResizeObserver(() => { size(); wake(); }).observe(stage);
  new IntersectionObserver(es => { for (const e of es) { vis = e.isIntersecting; if (vis) { video.play().catch(() => {}); wake(); } else video.pause(); if (e.intersectionRatio > .5 && !seen) { seen = true; setTimeout(() => setOpen(1), still ? 0 : 650); } } }, { threshold: [0, .5, .55] }).observe(stage); document.addEventListener('visibilitychange', wake);
  const go1 = () => { size(); tex.userData.paint(null); step(0); root.classList.add('is-live'); onReady?.(); wake(); }; size(); R.compileAsync ? R.compileAsync(scene, cam).then(go1, go1) : go1();
  return { setOpen, pick, step, size, set: (a, b) => { open = a; k = a; sel = b || null; ORDER.forEach(i => { F[i] = +(i === sel); }); root.classList.toggle('is-near', !!sel); }, stop: () => { vis = false; }, get state() { return { k, sel, spin, tall, dpr }; }, R, scene, cam, video };
}
