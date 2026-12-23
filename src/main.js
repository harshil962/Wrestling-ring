import * as THREE from 'three';
import './style.css';
import { flushSaveStore, getSaveItem, setSaveItem, getPlaygamaBridge } from './save-store.js';
import {
  isMuted,
  playSound,
  setGameAudioEnabled,
  setMuted,
  setPlatformAudioEnabled
} from './audio.js';

const playgamaBridge = getPlaygamaBridge();
const audioToggle = document.querySelector('#audio-toggle');

let platformAudioEnabled = playgamaBridge?.platform?.isAudioEnabled ?? true;
function updateAudioToggle() {
  if (!audioToggle) return;
  const muted = isMuted() || !platformAudioEnabled;
  audioToggle.disabled = Boolean(playgamaBridge?.isCrazyGames && !platformAudioEnabled);
  audioToggle.textContent = muted ? 'SOUND OFF' : 'SOUND ON';
  audioToggle.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute sound');
  audioToggle.setAttribute('aria-pressed', String(muted));
}

updateAudioToggle();
setPlatformAudioEnabled(platformAudioEnabled);
setGameAudioEnabled(!document.hidden);
window.addEventListener('crazygames:settings', (event) => {
  platformAudioEnabled = !Boolean(event.detail?.muteAudio);
  setPlatformAudioEnabled(platformAudioEnabled);
  updateAudioToggle();
});

const canvas = document.querySelector('#game-canvas');
const loading = document.querySelector('#loading');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x080c16);
scene.fog = new THREE.Fog(0x080c16, 18, 46);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(10, 8.5, 13);
camera.lookAt(0, 2.1, 0);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
function getRenderPixelRatio() {
  // Keep high-density mobile screens smooth without rendering unnecessary pixels.
  const maxRatio = window.innerWidth < 768 ? 1.35 : 1.75;
  return Math.min(window.devicePixelRatio || 1, maxRatio);
}

renderer.setPixelRatio(getRenderPixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

scene.add(new THREE.HemisphereLight(0x9bb8e8, 0x17101d, 1.5));

const keyLight = new THREE.DirectionalLight(0xffffff, 2.7);
keyLight.position.set(-5, 13, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.left = -12;
keyLight.shadow.camera.right = 12;
keyLight.shadow.camera.top = 12;
keyLight.shadow.camera.bottom = -12;
scene.add(keyLight);

function addSpot(x, z, color, intensity = 900) {
  const light = new THREE.SpotLight(color, intensity, 28, Math.PI / 5, 0.55, 1.2);
  light.position.set(x, 11, z);
  light.target.position.set(0, 0, 0);
  scene.add(light, light.target);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({ color }));
  glow.position.set(x, 10.9, z);
  scene.add(glow);
}
addSpot(-7, -5, 0x6b8fff, 1100);
addSpot(7, -4, 0xff526c, 1250);
addSpot(-6, 6, 0x9e6bff, 850);
addSpot(6, 6, 0xffffff, 950);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(70, 70),
  new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.94, metalness: 0.05 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.12;
floor.receiveShadow = true;
scene.add(floor);

const ring = new THREE.Group();
scene.add(ring);
const mat = new THREE.MeshStandardMaterial({ color: 0x252f49, roughness: 0.82 });
const apronMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.68, metalness: 0.12 });
const redMat = new THREE.MeshStandardMaterial({ color: 0xff344f, roughness: 0.38, metalness: 0.18 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x151c2d, roughness: 0.45, metalness: 0.25 });
const ropeMat = new THREE.MeshStandardMaterial({ color: 0xe8edf7, roughness: 0.34, metalness: 0.2 });

const platform = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.48, 9.4), apronMat);
platform.position.y = 0.28;
platform.castShadow = true;
platform.receiveShadow = true;
ring.add(platform);

const matMesh = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.12, 8.9), mat);
matMesh.position.y = 0.58;
matMesh.receiveShadow = true;
ring.add(matMesh);

const centerMark = new THREE.Mesh(
  new THREE.RingGeometry(1.45, 1.52, 64),
  new THREE.MeshBasicMaterial({ color: 0x53617e, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
);
centerMark.rotation.x = -Math.PI / 2;
centerMark.position.y = 0.647;
ring.add(centerMark);

const ringSize = 4.35;
const postPositions = [[-ringSize, -ringSize], [ringSize, -ringSize], [-ringSize, ringSize], [ringSize, ringSize]];
for (const [x, z] of postPositions) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.25, 12), darkMat);
  post.position.set(x, 2.15, z);
  post.castShadow = true;
  ring.add(post);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), redMat);
  cap.position.set(x, 3.82, z);
  ring.add(cap);

  for (let level = 0; level < 3; level++) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 0.28), redMat);
    pad.position.set(x * 0.91, 1.2 + level * 0.75, z * 0.91);
    pad.lookAt(0, pad.position.y, 0);
    ring.add(pad);
  }
}

// Each endpoint is [x, z]; y is the rope's height above the ring mat.
function addRope(start, end, height) {
  const a = new THREE.Vector3(start[0], height, start[1]);
  const b = new THREE.Vector3(end[0], height, end[1]);
  const direction = new THREE.Vector3().subVectors(b, a);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, direction.length(), 8), ropeMat);
  rope.position.copy(a).add(b).multiplyScalar(0.5);
  rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  rope.castShadow = true;
  ring.add(rope);
}
for (const height of [1.45, 2.2, 2.95]) {
  addRope([-ringSize, -ringSize], [ringSize, -ringSize], height);
  addRope([ringSize, ringSize], [-ringSize, ringSize], height);
  addRope([-ringSize, ringSize], [-ringSize, -ringSize], height);
  addRope([ringSize, -ringSize], [ringSize, ringSize], height);
}

const crowdMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x35435f, roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: 0x8b3448, roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: 0x315c78, roughness: 1 }),
  new THREE.MeshStandardMaterial({ color: 0x9a8052, roughness: 1 })
];
const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xc58e70, roughness: 1 });
const crowd = new THREE.Group();
scene.add(crowd);
for (let row = 0; row < 5; row++) {
  const radius = 7.1 + row * 1.05;
  const count = 34 + row * 7;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const person = new THREE.Group();
    const material = crowdMaterials[(i + row * 3) % crowdMaterials.length];
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.48, 5), material);
    body.position.y = 1.15;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), skinMaterial);
    head.position.y = 1.48;
    person.add(body, head);
    person.position.set(Math.cos(angle) * radius, 0.15 + row * 0.22, Math.sin(angle) * radius);
    person.lookAt(0, 1, 0);
    crowd.add(person);
  }
}

const ARENAS = [
  { id:'training-hall', name:'TRAINING HALL', unlockWins:0, background:0x080c16, floor:0x111827, mat:0x252f49, apron:0x111827, corner:0xff344f, rope:0xe8edf7, center:0x53617e, crowd:[0x35435f,0x8b3448,0x315c78,0x9a8052], light:0xffffff, description:'Your starting arena.' },
  { id:'neon-dome', name:'NEON DOME', unlockWins:1, background:0x09051b, floor:0x17102b, mat:0x202b55, apron:0x17102b, corner:0x26e6df, rope:0x9cecff, center:0x27e8e0, crowd:[0x263e75,0x6b2b91,0x176d78,0x9a3d76], light:0x8abfff, description:'A glowing arena unlocked after your first win.' },
  { id:'desert-colosseum', name:'DESERT COLOSSEUM', unlockWins:3, background:0x21140d, floor:0x382419, mat:0x70502e, apron:0x392619, corner:0xe3a34d, rope:0xf2d4a0, center:0xd5a05b, crowd:[0x795236,0x9b6d42,0x4c4936,0xb28a55], light:0xffd09a, description:'A sunlit colosseum for rising contenders.' },
  { id:'championship-stadium', name:'CHAMPIONSHIP STADIUM', unlockWins:5, background:0x071624, floor:0x102b3c, mat:0x17445a, apron:0x0b2638, corner:0xf0c44d, rope:0xf4f1df, center:0xf0c44d, crowd:[0x24506b,0x8a6732,0x315f52,0x344b79], light:0xffe3a1, description:'The grand stage for champions.' }
];
let selectedArenaId='training-hall';
try {
  const savedArena=getSaveItem('wrestlingArenaStage');
  const wins=JSON.parse(getSaveItem('wrestlingArenaCareer')||'null')?.wins||0;
  if(ARENAS.some((arena)=>arena.id===savedArena&&wins>=arena.unlockWins)) selectedArenaId=savedArena;
} catch {}
let selectedArena=ARENAS.find((arena)=>arena.id===selectedArenaId)||ARENAS[0];
function applyArenaTheme(arena) {
  selectedArena=arena;
  scene.background.setHex(arena.background);
  scene.fog.color.setHex(arena.background);
  floor.material.color.setHex(arena.floor);
  mat.color.setHex(arena.mat);
  apronMat.color.setHex(arena.apron);
  redMat.color.setHex(arena.corner);
  ropeMat.color.setHex(arena.rope);
  centerMark.material.color.setHex(arena.center);
  crowdMaterials.forEach((material,index)=>material.color.setHex(arena.crowd[index]));
  keyLight.color.setHex(arena.light);
}
applyArenaTheme(selectedArena);

