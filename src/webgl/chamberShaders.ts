// GLSL Shaders:
// 1. Preloader: Minimalist flat 2D assembly — 193 authentic UN country flags gently waving
//    in-plane glide in from the outer top/bottom/left/right margins to build the Crest and
//    each letter of RNSIT MUNSoc sequentially, then execute a calm domino 2D card-flip wave
//    revealing the exact official website logo printed on the reverse side.
// 2. Flowmap: Frame-rate-independent hover/touch trail with organic linger & soft melt.
// 3. Relief: Mirrors immersive-g.com — calm #b69e86 Venetian lime plaster with 3 slowly
//    drifting, breathing ambient relief reveals plus responsive hover/touch reveals.

export const FLAGS_VERTEX_SHADER = /* glsl */ `
  uniform float uConverge;
  uniform float uFlipWave;
  uniform float uTime;

  attribute vec3 aStart;
  attribute vec3 aCtrl;     // xy = quadratic Bezier control point, z = left-to-right flipOrder
  attribute vec3 aTarget;
  attribute vec2 aCellUv;   // (col, row) inside 14x14 atlas
  attribute float aDelay;   // sequential per-letter arrival window start
  attribute float aSpan;    // varied per-flag flight speed/duration
  attribute vec2 aScale;    // x = crisp travelling mini-flag scale, y = logoTileScale
  attribute float aSeed;    // per-flag subtle wave phase
  attribute float aRot;     // subtle initial 2D tilt (radians) settling smoothly to 0°

  varying vec2 vLocalUv;
  varying vec2 vCellUv;
  varying vec2 vWorldPos;
  varying float vAlpha;
  varying float vEase;
  varying float vFlipSide;  // >= 0 front (country flag), < 0 back (official logo pigment)
  varying float vFlipShade; // subtle matte turn shading during 2D flip
  varying float vWaveShade; // whisper-gentle cloth fold shading

  float easeOutCubic(float t) {
    return 1.0 - pow(1.0 - t, 3.0);
  }

  float easeInOutCubic(float t) {
    return t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) / 2.0;
  }

  void main() {
    float localC = clamp((uConverge - aDelay) / max(0.04, aSpan), 0.0, 1.0);
    // Natural, graceful convergence easing (zero harsh burst or overshoot)
    float cEase = mix(easeOutCubic(localC), easeInOutCubic(localC), 0.42);
    float invC = 1.0 - cEase;

    // Flat 2D travel strictly on XY plane (z = 0.0): mix of diagonal straight lines & smooth curves
    vec2 baseXY = invC * invC * aStart.xy + 2.0 * invC * cEase * aCtrl.xy + cEase * cEase * aTarget.xy;

    // Gentle damping cloth wave while travelling; flattens seamlessly as the flag joins its letter
    float damp = pow(max(0.0, 1.0 - smoothstep(0.45, 0.98, cEase)), 1.25);
    float wavePhase = uTime * 4.8 + aSeed * 6.28318 + uv.x * 5.2;
    float waveAmp = (0.09 + 0.04 * sin(localC * 3.14159265)) * damp;
    float hoistPin = smoothstep(0.0, 0.85, uv.x);
    float waveSin = sin(wavePhase);

    // Modest cohesive scale tapering gracefully to its exact mosaic letter tile
    float s = mix(aScale.x, aScale.y, smoothstep(0.38, 0.96, cEase));
    vec2 localXY = position.xy * s;

    // Subtle 2D in-plane cloth ripple
    localXY.y += waveSin * waveAmp * s * hoistPin;
    vWaveShade = 1.0 + cos(wavePhase) * 0.14 * damp * hoistPin;

    // Gentle initial rotation unwinding smoothly upright (0°) right as the flag settles
    float angle = aRot * (1.0 - smoothstep(0.18, 0.92, cEase));
    float ca = cos(angle);
    float sa = sin(angle);
    localXY = vec2(localXY.x * ca - localXY.y * sa, localXY.x * sa + localXY.y * ca);

    // Calm left-to-right 2D domino flip converting each flag tile into the official logo!
    float flipDelay = aCtrl.z;
    float flipT = clamp((uFlipWave - flipDelay) / 0.22, 0.0, 1.0);
    float cosF = cos(flipT * 3.14159265);
    float flipScaleY = max(0.03, abs(cosF));

    localXY.y *= mix(1.0, flipScaleY, step(0.001, flipT));
    vFlipSide = cosF;
    vFlipShade = 0.84 + 0.16 * abs(cosF);

    vec2 finalXY = localXY + baseXY;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(finalXY, 0.0, 1.0);

    vLocalUv = uv;
    vCellUv = aCellUv;
    vWorldPos = finalXY;
    // Soft organic fade-in from its on-screen edge/corner origin (never pops or bursts!)
    vAlpha = smoothstep(0.0, 0.22, localC);
    vEase = cEase;
  }
`;

