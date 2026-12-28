// BINA on a table: the app, the watch, and the two directions, four steps each.
import * as T from 'three';
import { buildWatch, canvasTex, slab, face, box, mesh, std, phys, band } from './parts.js';
import { speakScreen, signScreen, watchScreen, SH, WH } from './ui.js';
import LOGO from './logo.json';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), span = (t, a, b) => clamp((t - a) / (b - a));
const PTS = {"b":[[295,446],[464,616],[158,608],[515,852],[59,842],null,[122,752]],"l":[[1,2],[1,3],[2,4],[4,6]],"h":[[103,735],[119,700],[144,658],[152,623],[148,593],[136,659],[181,664],[170,672],[153,673],[129,682],[183,691],[164,693],[140,691],[126,710],[178,715],[159,715],[137,713],[124,737],[164,738],[150,737],[132,735]]};   // measured on the frame where he holds the sign
export const FLOWS = { speak: [1.7, 2.3, 1.5, 4.4], sign: [1.7, 2.75, 2.5, 3.0] }, HOLD = 2.6;

/* ---------- screens: a drawing, a clip and a drawing on top, put together on the graphics card ---------- */
const V = 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const LIN = 'vec3 lin(vec3 c){ return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }';
const FIG = 'uniform sampler2D uVid, uStill, uUi; uniform float uHas; uniform vec4 uBox; vec4 fig(vec2 u){ vec2 q = (u - uBox.xy) / uBox.zw; if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return vec4(0.); if (uHas < .5) return texture2D(uStill, q); float y = clamp(q.y, .003, .997) * .5; return vec4(texture2D(uVid, vec2(q.x, .5 + y)).rgb, smoothstep(.04, .96, texture2D(uVid, vec2(q.x, y)).r)); }';
const out = 'gl_FragColor = vec4(lin(c), 1.);\n#include <colorspace_fragment>\n';
const APP = `varying vec2 vU; ${LIN} ${FIG} void main(){ vec2 p = vec2((vU.x - .5) * .92, vU.y - .55); vec3 c = mix(vec3(.012,.36,.352), vec3(.004,.155,.158), smoothstep(.02, .62, length(p))); c *= mix(.8, 1., smoothstep(0., .3, vU.y)); vec4 f = fig(vU); f.a *= smoothstep(.232, .315, vU.y); c = mix(c, f.rgb, f.a); vec4 u = texture2D(uUi, vU); c = u.rgb + c * (1. - u.a); c += .035 * smoothstep(.62, 0., abs(vU.x * .7 + vU.y - 1.32)); ${out} }`;
const CAM = `varying vec2 vU; uniform float uOn; uniform sampler2D uVid, uStill, uUi; uniform float uHas; ${LIN} void main(){ vec2 p = vec2((vU.x - .5) * .92, vU.y - .55); vec3 d = mix(vec3(.01,.27,.265), vec3(.004,.14,.142), smoothstep(.02, .62, length(p))); vec2 q = vec2(vU.x, vU.y); vec3 v = uHas > .5 ? texture2D(uVid, q).rgb : texture2D(uStill, q).rgb; v = pow(v, vec3(.79)) * vec3(1.07, 1.045, 1.01); float k = smoothstep(.8, 1.02, vU.y) * .9; k = max(k, smoothstep(.47, .235, vU.y)); v = mix(v * vec3(.97, 1., .985), vec3(.004,.15,.15), k); vec3 c = mix(d, v, uOn); vec4 u = texture2D(uUi, vU); c = u.rgb + c * (1. - u.a); c += .035 * smoothstep(.62, 0., abs(vU.x * .7 + vU.y - 1.32)); ${out} }`;
const WAT = `varying vec2 vU; ${LIN} ${FIG} void main(){ vec3 c = mix(vec3(.0,.635,.62), vec3(.02,.73,.7), vU.y); vec4 f = fig(vU); c = mix(c, f.rgb, f.a); vec4 u = texture2D(uUi, vU); c = u.rgb + c * (1. - u.a); ${out} }`;

