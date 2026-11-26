// Brain Freeze: a bite of ice cream goes into a kid's mouth and sets off a chain (cold vessels squeeze, warm blood rushes back,
// a nerve fires) that the brain wrongly feels in the forehead. Crayon World 3D, vertical 1080x1920.
// 3D only computes shapes (engine/npr.js); every drawing is made fresh by engine/crayon.js, 12 times a second.
// Every time comes from timeline.json (measured from the voice files): shots are cut on the narration.
import * as THREE from 'three';
import { makeComp } from './engine/gl.js';
import * as C from './engine/crayon.js';
import { makeNPR, snap, shapes, silhouette, region, mesh, REG, REGM, RW, RH } from './engine/npr.js';
import { clamp, lerp, seg, eo, eio, hash } from '/core/lib.js';

export const W = 1080, H = 1920;
export let DUR = 43.5;

// The crayon box: 12 crayons. Sky blue is the cold: it is the frost, and the only icy thing in the film.
const P = { line: '#2c2f6b', sky: '#8cc3e8', white: '#ffffff', grass: '#6cb24a', lemon: '#f2d43a', caramel: '#d9932f', earth: '#8a5a35',
  brick: '#c8452f', rose: '#ec8a9a', cream: '#f4c49a', plum: '#8a4f8c', berry: '#d6476b' };
const PAPER = [0.957, 0.937, 0.890];

// ───────── regions (one drawing recipe each)
const R = {
  // outside
  sky: region({ col: P.sky, p: .42, ang: .12, gap: 14, w: 14, ow: 0, cross: 1 }),
  cloud: region({ col: P.white, p: 0, nofill: 1, ow: 7 }),
  ground: region({ col: P.grass, p: .5, ang: .08, gap: 13, w: 13, ow: 0 }),
  hill: region({ col: P.grass, p: .75, ang: .25, gap: 11, w: 13, ow: 8, shade: 1 }),
  trunk: region({ col: P.earth, p: .9, ang: 1.5, gap: 8, w: 10, ow: 8 }),
  crown: region({ col: P.grass, p: .85, ang: .9, gap: 10, w: 12, ow: 8, shade: 1 }),
  // the kid (ch)
  skin: region({ col: P.cream, p: .72, ang: .5, gap: 8, w: 10, ow: 9, grp: 'ch' }),
  hair: region({ col: P.earth, p: .85, ang: 1.1, gap: 8, w: 10, ow: 9, grp: 'ch' }),
  shirt: region({ col: P.lemon, p: .85, ang: .7, gap: 9, w: 11, ow: 9, grp: 'ch', shade: 1 }),
  pants: region({ col: P.plum, p: .7, ang: .3, gap: 8, w: 10, ow: 9, grp: 'ch', shade: 1 }),
  eye: region({ col: P.line, p: .95, ang: .4, gap: 4, w: 6, ow: 5, grp: 'ch' }),
  cheek: region({ col: P.rose, p: .6, ang: .5, gap: 5, w: 7, ow: 0, grp: 'ch' }),
  mouth: region({ col: P.plum, p: .95, ang: .6, gap: 5, w: 7, ow: 7, grp: 'ch' }),
  lick: region({ col: P.berry, p: .9, ang: .4, gap: 5, w: 7, ow: 6, grp: 'ch' }),
  cone: region({ col: P.caramel, p: .9, ang: 1.0, gap: 7, w: 9, ow: 8, grp: 'fg', shade: 1 }),
  scoop: region({ col: P.berry, p: .9, ang: .5, gap: 7, w: 9, ow: 8, grp: 'fg', shade: 1 }),
  // inside the mouth
  cave: region({ col: P.plum, p: .62, ang: .35, gap: 11, w: 12, ow: 0, cross: 1 }),
  palate: region({ col: P.rose, p: .7, ang: .2, gap: 10, w: 12, ow: 8, shade: 1 }),
  frost: region({ col: P.sky, p: .85, ang: 1.2, gap: 7, w: 10, ow: 7 }),
  tongue: region({ col: P.berry, p: .85, ang: .55, gap: 10, w: 12, ow: 9, grp: 'ch', shade: 1 }),
  uvula: region({ col: P.rose, p: .85, ang: .4, gap: 6, w: 8, ow: 7 }),
  throat: region({ col: P.line, p: .8, ang: .5, gap: 8, w: 10, ow: 0 }),
  tooth: region({ col: P.white, p: 0, nofill: 1, ow: 8, grp: 'fg' }),
  // inside the roof of the mouth: the vessels
  flesh: region({ col: P.rose, p: .34, ang: .15, gap: 14, w: 14, ow: 0, cross: 1 }),
  floor: region({ col: P.rose, p: .75, ang: .1, gap: 10, w: 12, ow: 8 }),
  vessel: region({ col: P.brick, p: .9, ang: 1.45, gap: 8, w: 11, ow: 9, grp: 'ch', shade: 1 }),
  vesselC: region({ col: P.plum, p: .8, ang: 1.45, gap: 8, w: 11, ow: 9, grp: 'ch', shade: 1 }),
  bulge: region({ col: P.berry, p: .95, ang: .7, gap: 7, w: 10, ow: 9, grp: 'ch', shade: 1 }),
  // the nerve and the brain
  deep: region({ col: P.plum, p: .3, ang: .2, gap: 15, w: 14, ow: 0, cross: 1 }),
  nerve: region({ col: P.lemon, p: .92, ang: 1.3, gap: 7, w: 10, ow: 8, grp: 'ch', shade: 1 }),
  twig: region({ col: P.lemon, p: .75, ang: .9, gap: 6, w: 8, ow: 6, shade: 1 }),
  cell: region({ col: P.rose, p: .55, ang: .6, gap: 6, w: 8, ow: 5 }),
  brain: region({ col: P.rose, p: .82, ang: .65, gap: 9, w: 11, ow: 9, grp: 'ch', shade: 1 }),
  stem: region({ col: P.rose, p: .7, ang: 1.5, gap: 8, w: 10, ow: 8, grp: 'ch' }),
  glass: region({ col: P.white, p: 0, nofill: 1, ow: 7, grp: 'fg' }),
  mercury: region({ col: P.brick, p: .95, ang: 1.5, gap: 5, w: 7, ow: 6, grp: 'fg' }),
};

