/**
 * scene.js
 * KSP Cinematic Data Core 3D Visualization
 */

// Colors
const COLOR_CYAN = 0x00f2ff;
const COLOR_GOLD = 0xFFD700;
const COLOR_NAVY = 0x001f3f;
const COLOR_ALERT = 0xff4500;

// State
let isAlert = false;
let colorLerpProgress = 1.0;
let currentCoreColor = new THREE.Color(COLOR_CYAN);
let currentRing1Color = new THREE.Color(COLOR_GOLD);
let currentRing2Color = new THREE.Color(COLOR_NAVY);
let currentRing3Color = new THREE.Color(COLOR_GOLD);

let baseRotationSpeed = 0.005;
let currentRotationSpeed = baseRotationSpeed;
let targetRotationSpeed = baseRotationSpeed;

// Init
const container = document.getElementById('graph-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
camera.position.z = 12;

const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// ── Core (Icosahedron) ──
const coreGeo = new THREE.IcosahedronGeometry(1.5, 1);
const coreMat = new THREE.MeshBasicMaterial({
    color: currentCoreColor,
    wireframe: true,
    transparent: true,
    opacity: 0.8
});
const core = new THREE.Mesh(coreGeo, coreMat);
scene.add(core);

// ── Rings (Torus) ──
function createRing(radius, tube, color) {
    const geo = new THREE.TorusGeometry(radius, tube, 16, 100);
    const mat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.4,
        wireframe: true
    });
    return new THREE.Mesh(geo, mat);
}

const ring1 = createRing(2.5, 0.05, currentRing1Color);
ring1.rotation.x = Math.PI / 3;
scene.add(ring1);

const ring2 = createRing(3.2, 0.03, currentRing2Color);
ring2.rotation.y = Math.PI / 4;
scene.add(ring2);

const ring3 = createRing(4.0, 0.08, currentRing3Color);
ring3.rotation.x = -Math.PI / 6;
ring3.rotation.y = Math.PI / 8;
scene.add(ring3);

// ── Particles (Data Field) ──
const particleCount = 400;
const posArray = new Float32Array(particleCount * 3);
for (let i = 0; i < particleCount * 3; i++) {
    // Spread in a large area
    posArray[i] = (Math.random() - 0.5) * 20;
}
const particlesGeo = new THREE.BufferGeometry();
particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const particlesMat = new THREE.PointsMaterial({
    size: 0.05,
    color: COLOR_CYAN,
    transparent: true,
    opacity: 0.5,
    blending: THREE.AdditiveBlending
});
const particleField = new THREE.Points(particlesGeo, particlesMat);
scene.add(particleField);


// ── Animation Loop ──
let time = 0;
function animate() {
    requestAnimationFrame(animate);
    time += 0.01;

    // Smooth speed transition
    currentRotationSpeed += (targetRotationSpeed - currentRotationSpeed) * 0.05;

    // Core breathing
    const scale = 1.0 + Math.sin(time * 2) * 0.05;
    core.scale.set(scale, scale, scale);
    core.rotation.y += currentRotationSpeed * 0.5;
    core.rotation.x += currentRotationSpeed * 0.2;

    // Rings rotation
    ring1.rotation.z -= currentRotationSpeed * 1.5;
    ring2.rotation.x += currentRotationSpeed * 1.2;
    ring3.rotation.y -= currentRotationSpeed;

    // Particles slow rotation
    particleField.rotation.y += currentRotationSpeed * 0.1;

    // Color transition interpolation
    if (colorLerpProgress < 1.0) {
        colorLerpProgress += 0.02;

        const targetCore = new THREE.Color(isAlert ? COLOR_ALERT : COLOR_CYAN);
        coreMat.color.lerpColors(currentCoreColor, targetCore, colorLerpProgress);

        const targetR1 = new THREE.Color(isAlert ? COLOR_ALERT : COLOR_GOLD);
        ring1.material.color.lerpColors(currentRing1Color, targetR1, colorLerpProgress);

        const targetR2 = new THREE.Color(isAlert ? COLOR_ALERT : COLOR_NAVY);
        ring2.material.color.lerpColors(currentRing2Color, targetR2, colorLerpProgress);

        const targetR3 = new THREE.Color(isAlert ? COLOR_ALERT : COLOR_GOLD);
        ring3.material.color.lerpColors(currentRing3Color, targetR3, colorLerpProgress);
    }

    renderer.render(scene, camera);
}
animate();

// ── Event Listeners ──
window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
});

window.addEventListener('api_loading', () => {
    isAlert = true;
    colorLerpProgress = 0.0;
    currentCoreColor.copy(coreMat.color);
    currentRing1Color.copy(ring1.material.color);
    currentRing2Color.copy(ring2.material.color);
    currentRing3Color.copy(ring3.material.color);
    targetRotationSpeed = baseRotationSpeed * 4.0;
});

window.addEventListener('api_idle', () => {
    isAlert = false;
    colorLerpProgress = 0.0;
    currentCoreColor.copy(coreMat.color);
    currentRing1Color.copy(ring1.material.color);
    currentRing2Color.copy(ring2.material.color);
    currentRing3Color.copy(ring3.material.color);
    targetRotationSpeed = baseRotationSpeed;
});
