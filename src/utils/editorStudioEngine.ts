import type { StructuredPhotoEditPlan } from '../types';

export type EditorCategoryId =
  | 'transform'
  | 'light'
  | 'protone'
  | 'layers'
  | 'effects'
  | 'creative';

export type EditorToolId =
  // Transform (3)
  | 'crop'
  | 'rotate_flip'
  | 'resize'
  // Light & Color (8)
  | 'brightness'
  | 'contrast'
  | 'exposure'
  | 'highlights_shadows'
  | 'whites_blacks'
  | 'saturation'
  | 'vibrance'
  | 'temperature_tint'
  // Pro Tone & Detail (5)
  | 'sharpness_clarity'
  | 'denoise'
  | 'curves'
  | 'levels'
  | 'hsl_grading'
  // Layers & Retouch (7)
  | 'layers'
  | 'masking'
  | 'blending_modes'
  | 'healing_brush'
  | 'clone_stamp'
  | 'dodge_burn'
  | 'lasso_selection'
  // Effects & AI Tools (10)
  | 'blur_bokeh'
  | 'vignette'
  | 'filters_presets'
  | 'background_remover'
  | 'magic_eraser'
  | 'ai_upscale'
  | 'generative_fill'
  | 'sky_replacement'
  | 'ai_face_retouch'
  | 'ai_unblur'
  // Creative (5)
  | 'text_fonts'
  | 'stickers_overlays'
  | 'borders_frames'
  | 'collage_maker'
  | 'drawing_brush';

export interface EditorCategoryMeta {
  id: EditorCategoryId;
  label: string;
  tools: Array<{ id: EditorToolId; label: string; interactive?: boolean }>;
}

export const EDITOR_CATEGORIES: EditorCategoryMeta[] = [
  {
    id: 'transform',
    label: 'Transform',
    tools: [
      { id: 'crop', label: 'Crop' },
      { id: 'rotate_flip', label: 'Rotate & Flip' },
      { id: 'resize', label: 'Resize' },
    ],
  },
  {
    id: 'light',
    label: 'Light & Color',
    tools: [
      { id: 'brightness', label: 'Brightness' },
      { id: 'contrast', label: 'Contrast' },
      { id: 'exposure', label: 'Exposure' },
      { id: 'highlights_shadows', label: 'Highlights & Shadows' },
      { id: 'whites_blacks', label: 'Whites & Blacks' },
      { id: 'saturation', label: 'Saturation' },
      { id: 'vibrance', label: 'Vibrance' },
      { id: 'temperature_tint', label: 'Temperature & Tint' },
    ],
  },
  {
    id: 'protone',
    label: 'Pro Tone',
    tools: [
      { id: 'sharpness_clarity', label: 'Sharpness & Clarity' },
      { id: 'denoise', label: 'Denoise / Noise Reduction' },
      { id: 'curves', label: 'Curves' },
      { id: 'levels', label: 'Levels' },
      { id: 'hsl_grading', label: 'Color Grading / HSL' },
    ],
  },
  {
    id: 'layers',
    label: 'Retouch & Layers',
    tools: [
      { id: 'layers', label: 'Layers' },
      { id: 'masking', label: 'Masking' },
      { id: 'blending_modes', label: 'Blending Modes' },
      { id: 'healing_brush', label: 'Healing Brush', interactive: true },
      { id: 'clone_stamp', label: 'Clone Stamp', interactive: true },
      { id: 'dodge_burn', label: 'Dodge & Burn', interactive: true },
      { id: 'lasso_selection', label: 'Lasso / Selection Tools', interactive: true },
    ],
  },
  {
    id: 'effects',
    label: 'Effects & AI',
    tools: [
      { id: 'blur_bokeh', label: 'Blur / Bokeh' },
      { id: 'vignette', label: 'Vignette' },
      { id: 'filters_presets', label: 'Filters & Presets' },
      { id: 'background_remover', label: 'Background Remover' },
      { id: 'magic_eraser', label: 'Magic Eraser / Object Removal', interactive: true },
      { id: 'ai_upscale', label: 'AI Upscale / Enhance' },
      { id: 'generative_fill', label: 'Generative Fill' },
      { id: 'sky_replacement', label: 'Sky Replacement' },
      { id: 'ai_face_retouch', label: 'AI Face Retouch' },
      { id: 'ai_unblur', label: 'AI Unblur' },
    ],
  },
  {
    id: 'creative',
    label: 'Creative',
    tools: [
      { id: 'text_fonts', label: 'Text & Fonts' },
      { id: 'stickers_overlays', label: 'Stickers & Overlays' },
      { id: 'borders_frames', label: 'Borders & Frames' },
      { id: 'collage_maker', label: 'Collage Maker' },
      { id: 'drawing_brush', label: 'Drawing / Brush Tool', interactive: true },
    ],
  },
];

export interface NormalizedPoint {
  x: number; // 0..1
  y: number; // 0..1
}

export interface RetouchOp {
  id: string;
  kind: 'heal' | 'clone' | 'dodge' | 'burn' | 'magic_erase';
  points: NormalizedPoint[];
  brushSize: number; // normalized 0.01..0.12
  strength: number; // 0..1
  cloneSource?: NormalizedPoint;
}

export interface BrushStroke {
  id: string;
  points: NormalizedPoint[];
  color: string;
  size: number; // px at 1000px base
  opacity: number; // 0..1
  eraser?: boolean;
}

export interface StudioEditorState {
  // Transform
  cropAspect: 'free' | '1:1' | '16:9' | '4:3' | '9:16';
  cropInset: number; // 0..35%
  cropOffsetX: number; // -50..50
  cropOffsetY: number; // -50..50
  rotateRightAngle: number; // -180..180
  rotateQuarterTurns: 0 | 1 | 2 | 3;
  flipH: boolean;
  flipV: boolean;
  resizeScalePct: number; // 25..200

  // Light & Color
  brightness: number; // 40..200
  contrast: number; // 40..200
  exposure: number; // -2..2 EV
  highlights: number; // -100..100
  shadows: number; // -100..100
  whites: number; // -100..100
  blacks: number; // -100..100
  saturation: number; // 0..220
  vibrance: number; // -100..100
  temperature: number; // -100..100
  tint: number; // -100..100

  // Pro Tone & Detail
  sharpness: number; // 0..100
  clarity: number; // -50..100
  denoise: number; // 0..100
  curveShadows: number; // -50..50
  curveMidtones: number; // -50..50
  curveHighlights: number; // -50..50
  levelsBlack: number; // 0..110
  levelsGamma: number; // 0.4..2.2
  levelsWhite: number; // 145..255
  hslBand: 'all' | 'reds' | 'greens' | 'blues' | 'teals' | 'yellows';
  hslHue: number; // -180..180
  hslSat: number; // -100..100
  hslLum: number; // -50..50

  // Layers & Retouch
  baseLayerOpacity: number; // 20..100
  overlayLayerVisible: boolean;
  overlayLayerOpacity: number; // 0..100
  creativeLayerVisible: boolean;
  maskShape: 'none' | 'radial' | 'linear' | 'invert_radial';
  maskFeather: number; // 10..100
  blendMode:
    | 'source-over'
    | 'multiply'
    | 'screen'
    | 'overlay'
    | 'soft-light'
    | 'color-dodge'
    | 'difference';
  blendColor: string;
  blendOpacity: number; // 0..90
  retouchBrushSize: number; // 10..90
  retouchStrength: number; // 10..100
  dodgeOrBurn: 'dodge' | 'burn';
  cloneSource: NormalizedPoint;
  retouchOps: RetouchOp[];
  selectionMode: 'none' | 'rect' | 'lasso';
  selectionPoints: NormalizedPoint[];
  selectionInvert: boolean;

