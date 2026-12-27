import {setCameraAt} from './camera-track.mjs';
import * as THREE from '../paper/vendor/three/three.module.js';
import dadan from './dadan.json' with {type: 'json'};

const WIDTH = 1920;
const HEIGHT = 1080;
const LENGTH = 8.5;
const renderer = new THREE.WebGLRenderer({antialias: true, preserveDrawingBuffer: true});
renderer.setSize(WIDTH, HEIGHT, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1c3448');
scene.fog = new THREE.FogExp2('#1c3448', .045);
const camera = new THREE.PerspectiveCamera(40, WIDTH / HEIGHT, .04, 55);
const color = (hex, roughness = .47, metalness = .1, emission = 0) => new THREE.MeshStandardMaterial({
  color: hex, roughness, metalness, emissive: emission ? hex : 0, emissiveIntensity: emission,
});
const shell = color('#e1e5d4', .32);
const ink = color('#263746', .62);
const base = color('#203345', .44, .28);
const silver = color('#a7c2c5', .28, .43);
const panel = color('#64828b', .65);
const orange = color('#f4a046', .43, .18);
const ochre = color('#ae5630', .47);
const yellow = color('#f9d484', .56);
const rubber = color('#161e2a', .86);
const teal = color('#4ec9c0', .36, .17);
const mint = color('#8affde', .32, .06, 1.3);
const yellowLamp = color('#ffb34c', .31, .03, 2);
const white = color('#d4f7fd', .3, .05, 1.1);
const red = color('#bd5f46', .51);
const dockLight = color('#91f4de', .28, .04,.94);
const coldStructure = color('#1c4559', .54,.29);

function object(parent, geometry, material, placement, shadows = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...placement);
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, placement, dims, material, radius = 0) {
  const [w, h, d] = dims;
  if (!radius) return object(parent, new THREE.BoxGeometry(w, h, d), material, placement);
  const x = w / 2 - radius, y = h / 2 - radius;
  const shape = new THREE.Shape();
  shape.moveTo(-x, -y);
  shape.lineTo(x, -y);
  shape.lineTo(x, y);
  shape.lineTo(-x, y);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(.001, d - radius * 2), bevelEnabled: true,
    bevelThickness: radius, bevelSize: radius, bevelSegments: 2,
  });
  geometry.translate(0, 0, -(d / 2 - radius));
  return object(parent, geometry, material, placement);
}

function round(parent, placement, radius, height, material, axis = 'y') {
  const mesh = object(parent, new THREE.CylinderGeometry(radius, radius, height, 20), material, placement);
  if (axis === 'z') mesh.rotation.x = Math.PI / 2;
  if (axis === 'x') mesh.rotation.z = Math.PI / 2;
  return mesh;
}

function group(parent, placement = [0, 0, 0]) {
  const g = new THREE.Group();
  g.position.set(...placement);
  parent.add(g);
  return g;
}

function decal(parent, text, position, dims, {background = '#233949', foreground = '#d6f3e8'} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = foreground;
  ctx.font = 'bold 68px Menlo, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 68, 482);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = object(parent, new THREE.PlaneGeometry(...dims), new THREE.MeshBasicMaterial({map}), position, false);
  mesh.rotation.y = Math.PI;
  return mesh;
}

function light(hex, intensity, position, shadows = false) {
  const item = new THREE.DirectionalLight(hex, intensity);
  item.position.set(...position);
  scene.add(item, item.target);
  if (shadows) {
    item.castShadow = true;
    item.shadow.mapSize.set(2048, 2048);
    for (const name of ['left', 'bottom']) item.shadow.camera[name] = -11;
    for (const name of ['right', 'top']) item.shadow.camera[name] = 11;
    item.shadow.camera.far = 34;
    item.shadow.normalBias = .042;
    item.shadow.bias = -.00015;
  }
}

scene.add(new THREE.HemisphereLight('#bedff9', '#365878', 1.18));
light('#ffddb4', 3.45, [-4, 9, -4], true);
light('#69cdfa', 2.65, [5, 4, 6]);
const floor = box(scene, [0, -.18, 0], [34, .34, 22], panel);
floor.castShadow = false;
for (let x = -14; x <= 14; x += 2) {
  box(scene, [x, .004, 0], [.016, .008, 21], base).castShadow = false;
}
for (let z = -10; z <= 10; z += 2) {
  box(scene, [0, .005, z], [33, .009, .017], base).castShadow = false;
}
for (let x = -12; x <= 12; x += 1.1) {
  box(scene, [x, .013, -1.84], [.63, .01, .055], yellow).castShadow = false;
}