// ───────── the clock (timeline.json): line i starts at L[i].t0
let TL, L, SUBS;
let CUT = {};
function clock() {
  L = TL.lines; DUR = TL.dur;
  const t0 = i => L[i].t0;
  CUT = {
    mouth: t0(1) - .12,           // shot 2: into the mouth ("Freezing ice cream...")
    roof: t0(1) + 1.45,           // the bite hits the roof
    vessels: t0(2) - .12,         // shot 3
    squeeze: [t0(2) + 1.6, t0(2) + 3.4],
    pull: t0(3),                  // shot 4 (same set): "Scientists think..."
    swell: t0(3) + 1.75,          // "...rushes warm blood back in" -> the vessels swell
    nerve: t0(4) - .12,           // shot 5: the skim up the nerve
    brain: t0(5) - .1,            // shot 6a: the signal reaches the brain
    face: t0(5) + 1.9,            // shot 6b: hard cut to the kid's forehead
    calm: t0(6) - .12,            // shot 7: the warm brain
    title: t0(6) + 1.5,           // "NOT FROZEN" written
    fix: t0(7) - .12,             // shot 8: tongue on the roof
    press: t0(7) + 1.0,
    out: t0(8) - .3,              // shot 9: outside, slow licks, rise into the sky
  };
}

// ───────── world
let comp, N, scene, cam, LY;
const G = {};   // one group per place, only the current one is visible
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
const sph = (r, ...a) => new THREE.SphereGeometry(r, 32, 20, ...a);
const put = (m, x, y, z, parent) => { m.position.set(x, y, z); parent.add(m); return m; };
const K = {};   // things that move

function buildOutside() {
  const g = G.out = new THREE.Group(); scene.add(g);
  put(mesh(sph(80), R.sky, THREE.BackSide), 0, 0, 0, g);
  const gr = put(mesh(box(300, .02, 300), R.ground), 0, -.01, 0, g);
  const hl = put(mesh(sph(14), R.hill), -6, -9, -34, g); hl.scale.set(2.4, 1, 1);
  const hr = put(mesh(sph(12), R.hill), 22, -7.5, -40, g); hr.scale.set(2.2, 1, 1);
  for (const [x, z, s] of [[-4.2, -7, 1.1], [3.6, -10, 1.3], [7.5, -5, .9], [-9, -16, 1.4], [12, -20, 1.5]]) {
    put(mesh(cyl(.13 * s, .16 * s, 2.2 * s, 10), R.trunk), x, 1.1 * s, z, g);
    put(mesh(sph(1.1 * s), R.crown), x, 2.6 * s, z, g);
  }
  for (const [x, y, z, s] of [[-14, 14, -45, 1], [10, 19, -50, 1.3], [-2, 24, -42, .9], [16, 9, -38, .8]]) {
    const c = new THREE.Group(); put(c, x, y, z, g);
    for (const [dx, dy, r] of [[-1.5, 0, 1.6], [0, .7, 2], [1.6, 0, 1.5]]) put(mesh(sph(r * s), R.cloud), dx * s, dy * s, 0, c);
  }
  // the kid: big round head, tube body, faces +z
  const kid = K.kid = new THREE.Group(); put(kid, 0, 0, 0, g);
  for (const s of [-1, 1]) put(mesh(cyl(.11, .12, .7, 12), R.pants), s * .14, .35, 0, kid);
  put(mesh(cyl(.27, .33, .75, 20), R.shirt), 0, 1.05, 0, kid);
  const head = K.head = put(new THREE.Group(), 0, 1.78, 0, kid);
  put(mesh(sph(.46), R.skin), 0, 0, 0, head);
  const hair = put(mesh(sph(.485, 0, Math.PI * 2, 0, 1.15), R.hair), 0, .02, -.04, head); hair.rotation.x = -.25;
  K.eyes = [-1, 1].map(s => put(mesh(sph(.055), R.eye), s * .155, .07, .425, head));
  K.cheeks = [-1, 1].map(s => { const c = put(mesh(sph(.075), R.cheek), s * .27, -.08, .37, head); c.scale.set(1, .6, .35); return c; });
  K.mouth = put(mesh(sph(.13), R.mouth), 0, -.19, .41, head);
  K.lick = put(mesh(sph(.06), R.lick), 0, -.26, .47, head);
  // arms: shoulder -> hand, rebuilt each frame from two points
  K.arms = [-1, 1].map(s => { const a = mesh(cyl(.07, .07, 1, 10), R.shirt); kid.add(a); const h = mesh(sph(.095), R.skin); kid.add(h); return { a, h, s }; });
  // the cone in the right hand
  const ice = K.ice = new THREE.Group(); kid.add(ice);
  const cn = put(mesh(new THREE.ConeGeometry(.15, .45, 18), R.cone), 0, -.22, 0, ice); cn.rotation.x = Math.PI;
  put(mesh(sph(.17), R.scoop), 0, .07, 0, ice);
}
function arm(A, sh, hand) {
  const a = new THREE.Vector3(...sh), b = new THREE.Vector3(...hand), d = b.clone().sub(a);
  A.a.position.copy(a).add(b).multiplyScalar(.5); A.a.scale.set(1, d.length(), 1);
  A.a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); A.h.position.copy(b);
}