function handset(scr) {
  const g = new T.Group(), metal = phys({ color: 0x24333c, metalness: .92, roughness: .3, clearcoat: .7, clearcoatRoughness: .18 }), ink = phys({ color: 0x030506, roughness: .16, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .55 });
  g.add(mesh(slab(1.092, SH + .092, .125, .205, .046, 7, 24), metal)); g.add(mesh(slab(1.05, SH + .05, .02, .185, .009, 3, 24), ink, 0, 0, .0565)); const s = mesh(face(1, SH, .15, 24), scr, 0, 0, .0672); s.name = 'screen'; g.add(s);
  for (const [x, y, h] of [[-.549, .66, .12], [-.549, .4, .2], [-.549, .14, .2], [.549, .34, .3]]) g.add(mesh(box(.022, h, .05, .009), metal, x, y, 0));
  g.userData = { screen: s, y: (SH + .092) / 2, foot: [.546, .062] }; return g;
}
function wrist(scr) {
  const W = buildWatch(canvasTex(4, 4, () => {})), g = new T.Group(); for (const [n, z] of [['case', 0], ['screen', .09], ['glass', .15]]) { W[n].position.set(0, 0, z); g.add(W[n]); }
  const s = W.screen.children[2]; s.material = scr; s.name = 'screen'; const u = W.glass.userData; u.tint.visible = u.shine.visible = false; u.outer.material.opacity = .05;
  W.case.children.forEach(m => { if (m.material && m.material.color) { m.material = m.material.clone(); if (m.material.roughness > .7) { m.material.color.set(0x30383c); m.material.roughness = .62; } else m.material.envMapIntensity = 1; } });
  const loop = [[.6, -.05], [.78, -.11], [.88, -.32], [.86, -.64], [.68, -.94], [.36, -1.12], [0, -1.17], [-.36, -1.12], [-.68, -.94], [-.86, -.64], [-.88, -.32], [-.78, -.11], [-.6, -.05]]; g.add(mesh(band(loop, .2, .1, 90), std({ color: 0x3a4347, roughness: .58, metalness: .05 })));   // the raised middle of the strap
  g.userData = { screen: s, y: .915, foot: [.36, .3], back: -.45 }; return g;
}
function appIcon() {                                       // the app icon as a solid thing, with the real logo raised on it
  const g = new T.Group(); g.add(mesh(slab(1, 1, .22, .235, .055, 7, 24), phys({ color: 0x0f8f88, roughness: .34, clearcoat: .8, clearcoatRoughness: .22 })));
  const k = .74 / 2000, shapes = LOGO.map(rs => { const P = r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(new T.Vector2(r[i] * k, r[i + 1] * k)); return a; }, s = new T.Shape(P(rs[0])); s.holes = rs.slice(1).map(r => new T.Path(P(r))); return s; });
  g.add(mesh(new T.ExtrudeGeometry(shapes, { depth: .034, bevelEnabled: true, bevelThickness: .012, bevelSize: .006, bevelOffset: -.004, bevelSegments: 3, curveSegments: 4 }), phys({ color: 0xfffaf0, roughness: .42, clearcoat: .4 }), 0, 0, .1)); g.userData = { y: .5, foot: [.44, .1] }; return g;
}