box(scene, [0, 2.75, 5.75], [30, 6.1, .34], panel);
box(scene, [0, .35, 5.53], [30, .7, .22], ink);
for (const x of [-12, -8, -4, 0, 4, 8, 12]) {
  box(scene, [x, 2.64, 5.46], [.11, 5.3, .19], silver);
  box(scene, [x + 2, 3.92, 5.46], [3.76, 1.91, .14], base, .03);
  box(scene, [x + 2, 3.91, 5.36], [3.6, 1.73, .08], teal);
  box(scene, [x + 2, 4.61, 5.30], [3.54, .19, .023], white);
  for (const dx of [1.41, 2.59]) box(scene, [x + dx, 3.91, 5.28], [.051, 1.73, .09], silver);
}
for (const x of [-8, -2.7, 2.7, 8]) {
  box(scene, [x, 4.78, 1.75], [.17, .23, 6.4], base);
  box(scene, [x, 4.62, .79], [.13, .07, 2.0], white, .025);
  box(scene, [x, 2.28, 5.05], [.22, 4.56, .28], base, .03);
  const cabinet = group(scene, [x + .9, .61, 3.98]);
  box(cabinet, [0, 0, 0], [1.2, 1.19, .57], shell, .04);
  box(cabinet, [0, .31, -.30], [.78, .30, .045], base, .015);
  for (let i = 0; i < 4; i++) box(cabinet, [-.24 + i * .16, .35, -.33], [.095, .045, .02], i ? teal : yellowLamp);
  box(cabinet, [0, -.25, -.31], [.92, .24, .07], panel, .02);
}

for(const x of [-11,-6,-1,4,9]) {
  box(scene,[x,5.26,1.22],[.45,.39,9.1],coldStructure,.035);
  box(scene,[x+.07,4.61,2.35],[.087,.9,.09],base);
  for(const z of [-2.5,.65,4.02]) {
    box(scene,[x,5.08,z],[.66,.075,.78],silver,.017);
    box(scene,[x,5.00,z],[.28,.08,.64],white,.015);
  }
}
for(let i=0;i<13;i++) {
  const x=-7.89+i*1.34;
  const marker=box(scene,[x,.026,-2.08],[.77,.018,.19],i%3?panel:yellow,.004);
  marker.castShadow=false;
}
for (const x of [-6.6, -4.7, .9, 5.4]) {
  const crate = group(scene, [x, .29, 2.65]);
  box(crate, [0, 0, 0], [.86, .56, .71], ochre, .035);
  box(crate, [0, .27, 0], [.89, .072, .735], orange, .02);
  for (const dx of [-.34,.34]) box(crate, [dx, 0, -.359], [.08, .50, .027], yellow);
  box(crate, [0, .065, -.370], [.26, .055, .025], base);
}

box(scene, [0, .73, 0], [15.5, .35, 1.60], base, .09);
for (const z of [-.87,.87]) {
  box(scene, [0, .88, z], [15.4, .26, .11], silver, .039);
  box(scene, [0, .77, z + (z < 0 ? -.062 : .061)], [15.2, .047, .035], orange, .015);
  for (let x = -7; x <= 7; x += .72) round(scene, [x, .94, z + (z < 0 ? -.059 : .059)], .025, .018, rubber, 'z');
}
for (const x of [-6.9,-4.3,-1.7,1.7,4.4,6.9]) {
  for (const z of [-.52,.52]) {
    box(scene, [x, .32, z], [.25, .64, .27], base, .025);
    box(scene, [x, .06, z], [.46, .11, .44], ink, .026);
  }
}