function buildMouth() {
  const g = G.mouth = new THREE.Group(); scene.add(g); g.position.set(100, 0, 0);
  const S = [1.3, .9, 1.6];
  const shell = put(mesh(sph(3), R.cave, THREE.BackSide), 0, 0, 0, g); shell.scale.set(...S);
  const pal = put(mesh(sph(2.96, 0, Math.PI * 2, 0, 1.05), R.palate, THREE.BackSide), 0, 0, 0, g); pal.scale.set(...S);
  K.frost = put(mesh(sph(2.92, 0, Math.PI * 2, 0, .01), R.frost, THREE.BackSide), 0, 0, 0, g); K.frost.scale.set(...S);
  K.bite = put(mesh(sph(.42), R.scoop), 0, 0, 3, g);   // the bite of ice cream, thrown up onto the roof
  K.tongue = put(mesh(sph(1), R.tongue), 0, -1.75, .3, g); K.tongue.scale.set(1.75, .6, 2.6);
  put(mesh(sph(.32), R.uvula), 0, 1.55, -3.7, g).scale.set(.8, 1.4, .8);
  put(mesh(sph(.9), R.throat), 0, -.1, -4.6, g).scale.set(1.2, 1, .2);
  // teeth: an upper and a lower row along the front arch
  for (const [y, sy] of [[1.12, 1], [-1.05, -1]]) for (let i = -3; i <= 3; i++) {
    const a = i * .2, x = Math.sin(a) * 3.3, z = 4.15 - (1 - Math.cos(a)) * 3.3;
    const t = put(mesh(box(.48, .62, .3), R.tooth), x, y, z, g); t.rotation.y = a;
  }
}
function frostCap(theta) {   // the frost patch on the roof: a cap of the inner sphere, grown by its opening angle
  K.frost.geometry.dispose(); K.frost.geometry = new THREE.SphereGeometry(2.92, 40, 14, 0, Math.PI * 2, 0, Math.max(.01, theta));
  K.frost.visible = theta > .02;
}

function buildVessels() {
  const g = G.ves = new THREE.Group(); scene.add(g); g.position.set(200, 0, 0);
  put(mesh(sph(16), R.flesh, THREE.BackSide), 0, 0, 0, g);
  const fl = put(mesh(box(40, .4, 30), R.floor), 0, -3.4, 0, g);
  K.coldFloor = put(mesh(sph(1), R.frost), 0, -3.2, 0, g); K.coldFloor.scale.set(4, .08, 3);
  K.ves = [[2.1, -2.4, .1], [.2, -1.2, -.12], [-1.7, -.2, .08]].map(([y, z, tilt]) => {
    const p = new THREE.Group(); put(p, 0, y, z, g); p.rotation.z = Math.PI / 2 + tilt;
    const warm = mesh(cyl(.38, .38, 22, 28), R.vessel), cold = mesh(cyl(.38, .38, 22, 28), R.vesselC);
    p.add(warm); p.add(cold);
    const bul = [0, 1, 2].map(() => { const b = mesh(sph(.62), R.bulge); p.add(b); return b; });
    return { p, warm, cold, bul, ph: hash(y * 3.1) };
  });
}