export const FLAGS_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uFlagAtlas;
  uniform sampler2D uLogoMask;
  uniform vec2 uLogoHalf;       // exact (halfW, halfH) of logo box in 2D orthographic units
  uniform float uMaskStrength;  // smooth 0 -> 1 razor-sharp vector stencil ramp
  uniform float uGlobalFade;    // final clean 0 -> 1 crossfade once DOM logo takes over

  varying vec2 vLocalUv;
  varying vec2 vCellUv;
  varying vec2 vWorldPos;
  varying float vAlpha;
  varying float vEase;
  varying float vFlipSide;
  varying float vFlipShade;
  varying float vWaveShade;

  void main() {
    vec2 uvInCell = vec2(vLocalUv.x, 1.0 - vLocalUv.y);
    vec2 pad = vec2(3.0 / 128.0, 3.0 / 96.0);
    vec2 safeUv = mix(pad, vec2(1.0) - pad, uvInCell);
    vec2 atlasUv = (vCellUv + safeUv) / 14.0;
    vec4 tex = texture2D(uFlagAtlas, atlasUv);

    // Exact normalized UV inside official RNSIT MUNSoc logo box
    vec2 logoUv = vec2(
      vWorldPos.x / (2.0 * uLogoHalf.x) + 0.5,
      vWorldPos.y / (2.0 * uLogoHalf.y) + 0.5
    );
    float inBox = step(0.0, logoUv.x) * step(logoUv.x, 1.0) * step(0.0, logoUv.y) * step(logoUv.y, 1.0);
    vec4 logoSample = texture2D(uLogoMask, clamp(logoUv, 0.001, 0.999));
    float logoA = inBox * logoSample.a;

    // Crisp vector stencil applies quietly right as each flag settles inside its letter
    float localMaskAmt = uMaskStrength * smoothstep(0.76, 0.98, vEase);
    float stencilMask = mix(1.0, smoothstep(0.14, 0.46, logoA), localMaskAmt);

    float srcAlpha = mix(tex.a, 1.0, localMaskAmt * 0.95);
    float alpha = srcAlpha * stencilMask * vAlpha * (1.0 - uGlobalFade);
    if (alpha < 0.01) discard;

    // Soft editorial parchment harmonization matching the #b69e86 Venetian plaster theme
    vec3 col = tex.rgb;
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 warmPlaster = vec3(0.714, 0.620, 0.525);
    vec3 flagColor = mix(vec3(luma), col, 0.80);
    flagColor = mix(flagColor, warmPlaster, 0.11) * vWaveShade;

    // Front = softly harmonized country flag; Back = exact official printed logo pigment!
    vec3 finalRgb = vFlipSide >= 0.0
      ? flagColor * vFlipShade
      : logoSample.rgb * vFlipShade;

    gl_FragColor = vec4(clamp(finalRgb, 0.0, 1.0), alpha);
  }
