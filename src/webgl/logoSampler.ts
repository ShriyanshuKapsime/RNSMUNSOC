export interface SampledLogoData {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  phase: Float32Array;
  count: number;
  aspectRatio: number;
  src: string;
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

/**
 * Samples the palette-harmonized RNSIT MUNSoc logo (Grain Brown Ivory wordmark,
 * Norway Sage laurel wreath, Cowboy shield, Twine gold trim) into ~14,000 exact
 * particle coordinates so the preloader matches the website theme seamlessly.
 */
export async function loadAndSampleLogo(
  src = "/rnsit-munsoc-logo-theme.png",
  maxParticles = 14000
): Promise<SampledLogoData> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error(`Failed to load logo at ${src}`));
    el.src = src;
  });

  const aspectRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const sampleW = 640;
  const sampleH = Math.round(sampleW / aspectRatio);

  const canvas = document.createElement("canvas");
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D context unavailable for logo sampling");

  ctx.clearRect(0, 0, sampleW, sampleH);
  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

  const candidates: Array<{ x: number; y: number; nx: number; r: number; g: number; b: number }> = [];
  for (let y = 0; y < sampleH; y++) {
    for (let x = 0; x < sampleW; x++) {
      const idx = (y * sampleW + x) * 4;
      if (data[idx + 3] < 55) continue;

      const u = x / sampleW;
      candidates.push({
        x: (u - 0.5) * 2.0,
        y: -(y / sampleH - 0.5) * (2.0 / aspectRatio),
        nx: u,
        r: data[idx] / 255,
        g: data[idx + 1] / 255,
        b: data[idx + 2] / 255,
      });
    }
  }

  const rng = createRng(20261219);
  const count = Math.min(maxParticles, Math.max(candidates.length, 1));
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phase = new Float32Array(count);

  const total = candidates.length;
  for (let i = 0; i < count; i++) {
    const pick =
      total <= count
        ? i % total
        : Math.floor(((i + rng() * 0.999) / count) * total) % total;
    const c = candidates[pick];

    positions[i * 3] = c.x + (rng() - 0.5) * 0.0024;
    positions[i * 3 + 1] = c.y + (rng() - 0.5) * 0.0024;
    positions[i * 3 + 2] = (rng() - 0.5) * 0.008;

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = 0.8 + rng() * 1.15;
    phase[i] = Math.min(0.46, c.nx * 0.36 + rng() * 0.14);
  }

  return { positions, colors, sizes, phase, count, aspectRatio, src };
}