let NC;   // the nerve's path
function buildBrain() {
  const g = G.brn = new THREE.Group(); scene.add(g); g.position.set(300, 0, 0);
  put(mesh(sph(40), R.deep, THREE.BackSide), 0, 0, 0, g);
  NC = new THREE.CatmullRomCurve3([[0, -9, 14], [1.6, -6.5, 9], [-1.2, -4, 4], [1.0, -2.2, -.5], [0, -1, -4.2], [0, .2, -7]].map(p => new THREE.Vector3(...p)));
  g.add(mesh(new THREE.TubeGeometry(NC, 200, .32, 16), R.nerve));
  // side branches and floating cells: parallax for the skim
  for (let i = 0; i < 9; i++) {
    const u = .08 + i * .095, o = NC.getPointAt(u), s = i % 2 ? 1 : -1;
    const c = new THREE.CatmullRomCurve3([o.clone().add(new THREE.Vector3(s * .25, -.15, 0)), o.clone().add(new THREE.Vector3(s * 2.2, -.2 - hash(i) * .8, -.4)), o.clone().add(new THREE.Vector3(s * 4.2, -.4 - hash(i + 3) * 1.4, -1.2))]);
    g.add(mesh(new THREE.TubeGeometry(c, 40, .1, 8), R.twig));
  }
  for (let i = 0; i < 46; i++) {
    const u = hash(i * 1.7), o = NC.getPointAt(u * .9), a = hash(i * 2.9) * 6.28, r = 2.2 + hash(i * 4.1) * 4;
    put(mesh(sph(.18 + hash(i * 5.3) * .3), R.cell), o.x + Math.cos(a) * r, o.y + Math.sin(a) * r * .8, o.z + (hash(i * 6.1) - .5) * 3, g);
  }
  // the brain: lumps (a child's brain), on a stem at the nerve's end
  const B = K.brainG = new THREE.Group(); put(B, 0, 3.2, -8.4, g);
  put(mesh(cyl(.55, .7, 3, 16), R.stem), 0, -2.4, .4, B);
  const lumps = [[0, .6, 0, 1.35], [-1.3, .4, .2, 1.15], [1.3, .4, .2, 1.15], [-.7, 1.2, .5, 1.05], [.7, 1.2, .5, 1.05], [-1.9, -.3, -.1, .95], [1.9, -.3, -.1, .95],
    [-.9, -.4, .8, 1.0], [.9, -.4, .8, 1.0], [0, -.2, 1.1, .9], [0, 1.4, -.6, 1.1], [-1.4, .9, -.7, .95], [1.4, .9, -.7, .95], [0, -.5, -1, 1.1]];
  K.lumps = lumps.map(([x, y, z, r]) => ({ m: put(mesh(sph(r), R.brain), x, y, z, B), r }));
  // the thermometer beside the brain (shot 7): white glass, red column high = warm
  const th = K.therm = new THREE.Group(); put(th, 3.6, 3.0, -7.6, g);
  put(mesh(cyl(.26, .26, 3.6, 18), R.glass), 0, 0, 0, th);
  put(mesh(sph(.48), R.mercury), 0, -2.05, 0, th);
  put(mesh(cyl(.13, .13, 2.9, 12), R.mercury), 0, -.5, .2, th);
}

export async function init() {
  TL = await (await fetch('timeline.json')).json(); clock();
  const lines = await (await fetch('lines.json')).json(); SUBS = L.map(l => lines.find(x => x.id === l.id).text);
  comp = makeComp(document.getElementById('gl'), W, H);
  N = makeNPR();
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(50, W / H, .05, 300);
  buildOutside(); buildMouth(); buildVessels(); buildBrain();
  const Lr = () => C.layer();
  LY = { bg: [Lr(), Lr()], ch: [Lr(), Lr()], fg: [Lr(), Lr()], tx: Lr(), sil: document.createElement('canvas'), knock: Lr() };
  LY.sil.width = RW; LY.sil.height = RH;
  try { await document.fonts.load('66px "Patrick Hand"', 'Brain freeze?'); } catch (e) { }
}