  // Effects & AI Tools
  blurMode: 'gaussian' | 'bokeh';
  blurRadius: number; // 0..20
  vignetteStrength: number; // 0..100
  vignetteRadius: number; // 20..90
  vignetteColor: '#0F172A' | '#FFFFFF';
  presetId:
    | 'none'
    | 'cinematic_teal'
    | 'golden_sunset'
    | 'vintage_film'
    | 'bw_noir'
    | 'pencil_sketch'
    | 'neon_cyber'
    | 'hdr_pop';
  bgRemoveEnabled: boolean;
  bgRemoveSensitivity: number; // 15..95
  bgReplaceMode: 'transparent' | 'navy' | 'white' | 'teal' | 'custom';
  bgCustomColor: string;
  aiUpscaleFactor: 1 | 1.5 | 2;
  generativeFillPrompt: string;
  generativeFillTarget: 'background' | 'sky' | 'selection';
  skyPreset: 'none' | 'space_stars' | 'cosmic_asteroids' | 'golden_sunset' | 'blue_clouds' | 'aurora_night';
  skyBlendThreshold: number; // 15..95
  faceSmooth: number; // 0..100
  faceDetailPop: number; // 0..100
  faceWarmGlow: number; // 0..100
  aiUnblurStrength: number; // 0..100

  // Creative
  overlayText: string;
  textFont: 'Plus Jakarta Sans' | 'Georgia' | 'monospace' | 'Impact';
  textSize: number; // 18..84
  textColor: string;
  textPosition: 'top' | 'center' | 'bottom';
  textBackdrop: boolean;
  stickers: Array<'stars' | 'asteroids' | 'planets' | 'clouds' | 'snow' | 'hearts' | 'glow' | 'seal'>;
  stickerDensity: number; // 1..3
  borderStyle: 'none' | 'solid' | 'double' | 'polaroid' | 'neon';
  borderThickness: number; // 4..48
  borderColor: string;
  collageLayout: 'single' | 'two_up' | 'grid_2x2' | 'three_panel';
  collageGap: number; // 4..32
  collageBgColor: string;
  collageExtraUrls: string[];
  drawColor: string;
  drawSize: number; // 2..40
  drawOpacity: number; // 10..100
  drawStrokes: BrushStroke[];

  // Stored AI plan flags from Gemini 2.5 Flash
  aiPlan?: StructuredPhotoEditPlan;
}

export const DEFAULT_STUDIO_STATE: StudioEditorState = {
  cropAspect: 'free',
  cropInset: 0,
  cropOffsetX: 0,
  cropOffsetY: 0,
  rotateRightAngle: 0,
  rotateQuarterTurns: 0,
  flipH: false,
  flipV: false,
  resizeScalePct: 100,

  brightness: 100,
  contrast: 100,
  exposure: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  saturation: 100,
  vibrance: 0,
  temperature: 0,
  tint: 0,

  sharpness: 0,
  clarity: 0,
  denoise: 0,
  curveShadows: 0,
  curveMidtones: 0,
  curveHighlights: 0,
  levelsBlack: 0,
  levelsGamma: 1.0,
  levelsWhite: 255,
  hslBand: 'all',
  hslHue: 0,
  hslSat: 0,
  hslLum: 0,

  baseLayerOpacity: 100,
  overlayLayerVisible: true,
  overlayLayerOpacity: 100,
  creativeLayerVisible: true,
  maskShape: 'none',
  maskFeather: 55,
  blendMode: 'source-over',
  blendColor: '#0D9488',
  blendOpacity: 0,
  retouchBrushSize: 32,
  retouchStrength: 65,
  dodgeOrBurn: 'dodge',
  cloneSource: { x: 0.25, y: 0.25 },
  retouchOps: [],
  selectionMode: 'none',
  selectionPoints: [],
  selectionInvert: false,

  blurMode: 'gaussian',
  blurRadius: 0,
  vignetteStrength: 0,
  vignetteRadius: 55,
  vignetteColor: '#0F172A',
  presetId: 'none',
  bgRemoveEnabled: false,
  bgRemoveSensitivity: 45,
  bgReplaceMode: 'navy',
  bgCustomColor: '#0D9488',
  aiUpscaleFactor: 1,
  generativeFillPrompt: '',
  generativeFillTarget: 'background',
  skyPreset: 'none',
  skyBlendThreshold: 45,
  faceSmooth: 0,
  faceDetailPop: 0,
  faceWarmGlow: 0,
  aiUnblurStrength: 0,

  overlayText: '',
  textFont: 'Plus Jakarta Sans',
  textSize: 36,
  textColor: '#FFFFFF',
  textPosition: 'bottom',
  textBackdrop: true,
  stickers: [],
  stickerDensity: 2,
  borderStyle: 'none',
  borderThickness: 16,
  borderColor: '#14B8A6',
  collageLayout: 'single',
  collageGap: 12,
  collageBgColor: '#0F172A',
  collageExtraUrls: [],
  drawColor: '#14B8A6',
  drawSize: 10,
  drawOpacity: 95,
  drawStrokes: [],
};

export function applyAiPlanToStudioState(
  prev: StudioEditorState,
  plan: StructuredPhotoEditPlan
): StudioEditorState {
  const next: StudioEditorState = {
    ...prev,
    aiPlan: plan,
  };

  if (typeof plan.brightness === 'number' && plan.brightness !== 100) {
    next.brightness = Math.max(40, Math.min(200, plan.brightness));
  }
  if (typeof plan.contrast === 'number' && plan.contrast !== 100) {
    next.contrast = Math.max(40, Math.min(200, plan.contrast));
  }
  if (plan.grayscale) {
    next.saturation = 0;
  }
  if (plan.sepia) {
    next.presetId = 'vintage_film';
  }
  if (typeof plan.blur === 'number' && plan.blur > 0) {
    next.blurRadius = Math.max(next.blurRadius, plan.blur);
  }
  if (typeof plan.sharpen === 'number' && plan.sharpen > 0) {
    next.sharpness = Math.max(next.sharpness, Math.round(plan.sharpen * 100));
  }
  if (plan.rotateDeg) {
    const turns = Math.round(plan.rotateDeg / 90) % 4;
    next.rotateQuarterTurns = ((turns + 4) % 4) as 0 | 1 | 2 | 3;
  }
  if (plan.flipH) next.flipH = true;
  if (plan.flipV) next.flipV = true;
  if (plan.overlayText) next.overlayText = plan.overlayText;
  if (plan.borderColor) {
    next.borderStyle = 'solid';
    next.borderColor = plan.borderColor;
  }
  if (plan.backgroundColor) {
    next.bgRemoveEnabled = true;
    next.bgReplaceMode = 'custom';
    next.bgCustomColor = plan.backgroundColor;
  }

  const stickers = new Set(next.stickers);
  if (plan.addStars) stickers.add('stars');
  if (plan.addAsteroids) stickers.add('asteroids');
  if (plan.addPlanets) stickers.add('planets');
  if (plan.addClouds) stickers.add('clouds');
  if (plan.addSnow) stickers.add('snow');
  if (plan.addHearts) stickers.add('hearts');
  if (plan.addGlow) stickers.add('glow');
  next.stickers = Array.from(stickers);

  if (plan.backgroundScene === 'space' || plan.addStars || plan.addAsteroids || plan.addPlanets) {
    next.skyPreset = plan.addAsteroids ? 'cosmic_asteroids' : 'space_stars';
  } else if (plan.backgroundScene === 'sunset') {
    next.skyPreset = 'golden_sunset';
  } else if (plan.backgroundScene === 'night' || plan.backgroundScene === 'neon') {
    next.skyPreset = 'aurora_night';
  }

  return next;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to load image'));
    img.src = src;
  });
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function applyBoxBlur(data: Uint8ClampedArray, w: number, h: number, amount: number) {
  if (amount <= 0) return;
  const src = new Uint8ClampedArray(data);
  const mix = Math.min(0.85, amount / 100);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const avg =
          (src[idx - w * 4 - 4 + c] +
            src[idx - w * 4 + c] +
            src[idx - w * 4 + 4 + c] +
            src[idx - 4 + c] +
            src[idx + c] +
            src[idx + 4 + c] +
            src[idx + w * 4 - 4 + c] +
            src[idx + w * 4 + c] +
            src[idx + w * 4 + 4 + c]) /
          9;
        data[idx + c] = clampByte(src[idx + c] * (1 - mix) + avg * mix);
      }
    }
  }
}