`;

// Fluid Flowmap — Smooth hover/touch trail with immersive-g.com–style lingering melt
export const FLOWMAP_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

export const FLOWMAP_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D tPrev;
  uniform vec2 uPointer;
  uniform vec2 uDelta;
  uniform float uRadius;
  uniform float uDensityGain;
  uniform float uAspect;
  uniform float uScrollShift;
  uniform float uHasInput;
  uniform float uDt;

  varying vec2 vUv;

  void main() {
    vec2 baseUv = vUv + vec2(0.0, uScrollShift);
    vec4 baseSample = texture2D(tPrev, clamp(baseUv, 0.002, 0.998));

    vec2 advectUv = baseUv - baseSample.xy * 0.0024;
    vec4 prev = texture2D(tPrev, clamp(advectUv, 0.002, 0.998));

    float px = 1.0 / 256.0;
    float dAvg = (
      texture2D(tPrev, clamp(advectUv + vec2(px, 0.0), 0.002, 0.998)).b +
      texture2D(tPrev, clamp(advectUv - vec2(px, 0.0), 0.002, 0.998)).b +
      texture2D(tPrev, clamp(advectUv + vec2(0.0, px), 0.002, 0.998)).b +
      texture2D(tPrev, clamp(advectUv - vec2(0.0, px), 0.002, 0.998)).b
    ) * 0.25;
    float smoothedB = mix(prev.b, dAvg, 0.12);

    vec2 diff = vUv - uPointer;
    diff.x *= uAspect;
    float dist = length(diff);
    float splat = uHasInput * exp(-(dist * dist) / max(0.0003, uRadius * uRadius));

    // Match exact measured immersive-g.com fade cadence (~40-50% gone by 300ms, ~85% by 1.0s, flat by ~1.8s)
    // Velocity fades quickly (~250-350ms) so the delicate mineral sheen appears strictly while moving!
    float frameScale = clamp(uDt * 60.0, 0.25, 3.0);
    float nextHold = max(prev.a - uDt * 2.1, splat > 0.16 ? 1.0 : 0.0);
    float baseDecay = mix(0.955, 0.990, smoothstep(0.20, 0.65, nextHold));
    float decay = pow(baseDecay, frameScale);
    float gainScale = min(frameScale, 1.6);

    float nextDensity = clamp(smoothedB * decay + splat * uDensityGain * gainScale, 0.0, 1.0);
    vec2 nextVel = clamp(prev.xy * pow(0.81, frameScale) + uDelta * splat * 4.2, vec2(-1.0), vec2(1.0));

    gl_FragColor = vec4(nextVel, nextDensity, clamp(nextHold, 0.0, 1.0));
  }
`;

// Zero-Distortion Single-Slab Plaster Bas-Relief Shader
// Multiplies the unblurred, background-normalized 16:9 studio relief luminance ratio
// DIRECTLY onto our continuous #ab9f8f Venetian lime-plaster slab!
// ZERO UV warping | ZERO Gaussian blur | ZERO Sobel/raymarch double-shadows!
export const RELIEF_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

