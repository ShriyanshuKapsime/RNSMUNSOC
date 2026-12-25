import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import gsap from "gsap";
import {
  FLAGS_FRAGMENT_SHADER,
  FLAGS_VERTEX_SHADER,
} from "../webgl/chamberShaders";
import type { SampledLogoData } from "../webgl/logoSampler";

const UN_FLAGS_COUNT = 193;
const ATLAS_COLS = 14;
const MOSAIC_COLS = 82;

interface ParticlePreloaderProps {
  active: boolean;
  isPageTransition?: boolean;
  logoData: SampledLogoData | null;
  dockTargetRef: React.RefObject<HTMLAnchorElement | null>;
  onRevealStart: () => void;
  onDockComplete: () => void;
}

interface GlyphRange {
  x0: number;
  x1: number;
}

interface MosaicTile {
  col: number;
  row: number;
  u: number;  // 0..1 across logo width
  v: number;  // 0..1 top..bottom
  nx: number; // -0.5..+0.5
  ny: number; // +0.5..-0.5
  groupIdx: number;
  isSubtitle: boolean;
}

interface BuiltMosaic {
  tiles: MosaicTile[];
  glyphRanges: GlyphRange[];
  aspect: number;
  cellWFrac: number;
  cellHFrac: number;
  image: HTMLImageElement;
}

interface InstanceBuffers {
  count: number;
  starts: Float32Array;
  ctrls: Float32Array;
  targets: Float32Array;
  cellUvs: Float32Array;
  delays: Float32Array;
  spans: Float32Array;
  scales: Float32Array;
  seeds: Float32Array;
  rots: Float32Array;
  logoWidthPx: number;
  logoHeightPx: number;
}

function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Detect Crest + every individual letter segment (R, N, S, I, T, M, U, N, S, o, c). */
function detectGlyphRanges(data: Uint8ClampedArray, lw: number, lh: number): GlyphRange[] {
  const bandH = Math.floor(lh * 0.65);
  const ranges: GlyphRange[] = [];
  let inSeg = false;
  let segStart = 0;

  for (let x = 0; x < lw; x++) {
    let hit = false;
    for (let y = 0; y < bandH; y++) {
      if (data[(y * lw + x) * 4 + 3] > 32) {
        hit = true;
        break;
      }
    }
    if (hit && !inSeg) {
      inSeg = true;
      segStart = x;
    } else if (!hit && inSeg) {
      inSeg = false;
      if (x - segStart > 8) {
        ranges.push({ x0: segStart / lw, x1: x / lw });
      }
    }
  }
  if (inSeg && lw - segStart > 8) {
    ranges.push({ x0: segStart / lw, x1: 1 });
  }
  return ranges;
}