const slats = [];
for (let i = 0; i < 67; i++) {
  slats.push(box(scene, [0, .923, 0], [.211, .13, 1.62], i % 3 === 0 ? ink : rubber, .014));
}
const beltStep = .23;
const beltSpan = slats.length * beltStep;
const pallet = group(scene);
box(pallet, [0, 1.05, 0], [2.28,.128,1.27], silver, .05);
box(pallet, [0, 1.106, 0], [2.12,.081,1.11], ink, .038);
for (const x of [-.92,.92]) for (const z of [-.46,.46]) {
  box(pallet, [x,1.158,z], [.21,.07,.135], orange, .022);
}
box(pallet, [-.11,1.152,0], [1.84,.045,.40], base, .018);
decal(pallet, 'S01', [-.08,1.065,-.643], [.54,.13],{background:'#123046',foreground:'#ffc57e'});
for(const x of [-.95,.95]) for (const z of [-.42,.42])
  box(pallet,[x,1.178,z],[.125,.033,.12],yellowLamp,.009);
for(const x of [.13,.58]) {
  for(const z of [-.23,.23]) box(pallet,[x,1.179,z],[.16,.052,.055],teal,.012);
}
const seated=box(pallet,[.49,1.185,-.285],[.76,.021,.036],teal,.005);

const handle = group(pallet, [-.58,1.234,0]);
round(handle, [-.23,0,0], .083,.39, rubber, 'x');
for (const x of [-.43,-.31,-.19,-.08]) round(handle, [x,0,0], .097,.046, orange, 'x');
box(handle, [.025,0,0], [.162,.139,.62], orange, .043);
box(handle, [.091,.009,0], [.17,.12,.235], ochre, .03);

function plateMesh(parent, points, height, mat) {
  const shape = new THREE.Shape();
  points.forEach(([x,z], index) => index ? shape.lineTo(x,z) : shape.moveTo(x,z));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {depth: .028, bevelEnabled: true, bevelThickness:.016, bevelSize:.016, bevelSegments:2});
  const mesh = object(parent, geometry, mat, [0,height,0]);
  mesh.rotation.x = -Math.PI / 2;
}

const blade = group(scene);
const bladeMetal = color('#c0d5da', .19, .36);
const bladeCore = color('#77fff0', .3, .04, .02);
plateMesh(blade, [[-.43,-.14], [.45,-.175], [.91,0], [.45,.175], [-.43,.14], [-.53,0]], 0, bladeMetal);
plateMesh(blade, [[-.39,-.039], [.53,-.047], [.77,0], [.53,.047], [-.39,.039], [-.47,0]], .047, bladeCore);

const station = [-1.22, 1.65];
const armBase = group(scene, [station[0], .0, station[1]]);
box(armBase, [0,.17,0], [1.09,.31,1.11], ink, .05);
round(armBase, [0,.38,0], .48,.21, silver);
round(armBase, [0,.70,0], .36,.59, orange);
round(armBase, [0,.94,0], .42,.11, ochre);
decal(armBase, 'A–1', [0,.18,-.561], [.48,.122]);

const arm = [box(scene,[0,0,0],[.29,1,.30],orange,.055), box(scene,[0,0,0],[.212,1,.226],orange,.049)];
const armSheath = [box(scene,[0,0,0],[.11,1,.37],ochre,.028), box(scene,[0,0,0],[.079,1,.28],ochre,.025)];
const joint = [.24,.184,.115].map((r) => round(scene,[0,0,0],r,.34,silver,'x'));
const gripper = group(scene);
box(gripper, [0,.02,0], [.38,.18,.57], base, .04);
box(gripper, [0,.113,0], [.22,.07,.31], orange, .03);
const jaws = [-1,1].map(() => group(gripper));
for (const [index,jaw] of jaws.entries()) {
  box(jaw, [0,-.092,0], [.16,.216,.083], silver, .022);
  box(jaw, [0,-.167,index ? -.047 : .047], [.157,.055,.148], rubber, .017);
}

