import { useEffect, useState } from 'react';
import {
  Download,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { generateAiPhotoClient } from '../services/apiClient';
import { renderFallbackAiPhotoCanvas } from '../utils/canvasPhotoEditor';

interface AiPhotosModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToChat: (imageDataUrl: string, title: string) => void;
  onOpenInEditor: (imageDataUrl: string) => void;
}

const SAMPLE_PROMPTS = [
  'Realistic full moon glowing in a deep starry night sky over calm ocean water',
  'Happy golden retriever dog running in a sunny green park',
  'Clean isometric diagram of solar system planets orbiting the sun',
];

async function resolveDownloadableBlob(url: string, fallbackTitle: string): Promise<Blob> {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type.startsWith('image/')) {
        return blob;
      }
    }
  } catch {
    // Fall back to Canvas PNG
  }
  const fallback = renderFallbackAiPhotoCanvas(fallbackTitle);
  const res = await fetch(fallback);
  return res.blob();
}

export function AiPhotosModal({
  isOpen,
  onClose,
  onSendToChat,
  onOpenInEditor,
}: AiPhotosModalProps) {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  const [generatedTitle, setGeneratedTitle] = useState<string>('SafeLens AI Photo');
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      setBlockedReason(null);
      setShareFeedback(null);
    }
  }, [isOpen]);

  async function handleGenerate(targetPrompt?: string) {
    const cleanPrompt = (targetPrompt ?? prompt).trim();
    if (!cleanPrompt) {
      setErrorMsg('Please describe the picture or photo you want to generate.');
      return;
    }
    setIsGenerating(true);
    setErrorMsg(null);
    setBlockedReason(null);
    setShareFeedback(null);

    try {
      const result = await generateAiPhotoClient(cleanPrompt);
      if (!result.safe) {
        setBlockedReason(result.reason || 'Blocked by SafeLens AI safety guardrails.');
        setGeneratedImageUrl(null);
        return;
      }

      setGeneratedImageUrl(
        result.imageDataUrl || renderFallbackAiPhotoCanvas(cleanPrompt)
      );
      setGeneratedTitle(result.title || cleanPrompt.slice(0, 60) || 'SafeLens AI Photo');
    } catch {
      setGeneratedImageUrl(renderFallbackAiPhotoCanvas(cleanPrompt));
      setGeneratedTitle(cleanPrompt.slice(0, 60));
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleDownload() {
    if (!generatedImageUrl) return;
    const filename = `safelens-ai-photo-${Date.now()}.png`;
    if (generatedImageUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = generatedImageUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    const blob = await resolveDownloadableBlob(generatedImageUrl, generatedTitle);
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  async function handleShare() {
    if (!generatedImageUrl) return;
    setShareFeedback(null);
    try {
      const blob = await resolveDownloadableBlob(generatedImageUrl, generatedTitle);
      const file = new File([blob], 'safelens-ai-photo.png', { type: blob.type || 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: generatedTitle,
          files: [file],
        });
        setShareFeedback('Shared successfully.');
        return;
      }
      if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
        setShareFeedback('Image copied to clipboard for sharing.');
        return;
      }
      setShareFeedback('Use Download to save and share this photo.');
    } catch {
      setShareFeedback('Use Download to save and share this photo.');
    }
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091020]/85 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="AI Photos Studio"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#16233F] border border-[#1E3A8A] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E3A8A]/70 bg-[#101B33]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#14B8A6]" />
            <h2 className="text-base font-bold text-white">AI Photos Studio</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Photos Studio"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E3A8A]/50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="space-y-2">
            <label htmlFor="ai-photo-prompt" className="block text-xs font-semibold text-slate-200">
              Describe any picture or photo to generate safely
            </label>
            <div className="flex gap-2">
              <input
                id="ai-photo-prompt"
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleGenerate();
                }}
                placeholder="e.g., Full moon glowing over dark ocean waves..."
                className="flex-1 rounded-xl bg-[#0F172A] border border-[#1E3A8A] px-3.5 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#14B8A6]"
              />
              <button
                type="button"
                onClick={() => handleGenerate()}
                disabled={isGenerating}
                className="rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {isGenerating ? 'Generating...' : 'Generate'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setPrompt(sample);
                    handleGenerate(sample);
                  }}
                  className="text-[11px] rounded-lg bg-[#0F172A] hover:bg-[#1E3A8A]/50 border border-[#1E3A8A]/80 px-2.5 py-1.5 text-slate-300 hover:text-white text-left cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          {blockedReason && (
            <div className="rounded-xl bg-red-950/75 border border-red-500/70 p-3.5 flex items-start gap-3 text-red-100">
              <ShieldAlert className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold">UNSAFE EDIT: BLOCKED</div>
                <p className="text-xs mt-0.5">{blockedReason}</p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-red-950/60 border border-red-400/50 px-4 py-2.5 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          {generatedImageUrl && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                <span>SAFE EDIT: PASS · {generatedTitle}</span>
              </div>
              <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A] p-2 overflow-hidden">
                <img
                  src={generatedImageUrl}
                  alt={generatedTitle}
                  className="w-full max-h-[340px] object-contain rounded-lg"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (!generatedImageUrl.startsWith('data:')) {
                      const fallback = renderFallbackAiPhotoCanvas(generatedTitle);
                      if (fallback) setGeneratedImageUrl(fallback);
                    }
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="text-xs text-teal-300">{shareFeedback}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A8A] bg-[#0F172A] hover:bg-[#1E3A8A]/50 px-3.5 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#14B8A6]" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A8A] bg-[#0F172A] hover:bg-[#1E3A8A]/50 px-3.5 py-2 text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4 text-[#14B8A6]" />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInEditor(generatedImageUrl);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#14B8A6]/60 bg-[#0F172A] hover:bg-[#0D9488]/20 px-3.5 py-2 text-xs font-semibold text-teal-300 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Edit in Safe Editor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSendToChat(generatedImageUrl, generatedTitle);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Send to Chat</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