// ───────── camera: a smooth path through keys [t, pos, look], eased over the whole shot (starts and ends at rest)
function path(keys, t) {
  const t0 = keys[0][0], t1 = keys[keys.length - 1][0];
  const u = eio(clamp((t - t0) / (t1 - t0)));
  const T = t0 + u * (t1 - t0);   // eased time, then Catmull-Rom between the keys
  let i = 0; while (i < keys.length - 2 && T > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const s = clamp((T - k1[0]) / (k2[0] - k1[0]));
  const cr = (a, b, c, d) => a.map((_, j) => .5 * (2 * b[j] + (-a[j] + c[j]) * s + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * s * s + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * s * s * s));
  return [cr(k0[1], k1[1], k2[1], k3[1]), cr(k0[2], k1[2], k2[2], k3[2])];
}
const add = (a, o) => [a[0] + o[0], a[1] + o[1], a[2] + o[2]];

let SHOT = '';
function pose(t) {
  for (const k in G) G[k].visible = false;
  let pos, look, fov = 50;
  const kidFace = (open, squeeze = 0) => {
    K.mouth.scale.set(lerp(1, 1.6, open) * lerp(1, 1.45, squeeze), lerp(.35, 1.75, open) * lerp(1, .28, squeeze), .5);
    K.mouth.position.y = -.19 - .05 * open;
    K.eyes.forEach(e => e.scale.set(lerp(1, 1.5, squeeze), lerp(1, .22, squeeze), 1));
  };
  if (t < CUT.mouth) {   // 1. we are the bite: the kid's face, mouth opening, coming at us
    SHOT = 'open'; G.out.visible = true;
    const o = eio(seg(t, .2, 3.2)); kidFace(o);
    K.lick.visible = false; K.ice.visible = false;
    arm(K.arms[0], [-.3, 1.3, 0], [-.42, .72, .12]); arm(K.arms[1], [.3, 1.3, 0], [.12, 1.52, .95]);
    [pos, look] = path([[0, [.15, 1.55, 3.3], [0, 1.45, 0]], [CUT.mouth, [0, 1.58, .85], [0, 1.56, 0]]], t);
    fov = 48;
  } else if (t < CUT.vessels) {   // 2. into the mouth; the bite lands on the roof, frost spreads
    SHOT = 'mouth'; G.mouth.visible = true;
    const R0 = CUT.roof;
    [pos, look] = path([[CUT.mouth, [0, .05, 4.3], [0, -.1, -4]], [R0, [0, -.45, 3.3], [0, 1.9, -1.6]]], Math.min(t, R0));
    // the bite flies in past the teeth and up to the roof, squashes flat there and stays (it is the cold)
    const fl = eio(seg(t, CUT.mouth + .2, R0)), arc = Math.sin(fl * Math.PI) * .5;
    K.bite.visible = true; K.bite.position.set(0, lerp(-.2, 2.3, fl) + arc * 0, lerp(3.6, .2, fl) + arc);
    const sq = eo(seg(t, R0, R0 + .25)); K.bite.scale.set(lerp(1, 1.5, sq), lerp(1, .45, sq), lerp(1, 1.5, sq));
    if (t > R0) { const k = Math.exp(-(t - R0) * 9) * Math.sin((t - R0) * 40) * .05; pos = add(pos, [0, k, 0]); }   // the bump on landing
    frostCap(lerp(0, .55, eo(seg(t, R0, R0 + 1.2))));
    K.tongue.position.y = -1.75; fov = 58;
  } else if (t < CUT.nerve) {   // 3-4. the vessels in the roof of the mouth: squeeze in the cold, then swell with warm blood
    SHOT = 'vessels'; G.ves.visible = true;
    const [q0, q1] = CUT.squeeze, sw = CUT.swell;
    let f = lerp(1, .42, eio(seg(t, q0, q1)));
    if (t > sw) { const u = t - sw; f = lerp(.42, 1.55, eo(clamp(u / .5))) + .14 * Math.exp(-u * 2.5) * Math.sin(u * 9); }
    const cold = t > q0 + .5 && t < sw + .15;
    K.ves.forEach((v, i) => {
      v.warm.visible = !cold; v.cold.visible = cold;
      v.p.children.forEach(c => { if (c === v.warm || c === v.cold) c.scale.set(f, 1, f); });
      v.bul.forEach((b, j) => {   // the rush: bulges of blood travel along each swollen vessel
        const on = t > sw + .25; b.visible = on;
        if (on) { const u = ((t - sw) * .9 + j / 3 + v.ph) % 1; b.position.set(0, lerp(-11, 11, u) * (i % 2 ? 1 : -1), 0); b.scale.setScalar(f / 1.55); }
      });
    });
    K.coldFloor.scale.set(4 * (t > sw ? lerp(1, .55, eio(seg(t, sw, sw + 2))) : 1), .08, 3);
    if (t < CUT.pull) [pos, look] = path([[CUT.vessels, [.3, -.6, 7.4], [0, -.9, -1.4]], [CUT.pull, [0, -.5, 5.2], [0, -.9, -1.4]]], t);
    else [pos, look] = path([[CUT.pull, [0, -.5, 5.2], [0, -.9, -1.4]], [CUT.nerve, [.8, -.3, 8.8], [0, -1.0, -1.4]]], t);
    fov = 52;
  } else if (t < CUT.face) {   // 5. skimming up the nerve behind the signal; 6a. the signal reaches the brain
    SHOT = 'nerve'; G.brn.visible = true; K.therm.visible = false;
    if (t < CUT.brain) {
      const u = lerp(.0, .8, eio(seg(t, CUT.nerve, CUT.brain)));
      const p = NC.getPointAt(u), a = NC.getPointAt(Math.min(1, u + .09));
      pos = [p.x + .2, p.y + .75, p.z + .2]; look = [a.x, a.y + .45, a.z];
      fov = 60;
    } else {
      [pos, look] = path([[CUT.brain, [0, 1.4, 8.0], [0, 1.2, -8.4]], [CUT.face, [0, 1.5, 6.6], [0, 1.3, -8.4]]], t);
      fov = 40;
    }
  } else if (t < CUT.calm) {   // 6b. hard cut: the kid, hands on the forehead, eyes squeezed shut
    SHOT = 'ouch'; G.out.visible = true;
    kidFace(.15, 1); K.lick.visible = false; K.ice.visible = false;
    arm(K.arms[0], [-.3, 1.3, 0], [-.42, .72, .12]); arm(K.arms[1], [.3, 1.3, 0], [.42, .72, .12]);
    const sh = Math.sin(t * 30) * .006 * Math.exp(-(t - CUT.face) * 2);
    [pos, look] = path([[CUT.face, [sh, 1.75, 3.0], [0, 1.62, 0]], [CUT.calm, [0, 1.75, 2.6], [0, 1.64, 0]]], t);
    fov = 46;
  } else if (t < CUT.fix) {   // 7. the brain is warm and fine: a slow orbit, the thermometer reads warm
    SHOT = 'calm'; G.brn.visible = true; K.therm.visible = true;
    const a = lerp(-.45, .32, eio(seg(t, CUT.calm, CUT.fix))), c = [300 + .9, 2.9, -8.2];
    pos = [c[0] - 300 + Math.sin(a) * 17, 2.2, c[2] + Math.cos(a) * 17]; look = [c[0] - 300, c[1] - .7, c[2]];
    fov = 44;
  } else if (t < CUT.out) {   // 8. the tongue presses the roof of the mouth; the frost melts back
    SHOT = 'fix'; G.mouth.visible = true;
    const pr = CUT.press, up = t < pr ? -.25 * eio(seg(t, pr - .45, pr)) : eio(seg(t, pr, pr + .7));   // anticipation: down a little, then up
    K.tongue.position.y = lerp(-1.75, 1.2, up); K.tongue.scale.set(1.75, lerp(.6, 1.3, up), lerp(2.6, 2.0, up)); K.tongue.position.z = lerp(.3, -.4, up);
    frostCap(lerp(.55, 0, eio(seg(t, pr + .6, pr + 2.6))));
    K.bite.visible = false;
    [pos, look] = path([[CUT.fix, [0, -.35, 3.5], [0, 1.7, -2.2]], [CUT.out, [0, -.2, 3.2], [0, 1.9, -2.2]]], t);
    fov = 72;
  } else {   // 9. outside: slow licks; the camera rises and the sky takes the frame
    SHOT = 'end'; G.out.visible = true;
    kidFace(.1); K.ice.visible = true;
    const lick = Math.max(0, Math.sin((t - CUT.out) * 2.4));   // slow licks
    K.lick.visible = lick > .25; K.lick.scale.set(1, lerp(.6, 1.6, lick), 1);
    const hand = [.06, 1.27 + .03 * lick, .66 - .1 * lick];
    arm(K.arms[1], [.3, 1.3, 0], hand); arm(K.arms[0], [-.3, 1.3, 0], [-.42, .72, .12]);
    K.ice.position.set(hand[0], hand[1] + .22, hand[2]);
    const up = CUT.out + 1.1;
    if (t < up) [pos, look] = [[.75, 1.7, 2.7], [0, 1.65, 0]];
    else [pos, look] = path([[up, [.75, 1.7, 2.7], [0, 1.65, 0]], [up + 1.6, [.4, 3.6, 3.6], [0, 4, -8]], [DUR, [.2, 5.6, 4.2], [-1, 14, -40]]], t);
    fov = 48;
  }
  cam.position.set(...pos); cam.lookAt(...look);
  if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
}
// Positions of the inside worlds are relative to their group: shift the camera by the group's offset
function placeCam() {
  const g = SHOT === 'mouth' || SHOT === 'fix' ? G.mouth : SHOT === 'vessels' ? G.ves : SHOT === 'nerve' || SHOT === 'calm' ? G.brn : null;
  if (g) { cam.position.add(g.position); const d = new THREE.Vector3(); cam.getWorldDirection(d); }
}

// ───────── 2D doodles: the signal's spark, the pain marks, the brain's question mark
const proj = (v) => { const q = v.clone().project(cam); return q.z < 1 ? [(q.x * .5 + .5) * W, (.5 - q.y * .5) * H] : null; };
// brain folds: two wavy lines inside every lump the camera sees (a child's brain), kept to the brain's own pixels
function folds(Lx, S) {
  if (!K.brainG.parent.visible) return;
  const isB = ([x, y]) => { const i = Math.floor(y / 2) * RW + Math.floor(x / 2); return x >= 0 && y >= 0 && x < W && y < H && S.id[i] === R.brain; };
  K.lumps.forEach(({ m, r }, n) => {
    const c3 = m.getWorldPosition(new THREE.Vector3()), c = proj(c3); if (!c || !isB(c)) return;
    const e = proj(c3.clone().add(new THREE.Vector3(r, 0, 0))); if (!e) return;
    const rr = Math.abs(e[0] - c[0]); if (rr < 25) return;
    for (const k of [-.3, .22]) {
      const pts = []; let run = [];
      for (let i = 0; i <= 24; i++) {
        const u = i / 24, x = c[0] + (u - .5) * 1.3 * rr, y = c[1] + k * rr + Math.sin(u * 9 + n) * rr * .13 + (u - .5) * (u - .5) * rr * .5 * Math.sign(k);
        if (isB([x, y])) run.push([x, y]); else { if (run.length > 3) pts.push(run); run = []; }
      }
      if (run.length > 3) pts.push(run);
      pts.forEach((p, j) => C.line(Lx, p, { col: P.line, w: 6, p: .85, seed: 700 + n * 5 + j + (k > 0 ? 2 : 0), closed: false }));
    }
  });
}
function doodles(Lx, t) {
  if (SHOT === 'nerve') {
    let p;
    if (t < CUT.brain) p = NC.getPointAt(Math.min(1, lerp(.0, .8, eio(seg(t, CUT.nerve, CUT.brain))) + .05));
    else p = NC.getPointAt(1);
    const s = proj(p.clone().add(G.brn.position));
    if (s) {
      const fl = Math.floor(t * 12) % 2, r = t < CUT.brain ? 30 : lerp(30, 62, eo(seg(t, CUT.brain, CUT.brain + .4)));
      C.dab(Lx, s[0], s[1], r * (fl ? 1 : .8), { col: P.lemon, p: .95, seed: 501 + fl, gap: 4, w: 6 });
      for (let i = 0; i < 8; i++) {   // rays
        const a = i / 8 * 6.283 + fl * .39, r0 = r * 1.25, r1 = r * (1.9 + .3 * fl);
        C.line(Lx, [[s[0] + Math.cos(a) * r0, s[1] + Math.sin(a) * r0], [s[0] + Math.cos(a) * r1, s[1] + Math.sin(a) * r1]], { col: P.brick, w: 7, p: .9, seed: 520 + i, closed: false });
      }
    }
    if (t > CUT.brain + .6) {   // the confused brain: a question mark
      const k = clamp((t - CUT.brain - .6) / .4);
      C.text(Lx, '?', W * .76, H * .28, { size: 260, col: P.line, reveal: k > .5 ? 1 : 0, seed: 77 });
    }
  }
  if (SHOT === 'ouch') {   // pain marks around the forehead: jagged red zig-zags, two drawings alternating
    const c = proj(new THREE.Vector3(0, 1.78, 0)), top = proj(new THREE.Vector3(0, 2.24, 0)); if (!c || !top) return;
    const hr = Math.hypot(top[0] - c[0], top[1] - c[1]);   // the head's radius on screen
    const fl = Math.floor(t * 12) % 2, k = eo(seg(t, CUT.face, CUT.face + .25));
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (.1 + .8 * i / 6), r0 = hr * 1.1 + 16 * fl, n = 5, pts = [];
      for (let j = 0; j <= n; j++) { const rr = r0 + j * 40 * k, w = (j % 2 ? 1 : -1) * 26; pts.push([c[0] + Math.cos(a) * rr - Math.sin(a) * w, c[1] + Math.sin(a) * rr * .9 + Math.cos(a) * w]); }
      C.line(Lx, pts, { col: P.brick, w: 14, p: .95, seed: 600 + i + fl * 10, closed: false });
    }
  }
}

