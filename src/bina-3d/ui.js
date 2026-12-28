// What the BINA app and the BINA watch show, drawn by hand on a canvas. One unit is the width of the phone's screen.
import { canvasTex, FONT } from './parts.js';
const AR = '"IBM Plex Sans Arabic", Tahoma, sans-serif', PAPER = '#fffdf6', DEEP = '#022c2b', CYAN = '#2ff0e6', AMBER = '#ffab2e', RED = '#ff5f78', GREEN = '#12c987', TEAL = '#0ab0aa';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);
export const SH = 2.167;                                   // height of the phone's screen

/* small signs for the buttons, each one inside a box of 24 */
const I = {
  user: x => { dot(x, 12, 8, 4.1); x.beginPath(); x.moveTo(4, 20.5); x.bezierCurveTo(4, 15.6, 7.6, 13.6, 12, 13.6); x.bezierCurveTo(16.4, 13.6, 20, 15.6, 20, 20.5); x.closePath(); x.fill(); },
  menu: x => line(x, 2.4, [[4.5, 7], [19.5, 7]], [[4.5, 12], [19.5, 12]], [[4.5, 17], [19.5, 17]]),
  mic: x => { pill(x, 8.7, 2.5, 6.6, 12, 3.3); x.lineWidth = 2; x.beginPath(); x.arc(12, 11, 7, .12, Math.PI - .12); x.stroke(); line(x, 2, [[12, 18], [12, 21.4]], [[8.6, 21.4], [15.4, 21.4]]); },
  keys: x => { pill(x, 1.8, 5.4, 20.4, 13.2, 2.6); const c = x.fillStyle; x.fillStyle = x.strokeStyle = x.bg; for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) pill(x, 4.6 + i * 3.2, 8 + r * 3.1, 1.9, 1.9, .5); pill(x, 7.4, 14.3, 9.2, 1.9, .9); x.fillStyle = x.strokeStyle = c; },
  past: x => { x.lineWidth = 2.1; x.beginPath(); x.arc(12.4, 12, 7.8, -2.55, 2.5); x.stroke(); tri(x, [2.2, 7.2], [8.6, 5.4], [7.4, 11.6]); line(x, 2.1, [[12.4, 7.9], [12.4, 12.4], [15.7, 14.2]]); },
  again: x => { x.lineWidth = 2; x.beginPath(); x.arc(12, 12, 7.9, -.6, 4.9); x.stroke(); tri(x, [15.6, 2], [20.6, 5.7], [14.8, 8]); tri(x, [10, 8.8], [15.8, 12], [10, 15.2]); },
  slow: x => { x.beginPath(); x.ellipse(10.2, 13.6, 7.4, 5.6, 0, Math.PI, 0); x.closePath(); x.fill(); x.beginPath(); x.ellipse(19.3, 10.5, 2.9, 2.5, -.3, 0, 7); x.fill(); tri(x, [15.6, 14], [18, 9.4], [20, 12.4]); pill(x, 4.6, 12.6, 3.2, 5.2, 1.4); pill(x, 12.8, 12.6, 3.2, 5.2, 1.4); tri(x, [3.6, 13.4], [.8, 15.4], [4, 15]); },
  wave: x => [[4, 4], [8, 10], [12, 17], [16, 10], [20, 4]].forEach(([u, h]) => pill(x, u - 1.15, 12 - h / 2, 2.3, h, 1.15)),
  hand: x => { [[6.1, 7.4, 6.6, -.22], [9.1, 4.4, 9, -.07], [12.2, 4.2, 9, .06], [15.1, 6.1, 7.6, .2]].forEach(([u, v, h, a]) => { x.save(); x.translate(u + 1.2, v + h); x.rotate(a); pill(x, -1.25, -h, 2.5, h + 2, 1.25); x.restore(); }); pill(x, 6.7, 11.4, 10.6, 9.8, 4.4); x.save(); x.translate(7.4, 17.2); x.rotate(-.86); pill(x, -1.35, -6.4, 2.7, 7.6, 1.35); x.restore(); x.save(); x.strokeStyle = AMBER; x.lineWidth = 1.7; line(x, 1.7, [[19.4, 4.4], [18.6, 6.4]], [[22.6, 6.6], [20.6, 8]], [[22.9, 11], [21, 10.8]]); x.restore(); },
  cam: x => { x.beginPath(); x.roundRect(2, 6.6, 20, 13.6, 3.2); x.roundRect(8, 3.6, 8, 5.6, 1.8); x.fill(); const c = x.fillStyle; x.fillStyle = x.bg; dot(x, 12, 13.2, 3.7); x.fillStyle = c; },
  swap: x => { I.cam(x); x.save(); x.strokeStyle = x.fillStyle; x.restore(); },
  loud: x => { x.beginPath(); x.moveTo(2.6, 9); x.lineTo(6.4, 9); x.lineTo(11.6, 4.6); x.lineTo(11.6, 19.4); x.lineTo(6.4, 15); x.lineTo(2.6, 15); x.closePath(); x.fill(); x.lineWidth = 2; for (const r of [4, 7.6]) { x.beginPath(); x.arc(12, 12, r, -.8, .8); x.stroke(); } },
  yes: x => line(x, 3, [[6, 12.6], [10.4, 17], [18, 8]]), pause: x => { pill(x, 6.6, 5, 3.6, 14, 1.4); pill(x, 13.8, 5, 3.6, 14, 1.4); }, gear: x => { x.lineWidth = 3; x.beginPath(); x.arc(12, 12, 4.6, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { x.save(); x.translate(12, 12); x.rotate(i * Math.PI / 4); pill(x, -1.4, -9, 2.8, 3.8, .8); x.restore(); } }
};
const dot = (x, a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }, pill = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); }, tri = (x, a, b, c) => { x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(...c); x.closePath(); x.fill(); };
const line = (x, w, ...ls) => { x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; for (const l of ls) { x.beginPath(); l.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); } };

