import * as THREE from 'three';

export type LabPreset = 'terrain' | 'wave' | 'lattice';

export interface LabSceneParams {
  frequency?: number;
  elevation?: number;
  speed?: number;
  preset?: LabPreset;
}

export interface LabSceneController {
  setParams: (params: LabSceneParams) => void;
  destroy: () => void;
}

const LAB_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uFrequency;
  uniform float uElevation;
  uniform float uPresetMode;
  uniform vec2 uPointer;

  varying float vElevation;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.55;
    for (int i = 0; i < 4; i++) {
      val += amp * (noise(p) * 2.0 - 1.0);
      p *= 2.03;
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    vec2 p = pos.xy * (0.28 * uFrequency);
    float ptrDist = length(uv - (uPointer * 0.5 + 0.5));
    float ptrLift = exp(-ptrDist * 5.2) * 0.42;

    float terrainH = fbm(p + vec2(uTime * 0.16, uTime * 0.1));
    float waveH = sin(p.x * 2.2 + uTime * 1.1) * cos(p.y * 1.9 - uTime * 0.85) * 0.85;
    float latticeH = (abs(sin(p.x * 2.8 + uTime * 0.6)) + abs(cos(p.y * 2.8 - uTime * 0.6)) - 1.0) * 0.65;

    float h = terrainH;
    if (uPresetMode > 0.5 && uPresetMode < 1.5) {
      h = waveH;
    } else if (uPresetMode >= 1.5) {
      h = latticeH;
    }

    float z = (h + ptrLift) * uElevation;
    pos.z += z;
    vElevation = z;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const LAB_FRAGMENT_SHADER = /* glsl */ `
  uniform float uElevation;
  uniform float uPresetMode;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    float normH = clamp(vElevation / max(0.25, uElevation) * 0.5 + 0.5, 0.0, 1.0);

    vec3 lowSlate = vec3(0.059, 0.078, 0.114);
    vec3 midCobalt = vec3(0.07, 0.25, 0.68);
    vec3 brightCobalt = vec3(0.30, 0.51, 1.0);
    vec3 crestSilver = vec3(0.82, 0.89, 0.99);

    vec3 color = mix(lowSlate, midCobalt, smoothstep(0.15, 0.68, normH));
    color = mix(color, brightCobalt, smoothstep(0.55, 0.92, normH));

    // Precision topographic contour lines
    float contourDensity = uPresetMode >= 1.5 ? 12.0 : 8.0;
    float contour = abs(fract(vElevation * contourDensity) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.065, contour);
    color = mix(color, crestSilver, line * 0.36);

    // Subtle edge vignette into #0F141D stage ground
    float edgeX = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
    float edgeY = smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.82, 1.0, vUv.y));
    float mask = edgeX * edgeY;
    color = mix(lowSlate, color, mask);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function initLabScene(canvas: HTMLCanvasElement): LabSceneController {
  let renderer: THREE.WebGLRenderer;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return {
      setParams: () => {},
      destroy: () => {},
    };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor('#0F141D', 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 40);
  camera.position.set(0, -3.9, 4.1);
  camera.lookAt(0, 0.2, 0);

  const geometry = new THREE.PlaneGeometry(11.5, 7.5, 110, 72);
  const uniforms = {
    uTime: { value: 0 },
    uFrequency: { value: 1.5 },
    uElevation: { value: 0.95 },
    uPresetMode: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: LAB_VERTEX_SHADER,
    fragmentShader: LAB_FRAGMENT_SHADER,
    wireframe: false,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -0.18;
  scene.add(mesh);

  // Secondary wireframe overlay for architectural depth
  const wireMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: LAB_VERTEX_SHADER,
    fragmentShader: /* glsl */ `
      void main() {
        gl_FragColor = vec4(0.42, 0.64, 1.0, 0.11);
      }
    `,
    wireframe: true,
    transparent: true,
  });
  const wireMesh = new THREE.Mesh(geometry, wireMat);
  wireMesh.position.z = 0.008;
  wireMesh.rotation.x = -0.18;
  scene.add(wireMesh);

  let speed = 1.0;
  let isInView = true;
  let isDestroyed = false;
  let rafId = 0;

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  const targetPointer = new THREE.Vector2(0, 0);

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
    if (reducedMotion) renderer.render(scene, camera);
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
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    targetPointer.set(nx, ny);
  };

  const onPointerLeave = () => {
    targetPointer.set(0, 0);
  };

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', onPointerLeave);

  let lastTime = performance.now();
  const tick = (now: number) => {
    if (isDestroyed || !isInView || reducedMotion) {
      rafId = 0;
      return;
    }

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    uniforms.uTime.value += dt * speed;
    uniforms.uPointer.value.lerp(targetPointer, 1 - Math.exp(-6 * dt));

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);
  };

  const onReducedChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    if (reducedMotion) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      renderer.render(scene, camera);
    } else if (isInView && !rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  };
  reducedMotionQuery.addEventListener('change', onReducedChange);

  if (reducedMotion) {
    renderer.render(scene, camera);
  } else {
    rafId = requestAnimationFrame(tick);
  }

  return {
    setParams: (params: LabSceneParams) => {
      if (typeof params.frequency === 'number') uniforms.uFrequency.value = params.frequency;
      if (typeof params.elevation === 'number') uniforms.uElevation.value = params.elevation;
      if (typeof params.speed === 'number') speed = params.speed;
      if (params.preset) {
        uniforms.uPresetMode.value =
          params.preset === 'terrain' ? 0 : params.preset === 'wave' ? 1 : 2;
      }
      if (reducedMotion) {
        renderer.render(scene, camera);
      }
    },
    destroy: () => {
      isDestroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      reducedMotionQuery.removeEventListener('change', onReducedChange);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      geometry.dispose();
      material.dispose();
      wireMat.dispose();
      renderer.dispose();
    },
  };
}
