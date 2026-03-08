/**
 * scene.js
 * Three.js 3D Knowledge Graph — glowing particle nodes + link edges
 * with auto-rotation and a pulsing "AI processing" effect.
 */

(function () {
    // ── Config ──
    const NODE_COUNT = 120;
    const LINK_DISTANCE = 3.2;
    const SPHERE_RADIUS = 8;
    const ROTATION_SPEED = 0.0008;
    const PULSE_DURATION = 1800; // ms

    // ── Scene Setup ──
    const container = document.getElementById('graph-container');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 0, 20);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // ── Groups ──
    const graphGroup = new THREE.Group();
    scene.add(graphGroup);

    // ── Generate Node Positions ──
    const positions = [];
    for (let i = 0; i < NODE_COUNT; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const r = SPHERE_RADIUS * Math.cbrt(Math.random());
        positions.push(new THREE.Vector3(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi)
        ));
    }

    // ── Nodes (Points) ──
    const nodeGeometry = new THREE.BufferGeometry();
    const nodePositions = new Float32Array(NODE_COUNT * 3);
    const nodeSizes = new Float32Array(NODE_COUNT);
    const nodeColors = new Float32Array(NODE_COUNT * 3);

    const cyanColor = new THREE.Color(0x00f2ff);
    const goldColor = new THREE.Color(0xffd700);
    const whiteColor = new THREE.Color(0xffffff);

    for (let i = 0; i < NODE_COUNT; i++) {
        nodePositions[i * 3] = positions[i].x;
        nodePositions[i * 3 + 1] = positions[i].y;
        nodePositions[i * 3 + 2] = positions[i].z;
        nodeSizes[i] = 2.5 + Math.random() * 3.5;

        // 70% cyan, 20% gold, 10% white
        const r = Math.random();
        const color = r < 0.7 ? cyanColor : r < 0.9 ? goldColor : whiteColor;
        nodeColors[i * 3] = color.r;
        nodeColors[i * 3 + 1] = color.g;
        nodeColors[i * 3 + 2] = color.b;
    }

    nodeGeometry.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    nodeGeometry.setAttribute('size', new THREE.BufferAttribute(nodeSizes, 1));
    nodeGeometry.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));

    const nodeVertexShader = `
    attribute float size;
    attribute vec3 color;
    varying vec3 vColor;
    uniform float uPulse;
    void main() {
      vColor = color;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * (1.0 + uPulse * 0.8) * (300.0 / -mvPosition.z);
      gl_Position = projectionMatrix * mvPosition;
    }
  `;

    const nodeFragmentShader = `
    varying vec3 vColor;
    uniform float uPulse;
    void main() {
      float d = length(gl_PointCoord - vec2(0.5));
      if (d > 0.5) discard;
      float glow = smoothstep(0.5, 0.0, d);
      float coreGlow = smoothstep(0.25, 0.0, d);
      vec3 finalColor = vColor * (glow * 0.6 + coreGlow * 0.6);
      float alpha = glow * (0.7 + uPulse * 0.3);
      gl_FragColor = vec4(finalColor, alpha);
    }
  `;

    const nodeMaterial = new THREE.ShaderMaterial({
        uniforms: { uPulse: { value: 0.0 } },
        vertexShader: nodeVertexShader,
        fragmentShader: nodeFragmentShader,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
    });

    const nodesMesh = new THREE.Points(nodeGeometry, nodeMaterial);
    graphGroup.add(nodesMesh);

    // ── Edges (Lines connecting nearby nodes) ──
    const edgeVertices = [];
    let edgeCount = 0;
    for (let i = 0; i < NODE_COUNT; i++) {
        for (let j = i + 1; j < NODE_COUNT; j++) {
            const dist = positions[i].distanceTo(positions[j]);
            if (dist < LINK_DISTANCE) {
                edgeVertices.push(positions[i].x, positions[i].y, positions[i].z);
                edgeVertices.push(positions[j].x, positions[j].y, positions[j].z);
                edgeCount++;
            }
        }
    }

    const edgeGeometry = new THREE.BufferGeometry();
    edgeGeometry.setAttribute('position', new THREE.Float32BufferAttribute(edgeVertices, 3));
    const edgeMaterial = new THREE.LineBasicMaterial({
        color: 0x00f2ff,
        transparent: true,
        opacity: 0.07,
        depthWrite: false,
    });
    const edgesMesh = new THREE.LineSegments(edgeGeometry, edgeMaterial);
    graphGroup.add(edgesMesh);

    // ── Pulse Ring (expand on AI processing) ──
    const ringGeometry = new THREE.RingGeometry(0.1, 0.3, 64);
    const ringMaterial = new THREE.MeshBasicMaterial({
        color: 0x00f2ff,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(ringGeometry, ringMaterial);
    scene.add(pulseRing);

    // ── Update Stats ──
    const nodeCountEl = document.getElementById('node-count');
    const edgeCountEl = document.getElementById('edge-count');
    const fpsEl = document.getElementById('fps-counter');
    if (nodeCountEl) nodeCountEl.textContent = `NODES: ${NODE_COUNT}`;
    if (edgeCountEl) edgeCountEl.textContent = `EDGES: ${edgeCount}`;

    // ── Pulse State ──
    let isPulsing = false;
    let pulseStartTime = 0;

    // ── Animation Loop ──
    let lastTime = performance.now();
    let frameCount = 0;
    let fps = 0;

    function animate() {
        requestAnimationFrame(animate);

        // FPS counter
        frameCount++;
        const now = performance.now();
        if (now - lastTime >= 1000) {
            fps = frameCount;
            frameCount = 0;
            lastTime = now;
            if (fpsEl) fpsEl.textContent = `FPS: ${fps}`;
        }

        // Auto-rotate
        graphGroup.rotation.y += ROTATION_SPEED;
        graphGroup.rotation.x += ROTATION_SPEED * 0.3;

        // Pulse animation
        if (isPulsing) {
            const elapsed = now - pulseStartTime;
            const t = Math.min(elapsed / PULSE_DURATION, 1.0);
            const ease = 1 - Math.pow(1 - t, 3); // ease-out cubic

            nodeMaterial.uniforms.uPulse.value = 1.0 - ease;
            edgeMaterial.opacity = 0.07 + (1 - ease) * 0.15;

            // Expanding ring
            const ringScale = 1 + ease * 18;
            pulseRing.scale.set(ringScale, ringScale, 1);
            ringMaterial.opacity = (1 - ease) * 0.35;

            if (t >= 1.0) {
                isPulsing = false;
                nodeMaterial.uniforms.uPulse.value = 0.0;
                edgeMaterial.opacity = 0.07;
                ringMaterial.opacity = 0.0;
            }
        }

        renderer.render(scene, camera);
    }

    animate();

    // ── Resize ──
    window.addEventListener('resize', () => {
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    });

    // ── Expose pulse trigger globally ──
    window.triggerPulse = function () {
        isPulsing = true;
        pulseStartTime = performance.now();
    };
})();
