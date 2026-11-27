import { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Shield, Sparkles, Upload, X } from 'lucide-react';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUseForChat: (dataUrl: string) => void;
  onOpenInEditor: (dataUrl: string) => void;
}

export function CameraModal({
  isOpen,
  onClose,
  onUseForChat,
  onOpenInEditor,
}: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setCapturedUrl(null);
      setCameraError(null);
      return;
    }

    let cancelled = false;
    async function startCamera() {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is not supported in this browser. Upload a photo instead.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setCameraError(
          'Camera permission was denied or no webcam was found. You can upload a textbook or photo file below.'
        );
      }
    }
    startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [isOpen]);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }

  function handleSnap() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedUrl(dataUrl);
    stopCamera();
  }

  function handleFileFallback(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCapturedUrl(reader.result);
        stopCamera();
      }
    };
    reader.readAsDataURL(file);
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091020]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="SafeLens Camera Capture"
    >
      <div className="w-full max-w-xl rounded-2xl bg-[#16233F] border border-[#1E3A8A] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E3A8A]/70">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-[#14B8A6]" />
            <h2 className="text-base font-semibold text-white">
              Camera Capture · Computer Vision
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#0F172A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="relative aspect-video w-full rounded-xl bg-[#0F172A] border border-[#1E3A8A]/70 overflow-hidden flex items-center justify-center">
            {capturedUrl ? (
              <img
                src={capturedUrl}
                alt="Captured camera preview"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
              />
            ) : cameraError ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm text-slate-300">{cameraError}</p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Choose Photo File</span>
                </button>
              </div>
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileFallback(e.target.files?.[0])}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            {!capturedUrl ? (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#1E3A8A] bg-[#0F172A] hover:bg-[#1E3A8A]/40 px-4 py-2 text-sm font-medium text-slate-200 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#14B8A6]" />
                  <span>Upload Instead</span>
                </button>
                <button
                  type="button"
                  onClick={handleSnap}
                  disabled={Boolean(cameraError)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capture Photo</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setCapturedUrl(null)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#1E3A8A] bg-[#0F172A] hover:bg-[#1E3A8A]/40 px-4 py-2 text-sm font-medium text-slate-200 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Retake</span>
                </button>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenInEditor(capturedUrl);
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#14B8A6]/60 bg-[#0F172A] hover:bg-[#0D9488]/20 px-4 py-2 text-sm font-semibold text-teal-300 cursor-pointer"
                  >
                    <Shield className="w-4 h-4" />
                    <span>Safe Photo Editor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onUseForChat(capturedUrl);
                      onClose();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Solve Textbook / Ask AI</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
