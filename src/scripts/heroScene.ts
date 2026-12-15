import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type HeroRenderMode = 'solid' | 'wireframe' | 'shader';

export interface HeroTelemetry {
  fps: number;
  triangles: number;
  pointerX: number;
  pointerY: number;
  webglReady: boolean;
}

export interface HeroSceneController {
  setMode: (mode: HeroRenderMode) => void;
  triggerImpulse: () => void;
  destroy: () => void;
}

export interface HeroSceneOptions {
  onTelemetry?: (data: HeroTelemetry) => void;
  onFallback?: () => void;
}

const HERO_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uImpulse;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDisplacement;

  float gyroid(vec3 p) {
    return dot(sin(p), cos(p.yzx));
  }

  void main() {
    vec3 pos = position;
    float wave = gyroid(pos * 2.1 + vec3(uTime * 0.55, uTime * 0.35, -uTime * 0.42));
    float disp = wave * (0.075 + uImpulse * 0.14);
    pos += normal * disp;

    vDisplacement = disp;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const HERO_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uImpulse;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vDisplacement;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.35);

    vec3 deepSlate = vec3(0.06, 0.09, 0.16);
    vec3 cobalt = vec3(0.0, 0.28, 1.0);
    vec3 silver = vec3(0.84, 0.89, 0.98);

    float band = smoothstep(-0.08, 0.09, vDisplacement);
    vec3 base = mix(deepSlate, cobalt, band * 0.85 + 0.15);
    vec3 rim = mix(cobalt * 1.15, silver, 0.55);

    float contour = 1.0 - smoothstep(0.0, 0.035, abs(fract(vDisplacement * 14.0 + uTime * 0.15) - 0.5));
    vec3 color = mix(base, rim, clamp(fresnel + uImpulse * 0.25, 0.0, 1.0));
    color += vec3(0.32, 0.55, 1.0) * contour * 0.28;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function initHeroScene(
  canvas: HTMLCanvasElement,
  options: HeroSceneOptions = {}
): HeroSceneController {
  let renderer: THREE.WebGLRenderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    options.onFallback?.();
    return {
      setMode: () => {},
      triggerImpulse: () => {},
      destroy: () => {},
    };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 0.15, 5.4);

  // Studio environment via PMREM + RoomEnvironment (zero external assets)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  roomEnv.dispose();
  pmrem.dispose();

  // Key, fill, and cobalt rim lighting
  const hemiLight = new THREE.HemisphereLight(0xf6f8fc, 0x1b2436, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
  keyLight.position.set(4.5, 5.5, 4.0);
  scene.add(keyLight);

  const cobaltRim = new THREE.DirectionalLight(0x1f64ff, 2.4);
  cobaltRim.position.set(-4.5, -2.5, -2.5);
  scene.add(cobaltRim);

  // Root sculptural rig
  const rig = new THREE.Group();
  scene.add(rig);

  // Subdivided icosahedron carved with mathematical facets for clean physical highlights
  const coreGeo = new THREE.IcosahedronGeometry(1.18, 4);
  const posAttr = coreGeo.attributes.position;
  const basePositions = new Float32Array(posAttr.array.length);
  const v = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    v.fromBufferAttribute(posAttr, i);
    const n =
      Math.sin(v.x * 3.1) * Math.cos(v.y * 3.1) * Math.sin(v.z * 3.1) * 0.11 +
      Math.cos((v.x + v.y - v.z) * 2.3) * 0.05;
    v.normalize().multiplyScalar(1.16 + n);
    posAttr.setXYZ(i, v.x, v.y, v.z);
    basePositions[i * 3] = v.x;
    basePositions[i * 3 + 1] = v.y;
    basePositions[i * 3 + 2] = v.z;
  }
  coreGeo.computeVertexNormals();

  // Mode 1: Solid brushed titanium
  const solidMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D8E0EB'),
    metalness: 0.84,
    roughness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.25,
  });

  // Mode 2: Precision CAD wireframe + vertex points
  const wireMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#0047FF'),
    wireframe: true,
    transparent: true,
    opacity: 0.56,
  });

  const pointsMaterial = new THREE.PointsMaterial({
    color: new THREE.Color('#0E1116'),
    size: 0.028,
    sizeAttenuation: true,
  });

  // Mode 3: Custom GLSL Shader
  const shaderUniforms = {
    uTime: { value: 0 },
    uImpulse: { value: 0 },
  };

  const shaderMaterial = new THREE.ShaderMaterial({
    uniforms: shaderUniforms,
    vertexShader: HERO_VERTEX_SHADER,
    fragmentShader: HERO_FRAGMENT_SHADER,
  });

  const coreMesh = new THREE.Mesh(coreGeo, solidMaterial);
  const corePoints = new THREE.Points(coreGeo, pointsMaterial);
  corePoints.visible = false;
  rig.add(coreMesh, corePoints);

  // Inner architectural cobalt core visible in wireframe mode
  const innerGeo = new THREE.OctahedronGeometry(0.62, 0);
  const innerMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0047FF'),
    roughness: 0.28,
    metalness: 0.45,
  });
  const innerCore = new THREE.Mesh(innerGeo, innerMat);
  innerCore.visible = false;
  rig.add(innerCore);

  // Instanced orbital lattice ticks around the sculpture
  const tickCount = 36;
  const tickGeo = new THREE.BoxGeometry(0.024, 0.085, 0.024);
  const tickMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0047FF'),
    roughness: 0.3,
    metalness: 0.65,
  });
  const orbitalTicks = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < tickCount; i++) {
    const angle = (i / tickCount) * Math.PI * 2;
    const radius = 1.72;
    dummy.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
    dummy.rotation.set(0, -angle, Math.PI * 0.5);
    const scale = i % 3 === 0 ? 1.45 : 0.78;
    dummy.scale.set(1, scale, 1);
    dummy.updateMatrix();
    orbitalTicks.setMatrixAt(i, dummy.matrix);
  }
  orbitalTicks.instanceMatrix.needsUpdate = true;

  const ringGroup = new THREE.Group();
  ringGroup.rotation.set(Math.PI * 0.16, 0, -Math.PI * 0.12);
  ringGroup.add(orbitalTicks);

  // Thin secondary precision ring
  const torusGeo = new THREE.TorusGeometry(1.72, 0.008, 8, 96);
  const torusMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#0E1116'),
    transparent: true,
    opacity: 0.22,
  });
  const torusRing = new THREE.Mesh(torusGeo, torusMat);
  torusRing.rotation.x = Math.PI * 0.5;
  ringGroup.add(torusRing);
  rig.add(ringGroup);

  const triangleCount = Math.round(
    (coreGeo.index ? coreGeo.index.count : coreGeo.attributes.position.count) / 3 +
      tickCount * 12 +
      (torusGeo.index ? torusGeo.index.count : 0) / 3
  );

  // State & spring physics
  let currentMode: HeroRenderMode = 'solid';
  let isInView = true;
  let isDestroyed = false;
  let rafId = 0;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  let targetTiltX = 0.18;
  let targetTiltY = -0.25;
  let currentTiltX = 0.18;
  let currentTiltY = -0.25;
  let pointerNormX = 0;
  let pointerNormY = 0;

  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let dragSpinY = 0;
  let dragSpinX = 0;
  let impulse = 0;

  const setSize = () => {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  setSize();

  const resizeObserver = new ResizeObserver(() => {
    setSize();
    if (reducedMotion) {
      renderer.render(scene, camera);
    }
  });
  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isInView = entries[0]?.isIntersecting ?? true;
      if (isInView && !rafId && !isDestroyed && !reducedMotion) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(canvas);

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointerNormX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    pointerNormY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;

    if (isDragging) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      dragSpinY += dx * 0.008;
      dragSpinX += dy * 0.006;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    } else {
      targetTiltY = pointerNormX * 0.42;
      targetTiltX = -pointerNormY * 0.32 + 0.16;
    }
  };

  const onPointerDown = (e: PointerEvent) => {
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    impulse = Math.min(1, impulse + 0.85);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!isDragging) return;
    isDragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };

  const onPointerLeave = () => {
    targetTiltX = 0.16;
    targetTiltY = -0.22;
    pointerNormX = 0;
    pointerNormY = 0;
  };

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);

  const setMode = (mode: HeroRenderMode) => {
    currentMode = mode;
    corePoints.visible = mode === 'wireframe';
    innerCore.visible = mode === 'wireframe';

    if (mode === 'solid') {
      coreMesh.material = solidMaterial;
    } else if (mode === 'wireframe') {
      coreMesh.material = wireMaterial;
    } else {
      coreMesh.material = shaderMaterial;
    }

    impulse = Math.min(1, impulse + 0.65);

    if (reducedMotion) {
      renderer.render(scene, camera);
    }
  };

  const triggerImpulse = () => {
    impulse = 1.0;
    if (reducedMotion) {
      renderer.render(scene, camera);
    }
  };

  // Frame loop with honest smoothed FPS reporting
  let lastTime = performance.now();
  let elapsed = 0;
  let fpsAccumulator = 0;
  let frameCounter = 0;

  const emitTelemetry = (fps: number) => {
    options.onTelemetry?.({
      fps,
      triangles: triangleCount,
      pointerX: Number(pointerNormX.toFixed(2)),
      pointerY: Number(pointerNormY.toFixed(2)),
      webglReady: true,
    });
  };

  emitTelemetry(reducedMotion ? 0 : 60);

  const tick = (now: number) => {
    if (isDestroyed || !isInView || reducedMotion) {
      rafId = 0;
      return;
    }

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    // Smooth FPS meter every 500ms
    fpsAccumulator += dt;
    frameCounter += 1;
    if (fpsAccumulator >= 0.5) {
      const fps = Math.round(frameCounter / fpsAccumulator);
      emitTelemetry(fps);
      fpsAccumulator = 0;
      frameCounter = 0;
    }

    // Spring-damped follow + drag inertia
    const spring = 1 - Math.exp(-6.5 * dt);
    currentTiltX += (targetTiltX - currentTiltX) * spring;
    currentTiltY += (targetTiltY - currentTiltY) * spring;

    dragSpinY *= Math.exp(-3.4 * dt);
    dragSpinX *= Math.exp(-3.4 * dt);
    impulse *= Math.exp(-3.8 * dt);

    rig.rotation.y += dt * 0.24 + dragSpinY;
    rig.rotation.x = THREE.MathUtils.clamp(currentTiltX + dragSpinX, -0.75, 0.75);
    rig.rotation.z = currentTiltY * 0.18;

    ringGroup.rotation.y = -elapsed * 0.34;
    innerCore.rotation.y = elapsed * 0.7;
    innerCore.rotation.x = elapsed * 0.45;

    const impulseScale = 1 + impulse * 0.035;
    coreMesh.scale.setScalar(impulseScale);

    shaderUniforms.uTime.value = elapsed;
    shaderUniforms.uImpulse.value = impulse;

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  };

  const onReducedMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      rig.rotation.set(0.2, 0.45, -0.06);
      renderer.render(scene, camera);
      emitTelemetry(0);
    } else if (isInView && !rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };
  reducedMotionQuery.addEventListener('change', onReducedMotionChange);

  if (reducedMotion) {
    rig.rotation.set(0.2, 0.45, -0.06);
    renderer.render(scene, camera);
  } else {
    rafId = requestAnimationFrame(tick);
  }

  return {
    setMode,
    triggerImpulse,
    destroy: () => {
      isDestroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);

      coreGeo.dispose();
      innerGeo.dispose();
      tickGeo.dispose();
      torusGeo.dispose();
      solidMaterial.dispose();
      wireMaterial.dispose();
      pointsMaterial.dispose();
      shaderMaterial.dispose();
      innerMat.dispose();
      tickMat.dispose();
      torusMat.dispose();
      envTarget.dispose();
      renderer.dispose();
    },
  };
}