const gateX = 2.63;
const scanner = group(scene,[gateX,0,0]);
for (const sign of [-1,1]) {
  box(scanner, [0, .88, sign*1.20], [.66,1.75,.26], ochre, .045);
  box(scanner, [-.033,1.31,sign*1.23], [.50,1.42,.26], orange, .042);
  box(scanner, [-.08,1.51,sign*1.078], [.137,.86,.052], silver, .018);
  for (let i = 0; i < 4; i++) box(scanner,[.2,1.50+i*.114,sign*1.081],[.091,.037,.028],base,.01);
}
box(scanner, [0,2.13,0], [.74,.26,2.58], orange, .06);
box(scanner, [0,1.975,0], [.42,.075,1.85], base, .027);
decal(scanner, 'SCAN', [.005,2.122,-1.304], [.59,.14]);
const ready = round(scanner, [0,2.36,-.87], .097,.18, yellowLamp);
const scanLines = group(scanner);
const scanMaterial = new THREE.MeshBasicMaterial({color:'#52f6cf', transparent:true, opacity:.75, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide});
const scan = object(scanLines, new THREE.PlaneGeometry(1.55,.83), scanMaterial, [0,1.54,0], false);
scan.rotation.y = Math.PI / 2;
const scanFloor = object(scanLines, new THREE.PlaneGeometry(1.53,.035), new THREE.MeshBasicMaterial({color:'#a1ffdc'}), [0,1.28,0], false);
scanFloor.rotation.set(-Math.PI / 2,0,Math.PI / 2);
const glow = new THREE.PointLight('#46ffc3', 0, 2.6);
scanner.add(glow);
glow.position.set(0,1.65,0);

const consoleBody = group(scene, [-4.74, .0, -1.47]);
box(consoleBody, [0,.42,0],[.36,.83,.34],base,.053);
box(consoleBody,[0,.89,0],[.56,.29,.49],orange,.048).rotation.x = -.26;
box(consoleBody,[0,1.03,-.068],[.34,.044,.22],ink,.014).rotation.x = -.26;
round(consoleBody,[-.11,1.051,.032],.081,.036,red);
const enabled = round(consoleBody,[.11,1.045,-.018],.069,.034,yellowLamp);
const hitButton = round(consoleBody,[-.11,1.063,.032],.055,.022,yellowLamp);

const dock=group(scene,[5.75,0,0]);
for(const z of [-1.33,1.21]) {
  const sideDepth=z<0?.127:.25;
  box(dock,[z<0?-.39:0,z<0?.55:1.22,z],[.56,z<0?1.10:2.44,sideDepth],coldStructure,.035);
  box(dock,[z<0?-.60:-.25,z<0?.56:1.18,z],[.075,z<0?.73:1.77,sideDepth+.01],silver,.018);
  if(z>0) box(dock,[.02,1.34,z*.91],[.21,.74,.09],base,.018);
}
box(dock,[0,2.46,0],[.65,.25,2.67],shell,.038);
decal(dock,'OUT',[-.010,2.46,-1.347],[.52,.15],{background:'#133241',foreground:'#d4ffe8'});
const dockGate=box(dock,[0,1.81,0],[.16,.76,1.91],coldStructure,.018);
const dockLamp=box(dock,[-.03,2.30,-1.34],[.26,.065,.036],yellowLamp,.008);
for(let x=6.1;x<7.75;x+=.21) round(scene,[x,.946,0],.067,1.62,silver,'z');

const poseMaps = {};
for (const pose of ['front','side','walk-a','walk-b','reach','tap','check']) {
  const canvas = document.createElement('canvas');
  canvas.width = dadan.width;
  canvas.height = dadan.height;
  const ctx = canvas.getContext('2d');
  dadan.poses[pose].forEach((row,y) => [...row].forEach((pixel,x) => {
    if (pixel === '.') return;
    ctx.fillStyle = dadan.palette[pixel];
    ctx.fillRect(x,y,1,1);
  }));
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = texture.magFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  poseMaps[pose] = texture;
}
const actor = object(scene, new THREE.PlaneGeometry(1.47,1.225),
  new THREE.MeshStandardMaterial({map:poseMaps.side, alphaTest:.45, roughness:.8, side:THREE.DoubleSide}), [-5.22,.612,-1.40]);
const contact = object(scene, new THREE.CircleGeometry(.215,24),
  new THREE.MeshBasicMaterial({color:'#1d313b', transparent:true, opacity:.46}), [-5.22,.012,-1.40], false);
contact.rotation.x = -Math.PI / 2;
contact.scale.set(1.2,.47,1);