function applySharpenPass(ctx: CanvasRenderingContext2D, w: number, h: number, strength: number) {
  if (strength <= 0) return;
  const imgData = ctx.getImageData(0, 0, w, h);
  const src = imgData.data;
  const out = new Uint8ClampedArray(src);
  const amt = Math.min(1.3, strength);
  const center = 1 + 4 * amt;
  const edge = -amt;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      const u = i - w * 4;
      const d = i + w * 4;
      const l = i - 4;
      const r = i + 4;
      for (let c = 0; c < 3; c++) {
        out[i + c] = clampByte(src[i + c] * center + (src[u + c] + src[d + c] + src[l + c] + src[r + c]) * edge);
      }
    }
  }
  imgData.data.set(out);
  ctx.putImageData(imgData, 0, 0);
}

function applySketchPass(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const src = imgData.data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    gray[i] = 0.299 * src[p] + 0.587 * src[p + 1] + 0.114 * src[p + 2];
  }
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -gray[i - w - 1] + gray[i - w + 1] - 2 * gray[i - 1] + 2 * gray[i + 1] - gray[i + w - 1] + gray[i + w + 1];
      const gy =
        -gray[i - w - 1] - 2 * gray[i - w] - gray[i - w + 1] + gray[i + w - 1] + 2 * gray[i + w] + gray[i + w + 1];
      const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 1.45);
      const tone = clampByte(255 - mag * 0.88 - (255 - gray[i]) * 0.14);
      const p = i * 4;
      src[p] = tone;
      src[p + 1] = tone;
      src[p + 2] = Math.min(255, tone + 4);
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function computeCornerColor(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const s = Math.max(4, Math.min(16, Math.floor(Math.min(w, h) * 0.05)));
  const corners: Array<[number, number]> = [
    [0, 0],
    [Math.max(0, w - s), 0],
    [0, Math.max(0, h - s)],
    [Math.max(0, w - s), Math.max(0, h - s)],
  ];
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  for (const [cx, cy] of corners) {
    const d = ctx.getImageData(cx, cy, s, s).data;
    for (let i = 0; i < d.length; i += 4) {
      r += d[i];
      g += d[i + 1];
      b += d[i + 2];
      count++;
    }
  }
  if (!count) return { r: 0, g: 0, b: 0, luma: 0 };
  const ar = r / count;
  const ag = g / count;
  const ab = b / count;
  return { r: ar, g: ag, b: ab, luma: 0.299 * ar + 0.587 * ag + 0.114 * ab };
}

