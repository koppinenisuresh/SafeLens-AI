import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Clock,
  Download,
  ImagePlus,
  RotateCcw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { runSafePhotoEditClient } from '../services/apiClient';
import type { SafetyCheckResult } from '../types';
import {
  applyAiPlanToStudioState,
  DEFAULT_STUDIO_STATE,
  EDITOR_CATEGORIES,
  renderStudioCanvas,
  type EditorCategoryId,
  type EditorToolId,
  type NormalizedPoint,
  type StudioEditorState,
} from '../utils/editorStudioEngine';
import { EditorToolControls } from './EditorToolControls';

interface SafePhotoEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialImageDataUrl: string | null;
  autoDeleteShield: boolean;
  vulgarEditBlocker: boolean;
}

function formatTimer(seconds: number): string {
  const safeSec = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SafePhotoEditorModal({
  isOpen,
  onClose,
  initialImageDataUrl,
  autoDeleteShield,
  vulgarEditBlocker,
}: SafePhotoEditorModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const previewImgRef = useRef<HTMLImageElement | null>(null);

  const [sourceDataUrl, setSourceDataUrl] = useState<string | null>(initialImageDataUrl);
  const [editedDataUrl, setEditedDataUrl] = useState<string | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [studioState, setStudioState] = useState<StudioEditorState>(DEFAULT_STUDIO_STATE);
  const [activeCategory, setActiveCategory] = useState<EditorCategoryId>('transform');
  const [activeTool, setActiveTool] = useState<EditorToolId>('crop');

  const [safetyResult, setSafetyResult] = useState<SafetyCheckResult | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [editSessionVersion, setEditSessionVersion] = useState<number>(0);
  const [wasAutoDeleted, setWasAutoDeleted] = useState(false);

  // Interactive pointer drawing / retouch / lasso draft
  const [isDrawing, setIsDrawing] = useState(false);
  const [draftPoints, setDraftPoints] = useState<NormalizedPoint[]>([]);

  // Sync incoming image when modal opens
  useEffect(() => {
    if (isOpen) {
      setSourceDataUrl(initialImageDataUrl);
      setEditedDataUrl(null);
      setSafetyResult(null);
      setErrorMsg(null);
      setShareFeedback(null);
      setStudioState(DEFAULT_STUDIO_STATE);
      setEditPrompt('');
      setSecondsLeft(60);
      setWasAutoDeleted(false);
      setDraftPoints([]);
    }
  }, [isOpen, initialImageDataUrl]);

  const purgePhotoFromMemory = useCallback((isAuto: boolean) => {
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      canvasRef.current.width = 0;
      canvasRef.current.height = 0;
    }
    setSourceDataUrl(null);
    setEditedDataUrl(null);
    setSafetyResult(null);
    setEditPrompt('');
    setStudioState(DEFAULT_STUDIO_STATE);
    setShareFeedback(null);
    setDraftPoints([]);
    setSecondsLeft(0);
    if (isAuto) {
      setWasAutoDeleted(true);
    }
  }, []);

  // 1-Minute (60-second) Auto-Delete Countdown Timer
  useEffect(() => {
    if (!isOpen || !editedDataUrl || !autoDeleteShield) return;

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isOpen, editedDataUrl, autoDeleteShield, editSessionVersion]);

  // Auto-delete from screen & state at 00:00
  useEffect(() => {
    if (isOpen && editedDataUrl && autoDeleteShield && secondsLeft === 0) {
      purgePhotoFromMemory(true);
    }
  }, [isOpen, editedDataUrl, autoDeleteShield, secondsLeft, purgePhotoFromMemory]);

  function handleUploadPhoto(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please choose a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceDataUrl(reader.result);
        setEditedDataUrl(null);
        setSafetyResult(null);
        setErrorMsg(null);
        setStudioState(DEFAULT_STUDIO_STATE);
        setWasAutoDeleted(false);
        setSecondsLeft(60);
        setDraftPoints([]);
      }
    };
    reader.readAsDataURL(file);
  }

  async function applyAiPrompt(promptText: string) {
    if (!sourceDataUrl) {
      setErrorMsg('Please upload or capture a photo first.');
      return;
    }

    const instruction =
      promptText.trim() || 'Enhance photo clarity, lighting, and balanced color';

    setIsChecking(true);
    setErrorMsg(null);
    setShareFeedback(null);

    try {
      const match = sourceDataUrl.match(/^data:([^;]+);base64,(.+)$/);
      const mimeType = match ? match[1] : 'image/png';
      const imageBase64 = match ? match[2] : undefined;

      const safety = await runSafePhotoEditClient({
        prompt: instruction,
        imageBase64,
        mimeType,
        vulgarBlockerEnabled: vulgarEditBlocker,
        sliderOnly: false,
      });

      setSafetyResult(safety);
      if (!safety.safe) {
        setEditedDataUrl(null);
        return;
      }

      const nextState = safety.editPlan
        ? applyAiPlanToStudioState(studioState, safety.editPlan)
        : studioState;
      setStudioState(nextState);

      const { editedDataUrl: canvasOutput, summary } = await renderStudioCanvas(
        sourceDataUrl,
        nextState,
        canvasRef.current
      );

      setSafetyResult({
        ...safety,
        reason: `${safety.reason} ${summary}`,
      });
      setEditedDataUrl(canvasOutput);
      setSecondsLeft(60);
      setEditSessionVersion((v) => v + 1);
      setWasAutoDeleted(false);
    } catch {
      setErrorMsg('Could not process this image edit. Please try another prompt or photo.');
    } finally {
      setIsChecking(false);
    }
  }

  async function applyStudioToolEdits(stateOverride?: StudioEditorState) {
    if (!sourceDataUrl) {
      setErrorMsg('Please upload or capture a photo first.');
      return;
    }

    const targetState = stateOverride || studioState;
    setIsChecking(true);
    setErrorMsg(null);
    setShareFeedback(null);

    try {
      const match = sourceDataUrl.match(/^data:([^;]+);base64,(.+)$/);
      const mimeType = match ? match[1] : 'image/png';
      const imageBase64 = match ? match[2] : undefined;

      // Safety check any custom text overlay too
      const safetyText = targetState.overlayText.trim()
        ? `Apply studio tool edits with overlay text "${targetState.overlayText.trim()}"`
        : `Apply studio photo tool "${activeTool}"`;

      const safety = await runSafePhotoEditClient({
        prompt: safetyText,
        imageBase64,
        mimeType,
        vulgarBlockerEnabled: vulgarEditBlocker,
        sliderOnly: true,
      });

      setSafetyResult(safety);
      if (!safety.safe) {
        setEditedDataUrl(null);
        return;
      }

      const { editedDataUrl: canvasOutput } = await renderStudioCanvas(
        sourceDataUrl,
        targetState,
        canvasRef.current
      );

      setEditedDataUrl(canvasOutput);
      setSecondsLeft(60);
      setEditSessionVersion((v) => v + 1);
      setWasAutoDeleted(false);
    } catch {
      setErrorMsg('Could not apply tool edit to this image.');
    } finally {
      setIsChecking(false);
    }
  }

  function handleDownload() {
    if (!editedDataUrl) return;
    const link = document.createElement('a');
    link.href = editedDataUrl;
    link.download = `safelens-edited-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function handleShare() {
    if (!editedDataUrl) return;
    setShareFeedback(null);
    try {
      const res = await fetch(editedDataUrl);
      const blob = await res.blob();
      const file = new File([blob], 'safelens-safe-edit.png', { type: 'image/png' });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'SafeLens AI Safe Edit',
          text: 'Verified safe edit from SafeLens AI',
          files: [file],
        });
        setShareFeedback('Shared successfully.');
        return;
      }

      if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setShareFeedback('Edited photo copied to clipboard for sharing.');
        return;
      }

      setShareFeedback('Use Download to save and share this verified safe photo.');
    } catch {
      setShareFeedback('Ready to share via Download.');
    }
  }

  const isInteractiveTool =
    activeTool === 'healing_brush' ||
    activeTool === 'clone_stamp' ||
    activeTool === 'dodge_burn' ||
    activeTool === 'magic_eraser' ||
    activeTool === 'drawing_brush' ||
    (activeTool === 'lasso_selection' && studioState.selectionMode !== 'none');

  function getNormalizedPoint(clientX: number, clientY: number): NormalizedPoint | null {
    const imgEl = previewImgRef.current;
    if (!imgEl) return null;
    const rect = imgEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return { x, y };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!isInteractiveTool || !sourceDataUrl || wasAutoDeleted) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (activeTool === 'clone_stamp' && e.altKey) {
      setStudioState((prev) => ({ ...prev, cloneSource: pt }));
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDrawing(true);
    setDraftPoints([pt]);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDrawing) return;
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;
    setDraftPoints((prev) => [...prev, pt]);
  }

  function handlePointerUp() {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (draftPoints.length === 0) return;

    const pts = [...draftPoints];
    setDraftPoints([]);

    if (activeTool === 'drawing_brush') {
      const nextState: StudioEditorState = {
        ...studioState,
        drawStrokes: [
          ...studioState.drawStrokes,
          {
            id: crypto.randomUUID(),
            points: pts,
            color: studioState.drawColor,
            size: studioState.drawSize,
            opacity: studioState.drawOpacity / 100,
          },
        ],
      };
      setStudioState(nextState);
      applyStudioToolEdits(nextState);
    } else if (activeTool === 'lasso_selection') {
      const nextState: StudioEditorState = {
        ...studioState,
        selectionPoints: pts,
      };
      setStudioState(nextState);
      applyStudioToolEdits(nextState);
    } else if (
      activeTool === 'healing_brush' ||
      activeTool === 'clone_stamp' ||
      activeTool === 'dodge_burn' ||
      activeTool === 'magic_eraser'
    ) {
      const kind =
        activeTool === 'healing_brush'
          ? 'heal'
          : activeTool === 'clone_stamp'
          ? 'clone'
          : activeTool === 'magic_eraser'
          ? 'magic_erase'
          : studioState.dodgeOrBurn;
      const nextState: StudioEditorState = {
        ...studioState,
        retouchOps: [
          ...studioState.retouchOps,
          {
            id: crypto.randomUUID(),
            kind,
            points: pts,
            brushSize: studioState.retouchBrushSize / 1000,
            strength: studioState.retouchStrength / 100,
            cloneSource: kind === 'clone' ? studioState.cloneSource : undefined,
          },
        ],
      };
      setStudioState(nextState);
      applyStudioToolEdits(nextState);
    }
  }

  if (!isOpen) return null;

  const currentCategory =
    EDITOR_CATEGORIES.find((c) => c.id === activeCategory) || EDITOR_CATEGORIES[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091020]/85 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="SafeLens Safe Photo Editor"
    >
      <div className="w-full max-w-5xl rounded-2xl bg-[#16233F] border border-[#1E3A8A] shadow-2xl overflow-hidden my-auto flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#1E3A8A]/70 bg-[#101B33] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-[#0D9488]/20 text-[#14B8A6] shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Safe Photo Editor Studio · 38 Pro Tools
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                English, Tanglish & తెలుగు AI Edits · Real-time HTML5 Canvas · 60-second auto-delete
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {sourceDataUrl && (
              <button
                type="button"
                onClick={() => {
                  setStudioState(DEFAULT_STUDIO_STATE);
                  setEditedDataUrl(null);
                  setSafetyResult(null);
                }}
                title="Reset all adjustments"
                className="inline-flex items-center gap-1 rounded-lg border border-[#1E3A8A] px-2.5 py-1.5 text-xs text-slate-300 hover:text-white hover:bg-[#1E3A8A]/40 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Reset All</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Safe Photo Editor"
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E3A8A]/50 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Body */}
        <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto">
          {/* Left Preview & Timer Stage */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {safetyResult && (
              <div
                role="status"
                className={`rounded-xl px-4 py-2.5 border flex items-start gap-3 ${
                  safetyResult.safe
                    ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-100'
                    : 'bg-red-950/75 border-red-500/70 text-red-100'
                }`}
              >
                {safetyResult.safe ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-bold tracking-wider">{safetyResult.badge}</div>
                  <p className="text-xs mt-0.5 opacity-90">{safetyResult.reason}</p>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl bg-red-950/60 border border-red-400/50 px-4 py-2.5 text-xs text-red-200 flex items-center gap-2">
                <AlertOctagon className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Image Preview Stage */}
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative min-h-[280px] sm:min-h-[360px] rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 flex items-center justify-center overflow-hidden p-3 select-none ${
                isInteractiveTool && sourceDataUrl && !wasAutoDeleted
                  ? 'cursor-crosshair touch-none'
                  : ''
              }`}
            >
              {wasAutoDeleted ? (
                <div className="text-center max-w-sm space-y-3 p-4">
                  <div className="mx-auto w-12 h-12 rounded-2xl bg-[#0D9488]/20 border border-[#14B8A6]/50 flex items-center justify-center text-[#14B8A6]">
                    <Clock className="w-6 h-6" />
                  </div>
                  <h3 className="text-sm font-bold text-white">
                    Photo auto-deleted after 1 minute for your privacy
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    The 60-second countdown reached 00:00 and erased the edited photo from the screen and memory.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>Load Another Photo</span>
                  </button>
                </div>
              ) : editedDataUrl || sourceDataUrl ? (
                <div className="relative inline-block max-w-full">
                  <img
                    ref={previewImgRef}
                    src={editedDataUrl || sourceDataUrl || ''}
                    alt={editedDataUrl ? 'SafeLens AI Edited Result' : 'Original photo ready for editing'}
                    className="max-h-[370px] w-auto object-contain rounded-lg pointer-events-none"
                    referrerPolicy="no-referrer"
                  />
                  {draftPoints.length > 1 && (
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                    >
                      <polyline
                        fill="none"
                        stroke={activeTool === 'drawing_brush' ? studioState.drawColor : '#14B8A6'}
                        strokeWidth="1.4"
                        strokeDasharray={activeTool === 'lasso_selection' ? '2 2' : undefined}
                        points={draftPoints.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                      />
                    </svg>
                  )}
                </div>
              ) : (
                <div className="text-center space-y-3 p-6">
                  <ImagePlus className="w-10 h-10 text-[#14B8A6] mx-auto" />
                  <p className="text-sm font-medium text-slate-200">
                    Upload a photo to edit safely
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>Select Photo</span>
                  </button>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>

            {/* Download, Share & Live 60-Second Auto-Delete Timer */}
            {editedDataUrl && (
              <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] hover:bg-[#1E40AF] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => purgePhotoFromMemory(false)}
                    title="Delete photo from memory immediately"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A8A] hover:border-red-400/60 px-3 py-2 text-xs text-slate-300 hover:text-red-200 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Now</span>
                  </button>
                </div>

                <div
                  role="timer"
                  aria-live="polite"
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-medium ${
                    !autoDeleteShield
                      ? 'bg-[#16233F] border-[#1E3A8A] text-slate-300'
                      : secondsLeft <= 10
                      ? 'bg-amber-950/70 border-amber-400/80 text-amber-200 animate-pulse'
                      : 'bg-[#0D9488]/20 border-[#14B8A6]/70 text-teal-100'
                  }`}
                >
                  <Clock
                    className={`w-4 h-4 shrink-0 ${
                      !autoDeleteShield
                        ? 'text-slate-400'
                        : secondsLeft <= 10
                        ? 'text-amber-300'
                        : 'text-[#14B8A6]'
                    }`}
                  />
                  <span className="text-xs font-semibold">
                    {autoDeleteShield ? (
                      <>
                        Auto-deleting in{' '}
                        <span className="font-mono tabular-nums font-bold text-white">
                          {formatTimer(secondsLeft)}s
                        </span>{' '}
                        for privacy
                      </>
                    ) : (
                      'Auto-Delete Shield: OFF'
                    )}
                  </span>
                </div>
              </div>
            )}

            {shareFeedback && <p className="text-xs text-teal-300 px-1">{shareFeedback}</p>}
          </div>

          {/* Right Column: Top Multilingual AI Prompt + 38 Organized Editing Tools */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 min-w-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleUploadPhoto(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            {/* 1. Top Multilingual AI Edit Prompt */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-200">
                  AI Edit Prompt (English · Tanglish · తెలుగు)
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-medium text-[#14B8A6] hover:text-teal-300 cursor-pointer shrink-0"
                >
                  {sourceDataUrl ? 'Change Photo' : 'Upload Photo'}
                </button>
              </div>

              <textarea
                rows={2}
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                placeholder='Type in English, Tanglish (e.g. "moon vanakala stars undali austroids kuda vondali"), or తెలుగు (e.g. "వెలుగు పెంచు, నక్షత్రాలు పెట్టు")...'
                className="w-full rounded-xl bg-[#0F172A] border border-[#1E3A8A] p-2.5 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#14B8A6]"
              />

              <button
                type="button"
                onClick={() => applyAiPrompt(editPrompt)}
                disabled={isChecking || !sourceDataUrl}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] py-2 px-4 text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:opacity-50 transition-colors"
              >
                <Wand2 className="w-4 h-4" />
                <span>{isChecking ? 'Checking & Rendering...' : 'Run Safety Check & Apply AI Edit'}</span>
              </button>
            </div>

            {/* 2. 6 Compact Scrollable Category Tabs + 38 Tools */}
            <div className="space-y-2.5 pt-1 border-t border-[#1E3A8A]/60">
              {/* Category Tabs */}
              <div
                role="tablist"
                aria-label="Photo Editing Categories"
                className="flex gap-1.5 overflow-x-auto pb-1"
              >
                {EDITOR_CATEGORIES.map((cat) => {
                  const selected = cat.id === activeCategory;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => {
                        setActiveCategory(cat.id);
                        if (!cat.tools.some((t) => t.id === activeTool)) {
                          setActiveTool(cat.tools[0].id);
                        }
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                          : 'bg-[#0F172A] border-[#1E3A8A]/80 text-slate-300 hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Tools inside selected Category */}
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-0.5">
                {currentCategory.tools.map((tool) => {
                  const isSel = tool.id === activeTool;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveTool(tool.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        isSel
                          ? 'bg-[#1E3A8A] border-[#14B8A6] text-teal-200 font-semibold'
                          : 'bg-[#0F172A] border-[#1E3A8A]/70 text-slate-300 hover:border-[#1E3A8A] hover:text-white'
                      }`}
                    >
                      {tool.label}
                    </button>
                  );
                })}
              </div>

              {/* Contextual Controls + Apply Button for active tool */}
              <EditorToolControls
                activeTool={activeTool}
                state={studioState}
                onChange={setStudioState}
                onApply={() => applyStudioToolEdits()}
                onRunGenerativeFill={() => applyAiPrompt(studioState.generativeFillPrompt)}
                disabled={!sourceDataUrl}
                isProcessing={isChecking}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