export function board(U, w, h, draw) {                     // a canvas that is measured in screen widths
  const t = canvasTex(Math.round(U * w), Math.round(U * h), () => {}, false), x = t.userData.x; t.premultiplyAlpha = true; t.generateMipmaps = true;
  const p = {
    x, U, icon: (n, a, b, s, c, bg = PAPER) => { x.save(); x.translate((a - s / 2) * U, (b - s / 2) * U); x.scale(s * U / 24, s * U / 24); x.fillStyle = x.strokeStyle = c; x.bg = bg; x.lineCap = x.lineJoin = 'round'; I[n](x); x.restore(); },
    box: (a, b, w, h, r, c, s, lw = .006) => { x.beginPath(); x.roundRect((a - w / 2) * U, (b - h / 2) * U, w * U, h * U, r * U); if (c) { x.fillStyle = c; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = lw * U; x.stroke(); } },
    disc: (a, b, r, c, s, lw = .01) => { x.beginPath(); x.arc(a * U, b * U, r * U, 0, 7); if (c) { x.fillStyle = c; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = lw * U; x.stroke(); } },
    text: (s, a, b, z, c, { w = 600, ar = false, at = 'center' } = {}) => { x.font = `${w} ${z * U}px ${ar ? AR : FONT}`; x.direction = ar ? 'rtl' : 'ltr'; x.textAlign = at; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(s, a * U, b * U); return x.measureText(s).width / U; }
  };
  return { t, paint: s => { x.clearRect(0, 0, t.userData.w, t.userData.h); draw(p, s); t.needsUpdate = true; } };
}