function createWrestler(primaryColor, secondaryColor, x, z) {
  const group = new THREE.Group();
  const primary = new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.58, metalness: 0.04 });
  const secondary = new THREE.MeshStandardMaterial({ color: secondaryColor, roughness: 0.62 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98262, roughness: 0.82 });
  const skinShadow = new THREE.MeshStandardMaterial({ color: 0x8d5c45, roughness: 0.9 });
  const outfitAccent = new THREE.MeshStandardMaterial({ color: 0xf3f5fa, roughness: 0.48, metalness: 0.12 });
  const bootMaterial = new THREE.MeshStandardMaterial({ color: 0x101827, roughness: 0.5, metalness: 0.12 });

  const addPart = (geometry, material, position, scale, parent = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  // Athletic torso: broad shoulders tapering into a compact waist.
  const torso = addPart(new THREE.CapsuleGeometry(0.39, 0.72, 5, 12), primary, [0, 1.83, 0], [1.18, 1, 0.72]);
  addPart(new THREE.SphereGeometry(0.43, 16, 12), primary, [0, 2.16, 0], [1.23, 0.72, 0.76]);
  addPart(new THREE.CapsuleGeometry(0.30, 0.28, 4, 10), skin, [0, 2.48, 0], [0.72, 0.55, 0.72]);

  // Neck, ears and a friendly, readable arcade-style face.
  addPart(new THREE.CylinderGeometry(0.14, 0.17, 0.25, 12), skin, [0, 2.48, 0]);
  addPart(new THREE.SphereGeometry(0.29, 18, 14), skin, [0, 2.79, 0], [0.92, 1.12, 0.88]);
  for (const side of [-1, 1]) {
    addPart(new THREE.SphereGeometry(0.065, 10, 8), skinShadow, [side * 0.27, 2.79, 0]);
    addPart(new THREE.SphereGeometry(0.045, 10, 8), outfitAccent, [side * 0.105, 2.82, 0.245], [0.75, 0.8, 0.45]);
    addPart(new THREE.SphereGeometry(0.022, 8, 6), bootMaterial, [side * 0.105, 2.82, 0.27]);
  }
  addPart(new THREE.CapsuleGeometry(0.16, 0.08, 3, 8), skinShadow, [0, 2.68, 0.245], [0.9, 0.35, 0.45]);
  // Hair cap and side locks distinguish the silhouette without a texture.
  addPart(new THREE.SphereGeometry(0.285, 16, 10), secondary, [0, 2.98, -0.015], [1.02, 0.46, 0.94]);
  addPart(new THREE.SphereGeometry(0.12, 10, 8), secondary, [-0.22, 2.88, -0.01], [0.7, 1.1, 0.8]);
  addPart(new THREE.SphereGeometry(0.12, 10, 8), secondary, [0.22, 2.88, -0.01], [0.7, 1.1, 0.8]);

  // Chest and abdominal definition, kept subtle for the stylized look.
  for (const side of [-1, 1]) {
    addPart(new THREE.SphereGeometry(0.22, 12, 10), skinShadow, [side * 0.19, 1.91, 0.255], [0.9, 0.55, 0.22]);
    addPart(new THREE.SphereGeometry(0.19, 12, 10), primary, [side * 0.205, 1.98, 0.27], [1.02, 0.62, 0.26]);
    for (let row = 0; row < 2; row++) {
      addPart(new THREE.SphereGeometry(0.105, 10, 8), skinShadow, [side * 0.105, 1.58 - row * 0.19, 0.245], [0.95, 0.65, 0.18]);
    }
  }

  // Wrestling trunks, waistband and a bright center emblem.
  addPart(new THREE.CapsuleGeometry(0.34, 0.24, 4, 10), secondary, [0, 1.22, 0], [1.28, 0.72, 0.86]);
  addPart(new THREE.CylinderGeometry(0.405, 0.405, 0.105, 16), outfitAccent, [0, 1.37, 0]);
  addPart(new THREE.BoxGeometry(0.2, 0.16, 0.07), outfitAccent, [0, 1.36, 0.39]);

  // Jointed-looking arms: shoulder pivots retain compatibility with combat posing.
  const arms = [];
  const legs = [];
  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.49, 2.18, 0);
    armPivot.rotation.z = side * -0.22;
    group.add(armPivot);
    addPart(new THREE.SphereGeometry(0.22, 12, 10), primary, [0, -0.02, 0], [1.1, 0.92, 0.95], armPivot);
    addPart(new THREE.CapsuleGeometry(0.145, 0.34, 4, 10), skin, [0, -0.28, 0], [1, 1, 1], armPivot);
    addPart(new THREE.SphereGeometry(0.15, 12, 10), skin, [0, -0.51, 0.015], [0.92, 0.9, 0.92], armPivot);
    addPart(new THREE.CapsuleGeometry(0.12, 0.30, 4, 10), skin, [0, -0.75, 0.025], [1, 1, 1], armPivot);
    addPart(new THREE.SphereGeometry(0.135, 12, 10), secondary, [0, -0.98, 0.055], [1.05, 0.78, 0.9], armPivot);
    addPart(new THREE.SphereGeometry(0.13, 12, 10), skin, [0, -1.12, 0.075], [0.95, 0.9, 0.82], armPivot);
    arms.push(armPivot);

    // Jointed leg pivots keep the original silhouette while allowing kick animations.
    const legPivot = new THREE.Group();
    legPivot.position.set(side * 0.22, 0.95, 0);
    group.add(legPivot);
    addPart(new THREE.CapsuleGeometry(0.17, 0.36, 4, 10), skin, [0, -0.16, 0], [1.12, 1.08, 1], legPivot);
    addPart(new THREE.SphereGeometry(0.18, 12, 10), secondary, [0, -0.47, 0], [1.05, 0.62, 0.95], legPivot);
    addPart(new THREE.CapsuleGeometry(0.125, 0.30, 4, 10), skin, [0, -0.68, 0], [1, 1, 1], legPivot);
    addPart(new THREE.BoxGeometry(0.29, 0.23, 0.43), bootMaterial, [0, -0.83, 0.075], null, legPivot);
    addPart(new THREE.BoxGeometry(0.30, 0.045, 0.45), outfitAccent, [0, -0.76, 0.075], null, legPivot);
    legs.push(legPivot);
  }

  // Small shoulder accents make each wrestler identifiable at a glance.
  for (const side of [-1, 1]) {
    addPart(new THREE.SphereGeometry(0.19, 12, 8), secondary, [side * 0.47, 2.22, 0], [1.08, 0.72, 0.82]);
  }

  group.position.set(x, 0.66, z);
  group.rotation.y = Math.atan2(-x, -z);
  group.userData.combatParts = { torso, arms, legs, primaryMaterial: primary, secondaryMaterial: secondary };
  scene.add(group);
  return group;
}
const OPPONENTS = [
  { id:'red-titan', name:'RED TITAN', title:'ROOKIE RIVAL', unlockLevel:1, primary:0xd9364d, secondary:0x601728, damage:1, speed:1, aggression:1, rating:1 },
  { id:'iron-beast', name:'IRON BEAST', title:'POWER FIGHTER', unlockLevel:3, primary:0x28a66a, secondary:0x124d38, damage:1.18, speed:0.96, aggression:0.94, rating:1.08 },
  { id:'shadow-crusher', name:'SHADOW CRUSHER', title:'VETERAN RIVAL', unlockLevel:5, primary:0x8757d8, secondary:0x34205e, damage:1.28, speed:1.16, aggression:1.22, rating:1.18 },
  { id:'the-champion', name:'THE CHAMPION', title:'TITLE HOLDER', unlockLevel:10, primary:0xd5a52e, secondary:0x69430d, damage:1.42, speed:1.12, aggression:1.32, rating:1.32 }
];
const TOURNAMENT_PLAYER_ID = 'blue-thunder';
const TOURNAMENT_ROUND_NAMES = ['QUARTERFINALS', 'SEMIFINALS', 'CHAMPIONSHIP FINAL'];
const TOURNAMENT_ENTRANTS = [
  { id:TOURNAMENT_PLAYER_ID, name:'BLUE THUNDER', title:'PLAYER', primary:0x168bff, secondary:0x092f78, rating:1.05 },
  ...OPPONENTS,
  { id:'viper-vale', name:'VIPER VALE', title:'COUNTER STRIKER', primary:0x18a9a0, secondary:0x105259, damage:1.04, speed:1.16, aggression:1.08, rating:1.12 },
  { id:'nova-knox', name:'NOVA KNOX', title:'HIGH FLYER', primary:0x914add, secondary:0x46236d, damage:1.08, speed:1.22, aggression:1.15, rating:1.16 },
  { id:'atlas-prime', name:'ATLAS PRIME', title:'POWERHOUSE', primary:0xd78b28, secondary:0x68401c, damage:1.22, speed:0.92, aggression:1.05, rating:1.24 }
];
function readCareerLevelForOpponent() {
  try { const saved=JSON.parse(getSaveItem('wrestlingArenaCareer')||'null'); return Math.max(1,Math.min(20,Math.floor(saved?.level||1))); }
  catch { return 1; }
}
let selectedOpponentId='red-titan';
try {
  const savedOpponent=getSaveItem('wrestlingArenaOpponent');
  if (OPPONENTS.some((opponent)=>opponent.id===savedOpponent&&readCareerLevelForOpponent()>=opponent.unlockLevel)) selectedOpponentId=savedOpponent;
} catch {}
let selectedOpponent=OPPONENTS.find((opponent)=>opponent.id===selectedOpponentId)||OPPONENTS[0];

const thunder = createWrestler(0x168bff, 0x092f78, -1.35, 0.7);
let titan = createWrestler(selectedOpponent.primary, selectedOpponent.secondary, 1.35, -0.7);
function configureTitanOpponent(opponent) {
  selectedOpponent = opponent;
  const parts = titan.userData.combatParts;
  parts.primaryMaterial.color.setHex(opponent.primary);
  parts.secondaryMaterial.color.setHex(opponent.secondary);
  titan.position.set(1.35, 0.66, -0.7);
  titan.rotation.set(0, Math.atan2(thunder.position.x - titan.position.x, thunder.position.z - titan.position.z), 0);
  titan.userData.hitReactTime = 0;
  titan.userData.hitFlash = 0;
  parts.primaryMaterial.emissiveIntensity = 0;
  updateOpponentSelectionUI();
}

// Player controls: Thunder is player one; Titan is controlled by a simple approach AI.
const keysDown = new Set();
const joystick = { active: false, pointerId: null, x: 0, z: 0 };
const joystickBase = document.querySelector('#joystick-base');
const joystickKnob = document.querySelector('#joystick-knob');
const joystickRadius = 48;
const movementSpeed = 3.15;
const arenaLimit = 3.45;
const playerDirection = new THREE.Vector3();
const aiDirection = new THREE.Vector3();
const cameraTarget = new THREE.Vector3();

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (isPaused || !matchStarted) return;
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    event.preventDefault();
    keysDown.add(key);
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keysDown.delete(key);
  if (key === 'i') { playerBlocking = false; if (playerAction === 'block') playerAction = ''; }
});
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['j', 'k', 'i', 'l', 'u', 'p', ' '].includes(key)) event.preventDefault();
  if (event.repeat) return;
  if (key === 'escape') {
    event.preventDefault();
    if (matchStarted) setPaused(!isPaused);
    return;
  }
  if (isPaused || !matchStarted) return;
  if (key === 'j') triggerPlayerAction('punch');
  if (key === 'k') triggerPlayerAction('kick');
  if (key === 'l') triggerPlayerAction('grab');
  if (key === 'i') triggerPlayerAction('block');
  if (key === ' ') triggerPlayerAction('dodge');
  if (key === 'u') triggerPlayerAction('special');
  if (key === 'p') triggerPlayerAction('pin');
});
window.addEventListener('blur', () => keysDown.clear());

function updateJoystick(event) {
  const rect = joystickBase.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const dx = event.clientX - centerX;
  const dy = event.clientY - centerY;
  const distance = Math.min(Math.hypot(dx, dy), joystickRadius);
  const angle = Math.atan2(dy, dx);
  const knobX = Math.cos(angle) * distance;
  const knobY = Math.sin(angle) * distance;
  joystick.x = knobX / joystickRadius;
  joystick.z = knobY / joystickRadius;
  joystickKnob.style.transform = `translate(${knobX}px, ${knobY}px)`;
}

if (joystickBase && joystickKnob) {
  joystickBase.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    joystick.active = true;
    joystick.pointerId = event.pointerId;
    joystickBase.setPointerCapture(event.pointerId);
    updateJoystick(event);
  });
  joystickBase.addEventListener('pointermove', (event) => {
    if (joystick.active && event.pointerId === joystick.pointerId) updateJoystick(event);
  });
  const releaseJoystick = (event) => {
    if (event.pointerId !== joystick.pointerId) return;
    joystick.active = false;
    joystick.pointerId = null;
    joystick.x = 0;
    joystick.z = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
  };
  joystickBase.addEventListener('pointerup', releaseJoystick);
  joystickBase.addEventListener('pointercancel', releaseJoystick);
  joystickBase.addEventListener('lostpointercapture', () => {
    joystick.active = false;
    joystick.x = 0;
    joystick.z = 0;
    joystickKnob.style.transform = 'translate(0px, 0px)';
  });
}

function getPlayerInput() {
  let x = joystick.active ? joystick.x : 0;
  let z = joystick.active ? joystick.z : 0;
  if (keysDown.has('a') || keysDown.has('arrowleft')) x -= 1;
  if (keysDown.has('d') || keysDown.has('arrowright')) x += 1;
  if (keysDown.has('w') || keysDown.has('arrowup')) z -= 1;
  if (keysDown.has('s') || keysDown.has('arrowdown')) z += 1;
  const length = Math.hypot(x, z);
  if (length > 1) { x /= length; z /= length; }
  return { x, z, moving: length > 0.08 };
}


