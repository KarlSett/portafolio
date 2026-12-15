export type ProjectCategory = 'web' | 'rust' | 'unity';

export type ProjectVisualVariant =
  | 'webgl-lattice'
  | 'rust-wasm'
  | 'unity-frustum'
  | 'nextjs-telemetry'
  | 'univalle-graph';

export interface ProjectItem {
  id: string;
  title: string;
  year: string;
  category: ProjectCategory;
  categoryLabel: string;
  summary: string;
  challenge: string;
  solution: string;
  highlights: string[];
  stack: string[];
  featured?: boolean;
  visualVariant: ProjectVisualVariant;
  repoUrl?: string;
  demoUrl?: string;
}

export interface CapabilityItem {
  id: string;
  name: string;
  shortTag: string;
  headline: string;
  description: string;
  tools: string[];
  fileName: string;
  language: string;
  snippet: string;
}

export interface ProfileData {
  name: string;
  shortName: string;
  role: string;
  university: string;
  degree: string;
  email: string;
  availabilityNote: string;
  socials: {
    label: string;
    href: string;
    handle: string;
  }[];
}

export const PROFILE: ProfileData = {
  name: 'Carlos Peralta',
  shortName: 'C. Peralta',
  role: 'Desarrollador Web, Sistemas & Gráficos 3D',
  university: 'Univalle',
  degree: 'Ingeniería en Sistemas Informáticos',
  email: 'contacto@carlosperalta.dev',
  availabilityNote: 'Disponible para prácticas, proyectos web a medida y colaboraciones técnicas.',
  socials: [
    {
      label: 'GitHub',
      href: 'https://github.com/carlosperalta',
      handle: 'github.com/carlosperalta',
    },
    {
      label: 'LinkedIn',
      href: 'https://linkedin.com/in/carlosperalta',
      handle: 'in/carlosperalta',
    },
    {
      label: 'X / Twitter',
      href: 'https://x.com/carlosperalta',
      handle: '@carlosperalta',
    },
  ],
};

