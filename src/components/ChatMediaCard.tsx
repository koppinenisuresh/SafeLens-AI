import { useEffect, useState } from 'react';
import {
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Share2,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type { ChatMessage } from '../types';
import { renderFallbackAiPhotoCanvas } from '../utils/canvasPhotoEditor';
import {
  downloadPdfDocument,
  downloadPhotosPdfDocument,
  downloadPptxDocument,
} from '../utils/documentExport';

interface ChatMediaCardProps {
  message: ChatMessage;
  autoDeleteShield: boolean;
  onAutoDeleteExpired: (messageId: string) => void;
  onOpenInEditor: (imageDataUrl: string) => void;
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

async function resolveDownloadableBlob(url: string, fallbackLabel: string): Promise<Blob> {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res.ok) {
      const blob = await res.blob();
      if (blob.type.startsWith('image/')) {
        return blob;
      }
    }
  } catch {
    // Fall through to canvas export
  }
  const fallbackDataUrl = renderFallbackAiPhotoCanvas(fallbackLabel);
  const res = await fetch(fallbackDataUrl);
  return res.blob();
}

export function ChatMediaCard({
  message,
  autoDeleteShield,
  onAutoDeleteExpired,
  onOpenInEditor,
}: ChatMediaCardProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const elapsed = Math.floor((Date.now() - message.timestamp) / 1000);
    return Math.max(0, 60 - elapsed);
  });
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [isDownloadingDoc, setIsDownloadingDoc] = useState(false);
  const [displayImageUrl, setDisplayImageUrl] = useState<string | undefined>(
    message.generatedImageUrl
  );

  useEffect(() => {
    setDisplayImageUrl(message.generatedImageUrl);
  }, [message.generatedImageUrl]);

  const shouldRunAutoDelete = Boolean(
    message.isEditedImage && displayImageUrl && autoDeleteShield
  );

  useEffect(() => {
    if (!shouldRunAutoDelete) return;

    const elapsed = Math.floor((Date.now() - message.timestamp) / 1000);
    const remaining = Math.max(0, 60 - elapsed);
    setSecondsLeft(remaining);

    if (remaining <= 0) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [shouldRunAutoDelete, message.id, message.timestamp]);

  useEffect(() => {
    if (shouldRunAutoDelete && secondsLeft === 0) {
      onAutoDeleteExpired(message.id);
    }
  }, [shouldRunAutoDelete, secondsLeft, message.id, onAutoDeleteExpired]);

  async function handleDownloadImage(imageUrl: string) {
    setShareNote(null);
    const filename = `safelens-${message.isEditedImage ? 'edited' : 'ai'}-${Date.now()}.png`;
    if (imageUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      return;
    }

    const blob = await resolveDownloadableBlob(imageUrl, message.text || 'SafeLens AI Image');
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  async function handleShareImage(imageUrl: string) {
    setShareNote(null);
    try {
      const blob = await resolveDownloadableBlob(imageUrl, message.text || 'SafeLens AI Image');
      const file = new File([blob], 'safelens-ai-image.png', {
        type: blob.type || 'image/png',
      });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'SafeLens AI Image',
          files: [file],
        });
        setShareNote('Shared successfully.');
        return;
      }
      if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([
          new ClipboardItem({ [blob.type || 'image/png']: blob }),
        ]);
        setShareNote('Image copied to clipboard.');
        return;
      }
      setShareNote('Use Download to save and share.');
    } catch {
      setShareNote('Use Download to save and share.');
    }
  }

  return (
    <div className="space-y-3">
      {/* Safety Badge when present */}
      {message.safetyBadge && (
        <div
          className={`rounded-xl px-3.5 py-2.5 border flex items-start gap-2.5 ${
            message.safetyBadge === 'SAFE EDIT: PASS'
              ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-100'
              : 'bg-red-950/75 border-red-500/70 text-red-100'
          }`}
        >
          {message.safetyBadge === 'SAFE EDIT: PASS' ? (
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          )}
          <div className="text-xs">
            <div className="font-bold">{message.safetyBadge}</div>
            {message.safetyReason && (
              <div className="opacity-90 mt-0.5">{message.safetyReason}</div>
            )}
          </div>
        </div>
      )}

      {/* Auto-deleted notice for expired edited photos */}
      {message.isEditedImage && !displayImageUrl && message.safetyBadge === 'SAFE EDIT: PASS' && (
        <div className="rounded-xl bg-[#0F172A] border border-[#14B8A6]/60 px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-teal-100">
          <Clock className="w-4 h-4 text-[#14B8A6] shrink-0" />
          <span>Photo auto-deleted after 1 minute for your privacy</span>
        </div>
      )}

      {/* Generated or Edited Image Display with Download & Share */}
      {displayImageUrl && (
        <div className="space-y-2.5">
          <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-2 overflow-hidden">
            <img
              src={displayImageUrl}
              alt={message.isEditedImage ? 'SafeLens AI Edited Photo' : 'SafeLens AI Generated Image'}
              className="w-full max-h-[380px] object-contain rounded-lg"
              referrerPolicy="no-referrer"
              onError={() => {
                if (!displayImageUrl.startsWith('data:')) {
                  const fallback = renderFallbackAiPhotoCanvas(message.text || 'SafeLens AI Visual');
                  if (fallback) setDisplayImageUrl(fallback);
                }
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadImage(displayImageUrl)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>

              <button
                type="button"
                onClick={() => handleShareImage(displayImageUrl)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A8A] hover:bg-[#1E40AF] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>

              {!message.isEditedImage && (
                <button
                  type="button"
                  onClick={() => onOpenInEditor(displayImageUrl)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A8A] bg-[#0F172A] hover:bg-[#1E3A8A]/50 px-3 py-1.5 text-xs font-medium text-teal-300 cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Safe Editor</span>
                </button>
              )}
            </div>

            {message.isEditedImage && autoDeleteShield && (
              <div
                role="timer"
                aria-live="polite"
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                  secondsLeft <= 10
                    ? 'bg-amber-950/70 border-amber-400/80 text-amber-200 animate-pulse'
                    : 'bg-[#0D9488]/20 border-[#14B8A6]/70 text-teal-100'
                }`}
              >
                <Clock
                  className={`w-3.5 h-3.5 shrink-0 ${
                    secondsLeft <= 10 ? 'text-amber-300' : 'text-[#14B8A6]'
                  }`}
                />
                <span>
                  Auto-deleting in{' '}
                  <span className="font-mono tabular-nums font-bold text-white">
                    {formatTimer(secondsLeft)}s
                  </span>{' '}
                  for privacy
                </span>
              </div>
            )}
          </div>

          {shareNote && <p className="text-xs text-teal-300">{shareNote}</p>}
        </div>
      )}

      {/* PDF or PPTX Document Card */}
      {message.documentData && (
        <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="p-2.5 rounded-xl bg-[#1E3A8A]/70 text-[#14B8A6] shrink-0">
                {message.documentData.docType === 'pdf' ? (
                  <FileText className="w-5 h-5" />
                ) : (
                  <FileSpreadsheet className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-white truncate">
                  {message.documentData.title}
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  {message.documentData.subtitle} · {message.documentData.sections.length}{' '}
                  {message.documentData.docType === 'pdf' ? 'sections' : 'slides'}
                </p>
              </div>
            </div>
          </div>

          <div className="max-h-44 overflow-y-auto space-y-2 pr-1 border-t border-[#1E3A8A]/60 pt-2.5">
            {message.documentData.sections.map((sec, idx) => (
              <div key={idx} className="text-xs">
                <div className="font-semibold text-teal-300">
                  {idx + 1}. {sec.heading}
                </div>
                {sec.bullets[0] && (
                  <div className="text-slate-300 truncate pl-3">• {sec.bullets[0]}</div>
                )}
              </div>
            ))}
          </div>

          <div className="pt-1 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isDownloadingDoc}
              onClick={async () => {
                if (!message.documentData) return;
                setIsDownloadingDoc(true);
                try {
                  if (message.documentData.docType === 'pdf') {
                    downloadPdfDocument(message.documentData);
                  } else {
                    await downloadPptxDocument(message.documentData);
                  }
                } finally {
                  setIsDownloadingDoc(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>
                {isDownloadingDoc
                  ? 'Preparing file...'
                  : message.documentData.docType === 'pdf'
                  ? 'Download PDF (.pdf)'
                  : 'Download PowerPoint (.pptx)'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Photos to PDF Card */}
      {message.photoPdfData && (
        <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A] p-4 space-y-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-[#1E3A8A]/70 text-[#14B8A6] shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-white truncate">
                {message.photoPdfData.fileName}
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                {message.photoPdfData.images.length}{' '}
                {message.photoPdfData.images.length === 1 ? 'photo page' : 'photo pages'} ·
                One photo per page, auto-fitted
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[#1E3A8A]/60 pt-2.5">
            {message.photoPdfData.images.slice(0, 6).map((img, idx) => (
              <img
                key={idx}
                src={img.dataUrl}
                alt={img.name || `Page ${idx + 1}`}
                className="w-12 h-12 rounded-lg object-cover border border-[#1E3A8A]"
                referrerPolicy="no-referrer"
              />
            ))}
            {message.photoPdfData.images.length > 6 && (
              <div className="w-12 h-12 rounded-lg bg-[#16233F] border border-[#1E3A8A] flex items-center justify-center text-xs font-semibold text-teal-300">
                +{message.photoPdfData.images.length - 6}
              </div>
            )}
          </div>

          <div className="pt-1 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isDownloadingDoc}
              onClick={async () => {
                if (!message.photoPdfData) return;
                setIsDownloadingDoc(true);
                try {
                  await downloadPhotosPdfDocument(
                    message.photoPdfData.images,
                    message.photoPdfData.fileName
                  );
                } finally {
                  setIsDownloadingDoc(false);
                }
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>
                {isDownloadingDoc ? 'Building PDF...' : 'Download PDF (SafeLens_Photos.pdf)'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