// Combat prototype: quick attacks, blocking, dodging, health and a basic Titan counterattack.
const playerHealth = 100;
let thunderHealth = playerHealth;
let titanHealth = playerHealth;
let playerBlocking = false;
let playerDodgeTime = 0;
let playerActionTime = 0;
let playerAction = '';
let aiAttackCooldown = 1.15;
let aiState = 'approach';
let aiStateTime = 0;
let aiDecisionTime = 0.18;
let aiAttackType = '';
let aiStrafeDirection = 1;
let titanStamina = 100;
let titanBlocking = false;
let titanDodgeTime = 0;
let playerAttackCooldown = 0;
let grabCooldown = 0;
let thunderStamina = 100;
const maxStamina = 100;
let powerMeter = 0;
const maxPower = 100;
let resultShown = false;
let titanKnockdown = 0;
let thunderKnockdown = 0;
let pinAttempt = null;
let aiPinAttempt = 0;
let aiPinDelay = 0;
let pinEscapeProgress = 0;

const CAREER_STORAGE_KEY = 'wrestlingArenaCareer';
const TOURNAMENT_STORAGE_KEY = 'wrestlingArenaTournament';
const TOURNAMENT_HISTORY_STORAGE_KEY = 'wrestlingArenaTournamentHistory';
const TOURNAMENT_HISTORY_LIMIT = 20;
const TOURNAMENT_VERSION = 1;
function isValidTournamentState(state) {
  const entrantIds = new Set(TOURNAMENT_ENTRANTS.map((entrant) => entrant.id));
  const matchCounts = [4, 2, 1];
  if (!state || state.version !== TOURNAMENT_VERSION || !Number.isInteger(state.roundIndex)
    || state.roundIndex < 0 || state.roundIndex > 2 || typeof state.completed !== 'boolean'
    || !Array.isArray(state.rounds) || state.rounds.length !== matchCounts.length) return false;
  for (let roundIndex = 0; roundIndex < matchCounts.length; roundIndex++) {
    const round = state.rounds[roundIndex];
    if (!Array.isArray(round) || round.length !== matchCounts[roundIndex]) return false;
    for (const match of round) {
      if (!match || !Array.isArray(match.entries) || match.entries.length !== 2) return false;
      if (match.entries.some((id) => id !== null && !entrantIds.has(id))) return false;
if (match.winnerId !== null &&
  (!entrantIds.has(match.winnerId) || !match.entries.includes(match.winnerId))) return false;

if (match.entries[0] !== null && match.entries[0] === match.entries[1]) return false;    }
  }
if (state.completed) {
  return state.championId !== null &&
    entrantIds.has(state.championId) &&
    state.rounds[2][0].winnerId === state.championId;
}

if (state.championId !== null) return false;

const activeMatch = state.rounds[state.roundIndex][0];
return activeMatch.winnerId === null &&
  activeMatch.entries[0] === TOURNAMENT_PLAYER_ID &&
  activeMatch.entries[1] !== null;}