function drawStars(ctx: CanvasRenderingContext2D, w: number, h: number, density: number, avoidCenter: boolean) {
  ctx.save();
  const count = Math.round(75 * density);
  for (let i = 0; i < count; i++) {
    const sx = ((i * 211 + 37) % Math.max(10, w - 12)) + 6;
    const sy = ((i * 137 + 23) % Math.max(10, h - 12)) + 6;
    if (avoidCenter) {
      const dx = (sx - w * 0.5) / (w * 0.3);
      const dy = (sy - h * 0.5) / (h * 0.3);
      if (dx * dx + dy * dy < 1) continue;
    }
    const r = i % 11 === 0 ? 2.8 : i % 4 === 0 ? 1.8 : 1.1;
    const color =
      i % 7 === 0 ? 'rgba(153, 246, 228, 0.95)' : i % 5 === 0 ? 'rgba(254, 240, 138, 0.92)' : 'rgba(255, 255, 255, 0.94)';
    if (i % 4 === 0) {
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 4);
      glow.addColorStop(0, color);
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    if (i % 13 === 0) {
      const spike = r * 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(sx - spike, sy);
      ctx.lineTo(sx + spike, sy);
      ctx.moveTo(sx, sy - spike);
      ctx.lineTo(sx, sy + spike);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawAsteroids(ctx: CanvasRenderingContext2D, w: number, h: number, density: number, avoidCenter: boolean) {
  ctx.save();
  const allSpots: Array<[number, number, number, number]> = [
    [0.14, 0.18, 0.036, 0.6],
    [0.83, 0.17, 0.044, 0.55],
    [0.2, 0.78, 0.032, 0.45],
    [0.86, 0.74, 0.042, 0.5],
    [0.11, 0.47, 0.026, 0.52],
    [0.89, 0.44, 0.029, 0.48],
    [0.64, 0.12, 0.024, 0.58],
    [0.34, 0.86, 0.025, 0.42],
  ];
  const spots = allSpots.slice(0, density === 1 ? 4 : density === 2 ? 6 : 8);

  const base = Math.min(w, h);
  spots.forEach(([nx, ny, sr, angle], idx) => {
    const cx = w * nx;
    const cy = h * ny;
    if (avoidCenter) {
      const dx = (cx - w * 0.5) / (w * 0.28);
      const dy = (cy - h * 0.5) / (h * 0.28);
      if (dx * dx + dy * dy < 1) return;
    }
    const r = Math.max(10, base * sr);
    const trailLen = r * 5;
    const tx = cx - Math.cos(angle) * trailLen;
    const ty = cy - Math.sin(angle) * trailLen;
    const tGrad = ctx.createLinearGradient(tx, ty, cx, cy);
    tGrad.addColorStop(0, 'rgba(56,189,248,0)');
    tGrad.addColorStop(0.55, idx % 2 === 0 ? 'rgba(251,146,60,0.28)' : 'rgba(94,234,212,0.26)');
    tGrad.addColorStop(1, idx % 2 === 0 ? 'rgba(253,186,116,0.75)' : 'rgba(153,246,228,0.75)');
    const px = -Math.sin(angle) * r * 0.58;
    const py = Math.cos(angle) * r * 0.58;
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(cx + px, cy + py);
    ctx.lineTo(cx - px, cy - py);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    for (let v = 0; v < 9; v++) {
      const a = (v / 9) * Math.PI * 2;
      const jitter = 0.74 + (((idx * 7 + v * 13) % 10) / 10) * 0.36;
      const vx = cx + Math.cos(a) * r * jitter;
      const vy = cy + Math.sin(a) * r * jitter;
      if (v === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    const rockGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r * 1.15);
    rockGrad.addColorStop(0, '#CBD5E1');
    rockGrad.addColorStop(0.45, '#64748B');
    rockGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = rockGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(226,232,240,0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let c = 0; c < 3; c++) {
      const ca = (c * 2.1 + idx) % (Math.PI * 2);
      const cd = r * (0.28 + (c % 2) * 0.16);
      const cr = r * (0.14 + (c === 0 ? 0.06 : 0));
      ctx.fillStyle = 'rgba(15,23,42,0.5)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(ca) * cd, cy + Math.sin(ca) * cd, cr, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

function drawPlanets(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  const base = Math.min(w, h);
  const p1x = w * 0.84;
  const p1y = h * 0.22;
  const p1r = Math.max(20, base * 0.065);
  const p1Grad = ctx.createRadialGradient(p1x - p1r * 0.35, p1y - p1r * 0.35, p1r * 0.1, p1x, p1y, p1r);
  p1Grad.addColorStop(0, '#99F6E4');
  p1Grad.addColorStop(0.55, '#0D9488');
  p1Grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = p1Grad;
  ctx.beginPath();
  ctx.arc(p1x, p1y, p1r, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(p1x, p1y);
  ctx.rotate(-0.35);
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.lineWidth = Math.max(2, p1r * 0.14);
  ctx.beginPath();
  ctx.ellipse(0, 0, p1r * 1.85, p1r * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const p2x = w * 0.15;
  const p2y = h * 0.78;
  const p2r = Math.max(16, base * 0.048);
  const p2Grad = ctx.createRadialGradient(p2x - p2r * 0.3, p2y - p2r * 0.3, p2r * 0.1, p2x, p2y, p2r);
  p2Grad.addColorStop(0, '#FDBA74');
  p2Grad.addColorStop(0.6, '#EA580C');
  p2Grad.addColorStop(1, '#431407');
  ctx.fillStyle = p2Grad;
  ctx.beginPath();
  ctx.arc(p2x, p2y, p2r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawClouds(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  const base = Math.min(w, h);
  const puffs: Array<[number, number, number]> = [
    [0.18, 0.16, 0.075],
    [0.24, 0.14, 0.09],
    [0.31, 0.16, 0.07],
    [0.72, 0.2, 0.08],
    [0.79, 0.18, 0.095],
    [0.86, 0.21, 0.07],
  ];
  for (const [nx, ny, rr] of puffs) {
    const cx = w * nx;
    const cy = h * ny;
    const r = base * rr;
    const grad = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
    grad.addColorStop(0, 'rgba(248, 250, 252, 0.65)');
    grad.addColorStop(0.65, 'rgba(226, 232, 240, 0.35)');
    grad.addColorStop(1, 'rgba(226, 232, 240, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSnow(ctx: CanvasRenderingContext2D, w: number, h: number, density: number) {
  ctx.save();
  const count = 45 * density;
  for (let i = 0; i < count; i++) {
    const sx = ((i * 181 + 29) % Math.max(10, w - 10)) + 5;
    const sy = ((i * 149 + 19) % Math.max(10, h - 10)) + 5;
    const r = i % 5 === 0 ? 4 : i % 2 === 0 ? 2.5 : 1.5;
    ctx.fillStyle = `rgba(255,255,255,${i % 3 === 0 ? 0.9 : 0.65})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHearts(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  const spots: Array<[number, number, number]> = [
    [0.12, 0.18, 18],
    [0.88, 0.16, 22],
    [0.14, 0.82, 20],
    [0.86, 0.82, 18],
  ];
  for (const [nx, ny, s] of spots) {
    ctx.save();
    ctx.translate(w * nx, h * ny);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.88)';
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(s * 0.5, -s * 0.35, s * 1.2, s * 0.2, 0, s);
    ctx.bezierCurveTo(-s * 1.2, s * 0.2, -s * 0.5, -s * 0.35, 0, s * 0.35);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSafeLensSeal(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  const pad = 18;
  const label = 'SafeLens Verified';
  ctx.font = '700 13px "Plus Jakarta Sans", system-ui, sans-serif';
  const tw = ctx.measureText(label).width;
  const bw = tw + 26;
  const bh = 28;
  const bx = w - bw - pad;
  const by = pad;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.strokeStyle = 'rgba(20, 184, 166, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5EEAD4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + bw / 2, by + bh / 2);
  ctx.restore();
}

function drawSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  skyPreset: StudioEditorState['skyPreset']
) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (skyPreset === 'golden_sunset') {
    grad.addColorStop(0, '#7C2D12');
    grad.addColorStop(0.5, '#EA580C');
    grad.addColorStop(1, '#FDE047');
  } else if (skyPreset === 'blue_clouds') {
    grad.addColorStop(0, '#0284C7');
    grad.addColorStop(0.6, '#38BDF8');
    grad.addColorStop(1, '#BAE6FD');
  } else if (skyPreset === 'aurora_night') {
    grad.addColorStop(0, '#070B19');
    grad.addColorStop(0.5, '#0D9488');
    grad.addColorStop(1, '#4C1D95');
  } else {
    grad.addColorStop(0, '#040714');
    grad.addColorStop(0.6, '#0F172A');
    grad.addColorStop(1, '#1E3A8A');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (skyPreset === 'space_stars' || skyPreset === 'cosmic_asteroids' || skyPreset === 'aurora_night') {
    drawStars(ctx, w, h, 2, false);
  }
  if (skyPreset === 'cosmic_asteroids') {
    drawAsteroids(ctx, w, h, 2, false);
  }
  if (skyPreset === 'blue_clouds') {
    drawClouds(ctx, w, h);
  }
}

export async function renderStudioCanvas(
  imgSrc: string,
  state: StudioEditorState,
  targetCanvas?: HTMLCanvasElement | null
): Promise<{ editedDataUrl: string; summary: string }> {
  const img = await loadImage(imgSrc);
  const extraImgs = await Promise.all(
    state.collageExtraUrls.slice(0, 3).map((u) => loadImage(u).catch(() => null))
  );

  const origW = img.naturalWidth || 800;
  const origH = img.naturalHeight || 600;

  // 1. Crop calculation
  const insetRatio = Math.max(0, Math.min(0.35, state.cropInset / 100));
  let srcW = origW * (1 - insetRatio * 2);
  let srcH = origH * (1 - insetRatio * 2);
  if (state.cropAspect !== 'free') {
    const [aw, ah] = state.cropAspect.split(':').map(Number);
    const targetRatio = aw / ah;
    if (srcW / srcH > targetRatio) {
      srcW = srcH * targetRatio;
    } else {
      srcH = srcW / targetRatio;
    }
  }
  const maxOx = Math.max(0, (origW - srcW) / 2);
  const maxOy = Math.max(0, (origH - srcH) / 2);
  const srcX = Math.max(0, Math.min(origW - srcW, (origW - srcW) / 2 + (state.cropOffsetX / 50) * maxOx));
  const srcY = Math.max(0, Math.min(origH - srcH, (origH - srcH) / 2 + (state.cropOffsetY / 50) * maxOy));

  // 2. Resize & Upscale target dimensions
  const baseMax = 1200;
  const scaleToMax = srcW > baseMax || srcH > baseMax ? baseMax / Math.max(srcW, srcH) : 1;
  const totalScale = scaleToMax * (state.resizeScalePct / 100) * state.aiUpscaleFactor;
  const drawW = Math.max(120, Math.min(2000, Math.round(srcW * totalScale)));
  const drawH = Math.max(120, Math.min(2000, Math.round(srcH * totalScale)));

  const totalAngleDeg = state.rotateQuarterTurns * 90 + state.rotateRightAngle;
  const swapAxes = state.rotateQuarterTurns % 2 === 1 && state.rotateRightAngle === 0;
  const width = swapAxes ? drawH : drawW;
  const height = swapAxes ? drawW : drawH;

  // Working photo canvas
  const workCanvas = document.createElement('canvas');
  workCanvas.width = width;
  workCanvas.height = height;
  const wCtx = workCanvas.getContext('2d');
  if (!wCtx) throw new Error('Canvas context unavailable');

  wCtx.save();
  wCtx.translate(width / 2, height / 2);
  wCtx.rotate((totalAngleDeg * Math.PI) / 180);
  wCtx.scale(state.flipH ? -1 : 1, state.flipV ? -1 : 1);
  wCtx.drawImage(img, srcX, srcY, srcW, srcH, -drawW / 2, -drawH / 2, drawW, drawH);
  wCtx.restore();

  // 3. Apply interactive Retouch Ops (Heal, Clone, Dodge, Burn, Magic Erase)
  for (const op of state.retouchOps) {
    if (!op.points.length) continue;
    const r = Math.max(8, Math.round(Math.min(width, height) * op.brushSize));
    if (op.kind === 'heal' || op.kind === 'magic_erase') {
      const temp = document.createElement('canvas');
      temp.width = width;
      temp.height = height;
      const tCtx = temp.getContext('2d');
      if (tCtx) {
        tCtx.filter = op.kind === 'magic_erase' ? 'blur(18px)' : 'blur(8px)';
        tCtx.drawImage(workCanvas, 0, 0);
        wCtx.save();
        wCtx.beginPath();
        op.points.forEach((pt, idx) => {
          const px = pt.x * width;
          const py = pt.y * height;
          if (idx === 0) wCtx.moveTo(px, py);
          else wCtx.lineTo(px, py);
        });
        wCtx.lineCap = 'round';
        wCtx.lineJoin = 'round';
        wCtx.lineWidth = r * 2;
        // Clip & paint blurred seamless patch
        const patchCanvas = document.createElement('canvas');
        patchCanvas.width = width;
        patchCanvas.height = height;
        const pCtx = patchCanvas.getContext('2d');
        if (pCtx) {
          pCtx.lineCap = 'round';
          pCtx.lineJoin = 'round';
          pCtx.lineWidth = r * 2;
          pCtx.strokeStyle = '#000';
          pCtx.beginPath();
          op.points.forEach((pt, idx) => {
            const px = pt.x * width;
            const py = pt.y * height;
            if (idx === 0) pCtx.moveTo(px, py);
            else pCtx.lineTo(px, py);
          });
          pCtx.stroke();
          pCtx.globalCompositeOperation = 'source-in';
          pCtx.drawImage(temp, 0, 0);
          wCtx.globalAlpha = Math.max(0.55, op.strength);
          wCtx.drawImage(patchCanvas, 0, 0);
        }
        wCtx.restore();
      }
    } else if (op.kind === 'clone' && op.cloneSource) {
      const origin = op.points[0];
      const offX = (op.cloneSource.x - origin.x) * width;
      const offY = (op.cloneSource.y - origin.y) * height;
      const snapshot = document.createElement('canvas');
      snapshot.width = width;
      snapshot.height = height;
      snapshot.getContext('2d')?.drawImage(workCanvas, 0, 0);

      for (const pt of op.points) {
        const dx = pt.x * width;
        const dy = pt.y * height;
        wCtx.save();
        wCtx.beginPath();
        wCtx.arc(dx, dy, r, 0, Math.PI * 2);
        wCtx.clip();
        wCtx.globalAlpha = Math.max(0.45, op.strength);
        wCtx.drawImage(snapshot, dx + offX - r, dy + offY - r, r * 2, r * 2, dx - r, dy - r, r * 2, r * 2);
        wCtx.restore();
      }
    } else if (op.kind === 'dodge' || op.kind === 'burn') {
      wCtx.save();
      wCtx.globalCompositeOperation = op.kind === 'dodge' ? 'screen' : 'multiply';
      for (const pt of op.points) {
        const px = pt.x * width;
        const py = pt.y * height;
        const grad = wCtx.createRadialGradient(px, py, 0, px, py, r);
        const alpha = Math.min(0.45, op.strength * 0.35);
        grad.addColorStop(0, op.kind === 'dodge' ? `rgba(255,255,255,${alpha})` : `rgba(15,23,42,${alpha})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        wCtx.fillStyle = grad;
        wCtx.beginPath();
        wCtx.arc(px, py, r, 0, Math.PI * 2);
        wCtx.fill();
      }
      wCtx.restore();
    }
  }

  // 4. Preserve unmodified snapshot for Masking / Selection blending
  const originalSnapshot = document.createElement('canvas');
  originalSnapshot.width = width;
  originalSnapshot.height = height;
  originalSnapshot.getContext('2d')?.drawImage(workCanvas, 0, 0);

  // 5. Pixel-level Light, Color & Pro Tone processing
  const imgData = wCtx.getImageData(0, 0, width, height);
  const d = imgData.data;

  // Apply Denoise + Face Skin Smoothing pre-pass
  const smoothAmt = Math.max(state.denoise, state.faceSmooth * 0.75);
  if (smoothAmt > 0) {
    applyBoxBlur(d, width, height, smoothAmt);
  }

  // Preset multipliers
  let presetBright = 1;
  let presetContrast = 1;
  let presetSat = 1;
  let presetTemp = 0;
  let presetSepia = 0;
  if (state.presetId === 'cinematic_teal') {
    presetContrast = 1.18;
    presetTemp = -18;
  } else if (state.presetId === 'golden_sunset') {
    presetTemp = 28;
    presetSat = 1.18;
  } else if (state.presetId === 'vintage_film') {
    presetSepia = 0.62;
    presetContrast = 1.08;
  } else if (state.presetId === 'bw_noir') {
    presetSat = 0;
    presetContrast = 1.32;
  } else if (state.presetId === 'neon_cyber') {
    presetSat = 1.35;
    presetContrast = 1.25;
  } else if (state.presetId === 'hdr_pop') {
    presetContrast = 1.3;
    presetSat = 1.28;
  }

  const expGain = Math.pow(2, state.exposure);
  const brightFactor = (state.brightness / 100) * presetBright;
  const contrastFactor = (state.contrast / 100) * presetContrast;
  const satFactor = (state.saturation / 100) * presetSat;
  const vibAmt = state.vibrance / 100;
  const tempShift = (state.temperature + presetTemp) * 0.55;
  const tintShift = state.tint * 0.45;
  const warmGlowShift = state.faceWarmGlow * 0.25;
  const levelsRange = Math.max(10, state.levelsWhite - state.levelsBlack);

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i];
    let g = d[i + 1];
    let b = d[i + 2];

    // Levels input black/white + gamma
    r = Math.pow(Math.max(0, Math.min(1, (r - state.levelsBlack) / levelsRange)), 1 / state.levelsGamma) * 255;
    g = Math.pow(Math.max(0, Math.min(1, (g - state.levelsBlack) / levelsRange)), 1 / state.levelsGamma) * 255;
    b = Math.pow(Math.max(0, Math.min(1, (b - state.levelsBlack) / levelsRange)), 1 / state.levelsGamma) * 255;

    // Exposure & Brightness
    r *= expGain * brightFactor;
    g *= expGain * brightFactor;
    b *= expGain * brightFactor;

    // Whites & Blacks
    const luma0 = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    if (state.whites !== 0 && luma0 > 0.65) {
      const wBoost = (luma0 - 0.65) * state.whites * 0.9;
      r += wBoost;
      g += wBoost;
      b += wBoost;
    }
    if (state.blacks !== 0 && luma0 < 0.35) {
      const bBoost = (0.35 - luma0) * state.blacks * 0.9;
      r += bBoost;
      g += bBoost;
      b += bBoost;
    }

    // Highlights & Shadows
    if (state.highlights !== 0 && luma0 > 0.5) {
      const hShift = Math.pow((luma0 - 0.5) * 2, 1.4) * state.highlights * 0.55;
      r += hShift;
      g += hShift;
      b += hShift;
    }
    if (state.shadows !== 0 && luma0 < 0.5) {
      const sShift = Math.pow((0.5 - luma0) * 2, 1.4) * state.shadows * 0.65;
      r += sShift;
      g += sShift;
      b += sShift;
    }

    // 3-point Curves
    if (state.curveShadows !== 0 || state.curveMidtones !== 0 || state.curveHighlights !== 0) {
      const cShift =
        (1 - luma0) * (1 - luma0) * state.curveShadows * 0.8 +
        4 * luma0 * (1 - luma0) * state.curveMidtones * 0.7 +
        luma0 * luma0 * state.curveHighlights * 0.8;
      r += cShift;
      g += cShift;
      b += cShift;
    }

    // Contrast
    r = (r - 128) * contrastFactor + 128;
    g = (g - 128) * contrastFactor + 128;
    b = (b - 128) * contrastFactor + 128;

    // Temperature & Tint
    r += tempShift + warmGlowShift;
    b -= tempShift;
    g -= tintShift;
    r += tintShift * 0.4;
    b += tintShift * 0.4;

    // Saturation & Vibrance
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const curSat = maxC > 0 ? (maxC - minC) / Math.max(1, maxC) : 0;
    const effSat = Math.max(0, satFactor * (1 + vibAmt * (1 - curSat)));
    r = gray + (r - gray) * effSat;
    g = gray + (g - gray) * effSat;
    b = gray + (b - gray) * effSat;

    // HSL Color Grading band
    if (state.hslSat !== 0 || state.hslLum !== 0 || state.hslHue !== 0) {
      let matchWeight = 1;
      if (state.hslBand === 'reds') matchWeight = r > g && r > b ? 1 : 0.15;
      else if (state.hslBand === 'greens') matchWeight = g > r && g > b ? 1 : 0.15;
      else if (state.hslBand === 'blues') matchWeight = b > r && b > g ? 1 : 0.15;
      else if (state.hslBand === 'teals') matchWeight = g > r && b > r ? 1 : 0.15;
      else if (state.hslBand === 'yellows') matchWeight = r > b && g > b ? 1 : 0.15;

      const lumAdd = state.hslLum * 0.8 * matchWeight;
      r += lumAdd;
      g += lumAdd;
      b += lumAdd;
      const g2 = 0.299 * r + 0.587 * g + 0.114 * b;
      const hs = Math.max(0, 1 + (state.hslSat / 100) * matchWeight);
      r = g2 + (r - g2) * hs;
      g = g2 + (g - g2) * hs;

      if (state.hslHue !== 0 && matchWeight > 0.5) {
        const rad = (state.hslHue * Math.PI) / 180;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);
        const nr = r * (0.299 + 0.701 * cosA + 0.168 * sinA) + g * (0.587 - 0.587 * cosA + 0.33 * sinA) + b * (0.114 - 0.114 * cosA - 0.497 * sinA);
        const ng = r * (0.299 - 0.299 * cosA - 0.328 * sinA) + g * (0.587 + 0.413 * cosA + 0.035 * sinA) + b * (0.114 - 0.114 * cosA + 0.292 * sinA);
        const nb = r * (0.299 - 0.3 * cosA + 1.25 * sinA) + g * (0.587 - 0.588 * cosA - 1.05 * sinA) + b * (0.114 + 0.886 * cosA - 0.203 * sinA);
        r = nr;
        g = ng;
        b = nb;
      }
    }

    // Sepia preset
    if (presetSepia > 0) {
      const sr = r * 0.393 + g * 0.769 + b * 0.189;
      const sg = r * 0.349 + g * 0.686 + b * 0.168;
      const sb = r * 0.272 + g * 0.534 + b * 0.131;
      r = r * (1 - presetSepia) + sr * presetSepia;
      g = g * (1 - presetSepia) + sg * presetSepia;
      b = b * (1 - presetSepia) + sb * presetSepia;
    }

    d[i] = clampByte(r);
    d[i + 1] = clampByte(g);
    d[i + 2] = clampByte(b);
  }
  wCtx.putImageData(imgData, 0, 0);

  // 6. Pencil Sketch, Clarity, Sharpen & AI Unblur
  if (state.presetId === 'pencil_sketch') {
    applySketchPass(wCtx, width, height);
  } else {
    const sharpTotal =
      state.sharpness / 100 +
      Math.max(0, state.clarity) / 140 +
      state.aiUnblurStrength / 85 +
      state.faceDetailPop / 160 +
      (state.aiUpscaleFactor > 1 ? 0.35 : 0) +
      (state.presetId === 'hdr_pop' ? 0.45 : 0);
    if (sharpTotal > 0) {
      applySharpenPass(wCtx, width, height, Math.min(1.25, sharpTotal));
    }
  }

  // 7. Blur / Bokeh
  if (state.blurRadius > 0) {
    if (state.blurMode === 'gaussian') {
      const tmp = document.createElement('canvas');
      tmp.width = width;
      tmp.height = height;
      const tCtx = tmp.getContext('2d');
      if (tCtx) {
        tCtx.filter = `blur(${state.blurRadius}px)`;
        tCtx.drawImage(workCanvas, 0, 0);
        wCtx.clearRect(0, 0, width, height);
        wCtx.drawImage(tmp, 0, 0);
      }
    } else {
      // Portrait Radial Bokeh: blur full copy behind crisp center subject
      const sharpCopy = document.createElement('canvas');
      sharpCopy.width = width;
      sharpCopy.height = height;
      sharpCopy.getContext('2d')?.drawImage(workCanvas, 0, 0);

      const blurCopy = document.createElement('canvas');
      blurCopy.width = width;
      blurCopy.height = height;
      const bCtx = blurCopy.getContext('2d');
      if (bCtx) {
        bCtx.filter = `blur(${state.blurRadius}px)`;
        bCtx.drawImage(sharpCopy, 0, 0);
        wCtx.clearRect(0, 0, width, height);
        wCtx.drawImage(blurCopy, 0, 0);

        const mCtx = sharpCopy.getContext('2d');
        if (mCtx) {
          mCtx.globalCompositeOperation = 'destination-in';
          const g = mCtx.createRadialGradient(
            width * 0.5,
            height * 0.48,
            Math.min(width, height) * 0.2,
            width * 0.5,
            height * 0.48,
            Math.max(width, height) * 0.5
          );
          g.addColorStop(0, 'rgba(0,0,0,1)');
          g.addColorStop(0.65, 'rgba(0,0,0,0.8)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          mCtx.fillStyle = g;
          mCtx.fillRect(0, 0, width, height);
          wCtx.drawImage(sharpCopy, 0, 0);
        }
      }
    }
  }

  // 8. Apply Masking / Selection Region Constraint if active
  if (state.maskShape !== 'none') {
    const masked = document.createElement('canvas');
    masked.width = width;
    masked.height = height;
    const mCtx = masked.getContext('2d');
    if (mCtx) {
      mCtx.drawImage(workCanvas, 0, 0);
      mCtx.globalCompositeOperation = 'destination-in';
      const feather = Math.max(0.15, state.maskFeather / 100);
      if (state.maskShape === 'radial' || state.maskShape === 'invert_radial') {
        const g = mCtx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * (0.25 * (1 - feather * 0.5)),
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.55
        );
        if (state.maskShape === 'radial') {
          g.addColorStop(0, 'rgba(0,0,0,1)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
        } else {
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(1, 'rgba(0,0,0,1)');
        }
        mCtx.fillStyle = g;
      } else {
        const g = mCtx.createLinearGradient(0, 0, 0, height);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(feather, 'rgba(0,0,0,0.5)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        mCtx.fillStyle = g;
      }
      mCtx.fillRect(0, 0, width, height);
      wCtx.clearRect(0, 0, width, height);
      wCtx.drawImage(originalSnapshot, 0, 0);
      wCtx.drawImage(masked, 0, 0);
    }
  }

  if (state.selectionMode !== 'none' && state.selectionPoints.length >= 2) {
    const selCanvas = document.createElement('canvas');
    selCanvas.width = width;
    selCanvas.height = height;
    const sCtx = selCanvas.getContext('2d');
    if (sCtx) {
      sCtx.beginPath();
      if (state.selectionMode === 'rect') {
        const p0 = state.selectionPoints[0];
        const p1 = state.selectionPoints[state.selectionPoints.length - 1];
        const rx = Math.min(p0.x, p1.x) * width;
        const ry = Math.min(p0.y, p1.y) * height;
        const rw = Math.abs(p1.x - p0.x) * width;
        const rh = Math.abs(p1.y - p0.y) * height;
        sCtx.rect(rx, ry, rw, rh);
      } else {
        state.selectionPoints.forEach((pt, idx) => {
          if (idx === 0) sCtx.moveTo(pt.x * width, pt.y * height);
          else sCtx.lineTo(pt.x * width, pt.y * height);
        });
        sCtx.closePath();
      }
      sCtx.fillStyle = '#000';
      sCtx.fill();
      sCtx.globalCompositeOperation = state.selectionInvert ? 'source-out' : 'source-in';
      sCtx.drawImage(workCanvas, 0, 0);
      wCtx.clearRect(0, 0, width, height);
      wCtx.drawImage(originalSnapshot, 0, 0);
      wCtx.drawImage(selCanvas, 0, 0);
    }
  }

  // 9. Composite Base + Background Remover / Sky Replacement / Generative Fill / Stickers onto Final Canvas
  const outCanvas = targetCanvas || document.createElement('canvas');
  const borderPad = state.borderStyle !== 'none' ? state.borderThickness : 0;
  const polaroidExtraBottom = state.borderStyle === 'polaroid' ? Math.round(borderPad * 2.2) : 0;
  const finalW = width + borderPad * 2;
  const finalH = height + borderPad * 2 + polaroidExtraBottom;

  outCanvas.width = finalW;
  outCanvas.height = finalH;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas output context unavailable');

  ctx.clearRect(0, 0, finalW, finalH);

  // Collage Maker wrapper if selected
  const stageCanvas = document.createElement('canvas');
  stageCanvas.width = width;
  stageCanvas.height = height;
  const sCtx = stageCanvas.getContext('2d')!;

  const corner = computeCornerColor(wCtx, width, height);
  const isDarkSky = corner.luma < 56;
  const hasBackdropEffect =
    state.bgRemoveEnabled ||
    state.skyPreset !== 'none' ||
    state.stickers.length > 0 ||
    Boolean(state.aiPlan?.backgroundColor);

  if (hasBackdropEffect) {
    // Draw chosen backdrop
    if (state.skyPreset !== 'none') {
      drawSkyBackdrop(sCtx, width, height, state.skyPreset);
    } else if (state.bgRemoveEnabled) {
      if (state.bgReplaceMode === 'transparent') {
        for (let y = 0; y < height; y += 20) {
          for (let x = 0; x < width; x += 20) {
            sCtx.fillStyle = ((x / 20 + y / 20) % 2 === 0) ? '#1E293B' : '#334155';
            sCtx.fillRect(x, y, 20, 20);
          }
        }
      } else {
        sCtx.fillStyle =
          state.bgReplaceMode === 'navy'
            ? '#0F172A'
            : state.bgReplaceMode === 'white'
            ? '#F8FAFC'
            : state.bgReplaceMode === 'teal'
            ? '#0D9488'
            : state.bgCustomColor;
        sCtx.fillRect(0, 0, width, height);
      }
    } else if (state.aiPlan?.backgroundColor) {
      sCtx.fillStyle = state.aiPlan.backgroundColor;
      sCtx.fillRect(0, 0, width, height);
    } else {
      sCtx.drawImage(workCanvas, 0, 0);
    }

    // Stickers behind subject if requested
    if (state.overlayLayerVisible) {
      sCtx.save();
      sCtx.globalAlpha = state.overlayLayerOpacity / 100;
      if (state.stickers.includes('glow')) {
        const halo = sCtx.createRadialGradient(width * 0.5, height * 0.5, width * 0.08, width * 0.5, height * 0.5, width * 0.5);
        halo.addColorStop(0, 'rgba(94, 234, 212, 0.36)');
        halo.addColorStop(1, 'rgba(15, 23, 42, 0)');
        sCtx.fillStyle = halo;
        sCtx.fillRect(0, 0, width, height);
      }
      if (state.stickers.includes('stars')) drawStars(sCtx, width, height, state.stickerDensity, !isDarkSky);
      if (state.stickers.includes('planets')) drawPlanets(sCtx, width, height);
      if (state.stickers.includes('asteroids')) drawAsteroids(sCtx, width, height, state.stickerDensity, !isDarkSky);
      if (state.stickers.includes('clouds')) drawClouds(sCtx, width, height);
      sCtx.restore();
    }

    // Cut out background from workCanvas if removing bg / replacing sky / space backdrop
    const fgCanvas = document.createElement('canvas');
    fgCanvas.width = width;
    fgCanvas.height = height;
    const fCtx = fgCanvas.getContext('2d')!;
    fCtx.drawImage(workCanvas, 0, 0);

    if (state.bgRemoveEnabled || (isDarkSky && (state.skyPreset !== 'none' || state.stickers.length > 0)) || state.skyPreset !== 'none') {
      const fData = fCtx.getImageData(0, 0, width, height);
      const fd = fData.data;
      const sens = state.bgRemoveEnabled ? state.bgRemoveSensitivity : state.skyBlendThreshold;
      for (let i = 0; i < fd.length; i += 4) {
        const yCoord = Math.floor(i / 4 / width);
        const distColor = Math.sqrt(
          (fd[i] - corner.r) ** 2 + (fd[i + 1] - corner.g) ** 2 + (fd[i + 2] - corner.b) ** 2
        );
        const thresh = sens * 1.45;
        if (state.bgRemoveEnabled || isDarkSky) {
          if (distColor < thresh * 0.65) {
            fd[i + 3] = 0;
          } else if (distColor < thresh) {
            fd[i + 3] = Math.round(fd[i + 3] * ((distColor - thresh * 0.65) / (thresh * 0.35)));
          }
        } else if (state.skyPreset !== 'none' && yCoord < height * 0.65) {
          if (distColor < thresh * 0.75) {
            fd[i + 3] = 0;
          }
        }
      }
      fCtx.putImageData(fData, 0, 0);
    }

    sCtx.save();
    sCtx.globalAlpha = state.baseLayerOpacity / 100;
    sCtx.drawImage(fgCanvas, 0, 0);
    sCtx.restore();
  } else {
    sCtx.save();
    sCtx.globalAlpha = state.baseLayerOpacity / 100;
    sCtx.drawImage(workCanvas, 0, 0);
    sCtx.restore();
  }

  // 10. Blending Mode Color Layer
  if (state.overlayLayerVisible && state.blendOpacity > 0) {
    sCtx.save();
    sCtx.globalCompositeOperation = state.blendMode;
    sCtx.globalAlpha = (state.blendOpacity / 100) * (state.overlayLayerOpacity / 100);
    sCtx.fillStyle = state.blendColor;
    sCtx.fillRect(0, 0, width, height);
    sCtx.restore();
  }

  // Preset color washes
  if (state.presetId === 'cinematic_teal') {
    const cg = sCtx.createLinearGradient(0, 0, width, height);
    cg.addColorStop(0, 'rgba(13,148,136,0.18)');
    cg.addColorStop(1, 'rgba(217,119,6,0.14)');
    sCtx.fillStyle = cg;
    sCtx.fillRect(0, 0, width, height);
  } else if (state.presetId === 'neon_cyber') {
    const ng = sCtx.createLinearGradient(0, 0, width, height);
    ng.addColorStop(0, 'rgba(20,184,166,0.2)');
    ng.addColorStop(1, 'rgba(168,85,247,0.22)');
    sCtx.fillStyle = ng;
    sCtx.fillRect(0, 0, width, height);
  }

  // 11. Foreground Creative Stickers (Snow, Hearts, Verified Seal)
  if (state.creativeLayerVisible && state.overlayLayerVisible) {
    sCtx.save();
    sCtx.globalAlpha = state.overlayLayerOpacity / 100;
    if (state.stickers.includes('snow')) drawSnow(sCtx, width, height, state.stickerDensity);
    if (state.stickers.includes('hearts')) drawHearts(sCtx, width, height);
    if (state.stickers.includes('seal')) drawSafeLensSeal(sCtx, width, height);
    sCtx.restore();
  }

  // 12. Freehand Drawing Strokes
  if (state.creativeLayerVisible && state.drawStrokes.length > 0) {
    for (const stroke of state.drawStrokes) {
      if (stroke.points.length === 0) continue;
      sCtx.save();
      sCtx.globalAlpha = stroke.opacity;
      sCtx.strokeStyle = stroke.color;
      sCtx.lineWidth = Math.max(2, (stroke.size / 1000) * Math.max(width, height));
      sCtx.lineCap = 'round';
      sCtx.lineJoin = 'round';
      sCtx.beginPath();
      stroke.points.forEach((pt, idx) => {
        const px = pt.x * width;
        const py = pt.y * height;
        if (idx === 0) sCtx.moveTo(px, py);
        else sCtx.lineTo(px, py);
      });
      if (stroke.points.length === 1) {
        const p0 = stroke.points[0];
        sCtx.lineTo(p0.x * width + 0.5, p0.y * height + 0.5);
      }
      sCtx.stroke();
      sCtx.restore();
    }
  }

  // 13. Vignette
  if (state.vignetteStrength > 0) {
    const vg = sCtx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * (state.vignetteRadius / 150),
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    vg.addColorStop(0, 'rgba(15,23,42,0)');
    vg.addColorStop(
      1,
      state.vignetteColor === '#FFFFFF'
        ? `rgba(255,255,255,${Math.min(0.85, state.vignetteStrength / 100)})`
        : `rgba(15,23,42,${Math.min(0.88, state.vignetteStrength / 100)})`
    );
    sCtx.fillStyle = vg;
    sCtx.fillRect(0, 0, width, height);
  }

  // 14. Text & Fonts Overlay
  if (state.creativeLayerVisible && state.overlayText.trim()) {
    const fSize = Math.max(18, Math.round((state.textSize / 800) * width));
    sCtx.save();
    sCtx.font = `700 ${fSize}px ${state.textFont === 'Plus Jakarta Sans' ? '"Plus Jakarta Sans", system-ui, sans-serif' : state.textFont}`;
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    const text = state.overlayText.trim();
    const metrics = sCtx.measureText(text);
    const padX = Math.round(fSize * 0.85);
    const padY = Math.round(fSize * 0.42);
    const bw = Math.min(width - 36, metrics.width + padX * 2);
    const bh = fSize + padY * 2;
    const bx = (width - bw) / 2;
    const by =
      state.textPosition === 'top'
        ? 26
        : state.textPosition === 'center'
        ? (height - bh) / 2
        : height - bh - 26;

    if (state.textBackdrop) {
      sCtx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      sCtx.strokeStyle = 'rgba(20, 184, 166, 0.85)';
      sCtx.lineWidth = 2;
      sCtx.beginPath();
      sCtx.roundRect(bx, by, bw, bh, 12);
      sCtx.fill();
      sCtx.stroke();
    }
    sCtx.fillStyle = state.textColor;
    sCtx.fillText(text, width / 2, by + bh / 2, bw - 20);
    sCtx.restore();
  }

  // 15. Borders & Frames + Collage Maker onto final outCanvas
  if (state.borderStyle !== 'none') {
    ctx.fillStyle = state.borderStyle === 'polaroid' ? '#F8FAFC' : state.borderColor;
    ctx.fillRect(0, 0, finalW, finalH);
    if (state.borderStyle === 'double') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(2, borderPad * 0.28);
      ctx.strokeRect(borderPad * 0.45, borderPad * 0.45, finalW - borderPad * 0.9, finalH - borderPad * 0.9);
    } else if (state.borderStyle === 'neon') {
      ctx.shadowColor = state.borderColor;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = state.borderColor;
      ctx.lineWidth = Math.max(4, borderPad * 0.4);
      ctx.strokeRect(borderPad * 0.5, borderPad * 0.5, finalW - borderPad, finalH - borderPad);
      ctx.shadowBlur = 0;
    }
  }

  if (state.collageLayout === 'single') {
    ctx.drawImage(stageCanvas, borderPad, borderPad, width, height);
  } else {
    ctx.fillStyle = state.collageBgColor;
    ctx.fillRect(borderPad, borderPad, width, height);
    const g = state.collageGap;
    const panels: Array<HTMLCanvasElement | HTMLImageElement> = [
      stageCanvas,
      ...extraImgs.filter((x): x is HTMLImageElement => Boolean(x)),
    ];
    while (panels.length < 4) panels.push(stageCanvas);

    const drawCover = (p: HTMLCanvasElement | HTMLImageElement, dx: number, dy: number, dw: number, dh: number) => {
      const pw = p instanceof HTMLCanvasElement ? p.width : p.naturalWidth;
      const ph = p instanceof HTMLCanvasElement ? p.height : p.naturalHeight;
      const scale = Math.max(dw / pw, dh / ph);
      const sw = dw / scale;
      const sh = dh / scale;
      const sx = (pw - sw) / 2;
      const sy = (ph - sh) / 2;
      ctx.drawImage(p, sx, sy, sw, sh, dx, dy, dw, dh);
    };

    if (state.collageLayout === 'two_up') {
      const pw = (width - g * 3) / 2;
      const ph = height - g * 2;
      drawCover(panels[0], borderPad + g, borderPad + g, pw, ph);
      drawCover(panels[1], borderPad + g * 2 + pw, borderPad + g, pw, ph);
    } else if (state.collageLayout === 'grid_2x2') {
      const pw = (width - g * 3) / 2;
      const ph = (height - g * 3) / 2;
      drawCover(panels[0], borderPad + g, borderPad + g, pw, ph);
      drawCover(panels[1], borderPad + g * 2 + pw, borderPad + g, pw, ph);
      drawCover(panels[2], borderPad + g, borderPad + g * 2 + ph, pw, ph);
      drawCover(panels[3], borderPad + g * 2 + pw, borderPad + g * 2 + ph, pw, ph);
    } else {
      const leftW = (width - g * 3) * 0.55;
      const rightW = (width - g * 3) * 0.45;
      const rightH = (height - g * 3) / 2;
      drawCover(panels[0], borderPad + g, borderPad + g, leftW, height - g * 2);
      drawCover(panels[1], borderPad + g * 2 + leftW, borderPad + g, rightW, rightH);
      drawCover(panels[2], borderPad + g * 2 + leftW, borderPad + g * 2 + rightH, rightW, rightH);
    }
  }

  return {
    editedDataUrl: outCanvas.toDataURL('image/png'),
    summary: state.aiPlan?.summary || 'Applied studio HTML5 Canvas edits safely.',
  };
}