/* ---------- the room ---------- */
function studio(R) {                                       // what the dark metal reflects: a bright room, and darkness where the camera stands
  const s = new T.Scene(), g = new T.SphereGeometry(10, 40, 28), p = g.attributes.position, c = [], top = new T.Color(0xf2f7f0), hor = new T.Color(0xcfe0d8), low = new T.Color(0xc7b186), front = new T.Color(0x1a2526), q = new T.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10, z = p.getZ(i) / 10; q.copy(hor).lerp(y > 0 ? top : low, clamp(Math.abs(y) * 1.5)); q.lerp(front, ease(clamp((z - .35) / .5)) * (1 - clamp(y * 1.1)) * .94); c.push(q.r, q.g, q.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })));
  const lamp = (w, h, x, y, z, r, gg, b) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(r, gg, b), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(5, 5, -5.5, 6.5, 3.5, 5.2, 5.2, 5); lamp(1.1, 8, 7, 2, 1.2, 3.4, 3.5, 3.4); lamp(1.5, 9, -7.4, 1.2, -.6, .5, 7.5, 7); lamp(9, 1.2, 0, 7.5, -3, 3.4, 3.4, 3.2);
  const pm = new T.PMREMGenerator(R), t = pm.fromScene(s, .02).texture; pm.dispose(); return t;
}
function wood() {                                          // light, straight grain; drawn once, no picture to download
  const w = 512, h = 1024; return canvasTex(w, h, x => {
    const d = x.createImageData(w, h), n = (m, s) => { let a = s; const r = []; for (let i = 0; i <= m; i++) { a = (a * 16807) % 2147483647; r.push(a / 2147483647); } return v => { v = ((v % m) + m) % m; const i = v | 0, f = v - i, t = f * f * (3 - 2 * f); return r[i] + (r[(i + 1) % m] - r[i]) * t; }; }, A = n(64, 11), B = n(256, 71), C = n(512, 5), D = n(8, 91), E = n(24, 37);
    for (let y = 0, q = 0; y < h; y++) { const v = y / h; for (let i = 0; i < w; i++, q += 4) { const u = i / w, wob = (D(u * 8) - .5) * .9 + (E(u * 24 + 7) - .5) * .12, a = A(v * 64 + wob), b = B(v * 256 + wob * 3), c = C(v * 512 + wob * 4), k = .5 * a + .3 * b + .2 * c, m = .9 + .2 * k; d.data[q] = Math.min(255, 240 * m); d.data[q + 1] = 223 * m; d.data[q + 2] = 191 * m - (1 - k) * 5; d.data[q + 3] = 255; } } x.putImageData(d, 0, 0);
  }, false);
}
const TABLE_V = 'varying vec3 vW; varying vec4 vR; uniform mat4 uM; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vR = uM * w; gl_Position = projectionMatrix * viewMatrix * w; }';
const TABLE_F = `varying vec3 vW; varying vec4 vR; uniform sampler2D uWood, uRef; uniform vec4 uO[5]; uniform vec3 uS[5]; uniform float uK; ${LIN}
void main(){ vec3 c = texture2D(uWood, vec2(vW.x * .13 + .1, vW.z * .2)).rgb; float far = smoothstep(3.2, -1.2, vW.z); c = mix(c * vec3(1.02, 1., .965), vec3(.93, .935, .86), far * .42); c *= mix(.93, 1.045, smoothstep(5., -4., vW.x + vW.z * .4));
 float sh = 0.; for (int i = 0; i < 5; i++) { vec2 p = vW.xz - uO[i].xy; float a = uS[i].x; p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p; vec2 q = abs(p) - uO[i].zw; float d = length(max(q, 0.)); vec2 p2 = p - vec2(.1, -.13), q2 = abs(p2) - uO[i].zw; float e = length(max(q2, 0.)); sh = 1. - (1. - sh) * (1. - uS[i].y * (.5 * exp(-d * 13.) + .3 * exp(-e * 3.6))); }
 vec3 l = lin(c) * mix(vec3(1.), vec3(.2, .22, .2), sh);
 vec2 u = vR.xy / vR.w; float d = clamp((vW.z - .05) / 5.4, 0., 1.), m = .7 + 3.6 * sqrt(d), o = .0015 + .014 * d; vec4 r = vec4(0.); for (int i = 0; i < 6; i++) { float a = float(i) * 1.0472 + .4; r += textureLod(uRef, u + vec2(cos(a), sin(a) * 1.6) * o, m); } r /= 6.;
 float k = uK * mix(.5, .05, pow(d, .7)); l = l * (1. - r.a * k) + r.rgb * k; gl_FragColor = vec4(l, 1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }`;
const WALL_F = `varying vec3 vW; ${LIN} float s(float a, float b, float x){ return smoothstep(a, b, x); }
void main(){ float g = s(-4.6, 4.2, vW.x * .75 + (vW.y - 1.) * .8); vec3 c = mix(vec3(.842, .905, .868), vec3(.957, .966, .902), g); float r = vW.x * .82 + vW.y * .57; c += .03 * s(.25, .9, r) * s(2.35, 1.6, r) + .022 * s(-3., -2.2, r) * s(-.9, -1.8, r); c -= .05 * s(2.6, 5., length(vec2(vW.x * .55, vW.y - 1.4))); c *= mix(.94, 1., s(0., .55, vW.y)); if (vW.y < .125) c = mix(vec3(.93, .94, .885), vec3(.965, .972, .925), s(.0, .12, vW.y)) * (1. - .16 * s(.022, 0., .125 - vW.y)); gl_FragColor = vec4(lin(c), 1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }`;

