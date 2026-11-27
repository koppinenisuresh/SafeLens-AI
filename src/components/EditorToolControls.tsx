import { useRef } from 'react';
import { Check, ImagePlus, RotateCcw, Sparkles, Trash2, Wand2 } from 'lucide-react';
import type { EditorToolId, StudioEditorState } from '../utils/editorStudioEngine';

interface EditorToolControlsProps {
  activeTool: EditorToolId;
  state: StudioEditorState;
  onChange: (updater: (prev: StudioEditorState) => StudioEditorState) => void;
  onApply: () => void;
  onRunGenerativeFill: () => void;
  disabled: boolean;
  isProcessing: boolean;
}

function SliderRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (val: number) => void;
}) {
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-xs text-slate-200">
        <span className="font-medium">{label}</span>
        <span className="font-mono tabular-nums text-teal-300">
          {Number.isInteger(step) ? value : value.toFixed(2)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[#14B8A6] cursor-pointer"
      />
    </label>
  );
}

export function EditorToolControls({
  activeTool,
  state,
  onChange,
  onApply,
  onRunGenerativeFill,
  disabled,
  isProcessing,
}: EditorToolControlsProps) {
  const collageFileRef = useRef<HTMLInputElement | null>(null);

  const update = (patch: Partial<StudioEditorState>) =>
    onChange((prev) => ({ ...prev, ...patch }));

  function handleCollageFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    Array.from(files)
      .slice(0, 3)
      .forEach((f) => {
        if (!f.type.startsWith('image/')) return;
        const r = new FileReader();
        r.onload = () => {
          if (typeof r.result === 'string') {
            const url = r.result;
            onChange((prev) => ({
              ...prev,
              collageExtraUrls: [...prev.collageExtraUrls, url].slice(0, 3),
            }));
          }
        };
        r.readAsDataURL(f);
      });
  }

  return (
    <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-3.5 space-y-3">
      {/* 1. TRANSFORM */}
      {activeTool === 'crop' && (
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-teal-300">Aspect Ratio</div>
          <div className="grid grid-cols-5 gap-1.5">
            {(['free', '1:1', '16:9', '4:3', '9:16'] as const).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => update({ cropAspect: ratio })}
                className={`py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  state.cropAspect === ratio
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {ratio === 'free' ? 'Free' : ratio}
              </button>
            ))}
          </div>
          <SliderRow
            label="Crop Zoom / Trim"
            value={state.cropInset}
            min={0}
            max={35}
            unit="%"
            onChange={(cropInset) => update({ cropInset })}
          />
          <div className="grid grid-cols-2 gap-2.5">
            <SliderRow
              label="Pan X"
              value={state.cropOffsetX}
              min={-50}
              max={50}
              onChange={(cropOffsetX) => update({ cropOffsetX })}
            />
            <SliderRow
              label="Pan Y"
              value={state.cropOffsetY}
              min={-50}
              max={50}
              onChange={(cropOffsetY) => update({ cropOffsetY })}
            />
          </div>
        </div>
      )}

      {activeTool === 'rotate_flip' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  rotateQuarterTurns: ((prev.rotateQuarterTurns + 3) % 4) as 0 | 1 | 2 | 3,
                }))
              }
              className="py-1.5 rounded-lg bg-[#16233F] border border-[#1E3A8A] text-xs text-slate-200 hover:border-[#14B8A6] cursor-pointer"
            >
              -90°
            </button>
            <button
              type="button"
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  rotateQuarterTurns: ((prev.rotateQuarterTurns + 1) % 4) as 0 | 1 | 2 | 3,
                }))
              }
              className="py-1.5 rounded-lg bg-[#16233F] border border-[#1E3A8A] text-xs text-slate-200 hover:border-[#14B8A6] cursor-pointer"
            >
              +90°
            </button>
            <button
              type="button"
              onClick={() => update({ flipH: !state.flipH })}
              className={`py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                state.flipH
                  ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                  : 'bg-[#16233F] border-[#1E3A8A] text-slate-200'
              }`}
            >
              Flip H
            </button>
            <button
              type="button"
              onClick={() => update({ flipV: !state.flipV })}
              className={`py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                state.flipV
                  ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                  : 'bg-[#16233F] border-[#1E3A8A] text-slate-200'
              }`}
            >
              Flip V
            </button>
          </div>
          <SliderRow
            label="Straighten / Free Angle"
            value={state.rotateRightAngle}
            min={-180}
            max={180}
            unit="°"
            onChange={(rotateRightAngle) => update({ rotateRightAngle })}
          />
        </div>
      )}

      {activeTool === 'resize' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Output Scale Percentage"
            value={state.resizeScalePct}
            min={25}
            max={200}
            step={5}
            unit="%"
            onChange={(resizeScalePct) => update({ resizeScalePct })}
          />
          <div className="grid grid-cols-4 gap-1.5">
            {[50, 75, 100, 150].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => update({ resizeScalePct: pct })}
                className={`py-1.5 rounded-lg text-xs font-mono tabular-nums border cursor-pointer ${
                  state.resizeScalePct === pct
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. LIGHT & COLOR */}
      {activeTool === 'brightness' && (
        <SliderRow
          label="Brightness"
          value={state.brightness}
          min={40}
          max={200}
          unit="%"
          onChange={(brightness) => update({ brightness })}
        />
      )}
      {activeTool === 'contrast' && (
        <SliderRow
          label="Contrast"
          value={state.contrast}
          min={40}
          max={200}
          unit="%"
          onChange={(contrast) => update({ contrast })}
        />
      )}
      {activeTool === 'exposure' && (
        <SliderRow
          label="Exposure (EV)"
          value={state.exposure}
          min={-2}
          max={2}
          step={0.1}
          unit=" EV"
          onChange={(exposure) => update({ exposure })}
        />
      )}
      {activeTool === 'highlights_shadows' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Highlights"
            value={state.highlights}
            min={-100}
            max={100}
            onChange={(highlights) => update({ highlights })}
          />
          <SliderRow
            label="Shadows"
            value={state.shadows}
            min={-100}
            max={100}
            onChange={(shadows) => update({ shadows })}
          />
        </div>
      )}
      {activeTool === 'whites_blacks' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Whites"
            value={state.whites}
            min={-100}
            max={100}
            onChange={(whites) => update({ whites })}
          />
          <SliderRow
            label="Blacks"
            value={state.blacks}
            min={-100}
            max={100}
            onChange={(blacks) => update({ blacks })}
          />
        </div>
      )}
      {activeTool === 'saturation' && (
        <SliderRow
          label="Saturation (0% = Grayscale)"
          value={state.saturation}
          min={0}
          max={220}
          unit="%"
          onChange={(saturation) => update({ saturation })}
        />
      )}
      {activeTool === 'vibrance' && (
        <SliderRow
          label="Vibrance"
          value={state.vibrance}
          min={-100}
          max={100}
          onChange={(vibrance) => update({ vibrance })}
        />
      )}
      {activeTool === 'temperature_tint' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Temperature (Cool ↔ Warm)"
            value={state.temperature}
            min={-100}
            max={100}
            onChange={(temperature) => update({ temperature })}
          />
          <SliderRow
            label="Tint (Green ↔ Magenta)"
            value={state.tint}
            min={-100}
            max={100}
            onChange={(tint) => update({ tint })}
          />
        </div>
      )}

      {/* 3. PRO TONE & DETAIL */}
      {activeTool === 'sharpness_clarity' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Sharpness"
            value={state.sharpness}
            min={0}
            max={100}
            unit="%"
            onChange={(sharpness) => update({ sharpness })}
          />
          <SliderRow
            label="Clarity"
            value={state.clarity}
            min={-50}
            max={100}
            onChange={(clarity) => update({ clarity })}
          />
        </div>
      )}
      {activeTool === 'denoise' && (
        <SliderRow
          label="Denoise / Noise Reduction"
          value={state.denoise}
          min={0}
          max={100}
          unit="%"
          onChange={(denoise) => update({ denoise })}
        />
      )}
      {activeTool === 'curves' && (
        <div className="space-y-2.5">
          <svg
            viewBox="0 0 120 70"
            className="w-full h-16 rounded-lg bg-[#16233F] border border-[#1E3A8A]/70"
          >
            <line x1="0" y1="70" x2="120" y2="0" stroke="#334155" strokeDasharray="3 3" />
            <path
              d={`M 0 ${clampY(70 - state.curveShadows * 0.4)} Q 60 ${clampY(
                35 - state.curveMidtones * 0.5
              )}, 120 ${clampY(0 - state.curveHighlights * 0.4)}`}
              fill="none"
              stroke="#14B8A6"
              strokeWidth="2.5"
            />
          </svg>
          <SliderRow
            label="Shadows Curve"
            value={state.curveShadows}
            min={-50}
            max={50}
            onChange={(curveShadows) => update({ curveShadows })}
          />
          <SliderRow
            label="Midtones Curve"
            value={state.curveMidtones}
            min={-50}
            max={50}
            onChange={(curveMidtones) => update({ curveMidtones })}
          />
          <SliderRow
            label="Highlights Curve"
            value={state.curveHighlights}
            min={-50}
            max={50}
            onChange={(curveHighlights) => update({ curveHighlights })}
          />
        </div>
      )}
      {activeTool === 'levels' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Black Point"
            value={state.levelsBlack}
            min={0}
            max={110}
            onChange={(levelsBlack) => update({ levelsBlack })}
          />
          <SliderRow
            label="Midtone Gamma"
            value={state.levelsGamma}
            min={0.4}
            max={2.2}
            step={0.05}
            onChange={(levelsGamma) => update({ levelsGamma })}
          />
          <SliderRow
            label="White Point"
            value={state.levelsWhite}
            min={145}
            max={255}
            onChange={(levelsWhite) => update({ levelsWhite })}
          />
        </div>
      )}
      {activeTool === 'hsl_grading' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {(['all', 'reds', 'greens', 'blues', 'teals', 'yellows'] as const).map((band) => (
              <button
                key={band}
                type="button"
                onClick={() => update({ hslBand: band })}
                className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize border cursor-pointer ${
                  state.hslBand === band
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {band}
              </button>
            ))}
          </div>
          <SliderRow
            label="Hue Shift"
            value={state.hslHue}
            min={-180}
            max={180}
            unit="°"
            onChange={(hslHue) => update({ hslHue })}
          />
          <SliderRow
            label="HSL Saturation"
            value={state.hslSat}
            min={-100}
            max={100}
            onChange={(hslSat) => update({ hslSat })}
          />
          <SliderRow
            label="Luminance"
            value={state.hslLum}
            min={-50}
            max={50}
            onChange={(hslLum) => update({ hslLum })}
          />
        </div>
      )}

      {/* 4. LAYERS & RETOUCH */}
      {activeTool === 'layers' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Base Photo Opacity"
            value={state.baseLayerOpacity}
            min={20}
            max={100}
            unit="%"
            onChange={(baseLayerOpacity) => update({ baseLayerOpacity })}
          />
          <SliderRow
            label="Effects / Overlay Opacity"
            value={state.overlayLayerOpacity}
            min={0}
            max={100}
            unit="%"
            onChange={(overlayLayerOpacity) => update({ overlayLayerOpacity })}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => update({ overlayLayerVisible: !state.overlayLayerVisible })}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                state.overlayLayerVisible
                  ? 'bg-[#0D9488]/30 border-[#14B8A6] text-teal-100'
                  : 'bg-[#16233F] border-[#1E3A8A] text-slate-400'
              }`}
            >
              Overlay Layer: {state.overlayLayerVisible ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => update({ creativeLayerVisible: !state.creativeLayerVisible })}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                state.creativeLayerVisible
                  ? 'bg-[#0D9488]/30 border-[#14B8A6] text-teal-100'
                  : 'bg-[#16233F] border-[#1E3A8A] text-slate-400'
              }`}
            >
              Creative Layer: {state.creativeLayerVisible ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      )}

      {activeTool === 'masking' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'none', label: 'No Mask' },
                { id: 'radial', label: 'Radial Spotlight' },
                { id: 'invert_radial', label: 'Edge Invert Mask' },
                { id: 'linear', label: 'Top-Down Gradient' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => update({ maskShape: m.id })}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  state.maskShape === m.id
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <SliderRow
            label="Mask Feathering"
            value={state.maskFeather}
            min={10}
            max={100}
            unit="%"
            onChange={(maskFeather) => update({ maskFeather })}
          />
        </div>
      )}

      {activeTool === 'blending_modes' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                'source-over',
                'multiply',
                'screen',
                'overlay',
                'soft-light',
                'color-dodge',
                'difference',
              ] as const
            ).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() =>
                  update({
                    blendMode: mode,
                    blendOpacity: state.blendOpacity === 0 ? 35 : state.blendOpacity,
                  })
                }
                className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold capitalize border cursor-pointer ${
                  state.blendMode === mode
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {mode === 'source-over' ? 'Normal' : mode}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-200 font-medium">Blend Tint Color</span>
            <input
              type="color"
              value={state.blendColor}
              onChange={(e) => update({ blendColor: e.target.value })}
              className="h-7 w-12 rounded cursor-pointer bg-transparent border border-[#1E3A8A]"
            />
          </div>
          <SliderRow
            label="Blend Opacity"
            value={state.blendOpacity}
            min={0}
            max={90}
            unit="%"
            onChange={(blendOpacity) => update({ blendOpacity })}
          />
        </div>
      )}

      {(activeTool === 'healing_brush' ||
        activeTool === 'clone_stamp' ||
        activeTool === 'dodge_burn' ||
        activeTool === 'magic_eraser') && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-teal-200 bg-[#16233F] border border-[#14B8A6]/40 rounded-lg px-2.5 py-1.5">
            {activeTool === 'clone_stamp'
              ? `Drag on the preview photo to clone from (${Math.round(
                  state.cloneSource.x * 100
                )}%, ${Math.round(state.cloneSource.y * 100)}%). Alt+Click photo to move clone source.`
              : 'Click & drag directly on the photo preview to paint retouch strokes, then click Apply Edit.'}
          </p>
          {activeTool === 'dodge_burn' && (
            <div className="grid grid-cols-2 gap-2">
              {(['dodge', 'burn'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => update({ dodgeOrBurn: mode })}
                  className={`py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                    state.dodgeOrBurn === mode
                      ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                      : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                  }`}
                >
                  {mode === 'dodge' ? 'Dodge (Lighten)' : 'Burn (Darken)'}
                </button>
              ))}
            </div>
          )}
          <SliderRow
            label="Brush Size"
            value={state.retouchBrushSize}
            min={10}
            max={90}
            unit="px"
            onChange={(retouchBrushSize) => update({ retouchBrushSize })}
          />
          <SliderRow
            label="Brush Strength"
            value={state.retouchStrength}
            min={10}
            max={100}
            unit="%"
            onChange={(retouchStrength) => update({ retouchStrength })}
          />
          {state.retouchOps.length > 0 && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    retouchOps: prev.retouchOps.slice(0, -1),
                  }))
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-[#16233F] border border-[#1E3A8A] text-xs text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo ({state.retouchOps.length})</span>
              </button>
              <button
                type="button"
                onClick={() => update({ retouchOps: [] })}
                className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-red-400/50 text-xs text-red-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>
      )}

      {activeTool === 'lasso_selection' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'none', label: 'Off' },
                { id: 'rect', label: 'Rectangle' },
                { id: 'lasso', label: 'Freehand Lasso' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() =>
                  update({
                    selectionMode: m.id,
                    selectionPoints: m.id === 'none' ? [] : state.selectionPoints,
                  })
                }
                className={`py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  state.selectionMode === m.id
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-300">
            Draw directly on the preview photo to isolate edits to your selected region ({state.selectionPoints.length} pts).
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => update({ selectionInvert: !state.selectionInvert })}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                state.selectionInvert
                  ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                  : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
              }`}
            >
              {state.selectionInvert ? 'Selection Inverted' : 'Inside Selection'}
            </button>
            <button
              type="button"
              onClick={() => update({ selectionPoints: [], selectionMode: 'none' })}
              className="px-3 py-1.5 rounded-lg border border-red-400/50 text-xs text-red-300 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* 5. EFFECTS & AI TOOLS */}
      {activeTool === 'blur_bokeh' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'gaussian', label: 'Gaussian Blur' },
                { id: 'bokeh', label: 'Portrait Bokeh' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => update({ blurMode: m.id })}
                className={`py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  state.blurMode === m.id
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
          <SliderRow
            label="Blur Intensity"
            value={state.blurRadius}
            min={0}
            max={20}
            unit="px"
            onChange={(blurRadius) => update({ blurRadius })}
          />
        </div>
      )}

      {activeTool === 'vignette' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Vignette Strength"
            value={state.vignetteStrength}
            min={0}
            max={100}
            unit="%"
            onChange={(vignetteStrength) => update({ vignetteStrength })}
          />
          <SliderRow
            label="Inner Radius"
            value={state.vignetteRadius}
            min={20}
            max={90}
            unit="%"
            onChange={(vignetteRadius) => update({ vignetteRadius })}
          />
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: '#0F172A', label: 'Dark Navy Edge' },
                { id: '#FFFFFF', label: 'Soft White Edge' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => update({ vignetteColor: v.id })}
                className={`py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  state.vignetteColor === v.id
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {activeTool === 'filters_presets' && (
        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              { id: 'none', label: 'Original' },
              { id: 'cinematic_teal', label: 'Cinematic Teal' },
              { id: 'golden_sunset', label: 'Golden Sunset' },
              { id: 'vintage_film', label: 'Vintage Film' },
              { id: 'bw_noir', label: 'B&W Noir' },
              { id: 'pencil_sketch', label: 'Pencil Sketch' },
              { id: 'neon_cyber', label: 'Neon Cyber' },
              { id: 'hdr_pop', label: 'HDR Pop' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => update({ presetId: p.id })}
              className={`py-2 px-2.5 rounded-lg text-xs font-semibold border text-left flex items-center justify-between cursor-pointer ${
                state.presetId === p.id
                  ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                  : 'bg-[#16233F] border-[#1E3A8A] text-slate-200'
              }`}
            >
              <span>{p.label}</span>
              {state.presetId === p.id && <Check className="w-3.5 h-3.5" />}
            </button>
          ))}
        </div>
      )}

      {activeTool === 'background_remover' && (
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => update({ bgRemoveEnabled: !state.bgRemoveEnabled })}
            className={`w-full py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
              state.bgRemoveEnabled
                ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                : 'bg-[#16233F] border-[#1E3A8A] text-slate-200'
            }`}
          >
            Background Removal: {state.bgRemoveEnabled ? 'ENABLED' : 'OFF (Click to Enable)'}
          </button>
          <SliderRow
            label="Edge Sensitivity"
            value={state.bgRemoveSensitivity}
            min={15}
            max={95}
            onChange={(bgRemoveSensitivity) =>
              update({ bgRemoveSensitivity, bgRemoveEnabled: true })
            }
          />
          <div className="grid grid-cols-5 gap-1">
            {(['transparent', 'navy', 'white', 'teal', 'custom'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => update({ bgReplaceMode: m, bgRemoveEnabled: true })}
                className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize border cursor-pointer ${
                  state.bgReplaceMode === m
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          {state.bgReplaceMode === 'custom' && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-200">Backdrop Color</span>
              <input
                type="color"
                value={state.bgCustomColor}
                onChange={(e) => update({ bgCustomColor: e.target.value, bgRemoveEnabled: true })}
                className="h-7 w-14 rounded bg-transparent border border-[#1E3A8A] cursor-pointer"
              />
            </div>
          )}
        </div>
      )}

      {activeTool === 'ai_upscale' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {([1, 1.5, 2] as const).map((factor) => (
              <button
                key={factor}
                type="button"
                onClick={() => update({ aiUpscaleFactor: factor })}
                className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  state.aiUpscaleFactor === factor
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-200'
                }`}
              >
                {factor === 1 ? '1x Original' : `${factor}x HD AI`}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-300">
            Upscales canvas resolution with automatic crispness & contrast enhancement.
          </p>
        </div>
      )}

      {activeTool === 'generative_fill' && (
        <div className="space-y-2.5">
          <input
            type="text"
            value={state.generativeFillPrompt}
            onChange={(e) => update({ generativeFillPrompt: e.target.value })}
            placeholder='Describe fill in English, Tanglish, or తెలుగు (e.g. "stars & asteroids")'
            className="w-full rounded-lg bg-[#16233F] border border-[#1E3A8A] px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#14B8A6]"
          />
          <button
            type="button"
            disabled={disabled || isProcessing || !state.generativeFillPrompt.trim()}
            onClick={onRunGenerativeFill}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] hover:bg-[#1E40AF] py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-45"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#14B8A6]" />
            <span>Run Safe Generative Fill</span>
          </button>
        </div>
      )}

      {activeTool === 'sky_replacement' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'none', label: 'Original Sky' },
                { id: 'space_stars', label: 'Starry Space' },
                { id: 'cosmic_asteroids', label: 'Space & Asteroids' },
                { id: 'golden_sunset', label: 'Golden Sunset' },
                { id: 'blue_clouds', label: 'Blue Clouds' },
                { id: 'aurora_night', label: 'Aurora Night' },
              ] as const
            ).map((sky) => (
              <button
                key={sky.id}
                type="button"
                onClick={() => update({ skyPreset: sky.id })}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  state.skyPreset === sky.id
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-200'
                }`}
              >
                {sky.label}
              </button>
            ))}
          </div>
          <SliderRow
            label="Sky Blend Sensitivity"
            value={state.skyBlendThreshold}
            min={15}
            max={95}
            onChange={(skyBlendThreshold) => update({ skyBlendThreshold })}
          />
        </div>
      )}

      {activeTool === 'ai_face_retouch' && (
        <div className="space-y-2.5">
          <SliderRow
            label="Skin Smoothing"
            value={state.faceSmooth}
            min={0}
            max={100}
            unit="%"
            onChange={(faceSmooth) => update({ faceSmooth })}
          />
          <SliderRow
            label="Eye & Feature Pop"
            value={state.faceDetailPop}
            min={0}
            max={100}
            unit="%"
            onChange={(faceDetailPop) => update({ faceDetailPop })}
          />
          <SliderRow
            label="Healthy Warm Glow"
            value={state.faceWarmGlow}
            min={0}
            max={100}
            unit="%"
            onChange={(faceWarmGlow) => update({ faceWarmGlow })}
          />
        </div>
      )}

      {activeTool === 'ai_unblur' && (
        <SliderRow
          label="AI Focus & Motion Unblur Strength"
          value={state.aiUnblurStrength}
          min={0}
          max={100}
          unit="%"
          onChange={(aiUnblurStrength) => update({ aiUnblurStrength })}
        />
      )}

      {/* 6. CREATIVE */}
      {activeTool === 'text_fonts' && (
        <div className="space-y-2.5">
          <input
            type="text"
            value={state.overlayText}
            onChange={(e) => update({ overlayText: e.target.value })}
            placeholder="Enter text overlay..."
            className="w-full rounded-lg bg-[#16233F] border border-[#1E3A8A] px-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-[#14B8A6]"
          />
          <div className="grid grid-cols-2 gap-1.5">
            {(['Plus Jakarta Sans', 'Georgia', 'monospace', 'Impact'] as const).map((font) => (
              <button
                key={font}
                type="button"
                onClick={() => update({ textFont: font })}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  state.textFont === font
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-200'
                }`}
              >
                {font === 'Plus Jakarta Sans' ? 'Modern Sans' : font}
              </button>
            ))}
          </div>
          <SliderRow
            label="Font Size"
            value={state.textSize}
            min={18}
            max={84}
            unit="px"
            onChange={(textSize) => update({ textSize })}
          />
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1">
              {(['top', 'center', 'bottom'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => update({ textPosition: pos })}
                  className={`px-2.5 py-1 rounded-md text-[11px] capitalize border cursor-pointer ${
                    state.textPosition === pos
                      ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                      : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
            <input
              type="color"
              value={state.textColor}
              onChange={(e) => update({ textColor: e.target.value })}
              className="h-7 w-10 rounded bg-transparent border border-[#1E3A8A] cursor-pointer"
            />
          </div>
        </div>
      )}

      {activeTool === 'stickers_overlays' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'stars', label: 'Stars' },
                { id: 'asteroids', label: 'Asteroids' },
                { id: 'planets', label: 'Planets' },
                { id: 'clouds', label: 'Clouds' },
                { id: 'snow', label: 'Snow' },
                { id: 'hearts', label: 'Hearts' },
                { id: 'glow', label: 'Glow' },
                { id: 'seal', label: 'Safe Seal' },
              ] as const
            ).map((s) => {
              const active = state.stickers.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      stickers: active
                        ? prev.stickers.filter((x) => x !== s.id)
                        : [...prev.stickers, s.id],
                    }))
                  }
                  className={`py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    active
                      ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                      : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
          <SliderRow
            label="Overlay Density"
            value={state.stickerDensity}
            min={1}
            max={3}
            step={1}
            onChange={(stickerDensity) => update({ stickerDensity })}
          />
        </div>
      )}

      {activeTool === 'borders_frames' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-5 gap-1">
            {(['none', 'solid', 'double', 'polaroid', 'neon'] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => update({ borderStyle: style })}
                className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize border cursor-pointer ${
                  state.borderStyle === style
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-200">Border Color</span>
            <input
              type="color"
              value={state.borderColor}
              onChange={(e) => update({ borderColor: e.target.value })}
              className="h-7 w-14 rounded bg-transparent border border-[#1E3A8A] cursor-pointer"
            />
          </div>
          <SliderRow
            label="Frame Thickness"
            value={state.borderThickness}
            min={4}
            max={48}
            unit="px"
            onChange={(borderThickness) => update({ borderThickness })}
          />
        </div>
      )}

      {activeTool === 'collage_maker' && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'single', label: 'Single Photo' },
                { id: 'two_up', label: '2-Up Side by Side' },
                { id: 'grid_2x2', label: '2x2 Grid' },
                { id: 'three_panel', label: '3-Panel Story' },
              ] as const
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => update({ collageLayout: l.id })}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  state.collageLayout === l.id
                    ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                    : 'bg-[#16233F] border-[#1E3A8A] text-slate-200'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <input
            ref={collageFileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleCollageFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => collageFileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#16233F] border border-[#1E3A8A] px-3 py-1.5 text-xs text-teal-300 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Add Collage Photos ({state.collageExtraUrls.length}/3)</span>
            </button>
            <input
              type="color"
              value={state.collageBgColor}
              onChange={(e) => update({ collageBgColor: e.target.value })}
              className="h-7 w-10 rounded bg-transparent border border-[#1E3A8A] cursor-pointer"
            />
          </div>
          <SliderRow
            label="Collage Gap"
            value={state.collageGap}
            min={4}
            max={32}
            unit="px"
            onChange={(collageGap) => update({ collageGap })}
          />
        </div>
      )}

      {activeTool === 'drawing_brush' && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-teal-200 bg-[#16233F] border border-[#14B8A6]/40 rounded-lg px-2.5 py-1.5">
            Draw directly on the preview photo with your mouse or finger, then click Apply Edit.
          </p>
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-200">Brush Color</span>
            <input
              type="color"
              value={state.drawColor}
              onChange={(e) => update({ drawColor: e.target.value })}
              className="h-7 w-14 rounded bg-transparent border border-[#1E3A8A] cursor-pointer"
            />
          </div>
          <SliderRow
            label="Brush Size"
            value={state.drawSize}
            min={2}
            max={40}
            unit="px"
            onChange={(drawSize) => update({ drawSize })}
          />
          <SliderRow
            label="Brush Opacity"
            value={state.drawOpacity}
            min={10}
            max={100}
            unit="%"
            onChange={(drawOpacity) => update({ drawOpacity })}
          />
          {state.drawStrokes.length > 0 && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    drawStrokes: prev.drawStrokes.slice(0, -1),
                  }))
                }
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-[#16233F] border border-[#1E3A8A] text-xs text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Undo Stroke ({state.drawStrokes.length})</span>
              </button>
              <button
                type="button"
                onClick={() => update({ drawStrokes: [] })}
                className="px-3 py-1.5 rounded-lg border border-red-400/50 text-xs text-red-300 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}

      {/* Apply Button */}
      <button
        type="button"
        disabled={disabled || isProcessing}
        onClick={onApply}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] py-2.5 px-4 text-xs font-semibold text-white cursor-pointer disabled:opacity-45 transition-colors"
      >
        <Wand2 className="w-4 h-4" />
        <span>{isProcessing ? 'Applying Edit...' : 'Apply Edit to Photo'}</span>
      </button>
    </div>
  );
}

function clampY(y: number): number {
  return Math.max(4, Math.min(66, y));
}