/* what every screen of the app has */
function frame(p, sign, logo) {
  p.text('9:41', .165, .074, .05, '#fff'); p.box(.5, .076, .29, .084, .042, '#000'); [.012, .019, .027, .035].forEach((h, i) => p.box(.782 + i * .0145, .09 - h / 2, .0095, h, .003, '#fff')); p.box(.875, .0745, .064, .034, .01, null, 'rgba(255,255,255,.6)', .0035); p.box(.875, .0745, .054, .024, .006, '#fff');
  p.disc(.118, .19, .056, PAPER); p.icon('user', .118, .189, .062, DEEP); p.disc(.882, .19, .056, PAPER); p.icon('menu', .882, .19, .062, DEEP);
  if (logo) { const w = .165, h = w * logo.height / logo.width; p.x.drawImage(logo, (.5 - w / 2) * p.U, (.188 - h / 2) * p.U, w * p.U, h * p.U); }
  p.box(.5, 1.985, .44, .135, .0675, TEAL, 'rgba(160,255,248,.85)', .005); p.box(sign ? .39 : .61, 1.985, .21, .122, .061, PAPER); p.icon('hand', .39, 1.985, .074, sign ? DEEP : '#fff', sign ? PAPER : TEAL); p.icon('wave', .61, 1.985, .064, sign ? '#fff' : DEEP);
}
const note = (p, y, w, h, c = 'rgba(2,44,43,.94)') => p.box(.5, y, w, h, .036, c);
const ring = (p, a, b, r, k, c) => { if (k > 0 && k < 1) { p.x.globalAlpha = (1 - k) * .8; p.disc(a, b, r * (1 + k * 1.15), null, c, .012); p.x.globalAlpha = 1; } };

/* you speak, the avatar signs. s: 0 tap, 1 speak, 2 find, 3 sign; k runs from 0 to 1 inside each */
export const speakScreen = (U, logo) => board(U, 1, SH, (p, { s, k, t, level }) => {
  frame(p, false, logo); const Y = 1.79, said = s === 1 ? ['', 'السلام', 'السلام عليكم'][k < .38 ? 0 : k < .6 ? 1 : 2] : 'السلام عليكم';
  if (s < 2) { note(p, .345, s ? .36 : .3, .115); p.text(s ? 'أسمعك الآن' : 'قل شيئًا', .475, .345, .047, '#fff', { ar: true }); p.disc(s ? .635 : .605, .345, .0125, s ? AMBER : CYAN); }
  if (s > 0) { p.box(.5, 1.585, .84, .122, .061, 'rgba(1,30,30,.8)', 'rgba(20,130,124,.6)', .004); p.text('قلتَ', .875, 1.585, .037, '#9fe0da', { ar: true, at: 'right', w: 500 }); p.text(said || '...', .785, 1.585, .049, '#fff', { ar: true, at: 'right' }); }
  p.box(.5, Y, .84, .2, .1, 'rgba(1,32,32,.72)', 'rgba(20,130,124,.6)', .004); [['past', .16], ['keys', .31], ['again', .69], ['slow', .84]].forEach(([n, a]) => { p.disc(a, Y, .055, PAPER); p.icon(n, a, Y, .058, DEEP); });
  const c = s === 1 ? AMBER : s === 2 ? CYAN : '#fff', glow = s === 1 ? 'rgba(255,171,46,' : 'rgba(47,240,230,', g = s === 1 ? .16 + .2 * level : s === 0 ? .2 + .07 * Math.sin(t * 5) : .2; p.disc(.5, Y, .108 + (s === 1 ? level * .02 : 0), glow + g + ')'); p.disc(.5, Y, .083, DEEP, c, .0105);
  if (s === 1) for (let i = 0; i < 5; i++) { const h = .018 + .058 * level * Math.abs(Math.sin(t * (7 + i * 1.7) + i * 1.4)) + (i === 2 ? .012 : 0); p.box(.5 + (i - 2) * .019, Y, .0095, h, .0048, '#fff'); }
  else if (s === 2) { p.icon('pause', .5, Y, .07, '#fff'); p.x.lineCap = 'round'; p.x.strokeStyle = '#fff'; p.x.lineWidth = .012 * p.U; p.x.beginPath(); p.x.arc(.5 * p.U, Y * p.U, .083 * p.U, t * 6, t * 6 + 1.5); p.x.stroke(); } else p.icon('mic', .5, Y, .072, '#fff', DEEP);
  if (s === 0) { ring(p, .5, Y, .083, clamp((k - .5) * 2.2), CYAN); ring(p, .5, Y, .083, clamp((k - .66) * 2.6), '#fff'); }
});