// ───────── words: subtitles printed in crayon on the blank paper strip at the bottom; one title in shot 7
const SUB_Y = 1560, SUB_SIZE = 64, SUB_LH = 76, SUB_W = 940;
const TITLE = 'NOT FROZEN', TITLE_Y = 330;
function wrap(g, str) {
  g.font = `400 ${SUB_SIZE}px "Patrick Hand"`;
  const out = []; let cur = '';
  for (const w of str.split(' ')) { const tr = cur ? cur + ' ' + w : w; if (g.measureText(tr).width > SUB_W && cur) { out.push(cur); cur = w; } else cur = tr; }
  if (cur) out.push(cur); return out;
}
function subAt(t) {   // subtitle i shows from its line's start until the next line starts (the last one until the end)
  let i = -1; for (let k = 0; k < L.length; k++) if (t >= L[k].t0 - .05) i = k;
  return i;
}
function words(t) {
  C.clear(LY.tx); let any = false;
  const i = subAt(t);
  if (i >= 0) {
    const rows = wrap(LY.tx.g, SUBS[i]), n = rows.reduce((a, r) => a + r.length, 0);
    const k = clamp((t - L[i].t0 + .05) / (n / 38));   // written in at 38 characters a second, stepped with the drawings
    let done = 0;
    rows.forEach((r, j) => { const rv = clamp((k * n - done) / r.length); done += r.length; if (rv > 0) C.text(LY.tx, r, W / 2, SUB_Y + j * SUB_LH, { size: SUB_SIZE, col: P.line, reveal: rv, seed: 11 + j * 7 + i * 31 }); });
    any = true;
  }
  if (SHOT === 'calm' && t >= CUT.title) {
    const k = clamp((t - CUT.title) / .8);
    C.text(LY.tx, TITLE, W / 2, TITLE_Y, { size: 128, col: P.berry, reveal: Math.floor(k * 12) / 12, seed: 3, track: 6 });
    any = true;
  }
  return any;
}
export function texts(t) {
  pose(Math.floor(t * 12 + 1e-6) / 12);
  const out = [];
  if (SHOT === 'calm' && t >= CUT.title) out.push({ id: 'title', text: TITLE, x0: W / 2 - 360, y0: TITLE_Y - 110, x1: W / 2 + 360, y1: TITLE_Y + 30 });
  return out;
}
export const subtitles = () => L.map((l, i) => ({ t0: l.t0, t1: i + 1 < L.length ? L[i + 1].t0 - .05 : DUR, text: SUBS[i] }));