const clamp = (p) => THREE.MathUtils.clamp(p,0,1);
const smooth = (p) => { const a = clamp(p); return a*a*(3-2*a); };
const mix = (a,b,t) => THREE.MathUtils.lerp(a,b,t);
const vec = (arr) => new THREE.Vector3(...arr);
const up = new THREE.Vector3(0,1,0);
const progress = (time,start,end) => smooth((time-start)/(end-start));
const armKeys = [
  [0, -.33, 1.16, 1.24], [1.7, -.33, 1.16, 1.24], [2.5,-.34,1.18,1.22],
  [3.1,-.4,2.35,.88], [4.05,-1.13,2.18,.0], [4.62,-1.13,1.42,0],
  [4.81,-1.13,1.42,0], [5.31,-.8,2.23,.69], [6.1,-.33,2.07,1.15], [8.5,-.25,2.03,1.27],
];

function armPoint(t) {
  const end = armKeys.findIndex((k) => t < k[0]);
  if (end === -1) return vec(armKeys.at(-1).slice(1));
  const a = armKeys[end-1];
  const b = armKeys[end];
  return vec(a.slice(1)).lerp(vec(b.slice(1)), progress(t,a[0],b[0]));
}

function segment(mesh, a, b, factor=1) {
  mesh.position.copy(a).lerp(b,.5);
  mesh.scale.y = a.distanceTo(b) * factor;
  mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
}

function seek(time) {
  const t = Math.min(Math.max(time,0),LENGTH - .0001);
  const x = -5.56 + 4.34*progress(t,.52,2.7) + 7.42*progress(t,5.0,8.64);
  pallet.position.x = x;
  slats.forEach((slat,i) => { slat.position.x = ((i*beltStep + 2*beltSpan + x + 5.56) % beltSpan) - beltSpan/2; });
  const wrist = armPoint(t);
  const shoulder = vec([station[0],1.08,station[1]]);
  const elbow = shoulder.clone().lerp(wrist,.48).add(vec([-.17,.84,.20]));
  [shoulder,elbow,wrist].forEach((point,i) => joint[i].position.copy(point));
  segment(arm[0],shoulder,elbow);
  segment(arm[1],elbow,wrist);
  segment(armSheath[0],shoulder,elbow,.72);
  segment(armSheath[1],elbow,wrist,.75);
  gripper.position.copy(wrist);
  const span = .276 - .096*progress(t,2.45,2.62) + .12*progress(t,4.64,4.84);
  jaws[0].position.z = -span;
  jaws[1].position.z = span;
  if (t < 2.55) blade.position.set(-.34,1.234,1.22);
  else if (t < 4.64) blade.position.copy(wrist).setY(wrist.y-.186);
  else blade.position.set(x+.09,1.234,0);
  const beam = progress(t,6.40,6.57)*(1-progress(t,6.95,7.13));
  const powered = progress(t,6.69,6.86);
  scanLines.visible = beam > .01;
  scanMaterial.opacity = beam * .44;
  glow.intensity = 4*beam;
  ready.material = powered > .5 ? mint : yellowLamp;
  bladeCore.emissiveIntensity = .035 + powered*(1.30 + .24 * Math.sin(11*t));
  bladeCore.color.setHex(powered > .5 ? 0x7affd9 : 0x457783);
  enabled.material = t > .62 ? mint : yellowLamp;
  seated.material=t>4.70 ? mint : teal;
  hitButton.position.y=1.063-.032*progress(t,.48,.57)*(1-progress(t,.67,.81));
  hitButton.material=t>.59 ? mint : yellowLamp;
  dockGate.position.y=1.76+.96*progress(t,7.02,7.52);
  dockLamp.material=t>7.12 ? dockLight : yellowLamp;

  setCameraAt(camera, t);
  actor.position.x=mix(-5.57,-5.21,progress(t,0,.36));
  contact.position.x=actor.position.x;
  actor.quaternion.copy(camera.quaternion);
  actor.rotation.x = 0;
  actor.rotation.z = 0;
  actor.material.map = t<.34 ? poseMaps[Math.floor(t*12)%2?'walk-a':'walk-b'] : t<.54 ? poseMaps.reach
    : t<.76 ? poseMaps.tap : t<1.45 ? poseMaps.check : poseMaps.front;
  renderer.render(scene,camera);
}

window.renderFactoryFrame = seek;
if (new URLSearchParams(location.search).has('capture')) {
  seek(0);
} else {
  const started = performance.now();
  renderer.setAnimationLoop((now) => seek(((now - started) / 1000) % LENGTH));
}