/* you sign, the phone speaks. s: 0 open the camera, 1 sign, 2 read, 3 speak */
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
export const signScreen = (U, logo, pts) => board(U, 1, SH, (p, { s, k, t, level }) => {
  frame(p, true, logo); const x = p.x, both = y => { p.box(.5, y, .39, .172, .086, 'rgba(2,38,38,.97)'); p.text('EN', .405, y, .043, '#fff'); p.box(.59, y, .15, .138, .069, PAPER); p.text('ع', .59, y - .004, .056, DEEP, { ar: true }); };
  if (s === 0) {
    p.disc(.5, .79, .146, 'rgba(6,96,94,.55)', CYAN, .008); p.icon('cam', .5, .785, .135, CYAN, '#065452'); p.text('افتح الكاميرا', .5, 1.06, .078, '#fff', { ar: true }); p.text('ابدأ بإشارتك', .5, 1.155, .041, '#bfe9e4', { ar: true, w: 500 });
    p.box(.5, 1.33, .47, .19, .095, 'rgba(30,190,184,' + (.32 + .12 * Math.sin(t * 5)) + ')'); p.box(.5, 1.33, .43, .152, .076, PAPER); p.text('تشغيل', .455, 1.328, .055, DEEP, { ar: true, w: 500 }); p.icon('cam', .605, 1.327, .062, DEEP, PAPER); both(1.56); p.box(.5, 1.74, .33, .124, .062, AMBER); p.text('أنا أصم', .46, 1.738, .043, DEEP, { ar: true, w: 500 }); p.icon('loud', .6, 1.739, .05, DEEP); ring(p, .5, 1.33, .1, clamp((k - .55) * 2.4), PAPER); return;
  }
  if (s === 2) {                                          // the points that were really measured on this frame
    const n = pts.b.length + pts.h.length, on = clamp(k * 2.4) * (n + 4), Q = q => [q[0] / 540 * p.U, q[1] / 540 * p.U]; x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = .0105 * p.U; pts.l.forEach(([a, b], i) => { if (on > i + 1) { x.beginPath(); x.moveTo(...Q(pts.b[a])); x.lineTo(...Q(pts.b[b])); x.stroke(); } }); x.strokeStyle = CYAN; x.lineWidth = .0085 * p.U; BONES.forEach(([a, b]) => { if (on > pts.b.length + Math.max(a, b)) { x.beginPath(); x.moveTo(...Q(pts.h[a])); x.lineTo(...Q(pts.h[b])); x.stroke(); } });
    pts.b.forEach((q, i) => { if (q && on > i) { x.fillStyle = '#fff'; x.beginPath(); x.arc(...Q(q), .0155 * p.U, 0, 7); x.fill(); } }); pts.h.forEach((q, i) => { if (on > pts.b.length + i) { x.fillStyle = '#fff'; x.beginPath(); x.arc(...Q(q), .0145 * p.U, 0, 7); x.fill(); x.fillStyle = CYAN; x.beginPath(); x.arc(...Q(q), .0095 * p.U, 0, 7); x.fill(); } });
  }
  if (s === 1) { note(p, .347, .74, .135); p.text('ابدأ الإشارة الآن. اضغط للإيقاف.', .5, .345, .042, '#fff', { ar: true }); }
  if (s === 2) { note(p, .352, .7, .165); p.text('نقرأ إشارتك...', .5, .328, .05, '#fff', { ar: true }); p.box(.5, .397, .58, .011, .0055, 'rgba(120,230,224,.25)'); const w = .58 * ease(clamp(k * 1.06)); p.box(.79 - w / 2, .397, Math.max(w, .011), .011, .0055, CYAN); }
  if (s === 3) { note(p, .37, .7, .2); p.disc(.76, .355, .057, GREEN); p.icon('yes', .76, .355, .074, '#fff'); p.text('أنا بخير', .675, .332, .066, '#fff', { ar: true, at: 'right' }); p.text('يُقال عبر الهاتف', .625, .408, .034, '#cfeeea', { ar: true, at: 'right', w: 500 }); p.icon('loud', .652, .408, .04, '#fff'); const w = .62 * clamp(k * 1.5); p.box(.81 - w / 2, .455, Math.max(w, .01), .01, .005, GREEN); }
  both(1.455); const Y = 1.677, c = s === 1 ? RED : CYAN; p.disc(.5, Y, .125, 'rgba(1,32,32,.92)'); if (s === 1) { x.globalAlpha = .35 + .3 * Math.sin(t * 6); p.disc(.5, Y, .118, null, RED, .016); x.globalAlpha = 1; } p.disc(.5, Y, .108, 'rgba(1,32,32,.96)', c, .0115); s === 1 ? p.box(.5, Y, .074, .074, .016, RED) : (x.globalAlpha = s === 2 ? .45 : 1, p.icon('hand', .5, Y, .1, '#fff', DEEP), x.globalAlpha = 1); p.icon('past', .245, Y, .05, '#fff'); p.icon('cam', .755, Y, .05, '#fff', '#053b3a');
});