export const PROJECTS: ProjectItem[] = [
  {
    id: 'kinetix-atlas',
    title: 'Kinetix Atlas 3D',
    year: '2026',
    category: 'web',
    categoryLabel: 'Astro · Three.js · GLSL',
    summary:
      'Motor expositivo en navegador que combina arquitectura editorial estática en Astro con escenas WebGL instanciadas y shaders propios a 60 fps.',
    challenge:
      'Renderizar piezas paramétricas complejas con iluminación física sin penalizar el tiempo de carga inicial ni bloquear el hilo principal en dispositivos móviles.',
    solution:
      'Hidratación selectiva sobre un lienzo WebGL desacoplado, entorno de iluminación procedimental con PMREMGenerator y pausa automática vía IntersectionObserver.',
    highlights: [
      'Entorno PBR generado en runtime sin descargas de mapas HDR externos',
      'Física de rotación con amortiguación por resorte para arrastre táctil y ratón',
      'Bundle ligero con carga diferida del contexto WebGL fuera de pantalla',
    ],
    stack: ['Astro', 'TypeScript', 'Three.js', 'GLSL', 'Tailwind CSS'],
    featured: true,
    visualVariant: 'webgl-lattice',
    repoUrl: 'https://github.com/carlosperalta',
    demoUrl: '#lab',
  },
  {
    id: 'ferrum-mesh',
    title: 'Ferrum Mesh Studio',
    year: '2026',
    category: 'rust',
    categoryLabel: 'Rust · WebAssembly',
    summary:
      'Procesador geométrico compilado a WebAssembly para simplificar mallas 3D y validar topología directamente en el cliente.',
    challenge:
      'Evitar envíos pesados al servidor al inspeccionar modelos STL/OBJ antes de llevarlos a motores en tiempo real como Unity.',
    solution:
      'Implementación en Rust de estructuras half-edge sin asignaciones redundantes, expuesta al navegador mediante wasm-bindgen con buffers compartidos.',
    highlights: [
      'Cálculo determinista de normales y detección de aristas abiertas en memoria lineal',
      'Transferencia directa de Float32Array hacia WebGL sin serialización JSON',
      'Pruebas unitarias nativas sobre casos degenerados de triangulación',
    ],
    stack: ['Rust', 'WebAssembly', 'wasm-bindgen', 'WebGL', 'TypeScript'],
    visualVariant: 'rust-wasm',
    repoUrl: 'https://github.com/carlosperalta',
  },
  {
    id: 'solaris-urbandrift',
    title: 'Solaris Frustum & Shaders',
    year: '2025',
    category: 'unity',
    categoryLabel: 'Unity · C# · HLSL',
    summary:
      'Prototipo de iluminación estilizada y herramientas de cámara cinemática en Unity URP orientado a escenas arquitectónicas interactivas.',
    challenge:
      'Mantener una lectura nítida de siluetas y profundidad en escenarios con iluminación contrastada sin saturar el ancho de banda de postprocesado.',
    solution:
      'Renderer Feature personalizado en URP combinando detección de normales y profundidad en un solo pase HLSL junto con controladores de cámara en C#.',
    highlights: [
      'Custom ScriptableRenderPass integrado en Universal Render Pipeline',
      'Sistema de transiciones de cámara con interpolación cúbica configurable',
      'Inspector en editor para ajustar umbrales de contorno en tiempo real',
    ],
    stack: ['Unity', 'C#', 'HLSL', 'URP', 'Shader Graph'],
    visualVariant: 'unity-frustum',
    repoUrl: 'https://github.com/carlosperalta',
  },
  {
    id: 'pulse-next-ops',
    title: 'Pulse Telemetry Console',
    year: '2025',
    category: 'web',
    categoryLabel: 'Next.js · App Router',
    summary:
      'Panel operativo full-stack para monitorear despliegues, latencias de API y registros estructurados con actualización incremental.',
    challenge:
      'Permitir filtrado instantáneo sobre miles de eventos sin provocar saltos de diseño ni re-renderizados costosos en tablas interactivas.',
    solution:
      'Arquitectura híbrida con Server Components para el estado inicial, streaming parcial y estado sincronizado en URL con tipado estricto.',
    highlights: [
      'Consultas parametrizadas con validación de esquema de extremo a extremo',
      'Navegación completa por teclado y estados vacíos/error explícitos',
      'Tipografía tabular para lectura comparativa de latencias y códigos HTTP',
    ],
    stack: ['Next.js', 'React', 'TypeScript', 'PostgreSQL', 'Tailwind CSS'],
    visualVariant: 'nextjs-telemetry',
    repoUrl: 'https://github.com/carlosperalta',
  },
  {
    id: 'univalle-scheduler',
    title: 'Grafos & Horarios Univalle',
    year: '2025',
    category: 'rust',
    categoryLabel: 'Rust · Next.js',
    summary:
      'Explorador de prerrequisitos curriculares y simulador de carga académica construido con algoritmos de grafos dirigidos acíclicos.',
    challenge:
      'Detectar conflictos de horarios y rutas críticas de materias en planes de estudio con decenas de dependencias cruzadas.',
    solution:
      'Motor de ordenamiento topológico y backtracking acotado en Rust conectado a una interfaz limpia de inspección visual en Next.js.',
    highlights: [
      'Resolución de combinaciones válidas sin solapamientos en milisegundos',
      'Visualización clara de cadenas de prerrequisitos y materias habilitadas',
      'Diseño pensado para consulta rápida desde teléfono o escritorio',
    ],
    stack: ['Rust', 'Next.js', 'TypeScript', 'Algoritmos DAG', 'SVG'],
    visualVariant: 'univalle-graph',
    repoUrl: 'https://github.com/carlosperalta',
  },
];