export default function mount(root, { still = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)], stage = $('.bh-stage'), canvas = stage.querySelector('canvas'), D = root.dataset;
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.04; const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .3, 60), vcam = new T.PerspectiveCamera(), G = new T.Group(); scene.add(G); scene.environment = studio(R); scene.environmentIntensity = .95;
  const key = new T.DirectionalLight(0xffffff, 1.5); key.position.set(-3.5, 6, 5); const rim = new T.DirectionalLight(0x7ffff0, 2.6); rim.position.set(-6, 2, -2.2); scene.add(key, rim);

  /* clips. If a browser will not play them, the still picture is shown instead, so a screen is never empty */
  const clip = src => { const v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src }); v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); const t = new T.VideoTexture(v); t.generateMipmaps = false; t.minFilter = T.LinearFilter; return { v, t }; };
  const he = clip(D.avatar), me = clip(D.signer), flat = () => canvasTex(2, 2, () => {}, false), pic = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const small = Math.min(screen.width, screen.height) < 700, U = small ? 440 : 600, blank = flat();
  const uni = (c, extra = {}) => ({ uVid: { value: c.t }, uStill: { value: blank }, uUi: { value: blank }, uHas: { value: 0 }, uBox: { value: new T.Vector4(0, 0, 1, 1) }, uOn: { value: 0 }, ...extra }), mat = (f, u) => new T.ShaderMaterial({ vertexShader: V, fragmentShader: f, uniforms: u });
  const uApp = uni(he), uCam = uni(me), uWat = uni(he); { const w = 1.14, h = w * 540 / 480; uApp.uBox.value.set(.5 - w / 2, (SH - .435 - h) / SH, w, h / SH); }
  const app = handset(mat(APP, uApp)), me3 = handset(mat(CAM, uCam)), watch = wrist(mat(WAT, uWat)), icon = appIcon(); G.add(app, me3, watch, icon); const things = [app, me3, watch, icon];
  let ui1, ui2, ui3;

  /* sound: a ring of strokes that moves with the voice, waves from the phone, and the way to the watch */
  const N = 132, ticks = new T.InstancedMesh(new T.BoxGeometry(.015, 1, .015), new T.MeshBasicMaterial({ toneMapped: false }), N), M = new T.Matrix4(), Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), P3 = new T.Vector3(), S3 = new T.Vector3(), C1 = new T.Color(0x0c8f8b), C2 = new T.Color(0x1fd8cb), C3 = new T.Color(0xf09a2c), Ct = new T.Color(); ticks.frustumCulled = false; scene.add(ticks);
  const arc = mesh(new T.TorusGeometry(1.25, .005, 6, 160, Math.PI * 1.36).rotateZ(-Math.PI * .1), new T.MeshBasicMaterial({ color: 0x0c8f8b, toneMapped: false }), 0, 0, 0); scene.add(arc);
  const waves = [-1].flatMap(s => [0, 1, 2].map(i => { const a = mesh(new T.TorusGeometry(.2 + i * .135, .024, 10, 44, 1.35), new T.MeshBasicMaterial({ color: 0xf5a02c, transparent: true, opacity: 0, toneMapped: false })); a.rotation.z = (s < 0 ? Math.PI : 0) - .675; a.userData = { s, i }; G.add(a); return a; }));
  const DN = 9, dots = new T.InstancedMesh(new T.SphereGeometry(.026, 14, 12), new T.MeshBasicMaterial({ color: 0x1c6fe8, toneMapped: false }), DN); dots.frustumCulled = false; G.add(dots);
  const coin = new T.Group(); { const t = canvasTex(192, 192, (x, w) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, w); x.fillStyle = '#1c6fe8'; x.beginPath(); x.arc(w / 2, w / 2, w * .44, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = w * .062; x.lineCap = x.lineJoin = 'round'; x.beginPath(); [[.35, .37], [.64, .63], [.5, .77], [.5, .23], [.64, .37], [.35, .63]].forEach(([a, b], i) => i ? x.lineTo(a * w, b * w) : x.moveTo(a * w, b * w)); x.stroke(); }); coin.add(mesh(new T.CylinderGeometry(.15, .15, .04, 40).rotateX(Math.PI / 2), std({ color: 0xffffff, roughness: .4 }))); coin.add(mesh(new T.CircleGeometry(.146, 40), new T.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 0, .0205)); G.add(coin); }

  /* the table with its reflection, and the wall */
  const ref = new T.WebGLRenderTarget(256, 256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter });
  const uT = { uWood: { value: wood() }, uRef: { value: ref.texture }, uM: { value: new T.Matrix4() }, uO: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4()) }, uS: { value: [0, 1, 2, 3, 4].map(() => new T.Vector3()) }, uK: { value: 1 } }; uT.uWood.value.wrapS = uT.uWood.value.wrapT = T.RepeatWrapping;
  const table = mesh(new T.PlaneGeometry(60, 12).rotateX(-Math.PI / 2).translate(0, 0, 4.7), new T.ShaderMaterial({ vertexShader: TABLE_V, fragmentShader: TABLE_F, uniforms: uT })), wall = mesh(new T.PlaneGeometry(60, 20).translate(0, 10, -1.3), new T.ShaderMaterial({ vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: WALL_F })); scene.add(table, wall);

  /* where things stand: x, z, turn, size */
  const LAY = { wide: { speak: [[0, 0, -.1, 1], [-.98, -.62, .16, .88], [1.16, .44, -.24, .93], [-.78, .74, .2, .56]], sign: [[1.0, -.62, -.2, .88], [-.06, .06, .08, 1], [1.62, .3, -.42, .84], [-.8, .8, .24, .5]], r: [[-1.6, 1.84], [-1.32, 2.18]] },
    tall: { speak: [[-.1, 0, -.06, 1], [-.72, -.72, .16, .88], [.72, .66, -.2, .74], [-.62, .84, .2, .42]], sign: [[.62, -.72, -.14, .88], [-.1, .06, .06, 1], [.9, .5, -.36, .62], [-.62, .84, .2, .42]], r: [[-1.09, 1.28], [-1.02, 1.3]] } };
  let w = 1, h = 1, tall = false, stack = false, room = [0, 1, 0, 1], L = LAY.wide, dpr = Math.min(devicePixelRatio || 1, 2), slow = 0, vis = false, ready = false, raf = 0, last = 0, t = 0, seen = false, nf = 0;
  let flow = 'speak', f = 0, tl = still ? 99 : 0, stepNow = -1, picked = false, going = false, yaw = 0, pitch = 0, vy = 0, px = 0, py = 0, tx = 0, ty = 0, drag = null, voice = 0, home = 1, push = 0, on = 0;
  const target = new T.Vector3(), LK = new T.Vector3(), UP = new T.Vector3();
  function size() { w = stage.clientWidth || 1; h = stage.clientHeight || 1; stack = getComputedStyle(stage).position === 'relative'; room = stack ? [.02, .98, .035, .94] : [clamp(536 / w, .41, .52), .985, .04, clamp(1 - ($('.bh-flow').offsetHeight + 34) / h, .7, .84)]; tall = stack ? w / h < 1.15 : w * (room[1] - room[0]) < h * (room[3] - room[2]) * .96; L = tall ? LAY.tall : LAY.wide; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = tall ? 25 : 23; const q = Math.min(1, 900 / (w * dpr)) * .62; ref.setSize(Math.max(64, Math.round(w * dpr * q)), Math.max(64, Math.round(h * dpr * q))); }
  function place(dt) {                                      // the camera always frames the group inside the free part of the panel
    const bw = room[1] - room[0], bh = room[3] - room[2], tn = Math.tan(cam.fov * Math.PI / 360), k = ease(f), x0 = lerp(L.r[0][0], L.r[1][0], k), x1 = lerp(L.r[0][1], L.r[1][1], k), hh = 2.46, d = Math.max((x1 - x0) / (2 * tn * cam.aspect * bw), hh / (2 * tn * bh)) * (1 - .055 * push);
    target.set((x0 + x1) / 2, 1.1, 0); const Y = yaw + tx * .1 + (still ? 0 : Math.sin(t * .37) * .035), X = clamp(.07 + pitch + ty * .035, .02, .5); cam.position.set(target.x + d * Math.sin(Y) * Math.cos(X), target.y + d * Math.sin(X), d * Math.cos(Y) * Math.cos(X)); cam.lookAt(target);
    cam.setViewOffset(w, h, (.5 - (room[0] + room[1]) / 2) * w, (.5 - (room[2] + room[3]) / 2) * h, w, h); cam.updateMatrixWorld(true);
  }
  function stand() {
    const k = ease(f), bump = Math.sin(k * Math.PI), A = L.speak, B = L.sign; things.forEach((o, i) => { const a = A[i], b = B[i], s = lerp(a[3], b[3], k), u = o.userData; let x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), r = lerp(a[2], b[2], k); if (i === 0) z -= bump * .35; if (i === 1) { z += bump * .75; r += bump * .3; } if (i === 0) r -= bump * .3; const y = i === 3 && !still ? Math.max(0, Math.sin(t * 1.3)) * .0 : 0; o.position.set(x, u.y * s + y, z); o.rotation.set(i === 3 ? -.13 : 0, r, 0); o.scale.setScalar(s); if (i === 3) o.position.y = .5 * s + .045 * s; const zb = z + (u.back || 0) * s * Math.cos(r), xb = x + (u.back || 0) * s * Math.sin(r); uT.uO.value[i].set(xb, zb, u.foot[0] * s, u.foot[1] * s); uT.uS.value[i].set(r, i === 2 ? .8 : 1, 0); }); const a = L.speak[2], b = L.sign[2], s = lerp(a[3], b[3], k); uT.uO.value[4].set(lerp(a[0], b[0], k), lerp(a[1], b[1], k) - .06, .5 * s, .12); uT.uS.value[4].set(lerp(a[2], b[2], k), .5, 0);
  }
  const clock = () => { const d = FLOWS[flow]; let s = 0, u = tl; while (s < 3 && u >= d[s]) { u -= d[s]; s++; } return [s, clamp(u / d[s]), u]; };
  const seek = (c, v) => { try { if (Math.abs(c.v.currentTime - v) > .02) c.v.currentTime = v; } catch (_) {} }, run = c => { const p = c.v.play(); if (p && p.catch) p.catch(e => { if (e && e.name === 'NotAllowedError') c.dead = true; }); };
  function enter(s) {                                       // what the clips do when a step starts
    if (still) return; if (flow === 'speak') { if (s === 3) { c0(he); run(he); } else { he.v.pause(); seek(he, REST()); } me.v.pause(); } else { he.v.pause(); seek(he, REST()); if (s === 1) { c0(me); run(me); } else if (s === 2) { me.v.pause(); seek(me, HOLD); } else if (s === 3) run(me); else me.v.pause(); }
  }
  const c0 = c => { try { c.v.currentTime = 0; } catch (_) {} }, REST = () => (he.v.duration || 3.68) - .05;
  const lists = { speak: $$('.bh-steps[data-f=speak] li'), sign: $$('.bh-steps[data-f=sign] li') }, tabs = $$('.bh-tabs button');
  function show() { root.dataset.f = flow; tabs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === flow))); }
  let key1 = '', key2 = '', key3 = '', lastUi = 0;

  function step(dt) {
    t += dt; nf++; if (going && !still) { tl += dt; const sum = FLOWS[flow].reduce((a, b) => a + b); if (tl > sum + (picked ? 1.6 : .5)) { if (!picked) flow = flow === 'speak' ? 'sign' : 'speak'; tl = 0; stepNow = -1; show(); } }
    const [s, k, u] = clock(); if (s !== stepNow) { stepNow = s; for (const n in lists) lists[n].forEach((l, i) => { l.classList.toggle('on', n === flow && i === s); l.classList.toggle('did', n === flow && i < s); if (n === flow && i === s) l.firstElementChild.setAttribute('aria-current', 'step'); else l.firstElementChild.removeAttribute('aria-current'); }); enter(s); } const cur = lists[flow][s]; if (cur) { cur.style.setProperty('--p', (still ? 1 : k).toFixed(3)); root.style.setProperty('--all', Math.min(1, (s + .5 + (still ? 0 : k)) / 4).toFixed(3)); }
    const say = flow === 'speak', talk = say ? s === 1 : s === 3, lv = talk && !still ? (.45 + .55 * Math.abs(Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1))) * (1 - span(k, .82, 1)) : talk ? .7 : 0; voice = still ? lv : damp(voice, lv, 11, dt); f = still ? +!say : clamp(f + (say ? -1 : 1) * dt / 1.05); home = still ? +!(say && s === 3) : damp(home, +!(say && s === 3), 6, dt); push = still ? 0 : damp(push, going && s < 3 ? 1 : 0, 1.8, dt); on = still ? +(!say && s > 0 || say) : damp(on, !say && s === 0 ? 0 : 1, !say && s === 0 ? 20 : 7, dt);
    uCam.uOn.value = on; for (const [c, q] of [[he, [uApp, uWat]], [me, [uCam]]]) { const ok = !still && !c.dead && c.v.readyState >= 2 && c.v.videoWidth ? 1 : 0; q.forEach(z => { z.uHas.value = ok; }); }
    { const b = uWat.uBox.value, e = ease(1 - home), A = [.21, .235, .58, .533], B = [.13, .268, .74, .68]; b.set(lerp(A[0], B[0], e), lerp(A[1], B[1], e), lerp(A[2], B[2], e), lerp(A[3], B[3], e)); }
    if (ui1) {                                              // the drawings are renewed only when something on them moves
      const live = !still && t - lastUi > .045; let a = say ? 's' + s : 'i', b = say ? 'x' : 'c' + s, c = home.toFixed(2); if (live || a !== key1 || b !== key2) { lastUi = t; if (a !== key1 || say && s < 3) ui1.paint({ s: say ? s : 3, k: say ? k : 1, t, level: voice }); if (b !== key2 || !say) ui2.paint({ s: say ? 3 : s, k: say ? 1 : k, t, level: voice }); key1 = a; key2 = b; } if (c !== key3) { key3 = c; ui3.paint({ h: home, t }); }
    }
    if (!drag) { yaw = clamp(yaw + vy * dt, -.62, .62); vy *= Math.exp(-3 * dt); yaw = damp(yaw, 0, .55, dt); pitch = damp(pitch, 0, .8, dt); } tx = damp(tx, px, 3, dt); ty = damp(ty, py, 3, dt); place(dt); stand();
    { const cx = lerp(L.speak[0][0], L.sign[1][0], ease(f)) + (tall ? .1 : .1), cy = 1.22, rr = tall ? 1.16 : 1.5; arc.position.set(cx, cy, -1.15); arc.scale.setScalar(rr * .94 / 1.25); Ct.copy(C1).lerp(C3, say ? 0 : voice); arc.material.color.copy(Ct); for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2 + .3, n = .5 + .5 * Math.sin(i * .9 + Math.sin(i * .37) * 3), wv = Math.max(0, Math.sin(a * 2 - 1.1 + (still ? 0 : t * .25))) ** 3, l = .055 + .05 * n + .2 * wv * n + voice * (.1 + .3 * Math.abs(Math.sin(i * .53 + t * 7) * Math.sin(i * .21 - t * 3.1))), q = rr + l / 2; P3.set(cx + Math.cos(a) * q, cy + Math.sin(a) * q, -1.15); Q.setFromAxisAngle(Z, a - Math.PI / 2); M.compose(P3, Q, S3.set(1, l, 1)); ticks.setMatrixAt(i, M); Ct.copy(C1).lerp(C2, clamp(wv * 1.2 + voice * .6 * n)); if (!say) Ct.lerp(C3, voice * .9); ticks.setColorAt(i, Ct); } ticks.instanceMatrix.needsUpdate = ticks.instanceColor.needsUpdate = true; }
    waves.forEach(a => { const { s: sd, i } = a.userData, z = me3; a.position.set(z.position.x + sd * .57, 1.3, z.position.z + .05); const q = still ? .9 : clamp(Math.sin(t * 6 - i * 1.15) * .6 + .6); a.material.opacity = !say && s === 3 ? q * clamp(voice * 2.2) : 0; a.visible = a.material.opacity > .01; });
    { const e = say ? (still ? +(s === 3) : s === 2 ? span(k, .35, .75) : s === 3 ? 1 - span(k, .84, .95) : 0) : 0, A = P3.set(app.position.x + .56, 1.32, app.position.z + .02), bx = watch.position.x - .1 * watch.scale.x, by = watch.position.y + .64 * watch.scale.x, bz = watch.position.z + .1; dots.visible = coin.visible = e > .01; if (dots.visible) { const mx = (A.x + bx) / 2, my = Math.max(A.y, by) + .3, mz = (A.z + bz) / 2 + .16, at = q => [lerp(lerp(A.x, mx, q), lerp(mx, bx, q), q), lerp(lerp(A.y, my, q), lerp(my, by, q), q), lerp(lerp(A.z, mz, q), lerp(mz, bz, q), q)]; const [a, b, c] = at(.5); coin.position.set(a, b + .02, c + .05); coin.scale.setScalar(ease(e) * (tall ? .7 : .82)); coin.lookAt(cam.position); for (let i = 0; i < DN; i++) { const q = still ? (i + .5) / DN : (i / DN + t * .55) % 1, [a, b, c] = at(q), z = e * Math.min(1, q * 7, (1 - q) * 7) * (tall ? .75 : 1); M.compose(new T.Vector3(a, b, c), Q.identity(), S3.setScalar(Math.max(z, .001))); dots.setMatrixAt(i, M); } dots.instanceMatrix.needsUpdate = true; } }
    if (uT.uK.value && (nf % 2 || still || dt < .001)) mirror(); R.render(scene, cam);
  }
  function mirror() {                                       // the same things seen from under the table
    vcam.position.set(cam.position.x, -cam.position.y, cam.position.z); LK.set(0, 0, -1).applyQuaternion(cam.quaternion).add(cam.position); LK.y *= -1; UP.set(0, 1, 0).applyQuaternion(cam.quaternion); UP.y *= -1; vcam.up.copy(UP); vcam.lookAt(LK); vcam.updateMatrixWorld(true); vcam.projectionMatrix.copy(cam.projectionMatrix); vcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    uT.uM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse); const v = [table, wall, ticks, arc, dots, coin, ...waves].map(o => { const q = o.visible; o.visible = false; return q; }); R.setClearColor(0, 0); R.setRenderTarget(ref); R.clear(); R.render(scene, vcam); R.setRenderTarget(null); [table, wall, ticks, arc, dots, coin, ...waves].forEach((o, i) => { o.visible = v[i]; });
  }
  function loop(now) { raf = 0; if (!vis || document.hidden) return; const ms = now - last, dt = Math.min(.05, ms / 1000 || .016); slow = lerp(slow, ms > 30 ? 1 : 0, .03); if (slow > .75) { slow = 0; if (dpr > 1.25) { dpr = Math.max(1.25, dpr - .4); size(); } else if (uT.uK.value) uT.uK.value = 0; else if (dpr > 1) { dpr = 1; size(); } } last = now; step(dt); raf = requestAnimationFrame(loop); }
  const wake = () => { if (!raf && vis && ready) { last = performance.now(); raf = requestAnimationFrame(loop); } }, once = () => { if (ready && still) requestAnimationFrame(() => { step(0); step(0); }); };

  /* ---- controls: the two directions, the steps, and the phones themselves ---- */
  function go(fl, s = 0, mine = true) { picked = picked || mine; if (mine) seen = true; going = true; flow = fl; tl = FLOWS[fl].slice(0, s).reduce((a, b) => a + b, 0) + (still ? FLOWS[fl][s] * .9 : 0); stepNow = -1; show(); still ? once() : wake(); }
  tabs.forEach(b => b.addEventListener('click', () => go(b.dataset.f))); for (const n in lists) lists[n].forEach((l, i) => l.firstElementChild.addEventListener('click', () => go(n, i)));
  const ray = new T.Raycaster(), NP = new T.Vector2(), hit = e => { const b = canvas.getBoundingClientRect(); NP.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(NP, cam); const r = ray.intersectObjects(things, true)[0]; if (!r) return null; let o = r.object; while (o.parent !== G) o = o.parent; return { o, uv: r.object.name === 'screen' ? r.uv : null }; };
  canvas.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, m: 0 }; vy = 0; canvas.setPointerCapture(e.pointerId); root.classList.add('held'); });
  canvas.addEventListener('pointermove', e => { const b = canvas.getBoundingClientRect(); if (e.pointerType === 'mouse') { px = (e.clientX - b.left) / b.width * 2 - 1; py = (e.clientY - b.top) / b.height * 2 - 1; } if (!drag) { if (e.pointerType === 'mouse' && ready) canvas.style.cursor = hit(e) ? 'pointer' : ''; return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.m += Math.abs(dx) + Math.abs(dy); yaw = clamp(yaw - dx * .0042, -.62, .62); vy = clamp(-dx * .11, -1.1, 1.1); if (e.pointerType === 'mouse') pitch = clamp(pitch + dy * .0024, -.05, .32); if (still) once(); });
  canvas.addEventListener('pointerleave', () => { px = py = 0; });
  const up = e => { if (!drag) return; const tap = drag.m < 8 && e.type === 'pointerup'; drag = null; root.classList.remove('held'); if (!tap || !ready) return; vy = 0; const q = hit(e); if (!q) return; if (q.o === app || q.o === me3) { const side = q.o === app ? 'speak' : 'sign', v = q.uv && (1 - q.uv.y) * SH; go(q.uv && v > 1.9 ? (q.uv.x < .5 ? 'sign' : 'speak') : side); } else if (q.o === watch) go('speak', 3); else $('.bh-actions a')?.focus({ preventScroll: true }); }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); vis = false; root.classList.remove('is-live'); });

  const api = Promise.all([pic(D.logo), pic(D.avatarStill), pic(D.signerStill)]).then(([logo, a, b]) => {
    const tex = i => { const q = new T.Texture(i); q.colorSpace = T.NoColorSpace; q.minFilter = T.LinearFilter; q.generateMipmaps = false; q.needsUpdate = true; return q; }; if (a) uApp.uStill.value = uWat.uStill.value = tex(a); if (b) uCam.uStill.value = tex(b); ui1 = speakScreen(U, logo); ui2 = signScreen(U, logo, PTS); ui3 = watchScreen(small ? 360 : 512, logo); uApp.uUi.value = ui1.t; uCam.uUi.value = ui2.t; uWat.uUi.value = ui3.t;
    show(); size(); place(0); stand(); if (!still) seek(he, 3.6); const start = () => { step(0); ready = true; root.classList.add('is-live'); wake(); once(); }; if (!R.compileAsync) return start(); R.setRenderTarget(ref); const a1 = R.compileAsync(scene, cam); R.setRenderTarget(null); return Promise.all([a1, R.compileAsync(scene, cam)]).then(start, start);
  }).then(() => {
    new ResizeObserver(() => { size(); wake(); once(); }).observe(stage);
    new IntersectionObserver(es => { for (const e of es) { vis = e.isIntersecting; if (vis) { if (!still) { run(he); run(me); if (!going || stepNow !== 3) { he.v.pause(); me.v.pause(); } stepNow >= 0 && enter(stepNow); } wake(); once(); } else { he.v.pause(); me.v.pause(); } if (e.intersectionRatio > .35 && !seen && !still) { seen = true; setTimeout(() => { if (!going) go('speak', 0, false); }, 500); } } }, { threshold: [0, .35, .5] }).observe(stage); document.addEventListener('visibilitychange', wake);
  });
  return { go, step, size, api, R, scene, cam, he, me, set: (fl, s, k) => { flow = fl; f = +(fl === 'sign'); tl = FLOWS[fl].slice(0, s).reduce((a, b) => a + b, 0) + FLOWS[fl][s] * k; going = false; stepNow = s; home = +!(fl === 'speak' && s === 3); key1 = key2 = key3 = ''; push = 0; on = +!(fl === 'sign' && s === 0); show(); for (const n in lists) lists[n].forEach((l, i) => { l.classList.toggle('on', n === fl && i === s); l.classList.toggle('did', n === fl && i < s); }); }, view: (a, b) => { yaw = a; pitch = b; }, stop: () => { vis = false; }, get state() { return { flow, tl, stepNow, f, dpr, tall, ref: uT.uK.value }; } };
}
