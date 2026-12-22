import * as THREE from 'three';
import './style.css';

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

function createWrestler(primaryColor, secondaryColor, x, z) {
  const group = new THREE.Group();
  const primary = new THREE.MeshStandardMaterial({ color: primaryColor, roughness: 0.48, metalness: 0.08 });
  const secondary = new THREE.MeshStandardMaterial({ color: secondaryColor, roughness: 0.55 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xb98262, roughness: 0.8 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.48, 0.78, 5, 10), primary);
  torso.position.y = 1.75;
  torso.castShadow = true;
  group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), skin);
  head.position.y = 2.62;
  head.castShadow = true;
  group.add(head);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.16, 12), secondary);
  belt.position.y = 1.27;
  group.add(belt);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.58, 4, 8), skin);
    arm.position.set(side * 0.62, 1.86, 0);
    arm.rotation.z = side * -0.22;
    arm.castShadow = true;
    group.add(arm);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.58, 4, 8), secondary);
    leg.position.set(side * 0.23, 0.55, 0);
    leg.castShadow = true;
    group.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.48), darkMat);
    boot.position.set(side * 0.23, 0.13, 0.08);
    group.add(boot);
  }
  group.position.set(x, 0.66, z);
  group.lookAt(0, 0.66, 0);
  scene.add(group);
  return group;
}
const thunder = createWrestler(0x1976ff, 0x102b64, -1.35, 0.7);
const titan = createWrestler(0xd9364d, 0x601728, 1.35, -0.7);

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
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    event.preventDefault();
    keysDown.add(key);
  }
});
window.addEventListener('keyup', (event) => keysDown.delete(event.key.toLowerCase()));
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

const clock = new THREE.Clock();
function animate() {
  const delta = Math.min(clock.getDelta(), 0.04);
  const elapsed = clock.elapsedTime;
  const input = getPlayerInput();

  if (input.moving) {
    thunder.position.x += input.x * movementSpeed * delta;
    thunder.position.z += input.z * movementSpeed * delta;
  }
  thunder.position.x = THREE.MathUtils.clamp(thunder.position.x, -arenaLimit, arenaLimit);
  thunder.position.z = THREE.MathUtils.clamp(thunder.position.z, -arenaLimit, arenaLimit);

  // Titan closes the distance but leaves room for future combat interactions.
  aiDirection.set(thunder.position.x - titan.position.x, 0, thunder.position.z - titan.position.z);
  const distance = aiDirection.length();
  if (distance > 1.65) {
    aiDirection.normalize();
    titan.position.addScaledVector(aiDirection, Math.min(1.35 * delta, distance - 1.65));
  }

  playerDirection.set(titan.position.x - thunder.position.x, 0, titan.position.z - thunder.position.z);
  if (playerDirection.lengthSq() > 0.001) thunder.rotation.y = Math.atan2(playerDirection.x, playerDirection.z);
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

loading?.classList.add('hidden');
window.setTimeout(() => loading?.remove(), 500);

console.info('Wrestling Arena: 3D prototype initialized', { scene, camera, renderer, wrestlers: [thunder, titan] });