export const CAPABILITIES: CapabilityItem[] = [
  {
    id: 'astro',
    name: 'Astro & Web de Alto Rendimiento',
    shortTag: 'Arquitectura Web',
    headline: 'Sitios rápidos, editoriales y sin JavaScript innecesario.',
    description:
      'Diseño e implemento experiencias web con Astro y Tailwind CSS priorizando carga inmediata, tipografía cuidada, accesibilidad real y microinteracciones medidas que se sienten precisas.',
    tools: ['Astro 6', 'Tailwind CSS v4', 'TypeScript', 'View Transitions', 'WebGL Islands'],
    fileName: 'hero-island.astro',
    language: 'astro',
    snippet: `---
import { projects } from "../data/portfolio";
const featured = projects.filter((p) => p.featured);
---

<section aria-labelledby="work-heading" class="grid gap-12">
  <h2 id="work-heading" class="font-display text-4xl tracking-tight">
    Proyectos seleccionados
  </h2>
  <canvas id="hero-canvas" class="h-full w-full" />
</section>`,
  },
  {
    id: 'nextjs',
    name: 'Next.js & Aplicaciones Full-Stack',
    shortTag: 'Producto Digital',
    headline: 'Aplicaciones web reactivas con datos tipados de principio a fin.',
    description:
      'Construyo plataformas con App Router, Server Actions y modelos relacionales claros. Me enfoco en flujos predecibles, validación rigurosa y transiciones de estado limpias sin fricción visual.',
    tools: ['Next.js App Router', 'React', 'PostgreSQL', 'REST / RPC', 'Auth & Caching'],
    fileName: 'telemetry.route.ts',
    language: 'ts',
    snippet: `export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const service = searchParams.get("service") ?? "core";

  const metrics = await queryLatencyWindow({
    service,
    windowMinutes: 15,
  });

  return Response.json({ service, samples: metrics });
}`,
  },
  {
    id: 'rust',
    name: 'Rust, Sistemas & WebAssembly',
    shortTag: 'Bajo Nivel',
    headline: 'Código seguro en memoria para cómputo, herramientas CLI y WASM.',
    description:
      'Desde Ingeniería en Sistemas en Univalle aplico estructuras de datos, concurrencia y diseño modular en Rust para resolver procesamiento pesado tanto en terminal como compilado al navegador.',
    tools: ['Rust', 'Cargo', 'WebAssembly', 'Serde', 'Estructuras de Datos'],
    fileName: 'mesh_validate.rs',
    language: 'rust',
    snippet: `pub fn compute_face_normal(a: [f32; 3], b: [f32; 3], c: [f32; 3]) -> [f32; 3] {
    let ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    let ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];

    let nx = ab[1] * ac[2] - ab[2] * ac[1];
    let ny = ab[2] * ac[0] - ab[0] * ac[2];
    let nz = ab[0] * ac[1] - ab[1] * ac[0];
    let len = (nx * nx + ny * ny + nz * nz).sqrt().max(1e-6);

    [nx / len, ny / len, nz / len]
}`,
  },
  {
    id: 'unity',
    name: 'Unity, Three.js & Gráficos 3D',
    shortTag: 'Tiempo Real',
    headline: 'Experiencias interactivas en 3D con shaders y física controlada.',
    description:
      'Combino programación en C# dentro de Unity con Three.js y GLSL en la web para crear escenas que responden al usuario con fluidez, buena lectura espacial e iluminación intencional.',
    tools: ['Unity + C#', 'Three.js', 'GLSL / HLSL', 'URP Render Passes', 'Álgebra Lineal'],
    fileName: 'contour_field.frag',
    language: 'glsl',
    snippet: `varying float vElevation;
varying vec3 vNormal;

void main() {
  float contour = abs(fract(vElevation * 6.0) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.08, contour);
  vec3 valley = vec3(0.058, 0.078, 0.114);
  vec3 cobalt = vec3(0.18, 0.45, 1.0);

  vec3 color = mix(valley, cobalt, clamp(vElevation * 0.7 + 0.35, 0.0, 1.0));
  color = mix(color, vec3(0.75, 0.85, 1.0), line * 0.42);
  gl_FragColor = vec4(color, 1.0);
}`,
  },
];

export const ENGINEERING_LEDGER = [
  {
    label: 'Formación',
    value: 'Ingeniería en Sistemas Informáticos — Univalle',
  },
  {
    label: 'Especialidad principal',
    value: 'Arquitectura Web (Astro / Next.js) & Gráficos Interactivos (Three.js / Unity)',
  },
  {
    label: 'Base técnica',
    value: 'Rust, TypeScript, C#, shaders GLSL/HLSL y diseño de interfaces',
  },
  {
    label: 'Criterio de trabajo',
    value: 'Rendimiento medible, código mantenible y cero adornos gratuitos',
  },
];