async function extractLogoMosaic(src: string): Promise<BuiltMosaic> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Failed to load logo mask at ${src}`));
    el.src = src;
  });

  const lw = img.naturalWidth;
  const lh = img.naturalHeight;
  const aspect = lw / Math.max(1, lh);

  const canvas = document.createElement("canvas");
  canvas.width = lw;
  canvas.height = lh;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D context unavailable for mosaic extraction");
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, lw, lh).data;

  const glyphRanges = detectGlyphRanges(data, lw, lh);
  const cellW = lw / MOSAIC_COLS;
  const cellH = cellW / (4 / 3);
  const rows = Math.ceil(lh / cellH);
  const tiles: MosaicTile[] = [];

  for (let r = 0; r < rows; r++) {
    const y0 = Math.floor(r * cellH);
    const y1 = Math.min(lh, Math.floor((r + 1) * cellH));
    if (y1 <= y0) continue;
    for (let c = 0; c < MOSAIC_COLS; c++) {
      const x0 = Math.floor(c * cellW);
      const x1 = Math.min(lw, Math.floor((c + 1) * cellW));
      if (x1 <= x0) continue;
      let alphaSum = 0;
      let samples = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          alphaSum += data[(y * lw + x) * 4 + 3];
          samples++;
        }
      }
      if (samples > 0 && alphaSum / samples > 18) {
        const u = ((c + 0.5) * cellW) / lw;
        const v = ((r + 0.5) * cellH) / lh;
        const isCrestArea = u < (glyphRanges[0]?.x1 ?? 0.19) + 0.015;
        const isSubtitle = !isCrestArea && v > 0.66;

        let groupIdx = 0;
        if (!isCrestArea) {
          let bestDist = Infinity;
          for (let g = 1; g < glyphRanges.length; g++) {
            const gr = glyphRanges[g];
            if (u >= gr.x0 && u <= gr.x1) {
              groupIdx = g;
              bestDist = -1;
              break;
            }
            const d = Math.min(Math.abs(u - gr.x0), Math.abs(u - gr.x1));
            if (d < bestDist) {
              bestDist = d;
              groupIdx = g;
            }
          }
        }

        tiles.push({
          col: c,
          row: r,
          u,
          v,
          nx: u - 0.5,
          ny: 0.5 - v,
          groupIdx,
          isSubtitle,
        });
      }
    }
  }

  return {
    tiles,
    glyphRanges,
    aspect,
    cellWFrac: cellW / lw,
    cellHFrac: cellH / lh,
    image: img,
  };
}

/**
 * Pure flat 2D Orthographic layout in exact CSS pixels (1 unit = 1px).
 * Zero Z perspective, zero giant zoom-in flags — calm gliding waves strictly from
 * left, right, top, and bottom outer screen edges assembling one letter at a time!
 */
function buildInstanceBuffers(
  mosaic: BuiltMosaic,
  viewW: number,
  viewH: number
): InstanceBuffers {
  const logoWidthPx = Math.min(viewW * 0.72, 920);
  const logoHeightPx = logoWidthPx / mosaic.aspect;
  const tileH = logoHeightPx * mosaic.cellHFrac * 1.05;

  const totalCount = Math.max(UN_FLAGS_COUNT, mosaic.tiles.length);
  const starts = new Float32Array(totalCount * 3);
  const ctrls = new Float32Array(totalCount * 3);
  const targets = new Float32Array(totalCount * 3);
  const cellUvs = new Float32Array(totalCount * 2);
  const delays = new Float32Array(totalCount);
  const spans = new Float32Array(totalCount);
  const scales = new Float32Array(totalCount * 2);
  const seeds = new Float32Array(totalCount);
  const rots = new Float32Array(totalCount);

  const rng = createRng(19451024);
  const flagOrder = Array.from({ length: UN_FLAGS_COUNT }, (_, i) => i);
  for (let i = flagOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [flagOrder[i], flagOrder[j]] = [flagOrder[j], flagOrder[i]];
  }

  // Spread all 193 unique UN flags evenly across Crest + every letter R-N-S-I-T-M-U-N-S-o-c
  const groupCount = Math.max(1, mosaic.glyphRanges.length);
  const groupBucket: number[][] = Array.from({ length: groupCount }, () => []);
  for (let i = 0; i < totalCount; i++) {
    const tile = mosaic.tiles[Math.min(i, mosaic.tiles.length - 1)];
    const g = Math.min(groupCount - 1, Math.max(0, tile.groupIdx));
    groupBucket[g].push(i);
  }

  const assignedFlag = new Int32Array(totalCount).fill(-1);
  let cursor = 0;
  let round = 0;
  while (cursor < UN_FLAGS_COUNT) {
    let progressed = false;
    for (let g = 0; g < groupCount && cursor < UN_FLAGS_COUNT; g++) {
      const bucket = groupBucket[g];
      if (round < bucket.length) {
        assignedFlag[bucket[round]] = flagOrder[cursor++];
        progressed = true;
      }
    }
    if (!progressed) break;
    round++;
  }

  // Refined flat 2D mini-flag scale while travelling so countries are clearly visible
  // without feeling oversized or cartoonish.
  const flyH = Math.max(tileH * 1.85, Math.min(28, viewH * 0.032));
  const halfW = viewW * 0.5;
  const halfH = viewH * 0.5;
  // On-screen outer zone margins (flags originate ON the screen around all 4 corners + 4 edges,
  // NEVER bursting from outside the viewport or emerging from inside the logo!)
  const edgeInsetX = Math.max(flyH * 1.5, viewW * 0.055);
  const edgeInsetY = Math.max(flyH * 1.5, viewH * 0.07);
  const bandX = viewW * 0.14;
  const bandY = viewH * 0.16;

  // Sequential overlapping letter timing across Crest (0) -> R(1) -> N(2) -> ... -> c(11)
  const groupStep = groupCount > 1 ? 0.72 / (groupCount - 1) : 0; // 0.00 -> 0.72 start span
  const baseSpan = 0.21;

  for (let i = 0; i < totalCount; i++) {
    const tile = mosaic.tiles[Math.min(i, mosaic.tiles.length - 1)];
    const g = Math.min(groupCount - 1, Math.max(0, tile.groupIdx));
    const tx = tile.nx * logoWidthPx;
    const ty = tile.ny * logoHeightPx;

    // 8 balanced on-screen outer origin zones:
    // 0=TL corner, 1=TR corner, 2=BL corner, 3=BR corner,
    // 4=Left edge, 5=Right edge, 6=Top edge, 7=Bottom edge
    const zone = (i * 3 + g * 5) % 8;
    let sx = 0;
    let sy = 0;

    if (zone === 0) {
      // Top-Left corner (inside screen)
      sx = -halfW + edgeInsetX + rng() * bandX;
      sy = halfH - edgeInsetY - rng() * bandY;
    } else if (zone === 1) {
      // Top-Right corner (inside screen)
      sx = halfW - edgeInsetX - rng() * bandX;
      sy = halfH - edgeInsetY - rng() * bandY;
    } else if (zone === 2) {
      // Bottom-Left corner (inside screen)
      sx = -halfW + edgeInsetX + rng() * bandX;
      sy = -halfH + edgeInsetY + rng() * bandY;
    } else if (zone === 3) {
      // Bottom-Right corner (inside screen)
      sx = halfW - edgeInsetX - rng() * bandX;
      sy = -halfH + edgeInsetY + rng() * bandY;
    } else if (zone === 4) {
      // Left edge (middle vertical span)
      sx = -halfW + edgeInsetX + rng() * (bandX * 0.7);
      sy = (rng() - 0.5) * (viewH * 0.56);
    } else if (zone === 5) {
      // Right edge (middle vertical span)
      sx = halfW - edgeInsetX - rng() * (bandX * 0.7);
      sy = (rng() - 0.5) * (viewH * 0.56);
    } else if (zone === 6) {
      // Top edge (middle horizontal span)
      sx = (rng() - 0.5) * (viewW * 0.62);
      sy = halfH - edgeInsetY - rng() * (bandY * 0.75);
    } else {
      // Bottom edge (middle horizontal span)
      sx = (rng() - 0.5) * (viewW * 0.62);
      sy = -halfH + edgeInsetY + rng() * (bandY * 0.75);
    }

    starts[i * 3] = sx;
    starts[i * 3 + 1] = sy;
    starts[i * 3 + 2] = 0;

    targets[i * 3] = tx;
    targets[i * 3 + 1] = ty;
    targets[i * 3 + 2] = 0;

    // Mix of clean diagonal straight glides (~35%) and smooth gentle curved paths (~65%)
    const mx = (sx + tx) * 0.5;
    const my = (sy + ty) * 0.5;
    const dx = tx - sx;
    const dy = ty - sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const isCurved = rng() > 0.35;
    const curveAmt = isCurved
      ? Math.min(130, len * 0.19) * (0.45 + rng() * 0.55) * (rng() > 0.5 ? 1 : -1)
      : 0;

    ctrls[i * 3] = mx + nx * curveAmt;
    ctrls[i * 3 + 1] = my + ny * curveAmt;
    // Left-to-right domino flip timing packed cleanly into ctrl.z
    ctrls[i * 3 + 2] = Math.min(1.0, Math.max(0.0, tile.u * 0.88 + tile.v * 0.08));

    const flagIdx =
      assignedFlag[i] >= 0
        ? assignedFlag[i]
        : flagOrder[(i * 7 + g * 17 + tile.row * 29) % UN_FLAGS_COUNT];
    cellUvs[i * 2] = flagIdx % ATLAS_COLS;
    cellUvs[i * 2 + 1] = Math.floor(flagIdx / ATLAS_COLS);

    // STRICT sequential left-to-right letter formation with subtle organic overlap!
    // Each letter completes before the next one locks; subtitle follows smoothly beneath.
    const letterStart = tile.isSubtitle
      ? 0.22 + tile.u * 0.54
      : g * groupStep;
    const innerJitter = rng() * 0.038;
    const delay = Math.min(0.80, letterStart + innerJitter);
    // Varied speeds inside each letter for organic, natural convergence
    const span = Math.min(1.0 - delay, Math.max(0.11, baseSpan * (0.76 + rng() * 0.44)));

    delays[i] = delay;
    spans[i] = span;

    scales[i * 2] = flyH * (0.86 + rng() * 0.28);
    scales[i * 2 + 1] = tileH;
    seeds[i] = rng();
    // Subtle initial 2D tilt (-18° to +18°) smoothly unwinding to upright 0° on arrival
    rots[i] = (rng() - 0.5) * 0.62;
  }

  return {
    count: totalCount,
    starts,
    ctrls,
    targets,
    cellUvs,
    delays,
    spans,
    scales,
    seeds,
    rots,
    logoWidthPx,
    logoHeightPx,
  };
}

export function ParticlePreloader({
  active,
  isPageTransition: _isPageTransition,
  logoData,
  dockTargetRef,
  onRevealStart,
  onDockComplete,
}: ParticlePreloaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const flyLogoRef = useRef<HTMLDivElement | null>(null);

  const [pct, setPct] = useState(0);
  const [docking, setDocking] = useState(false);
  const [mosaicReady, setMosaicReady] = useState(false);
  const mosaicRef = useRef<BuiltMosaic | null>(null);

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.OrthographicCamera;
    material: THREE.ShaderMaterial;
    geometry: THREE.InstancedBufferGeometry;
    atlasTex: THREE.Texture;
    logoMaskTex: THREE.Texture;
    clock: THREE.Clock;
    logoWidthPx: number;
    running: boolean;
  } | null>(null);

  const animRef = useRef({
    value: 0,
    converge: 0,
    maskStrength: 0,
    flipWave: -0.05,
    globalFade: 0,
  });

  useEffect(() => {
    if (!logoData) return;
    let cancelled = false;
    extractLogoMosaic(logoData.src)
      .then((m) => {
        if (!cancelled) {
          mosaicRef.current = m;
          setMosaicReady(true);
        }
      })
      .catch((err) => console.error("Mosaic extraction error:", err));
    return () => {
      cancelled = true;
    };
  }, [logoData]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const mosaic = mosaicRef.current;
    if (!canvas || !mosaic || !mosaicReady) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    // Pure flat 2D orthographic camera (1 unit = 1 CSS pixel, zero Z perspective!)
    const camera = new THREE.OrthographicCamera(
      -width / 2,
      width / 2,
      height / 2,
      -height / 2,
      -10,
      10
    );
    camera.position.z = 1;

    const buffers = buildInstanceBuffers(mosaic, width, height);

    // Subdivided flat 2D cloth strip (8x1) so every waving flag ripples softly in-plane
    const basePlane = new THREE.PlaneGeometry(4 / 3, 1.0, 8, 1);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = basePlane.index;
    geometry.attributes.position = basePlane.attributes.position;
    geometry.attributes.uv = basePlane.attributes.uv;
    geometry.instanceCount = buffers.count;

    const startAttr = new THREE.InstancedBufferAttribute(buffers.starts, 3);
    const ctrlAttr = new THREE.InstancedBufferAttribute(buffers.ctrls, 3);
    const targetAttr = new THREE.InstancedBufferAttribute(buffers.targets, 3);
    const cellAttr = new THREE.InstancedBufferAttribute(buffers.cellUvs, 2);
    const delayAttr = new THREE.InstancedBufferAttribute(buffers.delays, 1);
    const spanAttr = new THREE.InstancedBufferAttribute(buffers.spans, 1);
    const scaleAttr = new THREE.InstancedBufferAttribute(buffers.scales, 2);
    const seedAttr = new THREE.InstancedBufferAttribute(buffers.seeds, 1);
    const rotAttr = new THREE.InstancedBufferAttribute(buffers.rots, 1);

    geometry.setAttribute("aStart", startAttr);
    geometry.setAttribute("aCtrl", ctrlAttr);
    geometry.setAttribute("aTarget", targetAttr);
    geometry.setAttribute("aCellUv", cellAttr);
    geometry.setAttribute("aDelay", delayAttr);
    geometry.setAttribute("aSpan", spanAttr);
    geometry.setAttribute("aScale", scaleAttr);
    geometry.setAttribute("aSeed", seedAttr);
    geometry.setAttribute("aRot", rotAttr);

    const loader = new THREE.TextureLoader();
    const atlasTex = loader.load("/flags/un-193-atlas.png", (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.minFilter = THREE.LinearMipmapLinearFilter;
      loaded.magFilter = THREE.LinearFilter;
      loaded.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      loaded.flipY = false;
      loaded.needsUpdate = true;
    });
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.flipY = false;

    const logoMaskTex = new THREE.Texture(mosaic.image);
    logoMaskTex.minFilter = THREE.LinearFilter;
    logoMaskTex.magFilter = THREE.LinearFilter;
    logoMaskTex.wrapS = THREE.ClampToEdgeWrapping;
    logoMaskTex.wrapT = THREE.ClampToEdgeWrapping;
    logoMaskTex.flipY = true;
    logoMaskTex.needsUpdate = true;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uFlagAtlas: { value: atlasTex },
        uLogoMask: { value: logoMaskTex },
        uLogoHalf: { value: new THREE.Vector2(buffers.logoWidthPx * 0.5, buffers.logoHeightPx * 0.5) },
        uConverge: { value: 0 },
        uMaskStrength: { value: 0 },
        uFlipWave: { value: -0.05 },
        uGlobalFade: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: FLAGS_VERTEX_SHADER,
      fragmentShader: FLAGS_FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const clock = new THREE.Clock();
    const state = {
      renderer,
      scene,
      camera,
      material,
      geometry,
      atlasTex,
      logoMaskTex,
      clock,
      logoWidthPx: buffers.logoWidthPx,
      running: false,
    };
    engineRef.current = state;

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.left = -w / 2;
      camera.right = w / 2;
      camera.top = h / 2;
      camera.bottom = -h / 2;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);

      const next = buildInstanceBuffers(mosaic, w, h);
      state.logoWidthPx = next.logoWidthPx;
      material.uniforms.uLogoHalf.value.set(next.logoWidthPx * 0.5, next.logoHeightPx * 0.5);

      startAttr.copyArray(next.starts);
      startAttr.needsUpdate = true;
      ctrlAttr.copyArray(next.ctrls);
      ctrlAttr.needsUpdate = true;
      targetAttr.copyArray(next.targets);
      targetAttr.needsUpdate = true;
      cellAttr.copyArray(next.cellUvs);
      cellAttr.needsUpdate = true;
      delayAttr.copyArray(next.delays);
      delayAttr.needsUpdate = true;
      spanAttr.copyArray(next.spans);
      spanAttr.needsUpdate = true;
      scaleAttr.copyArray(next.scales);
      scaleAttr.needsUpdate = true;
      seedAttr.copyArray(next.seeds);
      seedAttr.needsUpdate = true;
      rotAttr.copyArray(next.rots);
      rotAttr.needsUpdate = true;
    };

    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
      renderer.setAnimationLoop(null);
      basePlane.dispose();
      geometry.dispose();
      material.dispose();
      atlasTex.dispose();
      logoMaskTex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      engineRef.current = null;
    };
  }, [mosaicReady]);

  // Unified calm minimalist 2D sequence across Refresh, Replay, and Page Changes!
  useEffect(() => {
    if (!active || !mosaicReady || !engineRef.current) return;

    const engine = engineRef.current;
    const flyEl = flyLogoRef.current;
    const waveCanvas = waveCanvasRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setDocking(false);
    setPct(0);

    animRef.current = {
      value: 0,
      converge: reducedMotion ? 1 : 0,
      maskStrength: reducedMotion ? 1 : 0,
      flipWave: reducedMotion ? 1.32 : -0.05,
      globalFade: reducedMotion ? 1 : 0,
    };

    engine.material.uniforms.uTime.value = 0;
    engine.material.uniforms.uConverge.value = animRef.current.converge;
    engine.material.uniforms.uMaskStrength.value = animRef.current.maskStrength;
    engine.material.uniforms.uFlipWave.value = animRef.current.flipWave;
    engine.material.uniforms.uGlobalFade.value = animRef.current.globalFade;

    if (canvasRef.current) {
      gsap.killTweensOf(canvasRef.current);
      gsap.set(canvasRef.current, { opacity: 1 });
    }

    if (flyEl) {
      gsap.killTweensOf(flyEl);
      gsap.set(flyEl, {
        width: `${Math.round(engine.logoWidthPx)}px`,
        left: "50%",
        top: "50%",
        x: 0,
        y: 0,
        xPercent: -50,
        yPercent: -50,
        opacity: 0,
      });
    }

    const drawProgressLine = (progress: number, time: number) => {
      if (!waveCanvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = waveCanvas.clientWidth || 260;
      const ch = waveCanvas.clientHeight || 20;
      if (waveCanvas.width !== Math.round(cw * dpr)) {
        waveCanvas.width = Math.round(cw * dpr);
        waveCanvas.height = Math.round(ch * dpr);
      }
      const ctx = waveCanvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cw, ch);

      const midY = ch / 2;
      const activeW = cw * progress;

      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(cw, midY);
      ctx.strokeStyle = "rgba(20, 17, 16, 0.16)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      const steps = Math.max(2, Math.floor(activeW / 2.5));
      const amp = (1 - progress * 0.88) * 3.8;
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * activeW;
        const nx = x / Math.max(1, cw);
        const env = Math.sin(Math.min(1, nx / Math.max(0.06, progress)) * Math.PI);
        const y = midY + Math.sin(nx * 16 - time * 2.6) * amp * env;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(20, 17, 16, 0.88)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    };

    engine.renderer.render(engine.scene, engine.camera);
    drawProgressLine(0, 0);

    engine.running = true;
    engine.clock.getDelta();

    engine.renderer.setAnimationLoop(() => {
      if (!engine.running) return;
      const dt = Math.min(engine.clock.getDelta(), 1 / 25);
      engine.material.uniforms.uTime.value += dt;
      engine.material.uniforms.uConverge.value = animRef.current.converge;
      engine.material.uniforms.uMaskStrength.value = animRef.current.maskStrength;
      engine.material.uniforms.uFlipWave.value = animRef.current.flipWave;
      engine.material.uniforms.uGlobalFade.value = animRef.current.globalFade;
      engine.renderer.render(engine.scene, engine.camera);
      drawProgressLine(animRef.current.value, engine.material.uniforms.uTime.value);
    });

    if (reducedMotion) {
      setPct(100);
      setDocking(true);
      onRevealStart();
      const timer = window.setTimeout(() => {
        engine.running = false;
        engine.renderer.setAnimationLoop(null);
        onDockComplete();
      }, 180);
      return () => {
        window.clearTimeout(timer);
        engine.running = false;
        engine.renderer.setAnimationLoop(null);
      };
    }

    const gatherDur = 2.85;
    const holdDur = 0.42;
    const flipDur = 0.85;
    const settleDur = 0.28;
    const dockDur = 0.60;

    const tl = gsap.timeline({
      onComplete: () => {
        engine.running = false;
        engine.renderer.setAnimationLoop(null);
        onDockComplete();
      },
    });

    // Beat 1: Linear clock drives strict sequential left-to-right letter assembly
    // (Crest -> R -> N -> S -> I -> T -> M -> U -> N -> S -> o -> c) with natural overlap!
    tl.to(animRef.current, {
      converge: 1,
      value: 0.72,
      duration: gatherDur,
      ease: "none",
      onUpdate: () => setPct(Math.round(animRef.current.value * 100)),
    });

    // Crisp vector silhouette applies cleanly as each letter settles (per-tile gated in shader)
    tl.to(
      animRef.current,
      { maskStrength: 1, duration: 1.42, ease: "sine.inOut" },
      0.36
    );

    // Beat 2: Calm hold on the full 193-flag mosaic logo
    tl.to(animRef.current, {
      value: 0.82,
      duration: holdDur,
      ease: "none",
      onUpdate: () => setPct(Math.round(animRef.current.value * 100)),
    });

    // Beat 3: Tactile left-to-right 2D domino flip revealing exact official logo pigment
    tl.to(animRef.current, {
      flipWave: 1.30,
      value: 1,
      duration: flipDur,
      ease: "power2.inOut",
      onUpdate: () => setPct(Math.round(animRef.current.value * 100)),
    });

    // Seamless cohesive crossfade onto crisp high-res DOM official logo
    if (flyEl) {
      tl.to(flyEl, { opacity: 1, duration: 0.20, ease: "sine.inOut" }, "-=0.12");
    }
    tl.to(
      animRef.current,
      {
        globalFade: 1,
        duration: 0.21,
        ease: "sine.out",
      },
      "<"
    );

    if (canvasRef.current) {
      tl.set(canvasRef.current, { opacity: 0 });
    }

    tl.to({}, { duration: settleDur });

    // Beat 4: Dissolve plaster veil & glide official logo quietly to top-left header dock
    tl.call(() => {
      setDocking(true);
      onRevealStart();
    });

    if (flyEl) {
      tl.to(flyEl, {
        duration: dockDur,
        ease: "power3.inOut",
        left: () => {
          const rect = dockTargetRef.current?.getBoundingClientRect();
          return rect ? `${rect.left}px` : "28px";
        },
        top: () => {
          const rect = dockTargetRef.current?.getBoundingClientRect();
          return rect ? `${rect.top}px` : "24px";
        },
        width: () => {
          const rect = dockTargetRef.current?.getBoundingClientRect();
          return rect && rect.width > 10 ? `${rect.width}px` : "240px";
        },
        xPercent: 0,
        yPercent: 0,
      });
    }

    return () => {
      tl.kill();
      engine.running = false;
      engine.renderer.setAnimationLoop(null);
    };
  }, [active, mosaicReady, dockTargetRef, onRevealStart, onDockComplete]);

  return (
    <div
      className={[
        "preloader",
        !active ? "preloader--done" : "",
        docking ? "preloader--docking" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden={!active}
    >
      <div className="preloader__backdrop" />
      <canvas ref={canvasRef} className="preloader__canvas" />

      <div ref={flyLogoRef} className="preloader__logo-fly">
        <img
          src={logoData?.src ?? "/rnsit-munsoc-logo-theme.png"}
          alt="RNSIT MUNSoc"
          className="preloader__logo-img"
        />
      </div>

      {/* Whisper-quiet minimalist progress line + tabular percentage only */}
      <div className="preloader__footer">
        <canvas ref={waveCanvasRef} className="preloader__wave" />
        <span className="preloader__pct">{String(pct).padStart(2, "0")}%</span>
      </div>
    </div>
  );
}
