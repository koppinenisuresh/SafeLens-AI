import type { PhotoAdjustments, StructuredPhotoEditPlan } from '../types';

export interface CanvasEditPlan {
  adjustments: PhotoAdjustments;
  sharpen: number; // 0 to 1
  sketch: boolean;
  monochrome: boolean;
  cinematic: boolean;
  hdr: boolean;
  putBehindSubject: boolean;
  addStars: boolean;
  addAsteroids: boolean;
  addPlanets: boolean;
  addClouds: boolean;
  addSnow: boolean;
  addHearts: boolean;
  addGlow: boolean;
  rotateDeg: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
  backgroundBlur: boolean;
  backgroundScene: 'none' | 'space' | 'night' | 'sunset' | 'ocean' | 'forest' | 'neon';
  backgroundTintColor: string | null;
  backgroundGradient: [string, string] | null;
  overlayText: string | null;
  overlayPosition: 'bottom' | 'center' | 'top';
  borderColor: string | null;
  summaryTags: string[];
}

function extractOverlayText(prompt: string): string | null {
  const quoted = prompt.match(/["“']([^"”']{1,64})["”']/);
  if (quoted?.[1]) return quoted[1].trim();

  const labeled = prompt.match(
    /\b(?:add text|text overlay|write text|write|watermark|caption|overlay|text)\s*[:=-]?\s+([a-zA-Z0-9\s.,!?&@#+-]{2,50})$/i
  );
  if (labeled?.[1]) {
    return labeled[1]
      .replace(/\b(at the top|at the bottom|in the center|on it|to photo|on photo)\b/gi, '')
      .trim();
  }
  return null;
}

const COLOR_HEX_MAP: Record<string, string> = {
  red: '#B91C1C',
  erupu: '#B91C1C',
  crimson: '#991B1B',
  blue: '#1E3A8A',
  neelam: '#1E3A8A',
  sky: '#0284C7',
  navy: '#0F172A',
  teal: '#0D9488',
  cyan: '#0891B2',
  aqua: '#14B8A6',
  green: '#047857',
  pachaga: '#047857',
  emerald: '#059669',
  purple: '#6D28D9',
  violet: '#5B21B6',
  pink: '#BE185D',
  gulabi: '#BE185D',
  yellow: '#CA8A04',
  pasupu: '#CA8A04',
  gold: '#D97706',
  orange: '#C2410C',
  white: '#F8FAFC',
  tellaga: '#F8FAFC',
  telupu: '#F8FAFC',
  black: '#070B16',
  nalla: '#070B16',
  nalupu: '#070B16',
  dark: '#0B1325',
};

function resolveCssColor(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (COLOR_HEX_MAP[lower]) return COLOR_HEX_MAP[lower];
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(trimmed)) return trimmed;
  if (/^(rgb|rgba|hsl|hsla)\(/i.test(trimmed)) return trimmed;
  if (/^[a-z]{3,20}$/i.test(trimmed)) return trimmed;
  return null;
}

export function buildCanvasEditPlan(
  prompt: string,
  baseAdjustments: PhotoAdjustments,
  useSliderOnly = false,
  aiPlan?: StructuredPhotoEditPlan
): CanvasEditPlan {
  const lower = (prompt || '').toLowerCase();
  const adj: PhotoAdjustments = { ...baseAdjustments };
  const summaryTags: string[] = [];

  let sharpen = 0;
  let sketch = false;
  let monochrome = false;
  let cinematic = false;
  let hdr = false;
  let putBehindSubject = Boolean(aiPlan?.putBehindSubject);
  let addStars = Boolean(aiPlan?.addStars);
  let addAsteroids = Boolean(aiPlan?.addAsteroids);
  let addPlanets = Boolean(aiPlan?.addPlanets);
  let addClouds = Boolean(aiPlan?.addClouds);
  let addSnow = Boolean(aiPlan?.addSnow);
  let addHearts = Boolean(aiPlan?.addHearts);
  let addGlow = Boolean(aiPlan?.addGlow);
  let rotateDeg: 0 | 90 | 180 | 270 = aiPlan?.rotateDeg || 0;
  let flipH = Boolean(aiPlan?.flipH);
  let flipV = Boolean(aiPlan?.flipV);
  let backgroundBlur = false;
  let backgroundScene: CanvasEditPlan['backgroundScene'] = aiPlan?.backgroundScene || 'none';
  let backgroundTintColor: string | null = resolveCssColor(aiPlan?.backgroundColor);
  let backgroundGradient: [string, string] | null = null;
  let overlayText: string | null = aiPlan?.overlayText?.trim() || null;
  let borderColor: string | null = resolveCssColor(aiPlan?.borderColor);

  const overlayPosition: 'bottom' | 'center' | 'top' = /\btop\b/.test(lower)
    ? 'top'
    : /\bcenter\b|\bmiddle\b/.test(lower)
    ? 'center'
    : 'bottom';

  if (!useSliderOnly && (lower.trim() || aiPlan)) {
    // Rotate & Flip
    if (!rotateDeg) {
      if (/\b(180|upside down|tiragesey)\b/.test(lower)) {
        rotateDeg = 180;
      } else if (/\b(270|rotate left|counter\s*clockwise|anti\s*clockwise)\b/.test(lower)) {
        rotateDeg = 270;
      } else if (/\b(rotate|90|tippu|rotate right|clockwise)\b/.test(lower)) {
        rotateDeg = 90;
      }
    }
    if (rotateDeg) summaryTags.push(`Rotated ${rotateDeg}°`);

    if (!flipV && /\b(flip vertical|vertical flip)\b/.test(lower)) {
      flipV = true;
    } else if (!flipH && !flipV && /\b(flip|mirror)\b/.test(lower)) {
      flipH = true;
    }
    if (flipV) summaryTags.push('Flipped Vertical');
    if (flipH) summaryTags.push('Mirrored');

    // Brightness & Contrast from AI Plan + English/Tanglish fallback
    if (typeof aiPlan?.brightness === 'number' && aiPlan.brightness !== 100) {
      adj.brightness = Math.max(50, Math.min(180, aiPlan.brightness));
      summaryTags.push(adj.brightness > 100 ? 'Brightened' : 'Darkened');
    } else if (
      /\b(bright|brighten|brighter|brightness\s*pench\w*|light\s*pench\w*|penchu|ekkuva|illuminate)\b/.test(
        lower
      )
    ) {
      adj.brightness = Math.min(165, Math.max(adj.brightness, 130));
      summaryTags.push('Brightened');
    } else if (/\b(darken|darker|moody|low key|dim|tagginchu|thakkuva)\b/.test(lower)) {
      adj.brightness = Math.max(68, Math.min(adj.brightness, 80));
      summaryTags.push('Darkened');
    }

    if (typeof aiPlan?.contrast === 'number' && aiPlan.contrast !== 100) {
      adj.contrast = Math.max(50, Math.min(180, aiPlan.contrast));
      summaryTags.push('Balanced Contrast');
    }

    if (/\b(hdr)\b/.test(lower)) {
      hdr = true;
      adj.contrast = Math.max(adj.contrast, 134);
      adj.saturation = Math.max(adj.saturation, 132);
      sharpen = Math.max(sharpen, 0.55);
      summaryTags.push('HDR Enhanced');
    } else if (/\b(contrast|pop|vivid|vibrant|punchy)\b/.test(lower)) {
      adj.contrast = Math.min(165, Math.max(adj.contrast, 126));
      adj.saturation = Math.min(175, Math.max(adj.saturation, 128));
      summaryTags.push('Vivid Contrast');
    }

    if (/\b(cinematic|film|movie|dramatic)\b/.test(lower)) {
      cinematic = true;
      adj.contrast = Math.max(adj.contrast, 122);
      adj.vignette = Math.max(adj.vignette, 38);
      summaryTags.push('Cinematic Grade');
    }
    if (/\b(warm|sunset|golden|amber|sunny)\b/.test(lower)) {
      adj.warmth = Math.max(adj.warmth, 28);
      adj.saturation = Math.max(adj.saturation, 118);
      if (backgroundScene === 'none' && /\b(sunset|background|sky|scene)\b/.test(lower)) {
        backgroundScene = 'sunset';
      }
      summaryTags.push('Warm Golden');
    }
    if (/\b(cool|teal|navy|ocean|cyan|studio|cold|ice)\b/.test(lower)) {
      adj.warmth = Math.min(adj.warmth, -26);
      adj.contrast = Math.max(adj.contrast, 114);
      summaryTags.push('Cool Teal Studio');
    }
    if (aiPlan?.sepia || /\b(vintage|retro|sepia|classic|old)\b/.test(lower)) {
      adj.sepia = Math.max(adj.sepia, 68);
      adj.contrast = Math.max(adj.contrast, 108);
      adj.vignette = Math.max(adj.vignette, 34);
      summaryTags.push('Vintage Sepia');
    }
    if (
      aiPlan?.grayscale ||
      /\b(black and white|black & white|b&w|bw|monochrome|grayscale|greyscale)\b/.test(lower)
    ) {
      monochrome = true;
      adj.saturation = 0;
      adj.contrast = Math.max(adj.contrast, 124);
      summaryTags.push('Monochrome B&W');
    }
    if (/\b(sketch|pencil|drawing|cartoon|outline)\b/.test(lower)) {
      sketch = true;
      summaryTags.push('Pencil Sketch');
    }

    if (typeof aiPlan?.sharpen === 'number' && aiPlan.sharpen > 0) {
      sharpen = Math.max(sharpen, Math.min(1, aiPlan.sharpen));
      summaryTags.push('Sharpened Clarity');
    } else if (
      /\b(sharpen|sharp|crisp|clarity|clear|textbook|enhance|hd|detail|readability)\b/.test(lower)
    ) {
      sharpen = Math.max(sharpen, 0.65);
      adj.contrast = Math.max(adj.contrast, 114);
      summaryTags.push('Sharpened Clarity');
    }

    // Visual Creative Elements (English + Tanglish)
    if (/\b(stars|starry|star|chukkalu|nakshatra|nakshatralu|galaxy|space|cosmos)\b/.test(lower)) {
      addStars = true;
    }
    if (/\b(asteroid|asteroids|austroid|austroids|meteor|meteors|ulkal|ulkalu|comet)\b/.test(lower)) {
      addAsteroids = true;
    }
    if (/\b(planet|planets|graham|grahalu|saturn|mars|earth|jupiter)\b/.test(lower)) {
      addPlanets = true;
    }
    if (/\b(cloud|clouds|meghalu|megham)\b/.test(lower)) {
      addClouds = true;
    }
    if (/\b(snow|snowfall|snowflakes|winter|manchu)\b/.test(lower)) {
      addSnow = true;
    }
    if (/\b(heart|hearts|love|prema)\b/.test(lower)) {
      addHearts = true;
    }
    if (/\b(glow|aura|halo|shine|velugu|neon|sparkle)\b/.test(lower)) {
      addGlow = true;
    }
    if (/\b(behind|back|background|backdrop|vanakala|venakala|venaka|venuka)\b/.test(lower)) {
      putBehindSubject = true;
    }

    if (addStars) summaryTags.push('Stars');
    if (addAsteroids) summaryTags.push('Asteroids');
    if (addPlanets) summaryTags.push('Planets');
    if (addClouds) summaryTags.push('Clouds');
    if (addSnow) summaryTags.push('Snowfall');
    if (addHearts) summaryTags.push('Hearts');
    if (addGlow) summaryTags.push('Luminous Glow');

    if (addStars || addAsteroids || addPlanets) {
      if (backgroundScene === 'none') backgroundScene = 'space';
      putBehindSubject = true;
    }

    // Scene Gradients
    if (backgroundScene === 'space') {
      backgroundGradient = ['#050816', '#172554'];
    } else if (backgroundScene === 'night') {
      backgroundGradient = ['#090D1C', '#1E3A8A'];
    } else if (backgroundScene === 'sunset') {
      backgroundGradient = ['#EA580C', '#7C3AED'];
    } else if (backgroundScene === 'ocean') {
      backgroundGradient = ['#0F172A', '#0D9488'];
    } else if (backgroundScene === 'forest') {
      backgroundGradient = ['#064E3B', '#0F172A'];
    } else if (backgroundScene === 'neon') {
      backgroundGradient = ['#0D9488', '#9333EA'];
    }

    // Blur & Background Color
    if (typeof aiPlan?.blur === 'number' && aiPlan.blur > 0) {
      adj.blur = Math.max(adj.blur, Math.min(12, aiPlan.blur));
      summaryTags.push('Soft Blur');
    } else if (
      /\b(background blur|blur background|bokeh|portrait mode|depth of field)\b/.test(lower)
    ) {
      backgroundBlur = true;
      summaryTags.push('Background Blur');
    } else if (/\bblur|soft\b/.test(lower)) {
      adj.blur = Math.max(adj.blur, 3.5);
      summaryTags.push('Soft Blur');
    }

    if (!backgroundTintColor && /\b(background|backdrop|bg|marchu|color|rangu)\b/.test(lower)) {
      for (const [colorWord, hex] of Object.entries(COLOR_HEX_MAP)) {
        if (new RegExp(`\\b${colorWord}\\b`).test(lower)) {
          backgroundTintColor = hex;
          break;
        }
      }
      if (!backgroundTintColor && backgroundScene === 'none') {
        backgroundTintColor = '#0F172A';
      }
    }
    if (backgroundTintColor) {
      summaryTags.push('Custom Background');
    }

    if (/\bvignette\b/.test(lower)) {
      adj.vignette = Math.max(adj.vignette, 45);
      summaryTags.push('Vignette');
    }

    if (!overlayText) {
      overlayText = extractOverlayText(prompt);
    }
    if (overlayText) {
      summaryTags.push(`Text: "${overlayText}"`);
    }

    if (!borderColor && /\b(border|frame)\b/.test(lower)) {
      borderColor = '#14B8A6';
      for (const [colorWord, hex] of Object.entries(COLOR_HEX_MAP)) {
        if (new RegExp(`\\b${colorWord}\\b`).test(lower)) {
          borderColor = hex;
          break;
        }
      }
    }
    if (borderColor) {
      summaryTags.push('Custom Border');
    }

    if (summaryTags.length === 0) {
      adj.brightness = 106;
      adj.contrast = 112;
      adj.saturation = 110;
      sharpen = 0.35;
      summaryTags.push('Auto Enhanced');
    }
  } else {
    summaryTags.push('Manual Adjustments');
  }

  adj.filterSummary = summaryTags.join(' · ');

  return {
    adjustments: adj,
    sharpen,
    sketch,
    monochrome,
    cinematic,
    hdr,
    putBehindSubject,
    addStars,
    addAsteroids,
    addPlanets,
    addClouds,
    addSnow,
    addHearts,
    addGlow,
    rotateDeg,
    flipH,
    flipV,
    backgroundBlur,
    backgroundScene,
    backgroundTintColor,
    backgroundGradient,
    overlayText,
    overlayPosition,
    borderColor,
    summaryTags,
  };
}

function applySharpenConvolution(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number
) {
  if (amount <= 0) return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src);
  const weight = 1 + 4 * amount;
  const edge = -amount;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      const up = ((y - 1) * width + x) * 4;
      const down = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;

      for (let c = 0; c < 3; c++) {
        out[idx + c] =
          src[idx + c] * weight +
          (src[up + c] + src[down + c] + src[left + c] + src[right + c]) * edge;
      }
    }
  }
  imgData.data.set(out);
  ctx.putImageData(imgData, 0, 0);
}