/* the watch, 410 by 502. h: 1 at rest, 0 while he signs */
export const WH = 502 / 410;
export const watchScreen = (U, logo) => board(U, 1, WH, (p, { h, t, s }) => {
  const x = p.x; if (h > .01) { x.globalAlpha = h; const g = x.createLinearGradient(0, .74 * p.U, 0, WH * p.U); g.addColorStop(0, 'rgba(2,44,46,0)'); g.addColorStop(.42, 'rgba(2,60,62,.86)'); g.addColorStop(1, 'rgba(1,34,38,1)'); x.fillStyle = g; x.fillRect(0, .74 * p.U, p.U, p.U); p.disc(.108, .088, .047, 'rgba(2,40,42,.9)'); p.icon('gear', .108, .088, .05, '#fff'); p.box(.5, .086, .078, .04, .011, null, '#fff', .006); p.box(.497, .086, .06, .024, .005, '#fff'); p.box(.545, .086, .009, .018, .004, '#fff'); p.text('100%', .565, .089, .038, '#fff', { at: 'left', w: 500 }); p.box(.5, .782, .42, .122, .061, 'rgba(6,42,44,.93)'); p.text('Tap to speak', .5, .785, .057, '#fff'); p.disc(.5, 1.0, .165, 'rgba(120,200,190,.35)'); p.disc(.5, 1.0, .136, PAPER); p.icon('mic', .5, 1.0, .1, '#067e7a', PAPER); x.globalAlpha = 1; }
  if (h < .99) { x.globalAlpha = 1 - h; x.fillStyle = '#052a2b'; x.fillRect(0, .895 * p.U, p.U, p.U); p.text('السلام عليكم', .5, 1.005, .115, '#fff', { ar: true }); p.text('As-salamu alaykum', .5, 1.108, .063, '#a6e6de', { w: 500 }); for (let i = 0; i < 8; i++) p.box(.33 + i * .0415 + (i === 7 ? .018 : 0), .062, i === 7 ? .062 : .022, .022, .011, i === 7 ? '#fff' : 'rgba(255,255,255,.82)'); x.globalAlpha = 1; }
});