function loadTournamentState() {
  try {
    const saved = JSON.parse(getSaveItem(TOURNAMENT_STORAGE_KEY) || 'null');
    if (saved && !isValidTournamentState(saved)) {
      console.warn('Saved tournament progress is invalid and was ignored.');
      return null;
    }
    return saved;
  } catch (error) {
    console.warn('Tournament progress could not be loaded:', error);
    return null;
  }
}
function saveTournamentState() {
  try {
    setSaveItem(TOURNAMENT_STORAGE_KEY, JSON.stringify(tournamentState));
  } catch (error) {
    console.warn('Tournament progress could not be saved:', error);
  }
}
function loadTournamentHistory() {
  try {
    const saved = JSON.parse(getSaveItem(TOURNAMENT_HISTORY_STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((entry) =>
      entry && typeof entry.id === 'string' &&
      TOURNAMENT_ENTRANTS.some((entrant) => entrant.id === entry.championId) &&
      Number.isFinite(entry.completedAt) &&
      Array.isArray(entry.rounds)
    ).slice(0, TOURNAMENT_HISTORY_LIMIT);
  } catch (error) {
    console.warn('Tournament history could not be loaded:', error);
    return [];
  }
}
function saveTournamentHistory() {
  try {
    setSaveItem(TOURNAMENT_HISTORY_STORAGE_KEY, JSON.stringify(tournamentHistory));
  } catch (error) {
    console.warn('Tournament history could not be saved:', error);
  }
}
const tournamentHistory = loadTournamentHistory();
function archiveTournamentState(state) {
  if (!state || !state.completed || !state.championId) return;
  const id = state.tournamentId || 'legacy-' + state.championId + '-' + JSON.stringify(state.rounds);
  if (tournamentHistory.some((entry) => entry.id === id)) return;
  tournamentHistory.unshift({
    id,
    championId: state.championId,
    completedAt: Number.isFinite(state.completedAt) ? state.completedAt : Date.now(),
    playerWon: state.championId === TOURNAMENT_PLAYER_ID,
    rounds: state.rounds.map((round) => round.map((match) => ({
      entries: match.entries.slice(),
      winnerId: match.winnerId
    })))
  });
  tournamentHistory.splice(TOURNAMENT_HISTORY_LIMIT);
  saveTournamentHistory();
}
function loadCareerProgress() {
  try {
    const saved = JSON.parse(getSaveItem(CAREER_STORAGE_KEY) || 'null');
    if (saved && Number.isFinite(saved.level) && Number.isFinite(saved.xp)) {
      const wins = Math.max(0, Math.floor(saved.wins || 0));
      const losses = Math.max(0, Math.floor(saved.losses || 0));
      return {
        level: THREE.MathUtils.clamp(Math.floor(saved.level), 1, 20),
        xp: Math.max(0, Math.floor(saved.xp)),
        wins,
        losses,
        totalXp: Math.max(0, Math.floor(Number.isFinite(saved.totalXp) ? saved.totalXp : wins * 100 + losses * 35)),
        currentStreak: Math.max(0, Math.floor(saved.currentStreak || 0)),
        bestStreak: Math.max(0, Math.floor(saved.bestStreak || 0))
      };
    }
  } catch (error) {
    console.warn('Career progress could not be loaded:', error);
  }
  return { level: 1, xp: 0, wins: 0, losses: 0, totalXp: 0, currentStreak: 0, bestStreak: 0 };
}
const careerProgress = loadCareerProgress();
let tournamentState = loadTournamentState();
if (tournamentState && tournamentState.completed) archiveTournamentState(tournamentState);

const thunderHealthBar = document.querySelector('#thunder-health');
const titanHealthBar = document.querySelector('#titan-health');
const thunderHealthText = document.querySelector('#thunder-health-text');
const titanHealthText = document.querySelector('#titan-health-text');
const combatMessage = document.querySelector('#combat-message');
const careerLevelLabel = document.querySelector('#career-level');
const careerXpLabel = document.querySelector('#career-xp-text');
const careerXpFill = document.querySelector('#career-xp-fill');
const rivalRankLabel = document.querySelector('#rival-rank-label');
const thunderStaminaBar = document.querySelector('#thunder-stamina');
const thunderStaminaText = document.querySelector('#thunder-stamina-text');
const titanStaminaBar = document.querySelector('#titan-stamina');
const titanStaminaText = document.querySelector('#titan-stamina-text');
const thunderPowerBar = document.querySelector('#thunder-power');
const thunderPowerText = document.querySelector('#thunder-power-text');
const combatButtons = document.querySelectorAll('[data-combat-action]');
const pinOverlay = document.querySelector('#pin-overlay');
const pinTitle = document.querySelector('#pin-title');
const pinCount = document.querySelector('#pin-count');
const pinEscapeButton = document.querySelector('[data-pin-escape]');
const startOverlay = document.querySelector('#start-overlay');
const startButton = document.querySelector('[data-start-match]');
const pauseOverlay = document.querySelector('#pause-overlay');
const resultOverlay = document.querySelector('#result-overlay');
const resultTitle = document.querySelector('#result-title');
const resultDescription = document.querySelector('#result-description');
const tournamentResultStatus = document.querySelector('#tournament-result-status');
const tournamentNextButton = document.querySelector('[data-tournament-next]');
const resultRematchButton = document.querySelector('[data-result-rematch]');
const pauseButton = document.querySelector('#pause-button');
const resumeButton = document.querySelector('[data-resume]');
const restartButtons = document.querySelectorAll('[data-restart]');
const gameModeButtons = document.querySelectorAll('[data-game-mode]');
const opponentSelectPanel = document.querySelector('.opponent-select');
const tournamentSetup = document.querySelector('#tournament-setup');
const tournamentBracket = document.querySelector('#tournament-bracket');
const tournamentSetupStatus = document.querySelector('#tournament-setup-status');
const tournamentChampionCard = document.querySelector('#tournament-champion-card');
const tournamentChampionName = document.querySelector('#tournament-champion-name');
const tournamentHistoryList = document.querySelector('#tournament-history-list');
const tournamentResultTrophy = document.querySelector('#tournament-result-trophy');
const tournamentResultChampion = document.querySelector('#tournament-result-champion');
let isPaused = false;
let matchStarted = false;
let selectedGameMode = tournamentState && !tournamentState.completed ? 'tournament' : 'quick';

function startMatch() {
  if (matchStarted || resultShown) return;
  if (selectedGameMode === 'tournament') {
    if (!tournamentState || tournamentState.completed) tournamentState = createTournamentState();
    if (!prepareTournamentMatch()) return;
    saveTournamentState();
  } else {
    resetMatchState();
  }
  matchStarted = true;
  if (playgamaBridge?.isCrazyGames) playgamaBridge.gameplayStart();
  playSound('ui-confirm');
  playgamaBridge?.platform.sendMessage('level_started').catch((error) => {
    console.warn('Playgama gameplay-start message failed:', error);
  });
  if (startOverlay) startOverlay.hidden = true;
  if (pauseButton) pauseButton.disabled = false;
  announceCombat(selectedGameMode === 'tournament'
    ? `${TOURNAMENT_ROUND_NAMES[tournamentState.roundIndex]} — ${selectedOpponent.name}`
    : 'FIGHT!');
}

if (startButton) startButton.addEventListener('click', startMatch);

function setPaused(paused, notifyPlatform = true) {
  if (!matchStarted || resultShown) return;
  const nextPaused = Boolean(paused);
  if (nextPaused === isPaused) return;
  isPaused = nextPaused;
  if (playgamaBridge?.isCrazyGames) {
    if (isPaused) playgamaBridge.gameplayStop();
    else playgamaBridge.gameplayStart();
  }
  setGameAudioEnabled(!isPaused);
  if (pauseOverlay) pauseOverlay.hidden = !isPaused;
  if (notifyPlatform) {
    const lifecycleMessage = isPaused ? 'level_paused' : 'level_resumed';
    playgamaBridge?.platform.sendMessage(lifecycleMessage).catch((error) => {
      console.warn(`Platform ${lifecycleMessage} message failed:`, error);
    });
  }
  if (pauseButton) {
    pauseButton.textContent = isPaused ? 'RESUME' : 'PAUSE';
    pauseButton.setAttribute('aria-label', isPaused ? 'Resume match' : 'Pause match');
  }
  if (isPaused) {
    keysDown.clear();
    playerBlocking = false;
    joystick.active = false;
    joystick.x = 0;
    joystick.z = 0;
    if (joystickKnob) joystickKnob.style.transform = 'translate(0px, 0px)';
  }
}

playgamaBridge?.platform.on(playgamaBridge.EVENT_NAME.PAUSE_STATE_CHANGED, (paused) => {
  if (matchStarted) setPaused(Boolean(paused), false);
});

if (playgamaBridge?.platform) {
  document.documentElement.dataset.platformAudioEnabled = String(playgamaBridge.platform.isAudioEnabled);
  playgamaBridge.platform.on(playgamaBridge.EVENT_NAME.AUDIO_STATE_CHANGED, (enabled) => {
    document.documentElement.dataset.platformAudioEnabled = String(Boolean(enabled));
    setPlatformAudioEnabled(Boolean(enabled));
  });
}

document.addEventListener('visibilitychange', () => {
  setGameAudioEnabled(!document.hidden && !isPaused);
  if (document.hidden && matchStarted && !resultShown) setPaused(true, false);
});

const TOURNAMENT_FIRST_ROUND_PAIRS = [
  [TOURNAMENT_PLAYER_ID, 'red-titan'],
  ['iron-beast', 'viper-vale'],
  ['shadow-crusher', 'nova-knox'],
  ['the-champion', 'atlas-prime']
];
function getTournamentEntrant(entrantId) {
  return TOURNAMENT_ENTRANTS.find((entrant) => entrant.id === entrantId) || null;
}
function simulateTournamentWinner(firstId, secondId) {
  const first = getTournamentEntrant(firstId);
  const second = getTournamentEntrant(secondId);
  if (!first || !second) return null;
  return Math.random() * (first.rating + second.rating) < first.rating ? first.id : second.id;
}
function makeTournamentMatch(entries) {
  return { entries, winnerId: null };
}
function createTournamentState() {
  const quarterfinals = TOURNAMENT_FIRST_ROUND_PAIRS.map((pair) => makeTournamentMatch(pair.slice()));
  for (let matchIndex = 1; matchIndex < quarterfinals.length; matchIndex++) {
    quarterfinals[matchIndex].winnerId = simulateTournamentWinner(...quarterfinals[matchIndex].entries);
  }
  const semifinals = [
    makeTournamentMatch([null, quarterfinals[1].winnerId]),
    makeTournamentMatch([quarterfinals[2].winnerId, quarterfinals[3].winnerId])
  ];
  semifinals[1].winnerId = simulateTournamentWinner(...semifinals[1].entries);
  return {
    version: TOURNAMENT_VERSION,
    tournamentId: 'tournament-' + Date.now(),
    startedAt: Date.now(),
    roundIndex: 0,
    completed: false,
    championId: null,
    rounds: [quarterfinals, semifinals, [makeTournamentMatch([null, semifinals[1].winnerId])]]
  };
}
function renderTournamentBracket() {
  if (!tournamentBracket) return;
  while (tournamentBracket.firstChild) tournamentBracket.removeChild(tournamentBracket.firstChild);
  const rounds = tournamentState ? tournamentState.rounds : [
    TOURNAMENT_FIRST_ROUND_PAIRS.map((entries) => makeTournamentMatch(entries.slice())),
    [makeTournamentMatch([null, null]), makeTournamentMatch([null, null])],
    [makeTournamentMatch([null, null])]
  ];
  rounds.forEach((matches, roundIndex) => {
    const round = document.createElement('section');
    round.className = 'tournament-round';
    const heading = document.createElement('h3');
    heading.textContent = TOURNAMENT_ROUND_NAMES[roundIndex];
    round.appendChild(heading);
    matches.forEach((match) => {
      const item = document.createElement('div');
      item.className = 'tournament-match';
      if (match.entries.includes(TOURNAMENT_PLAYER_ID)) item.classList.add('is-player-match');
      const first = getTournamentEntrant(match.entries[0]);
      const second = getTournamentEntrant(match.entries[1]);
      item.textContent = `${first ? first.name : 'TBD'}\nvs\n${second ? second.name : 'TBD'}`;
      if (match.winnerId) {
        const winner = document.createElement('strong');
        winner.className = 'match-winner';
        winner.textContent = `Winner: ${getTournamentEntrant(match.winnerId).name}`;
        item.appendChild(document.createElement('br'));
        item.appendChild(winner);
      }
      round.appendChild(item);
    });
    tournamentBracket.appendChild(round);
  });
}
function renderTournamentHistory() {
  if (!tournamentHistoryList) return;
  while (tournamentHistoryList.firstChild) tournamentHistoryList.removeChild(tournamentHistoryList.firstChild);
  if (tournamentHistory.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'tournament-history-empty';
    empty.textContent = 'No completed tournaments yet. Your championship results will be saved here.';
    tournamentHistoryList.appendChild(empty);
    return;
  }
  tournamentHistory.slice(0, 5).forEach((entry, index) => {
    const row = document.createElement('article');
    row.className = 'tournament-history-entry';
    const place = document.createElement('span');
    place.className = 'tournament-history-place';
    place.textContent = String(index + 1).padStart(2, '0');
    const details = document.createElement('div');
    details.className = 'tournament-history-details';
    const champion = document.createElement('strong');
    const entrant = getTournamentEntrant(entry.championId);
    champion.textContent = entrant ? entrant.name : 'UNKNOWN CHAMPION';
    const meta = document.createElement('small');
    meta.textContent = new Date(entry.completedAt).toLocaleDateString() + ' · ' +
      (entry.playerWon ? 'BLUE THUNDER CHAMPION' : 'TOURNAMENT WINNER');
    details.append(champion, meta);
    const trophy = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    trophy.setAttribute('class', 'tournament-history-trophy');
    trophy.setAttribute('viewBox', '0 0 48 48');
    trophy.setAttribute('role', 'img');
    trophy.setAttribute('aria-label', 'Championship trophy');
    const trophyShape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    trophyShape.setAttribute('d', 'M14 5h20v8h8v5c0 7-5 12-12 13a12 12 0 0 1-4 5v5h9v5H13v-5h9v-5a12 12 0 0 1-4-5C11 30 6 25 6 18v-5h8V5Zm-3 13c0 4 2 7 6 8a18 18 0 0 1-1-6v-2h-5Zm26 0v2c0 2-.3 4-1 6 4-1 6-4 6-8h-5ZM18 9v11a8 8 0 0 0 16 0V9H18Z');
    trophyShape.setAttribute('fill', 'currentColor');
    trophy.append(trophyShape);
    row.append(place, details, trophy);
    tournamentHistoryList.appendChild(row);
  });
}
function getTournamentStatistics() {
  const championCounts = new Map();
  let playerTitles = 0;
  let playerRunnerUps = 0;

  tournamentHistory.forEach((entry) => {
    championCounts.set(entry.championId, (championCounts.get(entry.championId) || 0) + 1);
    if (entry.championId === TOURNAMENT_PLAYER_ID) playerTitles += 1;

    const finalMatch = entry.rounds?.[2]?.[0];
    if (finalMatch && Array.isArray(finalMatch.entries)
      && finalMatch.entries.includes(TOURNAMENT_PLAYER_ID)
      && finalMatch.winnerId && finalMatch.winnerId !== TOURNAMENT_PLAYER_ID) {
      playerRunnerUps += 1;
    }
  });

  let leadingChampionId = null;
  let leadingChampionCount = 0;
  championCounts.forEach((count, championId) => {
    // History is newest-first, so ties keep the most recently seen champion.
    if (count > leadingChampionCount) {
      leadingChampionId = championId;
      leadingChampionCount = count;
    }
  });

  const eventsTracked = tournamentHistory.length;
  const leadingChampion = getTournamentEntrant(leadingChampionId);
  return {
    eventsTracked,
    playerTitles,
    playerRunnerUps,
    titleRate: eventsTracked ? Math.round((playerTitles / eventsTracked) * 100) : 0,
    leadingChampion: leadingChampion ? leadingChampion.name : '—',
    leadingChampionCount
  };
}
function renderTournamentStatistics() {
  const stats = getTournamentStatistics();
  const values = {
    events: stats.eventsTracked,
    titles: stats.playerTitles,
    runnerUps: stats.playerRunnerUps,
    rate: stats.eventsTracked ? stats.titleRate + '%' : '—',
    leader: stats.leadingChampion === '—' ? '—' : stats.leadingChampion + ' · ' + stats.leadingChampionCount
  };
  Object.entries(values).forEach(([key, value]) => {
    const element = document.querySelector('[data-tournament-stat="' + key + '"]');
    if (element) element.textContent = value;
  });
}
function updateTournamentUI() {
  if (!tournamentSetup) return;
  if (tournamentState && tournamentState.completed) archiveTournamentState(tournamentState);
  renderTournamentBracket();
  renderTournamentHistory();
  renderTournamentStatistics();
  const latestChampion = tournamentHistory.length
    ? getTournamentEntrant(tournamentHistory[0].championId)
    : null;
  if (tournamentChampionCard && tournamentChampionName) {
    tournamentChampionName.textContent = latestChampion ? latestChampion.name : 'NO CHAMPION YET';
    tournamentChampionCard.hidden = !latestChampion;
  }
  if (tournamentSetupStatus) {
    if (tournamentState && tournamentState.completed) {
      const champion = getTournamentEntrant(tournamentState.championId);
      tournamentSetupStatus.textContent = champion
        ? champion.name + ' won the last tournament. Start a new event to compete for the championship.'
        : 'The last tournament is complete. Start a new event to compete for the championship.';
    } else if (tournamentState) {
      const match = tournamentState.rounds[tournamentState.roundIndex][0];
      const opponent = getTournamentEntrant(match.entries[1]);
      tournamentSetupStatus.textContent = TOURNAMENT_ROUND_NAMES[tournamentState.roundIndex]
        + ' RESUME · Your next opponent is ' + (opponent ? opponent.name : 'TBD') + '.';
    } else {
      tournamentSetupStatus.textContent = 'Win the quarterfinal, semifinal, and championship final to claim the title. CPU matches are simulated.';
    }
  }
  if (startButton && selectedGameMode === 'tournament') {
    startButton.textContent = tournamentState && !tournamentState.completed
      ? 'RESUME TOURNAMENT'
      : 'START TOURNAMENT';
  }
}
function updateGameModeUI() {
  const isTournament = selectedGameMode === 'tournament';
  gameModeButtons.forEach((button) => {
    const selected = button.dataset.gameMode === selectedGameMode;
    button.classList.toggle('is-selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  if (opponentSelectPanel) opponentSelectPanel.hidden = isTournament;
  if (tournamentSetup) tournamentSetup.hidden = !isTournament;
  if (startButton && !isTournament) startButton.textContent = 'START QUICK MATCH';
  updateTournamentUI();
}
function resetMatchState() {
  thunder.position.set(-1.35, 0.66, 0.7);
  titan.position.set(1.35, 0.66, -0.7);
  thunder.rotation.set(0, Math.atan2(titan.position.x - thunder.position.x, titan.position.z - thunder.position.z), 0);
  titan.rotation.set(0, Math.atan2(thunder.position.x - titan.position.x, thunder.position.z - titan.position.z), 0);
  for (const wrestler of [thunder, titan]) {
    const parts = wrestler.userData.combatParts;
    parts.arms.forEach((arm) => { arm.rotation.set(0, 0, 0); });
    parts.legs.forEach((leg) => { leg.rotation.set(0, 0, 0); });
    wrestler.userData.hitReactTime = 0;
    wrestler.userData.hitFlash = 0;
    parts.primaryMaterial.emissiveIntensity = 0;
  }
  thunderHealth = playerHealth;
  titanHealth = playerHealth;
  thunderStamina = maxStamina;
  titanStamina = maxStamina;
  powerMeter = 0;
  playerBlocking = false;
  playerDodgeTime = 0;
  playerActionTime = 0;
  playerAction = '';
  playerAttackCooldown = 0;
  grabCooldown = 0;
  aiAttackCooldown = 1.15;
  aiState = 'approach';
  aiStateTime = 0;
  aiDecisionTime = 0.18;
  aiAttackType = '';
  aiStrafeDirection = 1;
  titanBlocking = false;
  titanDodgeTime = 0;
  titanKnockdown = 0;
  thunderKnockdown = 0;
  pinAttempt = null;
  aiPinAttempt = 0;
  aiPinDelay = 0;
  pinEscapeProgress = 0;
  resultShown = false;
  isPaused = false;
  keysDown.clear();
  joystick.active = false;
  joystick.pointerId = null;
  joystick.x = 0;
  joystick.z = 0;
  if (joystickKnob) joystickKnob.style.transform = 'translate(0px, 0px)';
  if (pinOverlay) pinOverlay.hidden = true;
  if (pinEscapeButton) pinEscapeButton.hidden = true;
  if (pauseOverlay) pauseOverlay.hidden = true;
  if (resultOverlay) resultOverlay.hidden = true;
  updateHealthUI();
  updateStaminaUI();
  updatePowerUI();
}
function prepareTournamentMatch() {
  if (!tournamentState || tournamentState.completed) return false;
  const match = tournamentState.rounds[tournamentState.roundIndex][0];
  if (!match || match.entries[0] !== TOURNAMENT_PLAYER_ID || !match.entries[1]) {
    announceCombat('TOURNAMENT SAVE INVALID — START A NEW TOURNAMENT');
    return false;
  }
  const opponent = getTournamentEntrant(match.entries[1]);
  if (!opponent || opponent.id === TOURNAMENT_PLAYER_ID) {
    announceCombat('TOURNAMENT OPPONENT UNAVAILABLE — START A NEW TOURNAMENT');
    return false;
  }
  configureTitanOpponent(opponent);
  resetMatchState();
  return true;
}
function recordTournamentOutcome(playerWon) {
  if (!tournamentState || tournamentState.completed) return null;
  const roundIndex = tournamentState.roundIndex;
  const match = tournamentState.rounds[roundIndex][0];
  if (!match || match.winnerId || match.entries[0] !== TOURNAMENT_PLAYER_ID || !match.entries[1]) return null;
  const opponentId = match.entries[1];
  match.winnerId = playerWon ? TOURNAMENT_PLAYER_ID : opponentId;
  if (playerWon && roundIndex < TOURNAMENT_ROUND_NAMES.length - 1) {
    tournamentState.roundIndex = roundIndex + 1;
    tournamentState.rounds[roundIndex + 1][0].entries[0] = TOURNAMENT_PLAYER_ID;
  } else if (playerWon) {
    tournamentState.completed = true;
    tournamentState.championId = TOURNAMENT_PLAYER_ID;
  } else {
    if (roundIndex === 0) {
      const semifinal = tournamentState.rounds[1][0];
      semifinal.entries[0] = opponentId;
      semifinal.winnerId = simulateTournamentWinner(...semifinal.entries);
      const final = tournamentState.rounds[2][0];
      final.entries[0] = semifinal.winnerId;
      final.winnerId = simulateTournamentWinner(...final.entries);
      tournamentState.championId = final.winnerId;
    } else if (roundIndex === 1) {
      const final = tournamentState.rounds[2][0];
      final.entries[0] = opponentId;
      final.winnerId = simulateTournamentWinner(...final.entries);
      tournamentState.championId = final.winnerId;
    } else {
      tournamentState.championId = opponentId;
    }
    tournamentState.completed = true;
  }
  if (tournamentState.completed) tournamentState.completedAt = Date.now();
  saveTournamentState();
  if (tournamentState.completed) archiveTournamentState(tournamentState);
  updateTournamentUI();
  return { roundIndex, playerWon, championId: tournamentState.championId };
}
function startNextTournamentRound() {
  if (!tournamentState || tournamentState.completed || !prepareTournamentMatch()) return;
  saveTournamentState();
  flushSaveStore().catch((error) => {
    console.error('Tournament progress could not be saved:', error);
  });
  if (resultOverlay) resultOverlay.hidden = true;
  if (startOverlay) startOverlay.hidden = true;
  if (pauseButton) pauseButton.disabled = false;
  if (tournamentNextButton) tournamentNextButton.hidden = true;
  if (resultRematchButton) resultRematchButton.hidden = false;
  matchStarted = true;
  if (playgamaBridge?.isCrazyGames) playgamaBridge.gameplayStart();
  playSound('ui-confirm');
  playgamaBridge?.platform.sendMessage('level_started').catch((error) => {
    console.warn('Platform level-started message failed:', error);
  });
  announceCombat(`${TOURNAMENT_ROUND_NAMES[tournamentState.roundIndex]} — ${selectedOpponent.name}`);
}

function updateHealthUI() {
  if (thunderHealthBar) thunderHealthBar.style.width = `${thunderHealth}%`;
  if (titanHealthBar) titanHealthBar.style.width = `${titanHealth}%`;
  if (thunderHealthText) thunderHealthText.textContent = `${thunderHealth} HP`;
  if (titanHealthText) titanHealthText.textContent = `${titanHealth} HP`;
}
function updateStaminaUI() {
  if (thunderStaminaBar) thunderStaminaBar.style.width = `${thunderStamina}%`;
  if (thunderStaminaText) thunderStaminaText.textContent = `${Math.round(thunderStamina)}%`;
  if (titanStaminaBar) titanStaminaBar.style.width = `${titanStamina}%`;
  if (titanStaminaText) titanStaminaText.textContent = `${Math.round(titanStamina)}%`;
}
function updatePowerUI() {
  if (thunderPowerBar) thunderPowerBar.style.width = `${powerMeter}%`;
  if (thunderPowerText) thunderPowerText.textContent = powerMeter >= maxPower ? 'SPECIAL READY' : `POWER ${Math.round(powerMeter)}%`;
  const specialButton = document.querySelector('[data-combat-action="special"]');
  if (specialButton) specialButton.disabled = powerMeter < maxPower || resultShown;
}
function xpNeededForLevel(level) {
  return 100 + (level - 1) * 50;
}
function getCareerRank() {
  return careerProgress.level >= 15 ? 'ELITE RIVAL'
    : careerProgress.level >= 10 ? 'VETERAN RIVAL'
    : careerProgress.level >= 5 ? 'PRO RIVAL'
    : 'ROOKIE RIVAL';
}
function updateOpponentSelectionUI() {
  document.querySelectorAll('[data-opponent]').forEach((button) => {
    const opponent=OPPONENTS.find((item)=>item.id===button.dataset.opponent);
    if (!opponent) return;
    const unlocked=careerProgress.level>=opponent.unlockLevel;
    button.disabled=!unlocked;
    button.classList.toggle('is-selected',opponent.id===selectedOpponent.id);
    button.classList.toggle('is-locked',!unlocked);
    const status=button.querySelector('[data-opponent-status]');
    if(status) status.textContent=unlocked?(opponent.id===selectedOpponent.id?'SELECTED':'UNLOCKED'):`LOCKED · LEVEL ${opponent.unlockLevel}`;
  });
  const rivalName=document.querySelector('[data-rival-name]');
  if(rivalName) rivalName.textContent=selectedOpponent.name;
  if(rivalRankLabel) rivalRankLabel.textContent=selectedOpponent.title;
}
function chooseOpponent(opponentId) {
  const opponent=OPPONENTS.find((item)=>item.id===opponentId);
  if(!opponent||careerProgress.level<opponent.unlockLevel||matchStarted) return;
  playSound('ui-select');
  configureTitanOpponent(opponent);
  try { setSaveItem('wrestlingArenaOpponent',opponent.id); }
  catch(error) { console.warn('Opponent selection could not be saved:',error); }
  updateOpponentSelectionUI();
  announceCombat(`${opponent.name} SELECTED`);
}
function updateArenaSelectionUI() {
  document.querySelectorAll('[data-arena]').forEach((button) => {
    const arena=ARENAS.find((item)=>item.id===button.dataset.arena);
    if(!arena) return;
    const unlocked=careerProgress.wins>=arena.unlockWins;
    button.disabled=!unlocked;
    button.classList.toggle('is-selected',arena.id===selectedArena.id);
    button.classList.toggle('is-locked',!unlocked);
    const status=button.querySelector('[data-arena-status]');
    if(status) status.textContent=unlocked?(arena.id===selectedArena.id?'SELECTED':'UNLOCKED'):`LOCKED · ${arena.unlockWins} WINS`;
  });
  const arenaName=document.querySelector('[data-current-arena]');
  if(arenaName) arenaName.textContent=selectedArena.name;
}
function chooseArena(arenaId) {
  const arena=ARENAS.find((item)=>item.id===arenaId);
  if(!arena||careerProgress.wins<arena.unlockWins||matchStarted) return;
  playSound('ui-select');
  try { setSaveItem('wrestlingArenaStage',arena.id); }
  catch(error) { console.warn('Arena selection could not be saved:',error); }
  applyArenaTheme(arena);
  updateArenaSelectionUI();
  announceCombat(`${arena.name} SELECTED`);
}
function updateCareerUI() {
  const needed = xpNeededForLevel(careerProgress.level);
  const progressPercent = careerProgress.level >= 20 ? 100 : Math.min(100, (careerProgress.xp / needed) * 100);
  if (careerLevelLabel) careerLevelLabel.textContent = `LVL ${careerProgress.level}`;
  if (careerXpLabel) careerXpLabel.textContent = careerProgress.level >= 20
    ? 'MAX LEVEL'
    : `${careerProgress.xp} / ${needed} XP`;
  if (careerXpFill) careerXpFill.style.width = `${progressPercent}%`;
  if (rivalRankLabel) rivalRankLabel.textContent = getCareerRank();
  document.querySelectorAll('[data-career-wins]').forEach((el) => { el.textContent = careerProgress.wins; });
  document.querySelectorAll('[data-career-losses]').forEach((el) => { el.textContent = careerProgress.losses; });
  document.querySelectorAll('[data-career-total-xp]').forEach((el) => { el.textContent = careerProgress.totalXp.toLocaleString(); });
  document.querySelectorAll('[data-career-streak]').forEach((el) => { el.textContent = careerProgress.currentStreak; });
  document.querySelectorAll('[data-career-best-streak]').forEach((el) => { el.textContent = careerProgress.bestStreak; });
  document.querySelectorAll('[data-career-rank]').forEach((el) => { el.textContent = getCareerRank(); });
  document.querySelectorAll('[data-career-level]').forEach((el) => { el.textContent = careerProgress.level; });
  updateOpponentSelectionUI();
  updateArenaSelectionUI();
}
function awardCareerXP(won) {
  let reward = won ? 100 : 35;
  let streakBonus = 0;
  if (won) {
    careerProgress.wins += 1;
    careerProgress.currentStreak += 1;
    careerProgress.bestStreak = Math.max(careerProgress.bestStreak, careerProgress.currentStreak);
    if (careerProgress.currentStreak === 3) streakBonus = 50;
    else if (careerProgress.currentStreak === 5) streakBonus = 100;
  } else {
    careerProgress.losses += 1;
    careerProgress.currentStreak = 0;
  }
  reward += streakBonus;
  careerProgress.xp += reward;
  careerProgress.totalXp += reward;
  let levelsGained = 0;
  while (careerProgress.level < 20 && careerProgress.xp >= xpNeededForLevel(careerProgress.level)) {
    careerProgress.xp -= xpNeededForLevel(careerProgress.level);
    careerProgress.level += 1;
    levelsGained += 1;
  }
  if (careerProgress.level >= 20) careerProgress.xp = 0;
  try {
    setSaveItem(CAREER_STORAGE_KEY, JSON.stringify(careerProgress));
  } catch (error) {
    console.warn('Career progress could not be saved:', error);
  }
  updateCareerUI();
  return { reward, levelsGained, streakBonus, currentStreak: careerProgress.currentStreak, bestStreak: careerProgress.bestStreak };
}
function addPower(amount) {
  powerMeter = Math.min(maxPower, powerMeter + amount);
  updatePowerUI();
  if (powerMeter >= maxPower) announceCombat('SPECIAL MOVE READY!');
}
function spendStamina(amount) {
  if (thunderStamina < amount) {
    announceCombat('LOW STAMINA — REST TO RECOVER');
    return false;
  }
  thunderStamina = Math.max(0, thunderStamina - amount);
  updateStaminaUI();
  return true;
}
function announceCombat(message) {
  if (combatMessage) combatMessage.textContent = message;
}
function knockTitanDown() {
  if (titanKnockdown > 0 || titanHealth <= 0) return;
  titanKnockdown = 4.2; aiState = 'recover'; aiStateTime = 4.2;
  announceCombat('TITAN IS DOWN! PRESS P TO PIN');
}
function knockThunderDown() {
  if (thunderKnockdown > 0 || thunderHealth <= 0) return;
  thunderKnockdown = 4.1; aiPinDelay = 0.65; pinEscapeProgress = 0;
  playerBlocking = false;
  announceCombat('THUNDER IS DOWN! TITAN IS MOVING IN');
}
function escapeAiPin() {
  if (aiPinAttempt <= 0 || resultShown) return;
  pinEscapeProgress++;
  if (pinCount) pinCount.textContent = `ESCAPE ${Math.min(100, pinEscapeProgress * 25)}%`;
  if (pinEscapeProgress >= 4) {
    aiPinAttempt = 0; thunderKnockdown = 0;
    if (pinOverlay) pinOverlay.hidden = true;
    if (pinEscapeButton) pinEscapeButton.hidden = true;
    announceCombat('KICKED OUT! KEEP FIGHTING');
    aiState = 'recover'; aiStateTime = 0.8;
  }
}
function titanDefendedAttack() {
  if (titanBlocking) {
    announceCombat('TITAN BLOCKED YOUR ATTACK');
    return true;
  }
  if (titanDodgeTime > 0) {
    announceCombat('TITAN DODGED YOUR ATTACK');
    return true;
  }
  return false;
}

function startPin() {
  if (pinAttempt || resultShown || titanKnockdown <= 0) return;
  if (thunder.position.distanceTo(titan.position) > 3.1) { announceCombat('MOVE CLOSER TO PIN'); return; }
  pinAttempt = 3.1;
  if (pinOverlay) pinOverlay.hidden = false;
  if (pinTitle) pinTitle.textContent = 'THUNDER GOES FOR THE PIN!';
  if (pinCount) pinCount.textContent = '1';
  announceCombat('PIN ATTEMPT! HOLD YOUR ADVANTAGE');
}
function applyHitReaction(target, attacker, knockback = 0.32) {
  const away = new THREE.Vector3(
    target.position.x - attacker.position.x,
    0,
    target.position.z - attacker.position.z
  ).normalize();
  if (away.lengthSq() < 0.001) away.set(1, 0, 0);
  target.position.addScaledVector(away, knockback);
  target.position.x = THREE.MathUtils.clamp(target.position.x, -arenaLimit, arenaLimit);
  target.position.z = THREE.MathUtils.clamp(target.position.z, -arenaLimit, arenaLimit);
  target.userData.hitReactTime = 0.34;
  target.userData.hitReactSide = Math.sign(attacker.position.x - target.position.x) || 1;
  target.userData.hitFlash = Math.max(target.userData.hitFlash || 0, 0.22 + knockback * 0.18);
}

function triggerPlayerAction(action) {
  if (resultShown) return;
  if (action === 'pin') {
    if (aiPinAttempt > 0) { escapeAiPin(); return; }
    if (pinAttempt) return;
    if (titanKnockdown <= 0) announceCombat('KNOCK TITAN DOWN BEFORE A PIN');
    else startPin();
    return;
  }
  if (action === 'block') {
    if (thunderStamina <= 0) { announceCombat('LOW STAMINA — REST TO RECOVER'); return; }
    playerBlocking = true;
    playerAction = 'block';
    playerActionTime = 0.18;
    announceCombat('BLOCKING');
    return;
  }
  if (action === 'dodge') {
    if (playerDodgeTime > 0 || playerAttackCooldown > 0 || !spendStamina(10)) return;
    playerDodgeTime = 0.42;
    playerAction = 'dodge';
    playerActionTime = 0.42;
    const away = new THREE.Vector3(thunder.position.x - titan.position.x, 0, thunder.position.z - titan.position.z).normalize();
    if (away.lengthSq() < 0.01) away.set(0, 0, 1);
    thunder.position.addScaledVector(away, 1.05);
    thunder.position.x = THREE.MathUtils.clamp(thunder.position.x, -arenaLimit, arenaLimit);
    thunder.position.z = THREE.MathUtils.clamp(thunder.position.z, -arenaLimit, arenaLimit);
    announceCombat('DODGE!');
    return;
  }
  if (action === 'special') {
    if (powerMeter < maxPower || playerAttackCooldown > 0) {
      announceCombat(powerMeter < maxPower ? 'BUILD POWER WITH SUCCESSFUL HITS' : 'WAIT FOR YOUR NEXT MOVE');
      return;
    }
    powerMeter = 0;
    updatePowerUI();
    playerAttackCooldown = 1.05;
    playerAction = 'special';
    playerActionTime = 0.62;
    const specialDistance = thunder.position.distanceTo(titan.position);
    if (specialDistance <= 3.15) {
      if (titanDefendedAttack()) return;
      titanHealth = Math.max(0, titanHealth - 32);
      playSound('kick-heavy');
      applyHitReaction(titan, thunder, 0.82);
      if (titanHealth > 0) knockTitanDown();
      const blastDirection = new THREE.Vector3(titan.position.x - thunder.position.x, 0, titan.position.z - thunder.position.z).normalize();
      if (blastDirection.lengthSq() < 0.01) blastDirection.set(0, 0, 1);
      titan.position.addScaledVector(blastDirection, 1.15);
      titan.position.x = THREE.MathUtils.clamp(titan.position.x, -arenaLimit, arenaLimit);
      titan.position.z = THREE.MathUtils.clamp(titan.position.z, -arenaLimit, arenaLimit);
      titan.userData.hitFlash = 0.5;
      thunder.userData.hitFlash = 0.28;
      announceCombat('THUNDER STRIKE! -32 HP');
      updateHealthUI();
      if (titanHealth <= 0) finishMatch('BLUE THUNDER WINS!');
    } else {
      announceCombat('SPECIAL MISSED — MOVE CLOSER');
    }
    return;
  }
  if (action === 'grab') {
    if (grabCooldown > 0 || !spendStamina(18)) return;
    grabCooldown = 1.25;
    playerAction = 'grab';
    playerActionTime = 0.38;
    const grabDistance = thunder.position.distanceTo(titan.position);
    if (grabDistance <= 2.65) {
      if (titanDefendedAttack()) return;
      titanHealth = Math.max(0, titanHealth - 18);
      playSound('throw-heavy');
      applyHitReaction(titan, thunder, 0.62);
      if (titanHealth > 0 && titanHealth <= 35) knockTitanDown();
      addPower(22);
      const throwDirection = new THREE.Vector3(titan.position.x - thunder.position.x, 0, titan.position.z - thunder.position.z).normalize();
      if (throwDirection.lengthSq() < 0.01) throwDirection.set(0, 0, 1);
      titan.position.addScaledVector(throwDirection, 0.72);
      titan.position.x = THREE.MathUtils.clamp(titan.position.x, -arenaLimit, arenaLimit);
      titan.position.z = THREE.MathUtils.clamp(titan.position.z, -arenaLimit, arenaLimit);
      titan.userData.hitFlash = 0.22;
      announceCombat('GRAB & THROW! -18 HP');
      updateHealthUI();
      if (titanHealth <= 0) finishMatch('BLUE THUNDER WINS!');
    } else {
      announceCombat('TOO FAR — MOVE CLOSER');
    }
    return;
  }
  if (!['punch', 'kick'].includes(action) || playerAttackCooldown > 0) return;
  if (!spendStamina(action === 'punch' ? 7 : 12)) return;
  playerAttackCooldown = action === 'punch' ? 0.48 : 0.78;
  playerAction = action;
  playerActionTime = 0.22;
  const distance = thunder.position.distanceTo(titan.position);
  if (distance <= (action === 'punch' ? 2.35 : 2.65)) {
    if (titanDefendedAttack()) return;
    const damage = action === 'punch' ? 9 : 14;
    titanHealth = Math.max(0, titanHealth - damage);
    playSound(action === 'punch'
      ? (Math.random() < 0.5 ? 'punch-1' : 'punch-2')
      : 'kick-heavy');
    applyHitReaction(titan, thunder, action === 'kick' ? 0.48 : 0.32);
    if (titanHealth > 0 && titanHealth <= 20) knockTitanDown();
    addPower(action === 'punch' ? 12 : 18);
    titan.userData.hitFlash = 0.16;
    announceCombat(action === 'punch' ? 'PUNCH CONNECTED!' : 'KICK CONNECTED!');
    updateHealthUI();
    if (titanHealth <= 0) finishMatch('BLUE THUNDER WINS!');
  } else {
    announceCombat('TOO FAR — MOVE CLOSER');
  }
}
function finishMatch(message) {
  if (resultShown) return;
  resultShown = true;
  if (playgamaBridge?.isCrazyGames) playgamaBridge.gameplayStop();
  pinAttempt = null;
  aiPinAttempt = 0;
  if (pinOverlay) pinOverlay.hidden = true;
  if (pinEscapeButton) pinEscapeButton.hidden = true;
  if (pauseOverlay) pauseOverlay.hidden = true;
  if (resultTitle) resultTitle.textContent = message;
  const playerWon = message.includes('BLUE THUNDER WINS');
  playSound(playerWon ? 'match-win' : 'match-loss');
  const tournamentOutcome = selectedGameMode === 'tournament' ? recordTournamentOutcome(playerWon) : null;
  const winsBeforeMatch = careerProgress.wins;
  const careerReward = awardCareerXP(playerWon);
  const newlyUnlockedArena = playerWon ? ARENAS.find((arena) => arena.unlockWins > winsBeforeMatch && arena.unlockWins <= careerProgress.wins) : null;
  let outcomeText = playerWon
    ? 'Blue Thunder claims the victory. The arena is yours!'
    : `${selectedOpponent.name} takes this match. Step back into the ring and keep training.`;
  let tournamentStatus = '';
  if (tournamentResultTrophy) tournamentResultTrophy.hidden = true;
  if (tournamentOutcome && tournamentState) {
    if (!tournamentState.completed) {
      const nextOpponent = getTournamentEntrant(tournamentState.rounds[tournamentState.roundIndex][0].entries[1]);
      resultTitle.textContent = `${TOURNAMENT_ROUND_NAMES[tournamentOutcome.roundIndex]} WON!`;
      tournamentStatus = `ADVANCED TO ${TOURNAMENT_ROUND_NAMES[tournamentOutcome.roundIndex + 1]} · NEXT OPPONENT: ${nextOpponent ? nextOpponent.name : 'TBD'}`;
      outcomeText = `Blue Thunder advances in the championship tournament. Your next opponent is ${nextOpponent ? nextOpponent.name : 'to be determined'}.`;
      if (tournamentNextButton) {
        tournamentNextButton.textContent = `NEXT: ${TOURNAMENT_ROUND_NAMES[tournamentOutcome.roundIndex + 1]}`;
        tournamentNextButton.hidden = false;
      }
    } else {
      const champion = getTournamentEntrant(tournamentState.championId);
      if (champion && tournamentResultTrophy && tournamentResultChampion) {
        tournamentResultChampion.textContent = champion.name;
        tournamentResultTrophy.classList.toggle('is-player-champion', playerWon);
        tournamentResultTrophy.hidden = false;
      }
      tournamentStatus = playerWon
        ? 'BLUE THUNDER HAS WON THE 8-WRESTLER CHAMPIONSHIP!'
        : `ELIMINATED IN ${TOURNAMENT_ROUND_NAMES[tournamentOutcome.roundIndex]} · CHAMPION: ${champion ? champion.name : 'UNKNOWN'}`;
      resultTitle.textContent = playerWon
        ? 'TOURNAMENT CHAMPION!'
        : `${champion ? champion.name : 'THE OPPONENT'} WINS THE TOURNAMENT`;
      outcomeText = playerWon
        ? 'Blue Thunder conquered all three rounds and is the tournament champion!'
        : `${selectedOpponent.name} defeated Blue Thunder. ${champion ? champion.name : 'The winner'} claimed the championship.`;
    }
    if (tournamentResultStatus) {
      tournamentResultStatus.textContent = tournamentStatus;
      tournamentResultStatus.hidden = false;
    }
  } else {
    if (tournamentNextButton) tournamentNextButton.hidden = true;
    if (tournamentResultStatus) tournamentResultStatus.hidden = true;
  }
  const levelText = careerReward.levelsGained > 0
    ? ` LEVEL UP! You are now level ${careerProgress.level}.`
    : '';
  const streakText = playerWon && careerReward.currentStreak >= 3
    ? ` ${careerReward.currentStreak}-WIN STREAK! +${careerReward.streakBonus} BONUS XP.`
    : !playerWon && careerReward.bestStreak > 0 ? ` Best streak: ${careerReward.bestStreak}.` : '';
  if (resultDescription) resultDescription.textContent =
    `${outcomeText} +${careerReward.reward} XP earned.${streakText}${levelText}${newlyUnlockedArena ? ` NEW ARENA UNLOCKED: ${newlyUnlockedArena.name}!` : ''}`;
  if (resultOverlay) resultOverlay.hidden = false;
  announceCombat(tournamentOutcome ? tournamentStatus : message);
  const resultMessage = playerWon ? 'level_completed' : 'level_failed';
  playgamaBridge?.platform.sendMessage(resultMessage).catch((error) => {
    console.warn(`Platform ${resultMessage} message failed:`, error);
  });
  const savePromise = flushSaveStore();
  savePromise.catch((error) => {
    console.error('Match progress could not be saved:', error);
  });
  if (playgamaBridge?.advertisement?.isInterstitialSupported) {
    const showInterstitial = () => {
      setGameAudioEnabled(false);
      return Promise.resolve()
        .then(() => playgamaBridge.advertisement.showInterstitial())
        .catch((error) => {
          console.warn('Platform interstitial request failed:', error);
        })
        .finally(() => setGameAudioEnabled(!document.hidden && !isPaused));
    };
    savePromise.then(showInterstitial, showInterstitial);
  }
  keysDown.clear();
  playerBlocking = false;
  if (pauseButton) pauseButton.disabled = true;
}
function beginAiAttack() {
  if (resultShown || titanHealth <= 0 || aiState === 'windup' || aiState === 'recover') return;
  const distance = thunder.position.distanceTo(titan.position);
  if (distance > 2.55 || titanStamina < 12) return;
  aiAttackType = Math.random() < 0.58 ? 'punch' : 'kick';
  const cost = aiAttackType === 'punch' ? 9 : 14;
  if (titanStamina < cost) { aiState = 'recover'; aiStateTime = 1.1; return; }
  titanStamina -= cost;
  aiState = 'windup';
  aiStateTime = aiAttackType === 'punch' ? 0.34 : 0.48;
  announceCombat(aiAttackType === 'punch' ? 'TITAN IS WINDING UP A PUNCH!' : 'TITAN IS PREPARING A KICK!');
}
function resolveAiAttack() {
  const distance = thunder.position.distanceTo(titan.position);
  const reach = aiAttackType === 'punch' ? 2.45 : 2.7;
  const baseDamage = aiAttackType === 'punch' ? 6 : 10;
  const rivalDamageScale = (1 + Math.min(0.45, (careerProgress.level - 1) * 0.035)) * selectedOpponent.damage;
  const damage = Math.round(baseDamage * rivalDamageScale);
  if (distance > reach) {
    announceCombat('TITAN MISSED!');
  } else if (playerBlocking) {
    announceCombat("BLOCKED TITAN'S ATTACK");
  } else if (playerDodgeTime > 0) {
    announceCombat("YOU EVADED TITAN'S ATTACK");
  } else {
    thunderHealth = Math.max(0, thunderHealth - damage);
    playSound('hit-impact');
    applyHitReaction(thunder, titan, aiAttackType === 'kick' ? 0.48 : 0.32);
    if (thunderHealth > 0 && thunderHealth <= 25) knockThunderDown();
    thunder.userData.hitFlash = 0.18;
    announceCombat(aiAttackType === 'punch' ? 'TITAN LANDS A PUNCH!' : 'TITAN LANDS A KICK!');
    updateHealthUI();
    if (thunderHealth <= 0) finishMatch('RED TITAN WINS!');
  }
  aiState = 'recover';
  aiStateTime = aiAttackType === 'punch' ? 0.62 : 0.82;
  aiAttackCooldown = 0.55 + Math.random() * 0.55;
  aiAttackType = '';
}
updateHealthUI();
updateStaminaUI();
updatePowerUI();
updateCareerUI();
updateGameModeUI();
gameModeButtons.forEach((button) => button.addEventListener('click', () => {
  selectedGameMode = button.dataset.gameMode === 'tournament' ? 'tournament' : 'quick';
  playSound('ui-select');
  updateGameModeUI();
}));
document.querySelectorAll('[data-opponent]').forEach((button) => button.addEventListener('click', () => chooseOpponent(button.dataset.opponent)));
document.querySelectorAll('[data-arena]').forEach((button) => button.addEventListener('click', () => chooseArena(button.dataset.arena)));
if (audioToggle) {
  audioToggle.addEventListener('click', () => {
    setMuted(!isMuted());
    updateAudioToggle();
    if (!isMuted()) playSound('ui-click');
  });
}

for (const button of combatButtons) {
  const action = button.dataset.combatAction;
  if (action === 'block') {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      triggerPlayerAction('block');
    });
    const releaseBlock = () => { playerBlocking = false; if (playerAction === 'block') playerAction = ''; };
    button.addEventListener('pointerup', releaseBlock);
    button.addEventListener('pointercancel', releaseBlock);
    button.addEventListener('lostpointercapture', releaseBlock);
  } else {
    button.addEventListener('pointerdown', (event) => { event.preventDefault(); triggerPlayerAction(action); });
  }
}

if (pinEscapeButton) pinEscapeButton.addEventListener('pointerdown', (event) => { event.preventDefault(); escapeAiPin(); });
if (pauseButton) pauseButton.addEventListener('click', () => {
  if (matchStarted && !resultShown) setPaused(!isPaused);
});
if (resumeButton) resumeButton.addEventListener('click', () => setPaused(false));
if (tournamentNextButton) tournamentNextButton.addEventListener('click', startNextTournamentRound);
restartButtons.forEach((button) => button.addEventListener('click', () => window.location.reload()));
const clock = new THREE.Clock();
function animate() {
  if (!matchStarted) {
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
    return;
  }
  if (isPaused) {
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
    return;
  }
  const delta = Math.min(clock.getDelta(), 0.04);
  const elapsed = clock.elapsedTime;
  const input = getPlayerInput();
  titanKnockdown = Math.max(0, titanKnockdown - delta);
  if (aiPinAttempt <= 0) thunderKnockdown = Math.max(0, thunderKnockdown - delta);
  if (pinAttempt !== null && !resultShown) {
    pinAttempt -= delta;
    if (pinCount) pinCount.textContent = String(Math.min(3, Math.floor((3.1 - pinAttempt) / 0.95) + 1));
    if (pinAttempt <= 0) { pinAttempt = null; if (pinOverlay) pinOverlay.hidden = true; finishMatch('BLUE THUNDER WINS BY PINFALL!'); }
  }
  if (thunderKnockdown > 0 && !resultShown && aiPinAttempt <= 0) {
    aiPinDelay = Math.max(0, aiPinDelay - delta);
    if (aiPinDelay <= 0 && thunder.position.distanceTo(titan.position) <= 3.25) {
      aiPinAttempt = 3.1; pinEscapeProgress = 0;
      if (pinOverlay) pinOverlay.hidden = false;
      if (pinTitle) pinTitle.textContent = 'TITAN GOES FOR THE PIN!';
      if (pinCount) pinCount.textContent = '1';
      if (pinEscapeButton) pinEscapeButton.hidden = false;
      announceCombat('YOU ARE PINNED! TAP ESCAPE OR PRESS P!');
    }
  }
  if (aiPinAttempt > 0 && !resultShown) {
    aiPinAttempt -= delta;
    if (pinCount) pinCount.textContent = `COUNT ${Math.min(3, Math.floor((3.1 - aiPinAttempt) / 0.95) + 1)}`;
    if (aiPinAttempt <= 0) {
      aiPinAttempt = 0; if (pinOverlay) pinOverlay.hidden = true;
      finishMatch('RED TITAN WINS BY PINFALL!');
    }
  }
  playerAttackCooldown = Math.max(0, playerAttackCooldown - delta);
  grabCooldown = Math.max(0, grabCooldown - delta);
  if (playerBlocking) {
    thunderStamina = Math.max(0, thunderStamina - 14 * delta);
    if (thunderStamina <= 0) {
      playerBlocking = false;
      if (playerAction === 'block') playerAction = '';
      announceCombat('EXHAUSTED — BLOCK RELEASED');
    }
  } else if (!resultShown) {
    thunderStamina = Math.min(maxStamina, thunderStamina + 9 * delta);
  }
  updateStaminaUI();
  playerActionTime = Math.max(0, playerActionTime - delta);
  playerDodgeTime = Math.max(0, playerDodgeTime - delta);
  thunder.userData.hitReactTime = Math.max(0, (thunder.userData.hitReactTime || 0) - delta);
  titan.userData.hitReactTime = Math.max(0, (titan.userData.hitReactTime || 0) - delta);
  if (playerActionTime <= 0 && playerAction !== 'block') playerAction = '';
  if (playerBlocking && !document.querySelector('[data-combat-action="block"]')?.matches(':active')) {
    // Keyboard block is released by keyup; touch block is released by pointerup.
  }
  aiAttackCooldown = Math.max(0, aiAttackCooldown - delta);
  aiDecisionTime -= delta;
  if (aiStateTime > 0) {
    aiStateTime = Math.max(0, aiStateTime - delta);
    if (aiState === 'windup' && aiStateTime <= 0) resolveAiAttack();
    else if ((aiState === 'recover' || aiState === 'block' || aiState === 'dodge') && aiStateTime <= 0) {
      aiState = 'approach';
      titanBlocking = false;
      titanDodgeTime = 0;
    }
  }
  if (aiDecisionTime <= 0 && !resultShown && aiState !== 'windup' && aiState !== 'recover') {
    aiDecisionTime = Math.max(0.075, (0.18 - (careerProgress.level - 1) * 0.004) / selectedOpponent.aggression) + Math.random() * 0.12;
    const distanceToPlayer = thunder.position.distanceTo(titan.position);
    const playerThreatening = ['punch', 'kick', 'grab', 'special'].includes(playerAction) && distanceToPlayer < 2.7;
    if (playerThreatening && Math.random() < 0.22 && titanStamina >= 10) {
      titanStamina -= 10;
      if (Math.random() < 0.55) {
        aiState = 'block';
        titanBlocking = true;
        aiStateTime = 0.38 + Math.random() * 0.2;
      } else {
        aiState = 'dodge';
        titanDodgeTime = 0.38;
        aiStateTime = 0.38;
        const evade = new THREE.Vector3(titan.position.x - thunder.position.x, 0, titan.position.z - thunder.position.z).normalize();
        const sideStep = new THREE.Vector3(-evade.z, 0, evade.x).multiplyScalar(aiStrafeDirection * 0.72);
        titan.position.add(sideStep);
        aiStrafeDirection *= -1;
      }
    } else if (titanStamina < 35) {
      aiState = 'recover';
      aiStateTime = 0.9;
    } else if (distanceToPlayer <= 2.55 && aiAttackCooldown <= 0) {
      beginAiAttack();
    } else if (distanceToPlayer > 2.55) {
      aiState = 'approach';
    } else {
      aiState = 'circle';
      if (Math.random() < 0.3) aiStrafeDirection *= -1;
    }
  }
  if (aiState === 'recover' && !resultShown) titanStamina = Math.min(100, titanStamina + 22 * delta);
  else if (aiState !== 'windup' && aiState !== 'block' && aiState !== 'dodge') titanStamina = Math.min(100, titanStamina + 5 * delta);

  if (input.moving && !resultShown && thunderKnockdown <= 0 && aiPinAttempt <= 0) {
    thunder.position.x += input.x * movementSpeed * delta;
    thunder.position.z += input.z * movementSpeed * delta;
  }
  thunder.position.x = THREE.MathUtils.clamp(thunder.position.x, -arenaLimit, arenaLimit);
  thunder.position.z = THREE.MathUtils.clamp(thunder.position.z, -arenaLimit, arenaLimit);

  // Titan uses a combat state machine: approach, circle, attack, defend and recover.
  aiDirection.set(thunder.position.x - titan.position.x, 0, thunder.position.z - titan.position.z);
  const distance = aiDirection.length();
  if (!resultShown && distance > 0.001 && titanKnockdown <= 0) {
    aiDirection.normalize();
    if (aiState === 'approach' && distance > 1.9) {
      const rivalSpeed = (1.75 + Math.min(0.45, (careerProgress.level - 1) * 0.025)) * selectedOpponent.speed;
      titan.position.addScaledVector(aiDirection, Math.min(rivalSpeed * delta, distance - 1.82));
    } else if (aiState === 'circle' && distance > 1.75 && distance < 3.0) {
      const tangent = new THREE.Vector3(-aiDirection.z, 0, aiDirection.x).multiplyScalar(aiStrafeDirection);
      titan.position.addScaledVector(tangent, 0.72 * delta);
      if (distance > 2.45) titan.position.addScaledVector(aiDirection, 0.65 * delta);
    } else if (aiState === 'circle' && distance >= 3.0) {
      aiState = 'approach';
    }
  }
  titan.position.x = THREE.MathUtils.clamp(titan.position.x, -arenaLimit, arenaLimit);
  titan.position.z = THREE.MathUtils.clamp(titan.position.z, -arenaLimit, arenaLimit);

  playerDirection.set(titan.position.x - thunder.position.x, 0, titan.position.z - thunder.position.z);
  if (playerDirection.lengthSq() > 0.001) thunder.rotation.y = Math.atan2(playerDirection.x, playerDirection.z);
  const playerParts = thunder.userData.combatParts;
  const titanParts = titan.userData.combatParts;
  titan.rotation.x = THREE.MathUtils.lerp(titan.rotation.x, titanKnockdown > 0 ? 1.35 : 0, 1 - Math.exp(-7 * delta));
  thunder.rotation.x = THREE.MathUtils.lerp(thunder.rotation.x, thunderKnockdown > 0 ? 1.35 : 0, 1 - Math.exp(-7 * delta));
  if (playerParts) {
    const activeAttack = playerAction === 'punch' || playerAction === 'kick' || playerAction === 'grab' || playerAction === 'special';
    const actionDuration = playerAction === 'special' ? 0.62 : playerAction === 'grab' ? 0.38 : 0.22;
    const actionProgress = activeAttack && playerActionTime > 0
      ? Math.sin(THREE.MathUtils.clamp(1 - playerActionTime / actionDuration, 0, 1) * Math.PI)
      : 0;
    const playerReact = Math.min(1, (thunder.userData.hitReactTime || 0) / 0.34);
    playerParts.arms[0].rotation.x = activeAttack
      ? (playerAction === 'kick' ? -0.35 : -1.15) * actionProgress - playerReact * 0.72
      : (playerBlocking ? -0.75 : -playerReact * 0.72);
    playerParts.arms[1].rotation.x = (playerAction === 'grab' || playerAction === 'special')
      ? -1.25 * actionProgress - playerReact * 0.72
      : (playerBlocking ? -0.75 : -playerReact * 0.72);
    playerParts.arms[0].rotation.y = activeAttack ? 0.18 * actionProgress : 0;
    playerParts.arms[1].rotation.y = activeAttack ? -0.12 * actionProgress : 0;
    playerParts.torso.rotation.x = (playerAction === 'dodge' && playerDodgeTime > 0 ? 0.28 : playerAction === 'kick' ? -0.16 * actionProgress : 0) + playerReact * 0.42;
    playerParts.torso.rotation.y = activeAttack ? 0.22 * actionProgress : thunder.userData.hitReactTime > 0 ? -0.16 * playerReact : 0;
    if (playerParts.legs) {
      playerParts.legs[0].rotation.x = playerAction === 'kick' ? -1.05 * actionProgress : 0;
      playerParts.legs[1].rotation.x = playerAction === 'kick' ? 0.2 * actionProgress : 0;
    }
    thunder.rotation.z = THREE.MathUtils.lerp(
      thunder.rotation.z,
      playerReact > 0 ? (thunder.userData.hitReactSide || 1) * 0.22 * playerReact : 0,
      1 - Math.exp(-12 * delta)
    );
  }
  if (titanParts) {
    const attacking = aiState === 'windup';
    const guarding = aiState === 'block';
    const rivalAttackProgress = attacking
      ? Math.sin(THREE.MathUtils.clamp(1 - aiStateTime / (aiAttackType === 'kick' ? 0.48 : 0.34), 0, 1) * Math.PI)
      : 0;
    const titanReact = Math.min(1, (titan.userData.hitReactTime || 0) / 0.34);
    titanParts.arms[0].rotation.x = attacking ? -1.05 * rivalAttackProgress - titanReact * 0.72 : guarding ? -0.82 : aiState === 'dodge' ? 0.35 : -titanReact * 0.72;
    titanParts.arms[1].rotation.x = attacking && aiAttackType === 'kick' ? -0.45 * rivalAttackProgress - titanReact * 0.72 : guarding ? -0.82 : -titanReact * 0.72;
    titanParts.torso.rotation.x = (aiState === 'dodge' ? 0.22 : attacking ? -0.12 * rivalAttackProgress : 0) + titanReact * 0.42;
    titanParts.torso.rotation.y = titan.userData.hitReactTime > 0 ? 0.16 * titanReact : 0;
    if (titanParts.legs) {
      titanParts.legs[0].rotation.x = attacking && aiAttackType === 'kick' ? -0.95 * rivalAttackProgress : 0;
      titanParts.legs[1].rotation.x = attacking && aiAttackType === 'kick' ? 0.18 * rivalAttackProgress : 0;
    }
    titan.rotation.z = THREE.MathUtils.lerp(
      titan.rotation.z,
      titanReact > 0 ? (titan.userData.hitReactSide || 1) * 0.22 * titanReact : 0,
      1 - Math.exp(-12 * delta)
    );
  }
  if (titanParts && titan.userData.hitFlash > 0) {
    titan.userData.hitFlash = Math.max(0, titan.userData.hitFlash - delta);
    titanParts.primaryMaterial.emissive.setHex(0x66101a);
    titanParts.primaryMaterial.emissiveIntensity = titan.userData.hitFlash > 0 ? 0.8 : 0;
  } else if (titanParts) {
    titanParts.primaryMaterial.emissiveIntensity = 0;
  }
  if (thunder.userData.hitFlash > 0) {
    thunder.userData.hitFlash = Math.max(0, thunder.userData.hitFlash - delta);
    playerParts.primaryMaterial.emissive.setHex(0x163f80);
    playerParts.primaryMaterial.emissiveIntensity = thunder.userData.hitFlash > 0 ? 0.8 : 0;
  } else if (playerParts) {
    playerParts.primaryMaterial.emissiveIntensity = 0;
  }
  aiDirection.set(thunder.position.x - titan.position.x, 0, thunder.position.z - titan.position.z);
  if (aiDirection.lengthSq() > 0.001) titan.rotation.y = Math.atan2(aiDirection.x, aiDirection.z);

  // Follow the action while keeping both wrestlers and most of the ring in frame.
  cameraTarget.set(
    (thunder.position.x + titan.position.x) * 0.5,
    1.6,
    (thunder.position.z + titan.position.z) * 0.5
  );
  const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
  const followDistance = aspect < 0.72 ? 23 : aspect < 1.15 ? 18 : 15.5;
  const desiredCamera = new THREE.Vector3(cameraTarget.x + followDistance * 0.62, followDistance * 0.58, cameraTarget.z + followDistance * 0.82);
  camera.position.lerp(desiredCamera, 1 - Math.exp(-3.2 * delta));
  camera.lookAt(cameraTarget);

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / Math.max(height, 1);

  camera.aspect = aspect;
  // Reframe the whole ring for portrait phones, tablets, and wide desktop screens.
  if (aspect < 0.72) {
    camera.position.set(0, 11.5, 21);
  } else if (aspect < 1.15) {
    camera.position.set(8.5, 9.5, 16.5);
  } else {
    camera.position.set(10, 8.5, 13);
  }
  camera.lookAt(0, 2.0, 0);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  renderer.setPixelRatio(getRenderPixelRatio());
}

// Apply the correct camera framing on the first frame as well as after rotation.
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', resize);
playgamaBridge?.device.on(playgamaBridge.EVENT_NAME.ORIENTATION_STATE_CHANGED, resize);
playgamaBridge?.device.on(playgamaBridge.EVENT_NAME.SCREEN_SIZE_CHANGED, resize);

loading?.classList.add('hidden');
window.setTimeout(() => loading?.remove(), 500);

console.info('Wrestling Arena: 3D prototype initialized', { scene, camera, renderer, wrestlers: [thunder, titan] });