function applySketchFilter(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const src = imgData.data;
  const gray = new Float32Array(width * height);

  for (let i = 0; i < width * height; i++) {
    const p = i * 4;
    gray[i] = 0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2];
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const gx =
        -gray[i - width - 1] +
        gray[i - width + 1] -
        2 * gray[i - 1] +
        2 * gray[i + 1] -
        gray[i + width - 1] +
        gray[i + width + 1];
      const gy =
        -gray[i - width - 1] -
        2 * gray[i - width] -
        gray[i - width + 1] +
        gray[i + width - 1] +
        2 * gray[i + width] +
        gray[i + width + 1];
      const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 1.45);
      const tone = Math.max(0, Math.min(255, 255 - mag * 0.88 - (255 - gray[i]) * 0.14));
      const p = i * 4;
      src[p] = tone;
      src[p + 1] = tone;
      src[p + 2] = Math.min(255, tone + 4);
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function isInCenterSafeZone(
  x: number,
  y: number,
  width: number,
  height: number,
  radiusRatio = 0.34
): boolean {
  const dx = (x - width * 0.5) / (width * radiusRatio);
  const dy = (y - height * 0.5) / (height * radiusRatio);
  return dx * dx + dy * dy < 1;
}

function drawStarsOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  avoidCenter: boolean
) {
  ctx.save();
  const count = Math.min(180, Math.max(100, Math.round((width * height) / 5500)));
  for (let i = 0; i < count; i++) {
    const sx = ((i * 211 + 37) % Math.max(10, width - 12)) + 6;
    const sy = ((i * 137 + 23) % Math.max(10, height - 12)) + 6;
    if (avoidCenter && isInCenterSafeZone(sx, sy, width, height, 0.31)) continue;

    const r = i % 11 === 0 ? 2.8 : i % 4 === 0 ? 1.8 : 1.1;
    const color =
      i % 7 === 0
        ? 'rgba(153, 246, 228, 0.95)'
        : i % 5 === 0
        ? 'rgba(254, 240, 138, 0.92)'
        : 'rgba(255, 255, 255, 0.94)';

    // Soft star glow halo
    if (i % 4 === 0) {
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4.2);
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();

    // 4-point diffraction spikes on hero stars
    if (i % 13 === 0) {
      const spikeLen = r * 4.2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx - spikeLen, sy);
      ctx.lineTo(sx + spikeLen, sy);
      ctx.moveTo(sx, sy - spikeLen);
      ctx.lineTo(sx, sy + spikeLen);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAsteroidsOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  avoidCenter: boolean
) {
  ctx.save();
  const spots: Array<[number, number, number, number]> = [
    [0.14, 0.18, 0.036, 0.6],
    [0.83, 0.17, 0.044, 0.55],
    [0.2, 0.78, 0.032, 0.45],
    [0.86, 0.74, 0.042, 0.5],
    [0.11, 0.47, 0.026, 0.52],
    [0.89, 0.44, 0.029, 0.48],
    [0.64, 0.12, 0.024, 0.58],
    [0.34, 0.86, 0.025, 0.42],
  ];

  const baseScale = Math.min(width, height);

  spots.forEach(([nx, ny, sizeRatio, angle], idx) => {
    const cx = width * nx;
    const cy = height * ny;
    if (avoidCenter && isInCenterSafeZone(cx, cy, width, height, 0.28)) return;

    const r = Math.max(10, baseScale * sizeRatio);

    // 1. Glowing motion/dust trail behind the asteroid
    const trailLen = r * 5.2;
    const tx = cx - Math.cos(angle) * trailLen;
    const ty = cy - Math.sin(angle) * trailLen;
    const trailGrad = ctx.createLinearGradient(tx, ty, cx, cy);
    trailGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    trailGrad.addColorStop(0.55, idx % 2 === 0 ? 'rgba(251, 146, 60, 0.25)' : 'rgba(94, 234, 212, 0.24)');
    trailGrad.addColorStop(1, idx % 2 === 0 ? 'rgba(253, 186, 116, 0.72)' : 'rgba(153, 246, 228, 0.72)');

    const perpX = -Math.sin(angle) * (r * 0.58);
    const perpY = Math.cos(angle) * (r * 0.58);
    ctx.fillStyle = trailGrad;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(cx + perpX, cy + perpY);
    ctx.lineTo(cx - perpX, cy - perpY);
    ctx.closePath();
    ctx.fill();

    // 2. Irregular rocky polygonal asteroid body
    const vertices = 9;
    const points: Array<[number, number]> = [];
    for (let v = 0; v < vertices; v++) {
      const a = (v / vertices) * Math.PI * 2;
      const jitter = 0.74 + (((idx * 7 + v * 13) % 10) / 10) * 0.36;
      points.push([cx + Math.cos(a) * r * jitter, cy + Math.sin(a) * r * jitter]);
    }

    ctx.beginPath();
    points.forEach(([px, py], pIdx) => {
      if (pIdx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();

    const rockGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 1.15);
    rockGrad.addColorStop(0, '#CBD5E1');
    rockGrad.addColorStop(0.45, '#64748B');
    rockGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = rockGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 3. Rocky surface craters
    for (let c = 0; c < 3; c++) {
      const ca = (c * 2.1 + idx) % (Math.PI * 2);
      const cd = r * (0.28 + (c % 2) * 0.16);
      const cr = r * (0.14 + (c === 0 ? 0.07 : 0));
      const crX = cx + Math.cos(ca) * cd;
      const crY = cy + Math.sin(ca) * cd;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
      ctx.beginPath();
      ctx.arc(crX, crY, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  });
  ctx.restore();
}

function drawPlanetsOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  const base = Math.min(width, height);

  // Ringed gas planet top-right
  const p1x = width * 0.84;
  const p1y = height * 0.22;
  const p1r = Math.max(22, base * 0.068);

  const p1Halo = ctx.createRadialGradient(p1x, p1y, p1r * 0.6, p1x, p1y, p1r * 2.1);
  p1Halo.addColorStop(0, 'rgba(94, 234, 212, 0.25)');
  p1Halo.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = p1Halo;
  ctx.beginPath();
  ctx.arc(p1x, p1y, p1r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  const p1Grad = ctx.createRadialGradient(p1x - p1r * 0.35, p1y - p1r * 0.35, p1r * 0.1, p1x, p1y, p1r);
  p1Grad.addColorStop(0, '#99F6E4');
  p1Grad.addColorStop(0.55, '#0D9488');
  p1Grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = p1Grad;
  ctx.beginPath();
  ctx.arc(p1x, p1y, p1r, 0, Math.PI * 2);
  ctx.fill();

  // Tilted ring
  ctx.save();
  ctx.translate(p1x, p1y);
  ctx.rotate(-0.35);
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.68)';
  ctx.lineWidth = Math.max(2, p1r * 0.14);
  ctx.beginPath();
  ctx.ellipse(0, 0, p1r * 1.85, p1r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Warm amber planet bottom-left
  const p2x = width * 0.15;
  const p2y = height * 0.78;
  const p2r = Math.max(16, base * 0.05);
  const p2Grad = ctx.createRadialGradient(p2x - p2r * 0.35, p2y - p2r * 0.3, p2r * 0.1, p2x, p2y, p2r);
  p2Grad.addColorStop(0, '#FDBA74');
  p2Grad.addColorStop(0.6, '#EA580C');
  p2Grad.addColorStop(1, '#431407');
  ctx.fillStyle = p2Grad;
  ctx.beginPath();
  ctx.arc(p2x, p2y, p2r, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCloudsOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  const puffs: Array<[number, number, number]> = [
    [0.18, 0.16, 0.075],
    [0.24, 0.14, 0.09],
    [0.31, 0.16, 0.07],
    [0.72, 0.2, 0.08],
    [0.79, 0.18, 0.095],
    [0.86, 0.21, 0.07],
    [0.14, 0.84, 0.08],
    [0.22, 0.82, 0.09],
    [0.78, 0.84, 0.085],
    [0.85, 0.82, 0.075],
  ];
  const base = Math.min(width, height);
  for (const [nx, ny, rr] of puffs) {
    const cx = width * nx;
    const cy = height * ny;
    const r = base * rr;
    const grad = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
    grad.addColorStop(0, 'rgba(248, 250, 252, 0.62)');
    grad.addColorStop(0.65, 'rgba(226, 232, 240, 0.36)');
    grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSnowOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  const count = 90;
  for (let i = 0; i < count; i++) {
    const sx = ((i * 181 + 29) % (width - 10)) + 5;
    const sy = ((i * 149 + 19) % (height - 10)) + 5;
    const r = i % 5 === 0 ? 4.2 : i % 2 === 0 ? 2.6 : 1.6;
    ctx.fillStyle = `rgba(255, 255, 255, ${i % 3 === 0 ? 0.88 : 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeartsOverlay(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.save();
  const spots: Array<[number, number, number]> = [
    [0.12, 0.18, 18],
    [0.88, 0.16, 22],
    [0.14, 0.82, 20],
    [0.86, 0.82, 18],
    [0.24, 0.11, 13],
    [0.76, 0.88, 15],
  ];
  for (const [nx, ny, s] of spots) {
    const cx = width * nx;
    const cy = height * ny;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(s * 0.5, -s * 0.35, s * 1.2, s * 0.2, 0, s);
    ctx.bezierCurveTo(-s * 1.2, s * 0.2, -s * 0.5, -s * 0.35, 0, s * 0.35);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawTransformedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  srcW: number,
  srcH: number,
  outW: number,
  outH: number,
  plan: CanvasEditPlan
) {
  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((plan.rotateDeg * Math.PI) / 180);
  ctx.scale(plan.flipH ? -1 : 1, plan.flipV ? -1 : 1);
  ctx.drawImage(img, -srcW / 2, -srcH / 2, srcW, srcH);
  ctx.restore();
}

function computeCornerLuminance(ctx: CanvasRenderingContext2D, w: number, h: number): number {
  const sample = Math.max(4, Math.min(18, Math.floor(Math.min(w, h) * 0.05)));
  const corners: Array<[number, number]> = [
    [0, 0],
    [Math.max(0, w - sample), 0],
    [0, Math.max(0, h - sample)],
    [Math.max(0, w - sample), Math.max(0, h - sample)],
  ];
  let sum = 0;
  let count = 0;
  for (const [cx, cy] of corners) {
    const data = ctx.getImageData(cx, cy, sample, sample).data;
    for (let i = 0; i < data.length; i += 4) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      count++;
    }
  }
  return count > 0 ? sum / count : 128;
}

function createDarkSkyCutoutCanvas(
  srcCanvas: HTMLCanvasElement,
  thresholdLuma: number
): HTMLCanvasElement {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const sCtx = srcCanvas.getContext('2d');
  const oCtx = out.getContext('2d');
  if (!sCtx || !oCtx) return srcCanvas;

  const imgData = sCtx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const low = Math.max(8, thresholdLuma + 8);
  const high = low + 42;

  for (let i = 0; i < d.length; i += 4) {
    const luma = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (luma <= low) {
      d[i + 3] = 0;
    } else if (luma < high) {
      const t = (luma - low) / (high - low);
      d[i + 3] = Math.round(d[i + 3] * t);
    }
  }
  oCtx.putImageData(imgData, 0, 0);
  return out;
}

export function applyCanvasPhotoEdit(
  imgSrc: string,
  prompt: string,
  baseAdjustments: PhotoAdjustments,
  useSliderOnly = false,
  targetCanvas?: HTMLCanvasElement | null,
  aiPlan?: StructuredPhotoEditPlan
): Promise<{ editedDataUrl: string; plan: CanvasEditPlan }> {
  const plan = buildCanvasEditPlan(prompt, baseAdjustments, useSliderOnly, aiPlan);
  const adj = plan.adjustments;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = targetCanvas || document.createElement('canvas');
        const maxDim = 1400;
        let srcW = img.naturalWidth || 800;
        let srcH = img.naturalHeight || 600;
        if (srcW > maxDim || srcH > maxDim) {
          const scale = maxDim / Math.max(srcW, srcH);
          srcW = Math.round(srcW * scale);
          srcH = Math.round(srcH * scale);
        }

        const swapAxes = plan.rotateDeg === 90 || plan.rotateDeg === 270;
        const width = swapAxes ? srcH : srcW;
        const height = swapAxes ? srcW : srcH;

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

        ctx.clearRect(0, 0, width, height);

        const filterParts = [
          `brightness(${adj.brightness}%)`,
          `contrast(${adj.contrast}%)`,
          `saturate(${plan.monochrome ? 0 : adj.saturation}%)`,
          `sepia(${adj.sepia}%)`,
          `hue-rotate(${adj.hueRotate}deg)`,
        ];
        if (adj.blur > 0) {
          filterParts.push(`blur(${adj.blur}px)`);
        }

        // Prepare transformed filtered image on offscreen canvas first
        const fgCanvas = document.createElement('canvas');
        fgCanvas.width = width;
        fgCanvas.height = height;
        const fgCtx = fgCanvas.getContext('2d');
        if (!fgCtx) {
          reject(new Error('Canvas foreground context unavailable'));
          return;
        }
        fgCtx.filter = filterParts.join(' ');
        drawTransformedImage(fgCtx, img, srcW, srcH, width, height, plan);
        fgCtx.filter = 'none';

        const hasSceneBackdrop =
          plan.backgroundBlur ||
          plan.backgroundTintColor !== null ||
          plan.backgroundGradient !== null ||
          plan.putBehindSubject ||
          plan.addStars ||
          plan.addAsteroids ||
          plan.addPlanets ||
          plan.addClouds;

        if (hasSceneBackdrop) {
          const cornerLuma = computeCornerLuminance(fgCtx, width, height);
          const isDarkSkyPhoto = cornerLuma < 52;

          // 1. Paint Background Base Layer
          if (plan.backgroundGradient) {
            const bgGrad = ctx.createLinearGradient(0, 0, width, height);
            bgGrad.addColorStop(0, plan.backgroundGradient[0]);
            bgGrad.addColorStop(1, plan.backgroundGradient[1]);
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, width, height);
          } else if (plan.backgroundTintColor) {
            ctx.fillStyle = plan.backgroundTintColor;
            ctx.fillRect(0, 0, width, height);
          } else {
            ctx.save();
            ctx.filter = plan.backgroundBlur
              ? `${filterParts.join(' ')} blur(10px)`
              : filterParts.join(' ');
            drawTransformedImage(ctx, img, srcW, srcH, width, height, plan);
            ctx.restore();
          }

          // Blend photo subtly into non-dark-sky backgrounds when changing background color
          if (!isDarkSkyPhoto && (plan.backgroundGradient || plan.backgroundTintColor)) {
            ctx.save();
            ctx.globalAlpha = 0.25;
            ctx.filter = `${filterParts.join(' ')} blur(8px)`;
            drawTransformedImage(ctx, img, srcW, srcH, width, height, plan);
            ctx.restore();

            if (plan.backgroundTintColor) {
              ctx.save();
              ctx.globalAlpha = 0.55;
              ctx.fillStyle = plan.backgroundTintColor;
              ctx.fillRect(0, 0, width, height);
              ctx.restore();
            }
          }

          // 2. Optional Luminous Glow behind center subject
          if (plan.addGlow || isDarkSkyPhoto) {
            const glowRadius = Math.max(width, height) * 0.44;
            const halo = ctx.createRadialGradient(
              width * 0.5,
              height * 0.5,
              glowRadius * 0.12,
              width * 0.5,
              height * 0.5,
              glowRadius
            );
            halo.addColorStop(
              0,
              plan.addGlow ? 'rgba(94, 234, 212, 0.34)' : 'rgba(148, 163, 184, 0.18)'
            );
            halo.addColorStop(1, 'rgba(15, 23, 42, 0)');
            ctx.fillStyle = halo;
            ctx.fillRect(0, 0, width, height);
          }

          // 3. Draw Background/Surrounding Visual Elements BEHIND the subject
          if (plan.addStars) drawStarsOverlay(ctx, width, height, !isDarkSkyPhoto);
          if (plan.addPlanets) drawPlanetsOverlay(ctx, width, height);
          if (plan.addAsteroids) drawAsteroidsOverlay(ctx, width, height, !isDarkSkyPhoto);
          if (plan.addClouds) drawCloudsOverlay(ctx, width, height);

          // 4. Composite Subject cleanly on top
          if (isDarkSkyPhoto) {
            const subjectCutout = createDarkSkyCutoutCanvas(fgCanvas, cornerLuma);
            ctx.drawImage(subjectCutout, 0, 0);
          } else {
            // Preserve crisp center subject while keeping modified background visible around edges
            const maskedFg = document.createElement('canvas');
            maskedFg.width = width;
            maskedFg.height = height;
            const mCtx = maskedFg.getContext('2d');
            if (mCtx) {
              mCtx.drawImage(fgCanvas, 0, 0);
              mCtx.globalCompositeOperation = 'destination-in';
              const grad = mCtx.createRadialGradient(
                width * 0.5,
                height * 0.48,
                Math.min(width, height) * 0.24,
                width * 0.5,
                height * 0.48,
                Math.max(width, height) * 0.5
              );
              grad.addColorStop(0, 'rgba(0,0,0,1)');
              grad.addColorStop(0.68, 'rgba(0,0,0,0.88)');
              grad.addColorStop(1, 'rgba(0,0,0,0)');
              mCtx.fillStyle = grad;
              mCtx.fillRect(0, 0, width, height);
              ctx.drawImage(maskedFg, 0, 0);
            }
          }
        } else {
          ctx.drawImage(fgCanvas, 0, 0);
          if (plan.addGlow) {
            const halo = ctx.createRadialGradient(
              width * 0.5,
              height * 0.5,
              Math.min(width, height) * 0.15,
              width * 0.5,
              height * 0.5,
              Math.max(width, height) * 0.65
            );
            halo.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
            halo.addColorStop(1, 'rgba(20, 184, 166, 0.08)');
            ctx.fillStyle = halo;
            ctx.fillRect(0, 0, width, height);
          }
        }

        // Snow & Hearts foreground accents
        if (plan.addSnow) drawSnowOverlay(ctx, width, height);
        if (plan.addHearts) drawHeartsOverlay(ctx, width, height);

        // Sketch mode
        if (plan.sketch) {
          applySketchFilter(ctx, width, height);
        }

        // Sharpen convolution
        if (plan.sharpen > 0 && !plan.sketch) {
          applySharpenConvolution(ctx, width, height, plan.sharpen);
        }

        // Warmth / Cool studio color wash
        if (adj.warmth !== 0) {
          ctx.fillStyle =
            adj.warmth > 0
              ? `rgba(245, 158, 11, ${Math.min(0.28, adj.warmth / 170)})`
              : `rgba(20, 184, 166, ${Math.min(0.26, Math.abs(adj.warmth) / 170)})`;
          ctx.fillRect(0, 0, width, height);
        }

        // Cinematic teal-and-amber split wash
        if (plan.cinematic) {
          const cineGrad = ctx.createLinearGradient(0, 0, width, height);
          cineGrad.addColorStop(0, 'rgba(13, 148, 136, 0.16)');
          cineGrad.addColorStop(1, 'rgba(217, 119, 6, 0.14)');
          ctx.fillStyle = cineGrad;
          ctx.fillRect(0, 0, width, height);
        }

        // Vignette radial overlay
        if (adj.vignette > 0) {
          const grad = ctx.createRadialGradient(
            width / 2,
            height / 2,
            Math.min(width, height) * 0.25,
            width / 2,
            height / 2,
            Math.max(width, height) * 0.72
          );
          grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
          grad.addColorStop(1, `rgba(15, 23, 42, ${Math.min(0.85, adj.vignette / 100)})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
        }

        // Optional Border Frame
        if (plan.borderColor) {
          const borderW = Math.max(8, Math.round(Math.min(width, height) * 0.025));
          ctx.strokeStyle = plan.borderColor;
          ctx.lineWidth = borderW;
          ctx.strokeRect(borderW / 2, borderW / 2, width - borderW, height - borderW);
        }

        // Optional Text Overlay
        if (plan.overlayText) {
          const fontSize = Math.max(20, Math.round(width * 0.045));
          ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          const textMetrics = ctx.measureText(plan.overlayText);
          const boxPadX = Math.round(fontSize * 0.9);
          const boxPadY = Math.round(fontSize * 0.45);
          const boxW = Math.min(width - 40, textMetrics.width + boxPadX * 2);
          const boxH = fontSize + boxPadY * 2;
          const boxX = (width - boxW) / 2;
          const boxY =
            plan.overlayPosition === 'top'
              ? 28
              : plan.overlayPosition === 'center'
              ? (height - boxH) / 2
              : height - boxH - 28;

          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.strokeStyle = 'rgba(20, 184, 166, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(boxX, boxY, boxW, boxH, 14);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(plan.overlayText, width / 2, boxY + boxH / 2, boxW - 24);
        }

        resolve({
          editedDataUrl: canvas.toDataURL('image/png'),
          plan,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load image for processing'));
    img.src = imgSrc;
  });
}

/**
 * Generates a high-resolution (800x600) procedural Canvas illustration if
 * external image hosts are unreachable in a restricted browser environment.
 */
export function renderFallbackAiPhotoCanvas(prompt: string): string {
  const width = 800;
  const height = 600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const lower = (prompt || '').toLowerCase();

  if (/\b(moon|night|star|galaxy|space|planet|cosmos|aurora)\b/.test(lower)) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#070D1D');
    sky.addColorStop(0.6, '#0F1E3E');
    sky.addColorStop(1, '#092438');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    drawStarsOverlay(ctx, width, height, false);

    const glow = ctx.createRadialGradient(400, 210, 45, 400, 210, 190);
    glow.addColorStop(0, 'rgba(226, 232, 240, 0.95)');
    glow.addColorStop(0.35, 'rgba(94, 234, 212, 0.25)');
    glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(400, 210, 190, 0, Math.PI * 2);
    ctx.fill();

    const moonGrad = ctx.createRadialGradient(375, 185, 15, 400, 210, 82);
    moonGrad.addColorStop(0, '#F8FAFC');
    moonGrad.addColorStop(0.75, '#CBD5E1');
    moonGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(400, 210, 82, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#0F172A');
    bg.addColorStop(0.55, '#1E3A8A');
    bg.addColorStop(1, '#0D9488');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }

  return canvas.toDataURL('image/png');
}