export const RELIEF_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D tMural;    // Grayscale studio luminance ratio: [0.5 .. 1.5] -> [0 .. 1] (0.5 = 1.000 flat plaster!)
  uniform sampler2D tPlaster;  // Seamless Venetian lime-plaster trowel texture
  uniform sampler2D tFlow;     // RG = brisk velocity, B = reveal density, A = hold

  uniform float uTime;
  uniform float uScroll;
  uniform float uAspect;
  uniform float uMuralAspect;  // 1671 / 941 = 1.7758
  uniform vec2 uPointer;
  uniform float uStaticFallback;

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.03;
      a *= 0.5;
    }
    return v;
  }

  float ambientSpot(vec2 uv, vec2 center, float radius, float pulse) {
    vec2 d = (uv - center) * vec2(uAspect, 1.0);
    return exp(-dot(d, d) / max(0.002, radius * radius)) * pulse;
  }

  // Exact aspect-preserving framing (zero stretch, zero distortion!):
  // Desktop stays majestically symmetrical (emblem, doves, 6+6 flags, dais & delegate desks centered);
  // Portrait mobile pans smoothly across the hall from left flags -> center emblem/rostrum -> right flags!
  vec2 muralUv(vec2 uv) {
    if (uAspect <= uMuralAspect) {
      float visibleU = uAspect / uMuralAspect;
      float travel = max(0.0, 1.0 - visibleU);
      // On desktop (travel small) stay centered symmetrically; on mobile pan cleanly across full width!
      float baseU = travel < 0.22 ? travel * 0.5 : travel * uScroll;
      return vec2(clamp(baseU + uv.x * visibleU, 0.001, 0.999), clamp(uv.y, 0.001, 0.999));
    } else {
      float visibleV = uMuralAspect / uAspect;
      float travel = max(0.0, 1.0 - visibleV);
      float baseV = travel * 0.5;
      return vec2(clamp(uv.x, 0.001, 0.999), clamp(baseV + uv.y * visibleV, 0.001, 0.999));
    }
  }

  void main() {
    // 1. Exact rear-wall warm sand-limestone plaster (#b69e86) — continuous single slab everywhere!
    vec3 plasterBase = vec3(0.714, 0.620, 0.525); // #b69e86
    float pScrollX = uScroll * 0.14;
    vec2 pUv1 = vUv * vec2(uAspect * 1.15, 1.15) + vec2(pScrollX, 0.0);
    vec2 pUv2 = vUv * vec2(uAspect * 2.5, 2.5) + vec2(pScrollX * 1.2 + 0.31, 0.19);
    float trowelMacro = texture2D(tPlaster, pUv1).r - 0.5;
    float trowelMicro = texture2D(tPlaster, pUv2).r - 0.5;
    float mottle = fbm(vUv * vec2(uAspect * 3.0, 3.0) + vec2(pScrollX * 0.4, 0.0)) - 0.5;

    // Subtle studio illumination gradient (measured from immersive-g.com)
    float studioGrad = 1.0 + (vUv.y - 0.5) * 0.028 + (0.5 - vUv.x) * 0.020;
    vec3 plasterAlbedo = (plasterBase + vec3(trowelMacro * 0.24 + trowelMicro * 0.14 + mottle * 0.052)) * studioGrad;

    // 2. Interactive hover/touch fluid trail
    vec4 flow = texture2D(tFlow, vUv);
    float flowDensity = flow.b;
    vec2 flowVel = flow.xy;
    float velMag = length(flowVel);

    // 3. Symmetrical ambient breathing reliefs drifting gently over the iconic Hall:
    //    UN emblem + soaring doves, left flags & curved desks, right flags & curved desks!
    float t = uTime;
    vec2 c1 = vec2(0.50 + sin(t * 0.15) * 0.12, 0.64 + cos(t * 0.12) * 0.10); // emblem, doves, podium
    float p1 = pow(0.5 + 0.5 * sin(t * 0.40), 1.15) * 0.96;

    vec2 c2 = vec2(0.20 + cos(t * 0.13 + 1.1) * 0.08, 0.42 + sin(t * 0.11 + 0.6) * 0.14); // left flags & desks
    float p2 = pow(0.5 + 0.5 * sin(t * 0.40 + 2.094), 1.25) * 0.88;

    vec2 c3 = vec2(0.80 + sin(t * 0.12 + 2.9) * 0.08, 0.42 + cos(t * 0.14 + 1.9) * 0.14); // right flags & desks
    float p3 = pow(0.5 + 0.5 * sin(t * 0.40 + 4.189), 1.25) * 0.88;

    float ambientField = max(
      max(ambientSpot(vUv, c1, 0.24, p1), ambientSpot(vUv, c2, 0.21, p2)),
      ambientSpot(vUv, c3, 0.21, p3)
    );
    ambientField *= (1.0 - step(0.5, uStaticFallback) * 0.6);

    // 4. ZERO-WARP, 100% NATIVE-SHARPNESS (1671x941) sample of the UN General Assembly Hall!
    vec2 mUv = muralUv(vUv);
    float rawRatio = texture2D(tMural, mUv).r + 0.50; // 0.5 -> 1.000 exact rear wall tone!
    float sculptRatio = mix(1.0, clamp(rawRatio, 0.62, 1.36), 0.96);

    // Clean organic aperture (ZERO blur inside the sculpture itself!)
    float maskNoise = fbm(vUv * vec2(uAspect * 4.2, 4.2) - flowVel * 0.4 + vec2(t * 0.015, 0.0));
    float field = max(max(flowDensity * 1.40, ambientField), uStaticFallback * 0.92);
    float dynamicReveal = smoothstep(0.16, 0.64, field + (maskNoise - 0.5) * 0.15);

    // Keep the central circular UN emblem permanently carved into the plaster (~65% visible),
    // softly feathered inside the outer ring so it stays grounded & iconic without fighting text.
    // Measured strictly in mural UV space so it remains locked to the emblem on every viewport.
    vec2 embDiff = (mUv - vec2(0.50, 0.585)) * vec2(uMuralAspect, 1.0);
    float embDist = length(embDiff);
    float embMask = 1.0 - smoothstep(0.115, 0.215, embDist + (maskNoise - 0.5) * 0.024);
    float persistentEmblem = embMask * 0.66;

    float reveal = max(dynamicReveal, persistentEmblem);

    // Pure single-slab multiplication: every dove feather, flag fold, UN leaf, podium step & mic
    // emerges razor-sharp directly out of the unbroken #b69e86 Venetian plaster wall!
    vec3 finalCol = plasterAlbedo * mix(1.0, sculptRatio, reveal);

    // Minimal living smoke-wisp tint — STRICTLY Smoked Blue (#596B80), zero violet!
    // Appears ONLY on hover / click / touch — largely warm beige with delicate drifting
    // wisps of muted blue playing softly inside the reveal (0% on idle ambient reveals!).
    vec3 smokedBlue = vec3(0.349, 0.420, 0.502); // #596b80

    // Domain-warped curling smoke coordinates advected slightly by pointer velocity & time
    vec2 smokeUv = vUv * vec2(uAspect * 2.8, 2.8) - flowVel * 1.6;
    vec2 warp = vec2(
      fbm(smokeUv + vec2(t * 0.08, -t * 0.05)),
      fbm(smokeUv + vec2(5.2 - t * 0.06, 1.3 + t * 0.07))
    );
    float blueWisp = smoothstep(0.55, 0.84, fbm(smokeUv * 1.15 + warp * 1.45 + vec2(t * 0.05, 0.4)));

    // Confine smoke strictly inside the interactive hover/click trail
    float hoverEnvelope = smoothstep(0.14, 0.68, flowDensity + (maskNoise - 0.5) * 0.12);
    float blueAlpha = blueWisp * hoverEnvelope * 0.24;

    // Layer whisper-thin blue wisps onto the already-multiplied warm beige relief (majority stays pure beige!)
    finalCol = mix(finalCol, (smokedBlue * 1.16) * mix(1.0, sculptRatio, reveal), blueAlpha);

    // Whisper-subtle Smoked Blue edge sheen strictly on brisk active hover strokes (0% idle!)
    vec2 texel = vec2(1.0 / 1671.0, 1.0 / 941.0);
    float rx = texture2D(tMural, clamp(mUv + vec2(texel.x, 0.0), 0.001, 0.999)).r -
               texture2D(tMural, clamp(mUv - vec2(texel.x, 0.0), 0.001, 0.999)).r;
    float ry = texture2D(tMural, clamp(mUv + vec2(0.0, texel.y), 0.001, 0.999)).r -
               texture2D(tMural, clamp(mUv - vec2(0.0, texel.y), 0.001, 0.999)).r;
    float crispEdge = smoothstep(0.020, 0.095, length(vec2(rx, ry)));
    float sheenAmt = clamp(velMag * 2.8 * crispEdge * smoothstep(0.18, 0.62, flowDensity), 0.0, 0.11);
    finalCol = mix(finalCol, smokedBlue, sheenAmt);

    gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
  }
`;