// Blank paper is made: the bottom of every picture is left uncoloured for the words (a ragged crayon edge), and in shot 7 the top too
const BAND = Array.from({ length: 16 }, (_, i) => [i * 76 - 30, 1440 + 22 * Math.sin(i * 1.9) + 12 * Math.sin(i * 4.3)]);
const TOPBAND = Array.from({ length: 16 }, (_, i) => [i * 76 - 30, 470 + 20 * Math.sin(i * 2.3) + 10 * Math.sin(i * 3.7)]);
function clipPaper(g) {
  g.save(); g.beginPath();
  if (SHOT === 'calm') { g.moveTo(-40, TOPBAND[0][1]); TOPBAND.forEach(([x, y]) => g.lineTo(x, y)); } else g.moveTo(-40, -40), g.lineTo(W + 40, -40);
  g.lineTo(W + 40, BAND[BAND.length - 1][1]); [...BAND].reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.clip();
}

const _v = new THREE.Vector3();
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
function anc(r) { const m = (REGM[r] || []).find(shown); if (!m) return undefined; m.getWorldPosition(_v).project(cam); return [(_v.x * .5 + .5) * W, (.5 - _v.y * .5) * H]; }
function openLines(rings) {   // no outline along the frame edge
  const out = [];
  for (const r of rings) {
    let cur = []; const on = ([x, y]) => x > 3 && x < W - 3 && y > 3 && y < H - 3;
    for (const p of r) { if (on(p)) cur.push(p); else { if (cur.length > 3) out.push(cur); cur = []; } }
    if (cur.length > 3) out.push(cur);
    if (out.length && r.every(on)) { out.pop(); out.push([...r, r[0]]); }
  }
  return out;
}

