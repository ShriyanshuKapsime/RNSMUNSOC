import * as THREE from "three";
import {
  FLOWMAP_FRAGMENT_SHADER,
  FLOWMAP_VERTEX_SHADER,
  RELIEF_FRAGMENT_SHADER,
  RELIEF_VERTEX_SHADER,
} from "./chamberShaders";

export type ChamberPageId = "assembly" | "security" | "secretariat";

export class ReliefFieldEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.Camera;
  private quadGeo: THREE.PlaneGeometry;

  private flowScene: THREE.Scene;
  private flowMat: THREE.ShaderMaterial;
  private flowTargets: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  private flowIndex = 0;

  private reliefScene: THREE.Scene;
  private reliefMat: THREE.ShaderMaterial;
  private muralTex: THREE.Texture | null = null;
  private plasterTex: THREE.Texture | null = null;

  private pointerUv = new THREE.Vector2(0.5, 0.5);
  private targetPointerUv = new THREE.Vector2(0.5, 0.5);
  private prevPointerUv = new THREE.Vector2(0.5, 0.5);
  private pointerDelta = new THREE.Vector2(0, 0);
  private hasMoved = false;
  private isPointerDown = false;
  private tapPulse = 0;

  private scrollProgress = 0;
  private smoothedScroll = 0;
  private prevSmoothedScroll = 0;

  private clock = new THREE.Clock();
  private elapsed = 0;
  private reducedMotion = false;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.container = container;
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0xb69e86, 1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.Camera();
    this.quadGeo = new THREE.PlaneGeometry(2, 2);

    const neutralMural = new THREE.DataTexture(new Uint8Array([128, 128, 0, 255]), 1, 1, THREE.RGBAFormat);
    neutralMural.needsUpdate = true;
    const neutralPlaster = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat);
    neutralPlaster.wrapS = THREE.RepeatWrapping;
    neutralPlaster.wrapT = THREE.RepeatWrapping;
    neutralPlaster.needsUpdate = true;

    const supportsHalfFloat =
      this.renderer.capabilities.isWebGL2 ||
      Boolean(this.renderer.extensions.get("OES_texture_half_float"));
    const rtOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.flowTargets = [
      new THREE.WebGLRenderTarget(256, 256, rtOpts),
      new THREE.WebGLRenderTarget(256, 256, rtOpts),
    ];

    this.flowScene = new THREE.Scene();
    this.flowMat = new THREE.ShaderMaterial({
      uniforms: {
        tPrev: { value: this.flowTargets[0].texture },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uDelta: { value: new THREE.Vector2(0, 0) },
        uRadius: { value: 0.086 },
        uDensityGain: { value: 0.0 },
        uAspect: { value: width / Math.max(1, height) },
        uScrollShift: { value: 0 },
        uHasInput: { value: 0.0 },
        uDt: { value: 1 / 60 },
      },
      vertexShader: FLOWMAP_VERTEX_SHADER,
      fragmentShader: FLOWMAP_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });
    this.flowScene.add(new THREE.Mesh(this.quadGeo, this.flowMat));

    this.reliefScene = new THREE.Scene();
    this.reliefMat = new THREE.ShaderMaterial({
      uniforms: {
        tMural: { value: neutralMural },
        tPlaster: { value: neutralPlaster },
        tFlow: { value: this.flowTargets[0].texture },
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uAspect: { value: width / Math.max(1, height) },
        uMuralAspect: { value: 1671 / 941 },
        uPointer: { value: new THREE.Vector2(0.5, 0.5) },
        uStaticFallback: { value: this.reducedMotion ? 0.85 : 0.0 },
      },
      vertexShader: RELIEF_VERTEX_SHADER,
      fragmentShader: RELIEF_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });
    this.reliefScene.add(new THREE.Mesh(this.quadGeo, this.reliefMat));

    this.loadAssets(neutralMural, neutralPlaster);
    this.bindEvents();
    this.renderer.setAnimationLoop(this.renderFrame);
  }

  private async loadAssets(neutralMural: THREE.Texture, neutralPlaster: THREE.Texture) {
    const loader = new THREE.TextureLoader();
    const loadTex = (url: string, repeat = false) =>
      new Promise<THREE.Texture>((resolve, reject) => {
        loader.load(
          url,
          (tex) => {
            tex.colorSpace = THREE.NoColorSpace;
            tex.minFilter = THREE.LinearMipmapLinearFilter;
            tex.magFilter = THREE.LinearFilter;
            tex.generateMipmaps = true;
            tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
            if (repeat) {
              tex.wrapS = THREE.RepeatWrapping;
              tex.wrapT = THREE.RepeatWrapping;
            } else {
              tex.wrapS = THREE.ClampToEdgeWrapping;
              tex.wrapT = THREE.ClampToEdgeWrapping;
            }
            tex.needsUpdate = true;
            resolve(tex);
          },
          undefined,
          reject
        );
      });

    try {
      const [mural, plaster] = await Promise.all([
        loadTex("/reliefs/un-assembly-mural.jpg"),
        loadTex("/reliefs/venetian-plaster.png", true),
      ]);
      if (this.disposed) {
        mural.dispose();
        plaster.dispose();
        return;
      }
      this.muralTex = mural;
      this.plasterTex = plaster;
      this.reliefMat.uniforms.tMural.value = mural;
      this.reliefMat.uniforms.tPlaster.value = plaster;
      neutralMural.dispose();
      neutralPlaster.dispose();
    } catch (err) {
      console.error("Failed loading UN mural / plaster textures:", err);
    }
  }

  // Intentionally a no-op now: reveal happens strictly on hover or touch, never auto-breathed!
  public triggerOpeningBreath() {}

  public setScrollProgress(p: number) {
    this.scrollProgress = THREE.MathUtils.clamp(p, 0, 1);
  }

  public setChamberPage(_page: ChamberPageId) {}

  private updatePointer(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = THREE.MathUtils.clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
    const ny = THREE.MathUtils.clamp(1.0 - (clientY - rect.top) / Math.max(1, rect.height), 0, 1);
    this.targetPointerUv.set(nx, ny);
    if (!this.hasMoved) {
      this.pointerUv.set(nx, ny);
      this.prevPointerUv.set(nx, ny);
      this.hasMoved = true;
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    this.updatePointer(e.clientX, e.clientY);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    this.isPointerDown = true;
    this.tapPulse = 1.0;
    this.updatePointer(e.clientX, e.clientY);
  };

  private onPointerUp = () => {
    this.isPointerDown = false;
  };

  private onResize = () => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    const aspect = width / Math.max(1, height);
    this.flowMat.uniforms.uAspect.value = aspect;
    this.reliefMat.uniforms.uAspect.value = aspect;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.renderer.setAnimationLoop(null);
    } else if (!this.disposed) {
      this.clock.getDelta();
      this.renderer.setAnimationLoop(this.renderFrame);
    }
  };

  private bindEvents() {
    window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown, { passive: true });
    window.addEventListener("pointerup", this.onPointerUp, { passive: true });
    window.addEventListener("resize", this.onResize);
    document.addEventListener("visibilitychange", this.onVisibilityChange);
  }

  private renderFrame = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 1 / 25);
    this.elapsed += dt;

    this.prevSmoothedScroll = this.smoothedScroll;
    this.smoothedScroll = THREE.MathUtils.lerp(
      this.smoothedScroll,
      this.scrollProgress,
      1 - Math.exp(-6.0 * dt)
    );
    const scrollDelta = this.smoothedScroll - this.prevSmoothedScroll;

    this.prevPointerUv.copy(this.pointerUv);
    this.pointerUv.lerp(this.targetPointerUv, 1 - Math.exp(-12.0 * dt));
    this.pointerDelta.subVectors(this.pointerUv, this.prevPointerUv);

    if (!this.reducedMotion) {
      this.tapPulse = Math.max(0, this.tapPulse - dt * 2.5);
      const moveMag = this.pointerDelta.length();
      // STRICT hover or touch input ONLY — pure scrolling never triggers a reveal!
      const isTouching = this.hasMoved && (this.isPointerDown || this.tapPulse > 0.05 || moveMag > 0.00055);

      const readRT = this.flowTargets[this.flowIndex];
      const writeRT = this.flowTargets[1 - this.flowIndex];

      this.flowMat.uniforms.tPrev.value = readRT.texture;
      this.flowMat.uniforms.uPointer.value.copy(this.pointerUv);
      this.flowMat.uniforms.uDelta.value.copy(this.pointerDelta);
      this.flowMat.uniforms.uHasInput.value = isTouching ? 1.0 : 0.0;
      this.flowMat.uniforms.uDt.value = dt;
      this.flowMat.uniforms.uRadius.value = this.isPointerDown
        ? 0.102
        : this.tapPulse > 0.05
        ? 0.094
        : 0.086;
      this.flowMat.uniforms.uDensityGain.value = this.isPointerDown
        ? 0.24
        : this.tapPulse > 0.05
        ? 0.30
        : Math.min(0.26, 0.13 + moveMag * 3.0);
      this.flowMat.uniforms.uScrollShift.value = scrollDelta * 0.52;

      this.renderer.setRenderTarget(writeRT);
      this.renderer.render(this.flowScene, this.camera);
      this.renderer.setRenderTarget(null);
      this.flowIndex = 1 - this.flowIndex;

      this.reliefMat.uniforms.tFlow.value = writeRT.texture;
    }

    this.reliefMat.uniforms.uTime.value = this.elapsed;
    this.reliefMat.uniforms.uScroll.value = this.smoothedScroll;
    this.reliefMat.uniforms.uPointer.value.copy(this.pointerUv);

    this.renderer.render(this.reliefScene, this.camera);
  };

  public dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.renderer.setAnimationLoop(null);

    window.removeEventListener("pointermove", this.onPointerMove);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);

    this.muralTex?.dispose();
    this.plasterTex?.dispose();
    for (const rt of this.flowTargets) rt.dispose();
    this.quadGeo.dispose();
    this.flowMat.dispose();
    this.reliefMat.dispose();

    this.renderer.dispose();
    this.renderer.forceContextLoss();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
