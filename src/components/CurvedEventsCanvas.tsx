import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";
import * as THREE from "three";

export interface CurvedCardState {
  x: number; // pixel offset from stage center X
  y: number; // pixel offset from stage center Y (positive up)
  width: number;
  height: number;
  rotation: number; // radians
  bend: number; // pixel vertical arch (+ convex up, - concave down)
  skewY: number; // subtle perspective edge taper in px
  opacity: number;
}

export interface CurvedEventsCanvasHandle {
  render: (cards: CurvedCardState[]) => void;
}

interface CurvedEventsCanvasProps {
  images: string[];
  onReady?: (ready: boolean) => void;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uBend;
  uniform float uSkewY;
  uniform float uWidth;
  uniform float uHeight;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float nx = uv.x * 2.0 - 1.0; // -1..+1 across card width
    float ny = uv.y * 2.0 - 1.0; // -1..+1 across card height

    // Convert pixel displacements into local unit-plane space (-0.5..+0.5)
    // because mesh.scale applies (uWidth, uHeight, 1) inside modelViewMatrix!
    float invW = 1.0 / max(1.0, uWidth);
    float invH = 1.0 / max(1.0, uHeight);

    // Exact cylindrical bow matching anubi.io: flat at rest, arched while sweeping horizontally
    float archPx = (1.0 - nx * nx) * uBend;
    pos.y += archPx * (0.88 + 0.12 * ny) * invH;

    // Subtle edge perspective taper along horizontal motion
    pos.y += nx * ny * uSkewY * 0.45 * invH;
    pos.x += (1.0 - ny * ny) * (uSkewY * 0.18) * invW;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D tMap;
  uniform float uOpacity;
  uniform vec2 uCoverScale;
  varying vec2 vUv;

  void main() {
    // Crisp object-fit: cover UV crop without stretching
    vec2 uv = (vUv - 0.5) * uCoverScale + 0.5;
    vec4 color = texture2D(tMap, clamp(uv, 0.0, 1.0));
    gl_FragColor = vec4(color.rgb, uOpacity);
  }
`;

export const CurvedEventsCanvas = forwardRef<CurvedEventsCanvasHandle, CurvedEventsCanvasProps>(
  function CurvedEventsCanvas({ images, onReady }, ref) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const meshesRef = useRef<THREE.Mesh[]>([]);
    const texturesRef = useRef<Array<{ tex: THREE.Texture; aspect: number }>>([]);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
    const sizeRef = useRef({ w: 1440, h: 900 });

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        });
      } catch {
        onReady?.(false);
        return;
      }

      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      sizeRef.current = { w, h };

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      renderer.setClearColor(0x000000, 0);
      // Match JPEG sRGB directly with zero shader gamma shift
      renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
      host.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      const camera = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, -500, 500);
      camera.position.z = 100;
      cameraRef.current = camera;

      const geo = new THREE.PlaneGeometry(1, 1, 32, 16);
      const loader = new THREE.TextureLoader();

      const fallback = new THREE.DataTexture(new Uint8Array([182, 158, 134, 0]), 1, 1, THREE.RGBAFormat);
      fallback.needsUpdate = true;

      const meshes: THREE.Mesh[] = [];
      const texEntries: Array<{ tex: THREE.Texture; aspect: number }> = [];
      let loadedCount = 0;

      images.forEach((src, i) => {
        const entry = { tex: fallback as THREE.Texture, aspect: 16 / 9 };
        texEntries[i] = entry;

        const mat = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            tMap: { value: fallback },
            uBend: { value: 0 },
            uSkewY: { value: 0 },
            uWidth: { value: 700 },
            uHeight: { value: 400 },
            uOpacity: { value: 0 },
            uCoverScale: { value: new THREE.Vector2(1, 1) },
          },
        });

        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        scene.add(mesh);
        meshes.push(mesh);

        loader.load(
          src,
          (tex) => {
            tex.colorSpace = THREE.NoColorSpace;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = true;
            tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            tex.needsUpdate = true;
            const img = tex.image as HTMLImageElement;
            const aspect = img && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 16 / 9;
            entry.tex = tex;
            entry.aspect = aspect;
            mat.uniforms.tMap.value = tex;
            loadedCount += 1;
            if (loadedCount === 1) onReady?.(true);
          },
          undefined,
          () => {
            loadedCount += 1;
          }
        );
      });

      meshesRef.current = meshes;
      texturesRef.current = texEntries;

      const handleResize = () => {
        const nw = host.clientWidth || window.innerWidth;
        const nh = host.clientHeight || window.innerHeight;
        sizeRef.current = { w: nw, h: nh };
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(nw, nh);
        camera.left = -nw / 2;
        camera.right = nw / 2;
        camera.top = nh / 2;
        camera.bottom = -nh / 2;
        camera.updateProjectionMatrix();
      };

      const ro = new ResizeObserver(handleResize);
      ro.observe(host);

      return () => {
        ro.disconnect();
        onReady?.(false);
        geo.dispose();
        meshes.forEach((m) => (m.material as THREE.Material).dispose());
        texEntries.forEach((e) => {
          if (e.tex !== fallback) e.tex.dispose();
        });
        fallback.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === host) {
          host.removeChild(renderer.domElement);
        }
        rendererRef.current = null;
      };
    }, [images, onReady]);

    useImperativeHandle(ref, () => ({
      render(cards: CurvedCardState[]) {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const camera = cameraRef.current;
        if (!renderer || !scene || !camera) return;

        const { w } = sizeRef.current;
        const meshes = meshesRef.current;
        const texEntries = texturesRef.current;

        for (let i = 0; i < meshes.length; i++) {
          const mesh = meshes[i];
          const state = cards[i];
          if (!state || state.opacity <= 0.005 || Math.abs(state.x) > w * 1.35) {
            mesh.visible = false;
            continue;
          }
          mesh.visible = true;
          mesh.position.set(state.x, state.y, i * 0.1);
          mesh.rotation.set(0, 0, state.rotation);
          mesh.scale.set(state.width, state.height, 1);

          const mat = mesh.material as THREE.ShaderMaterial;
          mat.uniforms.uBend.value = state.bend;
          mat.uniforms.uSkewY.value = state.skewY;
          mat.uniforms.uWidth.value = state.width;
          mat.uniforms.uHeight.value = state.height;
          mat.uniforms.uOpacity.value = state.opacity;

          const cardAspect = state.width / Math.max(1, state.height);
          const imgAspect = texEntries[i]?.aspect ?? 16 / 9;
          if (cardAspect > imgAspect) {
            mat.uniforms.uCoverScale.value.set(1, imgAspect / cardAspect);
          } else {
            mat.uniforms.uCoverScale.value.set(cardAspect / imgAspect, 1);
          }
        }

        renderer.render(scene, camera);
      },
    }));

    return <div ref={hostRef} className="events-canvas-layer" aria-hidden="true" />;
  }
);