export function frame(t) {
  const step = Math.floor(t * 12 + 1e-6), tq = step / 12;   // 12 drawings a second
  C.BOIL.step = step; C.BOIL.amp = 0;
  pose(tq); placeCam();
  scene.updateMatrixWorld(true);
  const S = snap(N, scene, cam), SH = shapes(S);
  for (const k of ['bg', 'ch', 'fg']) LY[k].forEach(l => { C.clear(l); clipPaper(l.g); });
  const order = Object.keys(SH).map(Number).sort((a, b) => SH[b].n - SH[a].n);
  for (const r of order) {
    const g = REG[r], s = SH[r]; if (!g || !s.rings.length) continue;
    const [F, Ln] = LY[g.grp];
    const p = g.p * (1.05 - .25 * s.shade), anchor = anc(r);
    if (!g.nofill) C.fill(F, s.rings, { col: g.col, p, ang: g.ang, gap: g.gap, w: g.w, over: g.over, seed: r * 7.3, anchor, hand: 1, cross: g.cross, crossP: .55 });
    if (s.dark.length) C.fill(F, s.dark, { col: g.col, p: Math.min(1, g.p + .15), ang: g.ang + 1.1, gap: g.gap * .8, w: g.w * .9, over: 3, seed: r * 7.3 + 50, anchor });
    if (g.ow) openLines(s.rings).forEach((l, i) => C.line(Ln, l, { col: P.line, w: g.ow, p: .92, seed: r * 13 + i, closed: false, taper: .08 }));
  }
  if (SHOT === 'nerve' || SHOT === 'calm') folds(LY.ch[1], S);
  doodles(LY.fg[1], tq);
  for (const k of ['bg', 'ch', 'fg']) LY[k].forEach(l => l.g.restore());
  comp.paperCam(0, 0, 1);
  comp.begin(PAPER, [0, 0]);
  const knock = regs => { const g = LY.knock.g; C.clear(LY.knock); g.save(); clipPaper(g); g.imageSmoothingEnabled = true; g.drawImage(silhouette(S, regs, LY.sil), 0, 0, W, H); g.restore(); g.restore(); comp.knock(LY.knock.c, PAPER, [0, 0]); };
  const grpRegs = k => new Set(REG.filter(g => g && g.grp === k).map(g => g.id));
  comp.crayon(LY.bg[0].c); comp.crayon(LY.bg[1].c);
  knock(grpRegs('ch')); comp.crayon(LY.ch[0].c); comp.crayon(LY.ch[1].c);
  knock(grpRegs('fg')); comp.crayon(LY.fg[0].c); comp.crayon(LY.fg[1].c);
  if (words(tq)) comp.crayon(LY.tx.c);
  comp.finish({ vig: .24, emb: .55, poff: [0, 0] });
}
