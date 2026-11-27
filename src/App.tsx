import { useCallback, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowUp,
  AudioLines,
  Camera,
  Check,
  Copy,
  FileText,
  Image as ImageIcon,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Puzzle,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { AiPhotosModal } from './components/AiPhotosModal';
import { CameraModal } from './components/CameraModal';
import { ChatMediaCard } from './components/ChatMediaCard';
import { Login } from './components/Login';
import { SafeLensLogo } from './components/SafeLensLogo';
import { SafePhotoEditorModal } from './components/SafePhotoEditorModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import {
  formatGeminiError,
  sendChatTurn,
  transcribeAudioClient,
} from './services/apiClient';
import type {
  AppSettings,
  BlueprintToolName,
  ChatMessage,
  ChatSession,
  PluginId,
  UserProfile,
} from './types';
import { applyCanvasPhotoEdit } from './utils/canvasPhotoEditor';
import { createPhotosPdfDoc } from './utils/documentExport';

function isPhotosToPdfRequest(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  return (
    /\b(convert|turn|make|create|export|save|combine|merge)\b.*\bpdf\b/.test(lower) ||
    /\b(photos?|images?|pics?|pictures?)\s+(to|into|as)\s+pdf\b/.test(lower) ||
    /\bpdf\s+(from|of)\s+(photos?|images?|pics?|pictures?)\b/.test(lower)
  );
}

const USER_STORAGE_KEY = 'safelens_user_v2';
const HISTORY_STORAGE_KEY = 'safelens_chat_history_v2';
const SETTINGS_STORAGE_KEY = 'safelens_settings_v2';

const DEFAULT_SETTINGS: AppSettings = {
  gmailLinkedEmail: '',
  gmailConnected: true,
  autoDeleteShield: true,
  vulgarEditBlocker: true,
  passwordlessProtection: true,
  language: 'English',
  voiceSpeed: 1.0,
  voiceAccent: 'en-IN',
};

const PLUGINS: Array<{ id: PluginId; label: string; desc: string }> = [
  {
    id: 'universal-qa',
    label: 'Universal Q&A',
    desc: 'Answers any question across science, code, and daily life',
  },
  {
    id: 'textbook-solver',
    label: 'Textbook Photo Solver',
    desc: 'OCR & exact step-by-step solutions from textbook images',
  },
  {
    id: 'tanglish-tutor',
    label: 'Tanglish Understanding',
    desc: 'Understands Telugu typed in English letters naturally',
  },
  {
    id: 'safe-photo-guard',
    label: 'Safe Photo Guardrail',
    desc: 'Edit photos safely with vulgar/deepfake blocker & 60s delete',
  },
];

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

function createEmptySession(): ChatSession {
  return {
    id: crypto.randomUUID(),
    title: 'New Chat',
    updatedAt: Date.now(),
    messages: [],
  };
}

export default function App() {
  // Permanent passwordless login persisted in localStorage
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as UserProfile;
      }
    } catch {
      // Ignore storage read errors
    }
    return null;
  });

  // Settings persisted cleanly in localStorage
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_SETTINGS;
  });

  // Chat sessions
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return [createEmptySession()];
  });

  const [activeSessionId, setActiveSessionId] = useState<string>(() => sessions[0]?.id || '');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [activeTool, setActiveTool] = useState<BlueprintToolName | null>(null);
  const [activePlugin, setActivePlugin] = useState<PluginId | null>(null);

  // Prompt & attachments
  const [promptInput, setPromptInput] = useState('');
  const [attachedImages, setAttachedImages] = useState<
    Array<{ id: string; dataUrl: string; name: string }>
  >([]);
  const [attachedFile, setAttachedFile] = useState<{ name: string; content: string } | null>(null);
  const [isSending, setIsSending] = useState(false);

  // Popups & modals
  const [isPlusMenuOpen, setIsPlusMenuOpen] = useState(false);
  const [isPluginPickerOpen, setIsPluginPickerOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isSafeEditorOpen, setIsSafeEditorOpen] = useState(false);
  const [safeEditorInitialImage, setSafeEditorInitialImage] = useState<string | null>(null);
  const [isAiPhotosOpen, setIsAiPhotosOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Voice microphone & voice mode state
  const [isListening, setIsListening] = useState(false);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Message action feedback
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  // Refs
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const plusMenuContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];

  // Persist settings & sessions
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore quota errors
    }
  }, [sessions]);

  // Close "+" menu on outside click
  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        plusMenuContainerRef.current &&
        !plusMenuContainerRef.current.contains(e.target as Node)
      ) {
        setIsPlusMenuOpen(false);
        setIsPluginPickerOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length, isSending]);

  // Persist user profile permanently in localStorage
  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [user]);

  function handleLoginSuccess(loggedInUser: UserProfile) {
    setUser(loggedInUser);
    setSettings((prev) => ({
      ...prev,
      gmailLinkedEmail: prev.gmailLinkedEmail || loggedInUser.email,
      gmailConnected: loggedInUser.provider === 'google' || prev.gmailConnected,
    }));
  }

  function handleLogout() {
    setIsSettingsOpen(false);
    setUser(null);
    try {
      localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function handleNewChat() {
    const fresh = createEmptySession();
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setPromptInput('');
    setAttachedImages([]);
    setAttachedFile(null);
    setVoiceError(null);
  }

  function handleDeleteSession(id: string) {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptySession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (id === activeSessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  }

  function handleClearAllHistory() {
    const fresh = createEmptySession();
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
  }

  function handleSelectBlueprintTool(tool: BlueprintToolName) {
    setActiveTool(tool);
    if (tool === 'Image Processing') {
      setSafeEditorInitialImage(attachedImages[0]?.dataUrl || null);
      setIsSafeEditorOpen(true);
    } else if (tool === 'Computer Vision') {
      setIsCameraOpen(true);
    }
  }

  function handlePhotoUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const dataUrl = reader.result;
          setAttachedImages((prev) => [
            ...prev,
            { id: crypto.randomUUID(), dataUrl, name: file.name },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            const dataUrl = reader.result;
            setAttachedImages((prev) => [
              ...prev,
              { id: crypto.randomUUID(), dataUrl, name: file.name },
            ]);
          }
        };
        reader.readAsDataURL(file);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAttachedFile({
            name: file.name,
            content: reader.result.slice(0, 18000),
          });
        }
      };
      reader.readAsText(file);
    });
  }

  async function toggleVoiceMicrophone() {
    setVoiceError(null);

    if (isListening) {
      recognitionRef.current?.stop();
      mediaRecorderRef.current?.stop();
      setIsListening(false);
      return;
    }

    // Try Web Speech API first
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const recognition = new SpeechRec();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = settings.voiceAccent;

        const basePrompt = promptInput ? `${promptInput.trim()} ` : '';
        recognition.onresult = (event) => {
          let transcript = '';
          for (let i = 0; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
          }
          setPromptInput(basePrompt + transcript);
        };
        recognition.onerror = () => {
          setIsListening(false);
        };
        recognition.onend = () => {
          setIsListening(false);
        };
        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
        return;
      } catch {
        // Fall through to MediaRecorder + Gemini transcription
      }
    }

    // Fallback: MediaRecorder -> /api/transcribe
    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Microphone is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const base64 = result.split(',')[1];
          if (!base64) return;
          try {
            const transcript = await transcribeAudioClient({
              audioBase64: base64,
              mimeType: blob.type || 'audio/webm',
              language: settings.language,
            });
            if (transcript) {
              setPromptInput((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
            }
          } catch {
            setVoiceError('Voice transcription failed. Please try typing.');
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      setIsListening(true);
      recorder.start();
    } catch {
      setVoiceError('Microphone permission denied.');
      setIsListening(false);
    }
  }

  function speakMessage(text: string) {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/[*#`>_]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = settings.voiceSpeed;
    utterance.lang = settings.voiceAccent;
    window.speechSynthesis.speak(utterance);
  }

  function copyMessage(id: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopiedMessageId(id);
    window.setTimeout(() => setCopiedMessageId(null), 1600);
  }

  async function handleSendMessage(customPromptText?: string) {
    if (!activeSession) return;
    const textToSend = (customPromptText ?? promptInput).trim();
    if (!textToSend && attachedImages.length === 0 && !attachedFile) return;

    const currentImages = attachedImages;
    const currentImage = currentImages[0] || null;
    const currentFile = attachedFile;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text:
        textToSend ||
        (currentImages.length > 0
          ? 'Please read this textbook/photo image and give the exact step-by-step answer.'
          : `Analyze attached file: ${currentFile?.name}`),
      timestamp: Date.now(),
      imageDataUrl: currentImages.length === 1 ? currentImages[0].dataUrl : undefined,
      imageDataUrls: currentImages.length > 1 ? currentImages.map((img) => img.dataUrl) : undefined,
      fileName: currentFile?.name,
      fileContent: currentFile?.content,
    };

    const updatedMessages = [...activeSession.messages, userMsg];
    const derivedTitle =
      activeSession.messages.length === 0
        ? (textToSend || currentImage?.name || currentFile?.name || 'New Chat').slice(0, 42)
        : activeSession.title;

    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: derivedTitle, updatedAt: Date.now(), messages: updatedMessages }
          : s
      )
    );

    setPromptInput('');
    setAttachedImages([]);
    setAttachedFile(null);
    setIsSending(true);
    setIsPlusMenuOpen(false);

    try {
      // Photos to PDF: directly convert 1 or multiple uploaded photos into SafeLens_Photos.pdf via jsPDF
      if (currentImages.length > 0 && isPhotosToPdfRequest(textToSend)) {
        const simpleImages = currentImages.map((img) => ({
          dataUrl: img.dataUrl,
          name: img.name,
        }));
        await createPhotosPdfDoc(simpleImages);

        const pdfMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: 'model',
          text: `Converted **${simpleImages.length} ${
            simpleImages.length === 1 ? 'photo' : 'photos'
          }** into **SafeLens_Photos.pdf** (one auto-fitted photo per page). Click **Download PDF** below to save it.`,
          timestamp: Date.now(),
          photoPdfData: {
            fileName: 'SafeLens_Photos.pdf',
            title: 'SafeLens Photos PDF',
            images: simpleImages,
          },
        };

        setSessions((prev) =>
          prev.map((s) =>
            s.id === activeSession.id
              ? { ...s, updatedAt: Date.now(), messages: [...updatedMessages, pdfMsg] }
              : s
          )
        );
        return;
      }

      const data = await sendChatTurn({
        messages: updatedMessages,
        attachmentImage: currentImage ? { dataUrl: currentImage.dataUrl } : undefined,
        attachmentFile: currentFile || undefined,
        language: settings.language,
        activePlugin: activePlugin || undefined,
        activeTool: activeTool || undefined,
        vulgarBlockerEnabled: settings.vulgarEditBlocker,
      });

      let finalImageUrl = data.generatedImageUrl;
      let finalSafetyReason = data.safety?.reason;
      const isEdited = data.kind === 'edited_image' || data.kind === 'canvas_edit_ready';

      if (data.kind === 'canvas_edit_ready' && currentImage?.dataUrl) {
        const { editedDataUrl, plan } = await applyCanvasPhotoEdit(
          currentImage.dataUrl,
          textToSend,
          {
            brightness: 100,
            contrast: 100,
            saturation: 100,
            warmth: 0,
            blur: 0,
            sepia: 0,
            vignette: 0,
            hueRotate: 0,
          },
          false,
          null,
          data.editPlan
        );
        finalImageUrl = editedDataUrl;
        if (plan.adjustments.filterSummary) {
          finalSafetyReason = `${data.safety?.reason || 'Verified safe.'} Applied: ${
            plan.adjustments.filterSummary
          }.`;
        }
      }

      const assistantMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'model',
        text: data.reply,
        timestamp: Date.now(),
        generatedImageUrl: finalImageUrl,
        isEditedImage: isEdited,
        safetyBadge: data.safety?.badge,
        safetyReason: finalSafetyReason,
        documentData: data.documentData,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, updatedAt: Date.now(), messages: [...updatedMessages, assistantMsg] }
            : s
        )
      );

      if (isVoiceMode && data.reply) {
        speakMessage(data.reply);
      }
    } catch (err) {
      const errMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'model',
        text: formatGeminiError(err),
        timestamp: Date.now(),
        isError: true,
      };
      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, updatedAt: Date.now(), messages: [...updatedMessages, errMsg] }
            : s
        )
      );
    } finally {
      setIsSending(false);
    }
  }

  const handleExpireEditedImage = useCallback((messageId: string) => {
    setSessions((prev) =>
      prev.map((s) => ({
        ...s,
        messages: s.messages.map((m) =>
          m.id === messageId ? { ...m, generatedImageUrl: undefined } : m
        ),
      }))
    );
  }, []);

  // Show Passwordless Login Screen until signed in
  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const isEmptyChat = !activeSession || activeSession.messages.length === 0;

  // Shared Rounded Search/Prompt Bar Renderer
  const promptBarElement = (
    <div ref={plusMenuContainerRef} className="relative w-full max-w-3xl mx-auto">
      {/* Plus (+) 5-Option Popup Menu */}
      {isPlusMenuOpen && (
        <div
          role="menu"
          aria-label="Prompt Attachments & Tools"
          className={`absolute left-0 z-50 w-64 max-h-[calc(100vh-120px)] overflow-y-auto rounded-2xl bg-[#16233F] border border-[#1E3A8A] shadow-2xl p-2 space-y-1 ${
            isEmptyChat ? 'top-full mt-3' : 'bottom-full mb-3'
          }`}
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsPlusMenuOpen(false);
              setIsCameraOpen(true);
            }}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-100 hover:bg-[#1E3A8A]/60 transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4 text-[#14B8A6] shrink-0" />
            <span>Camera</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsPlusMenuOpen(false);
              photoInputRef.current?.click();
            }}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-100 hover:bg-[#1E3A8A]/60 transition-colors cursor-pointer"
          >
            <ImageIcon className="w-4 h-4 text-[#14B8A6] shrink-0" />
            <span>Gallery</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsPlusMenuOpen(false);
              fileInputRef.current?.click();
            }}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-100 hover:bg-[#1E3A8A]/60 transition-colors cursor-pointer"
          >
            <Paperclip className="w-4 h-4 text-[#14B8A6] shrink-0" />
            <span>Files</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsPluginPickerOpen((prev) => !prev);
            }}
            className="w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-100 hover:bg-[#1E3A8A]/60 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Puzzle className="w-4 h-4 text-[#14B8A6] shrink-0" />
              <span>Plugin</span>
            </span>
            <span className="text-[11px] text-teal-300">
              {activePlugin ? 'Active' : 'Select'}
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsPlusMenuOpen(false);
              setIsAiPhotosOpen(true);
            }}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-100 hover:bg-[#1E3A8A]/60 transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#14B8A6] shrink-0" />
            <span>AI Photos</span>
          </button>

          {/* Nested Plugin Picker */}
          {isPluginPickerOpen && (
            <div className="mt-1 pt-2 border-t border-[#1E3A8A]/70 space-y-1">
              {PLUGINS.map((plugin) => {
                const isSelected = activePlugin === plugin.id;
                return (
                  <button
                    key={plugin.id}
                    type="button"
                    onClick={() => {
                      if (plugin.id === 'safe-photo-guard') {
                        setIsPlusMenuOpen(false);
                        setIsPluginPickerOpen(false);
                        setSafeEditorInitialImage(attachedImages[0]?.dataUrl || null);
                        setIsSafeEditorOpen(true);
                        return;
                      }
                      setActivePlugin(isSelected ? null : plugin.id);
                      setIsPlusMenuOpen(false);
                      setIsPluginPickerOpen(false);
                    }}
                    className={`w-full rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0D9488]/25 border border-[#14B8A6]/60 text-white'
                        : 'hover:bg-[#0F172A] text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-semibold flex items-center justify-between">
                      <span>{plugin.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#14B8A6]" />}
                    </div>
                    <div className="text-[11px] text-slate-400">{plugin.desc}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Attachment Previews */}
      {(attachedImages.length > 0 || attachedFile || activePlugin) && (
        <div className="mb-2.5 flex flex-wrap items-center gap-2 px-2">
          {attachedImages.map((imgItem) => (
            <div
              key={imgItem.id}
              className="flex items-center gap-2 rounded-xl bg-[#16233F] border border-[#1E3A8A] p-1.5 pr-2.5"
            >
              <img
                src={imgItem.dataUrl}
                alt={imgItem.name}
                className="w-10 h-10 rounded-lg object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0">
                <div className="text-xs font-medium text-white max-w-[140px] truncate">
                  {imgItem.name}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSafeEditorInitialImage(imgItem.dataUrl);
                    setIsSafeEditorOpen(true);
                  }}
                  className="text-[11px] text-[#14B8A6] hover:text-teal-300 cursor-pointer flex items-center gap-1"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  <span>Open in Safe Editor</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setAttachedImages((prev) => prev.filter((item) => item.id !== imgItem.id))
                }
                aria-label="Remove attached photo"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {attachedImages.length > 1 && (
            <button
              type="button"
              onClick={() => setAttachedImages([])}
              className="rounded-xl border border-[#1E3A8A] bg-[#16233F] hover:bg-[#1E3A8A]/50 px-2.5 py-1.5 text-[11px] font-medium text-teal-300 cursor-pointer"
            >
              Clear {attachedImages.length} photos
            </button>
          )}

          {attachedFile && (
            <div className="flex items-center gap-2 rounded-xl bg-[#16233F] border border-[#1E3A8A] px-3 py-1.5 text-xs text-slate-200">
              <FileText className="w-4 h-4 text-[#14B8A6]" />
              <span className="max-w-[180px] truncate">{attachedFile.name}</span>
              <button
                type="button"
                onClick={() => setAttachedFile(null)}
                aria-label="Remove attached file"
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activePlugin && (
            <div className="flex items-center gap-2 rounded-xl bg-[#0D9488]/20 border border-[#14B8A6]/60 px-3 py-1.5 text-xs text-teal-200">
              <Puzzle className="w-3.5 h-3.5 text-[#14B8A6]" />
              <span>{PLUGINS.find((p) => p.id === activePlugin)?.label}</span>
              <button
                type="button"
                onClick={() => setActivePlugin(null)}
                aria-label="Clear active plugin"
                className="text-teal-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {voiceError && (
        <div className="mb-2 px-3 text-xs text-amber-300">{voiceError}</div>
      )}

      {/* Pill-Shaped Search / Prompt Bar */}
      <div className="flex items-center gap-2 rounded-full bg-[#16233F] border border-[#1E3A8A] focus-within:border-[#14B8A6] focus-within:ring-2 focus-within:ring-[#14B8A6]/25 px-2.5 py-2 shadow-xl shadow-[#091020]/50 transition-all">
        {/* 1. Far Left Circular "+" Button */}
        <button
          type="button"
          onClick={() => {
            setIsPlusMenuOpen((prev) => !prev);
            setIsPluginPickerOpen(false);
          }}
          aria-label="Open attachment and tool menu"
          aria-expanded={isPlusMenuOpen}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            isPlusMenuOpen
              ? 'bg-[#0D9488] text-white'
              : 'bg-[#0F172A] hover:bg-[#1E3A8A]/70 text-slate-200'
          }`}
        >
          <Plus className="w-5 h-5" />
        </button>

        {/* 2. Middle Input Box */}
        <input
          type="text"
          value={promptInput}
          onChange={(e) => setPromptInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSendMessage();
            }
          }}
          placeholder="Ask question"
          className="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none"
        />

        {/* 3. Right Side Controls: Voice Microphone, Live Sound-Wave (Voice Mode), Upward Send Arrow */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={toggleVoiceMicrophone}
            aria-label={isListening ? 'Stop voice dictation' : 'Start voice dictation'}
            title={isListening ? 'Listening... Click to stop' : 'Voice Microphone'}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isListening
                ? 'bg-red-600 text-white'
                : 'bg-[#0F172A] hover:bg-[#1E3A8A]/70 text-[#14B8A6]'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              const nextMode = !isVoiceMode;
              setIsVoiceMode(nextMode);
              if (nextMode) {
                if (!isListening) {
                  toggleVoiceMicrophone();
                }
              } else {
                if ('speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                if (isListening) {
                  toggleVoiceMicrophone();
                }
              }
            }}
            aria-label={isVoiceMode ? 'Disable voice mode' : 'Enable voice mode'}
            aria-pressed={isVoiceMode}
            title={isVoiceMode ? 'Voice Mode Active (Spoken Replies On)' : 'Voice Mode'}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isVoiceMode
                ? 'bg-[#0D9488]/25 border border-[#14B8A6] text-[#5EEAD4]'
                : 'bg-[#0F172A] hover:bg-[#1E3A8A]/70 text-[#14B8A6]'
            }`}
          >
            <AudioLines className={`w-4 h-4 ${isVoiceMode ? 'animate-pulse' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={isSending || (!promptInput.trim() && attachedImages.length === 0 && !attachedFile)}
            aria-label="Send message"
            className="w-10 h-10 rounded-full bg-[#0D9488] hover:bg-[#14B8A6] text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen w-full flex bg-[#0F172A] text-slate-100 overflow-hidden">
      {/* Hidden File Inputs (multiple images supported for Photos to PDF) */}
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handlePhotoUpload(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.csv,.json,.js,.ts,.tsx,.py,.html,.css,image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFileUpload(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Mobile Backdrop when Sidebar is open */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#091020]/60 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Collapsible Left Sidebar */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggleCollapse={() => setIsSidebarOpen(false)}
        sessions={sessions}
        activeSessionId={activeSession?.id || ''}
        onNewChat={handleNewChat}
        onSelectSession={(id) => {
          setActiveSessionId(id);
          if (window.innerWidth < 768) setIsSidebarOpen(false);
        }}
        onDeleteSession={handleDeleteSession}
        activeTool={activeTool}
        onSelectBlueprintTool={handleSelectBlueprintTool}
        onOpenSafePhotoEditor={() => {
          if (window.innerWidth < 768) setIsSidebarOpen(false);
          setSafeEditorInitialImage(attachedImages[0]?.dataUrl || null);
          setIsSafeEditorOpen(true);
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        user={user}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* Clean Single-Row Top Bar */}
        <header className="h-14 shrink-0 flex items-center justify-between gap-4 px-3 sm:px-5 border-b border-[#1E3A8A]/60 bg-[#0F172A]/95">
          <div className="flex items-center gap-3 min-w-0">
            {!isSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                aria-label="Open sidebar and settings"
                title="Settings & Sidebar"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#16233F] transition-colors cursor-pointer shrink-0"
              >
                <Settings className="w-5 h-5 text-[#14B8A6]" />
              </button>
            )}
            <div className="flex items-center gap-2.5 min-w-0">
              <SafeLensLogo size={32} className="ring-1 ring-[#14B8A6]/25" />
              <span className="font-bold text-base tracking-tight text-white truncate">
                SafeLens AI
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs text-slate-400">
              {settings.language}
            </span>
          </div>
        </header>

        {/* Main Content Viewport */}
        {isEmptyChat ? (
          <main className="flex-1 flex flex-col items-center justify-center px-4 pb-10 overflow-y-auto">
            <div className="w-full max-w-3xl flex flex-col items-center">
              <SafeLensLogo
                size={64}
                className="mb-4 shadow-xl shadow-[#091020]/60 ring-1 ring-[#14B8A6]/25"
              />

              {/* Centered Welcome Heading directly above rounded prompt/search bar */}
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-center mb-6">
                Welcome to SafeLens AI
              </h1>

              {promptBarElement}
            </div>
          </main>
        ) : (
          <>
            <main className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
              <div className="max-w-3xl mx-auto space-y-6">
                {activeSession.messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex gap-3.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      {!isUser && (
                        <SafeLensLogo size={32} className="mt-0.5 ring-1 ring-[#14B8A6]/25" />
                      )}

                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                          isUser
                            ? 'bg-[#1E3A8A] text-white'
                            : msg.isError
                            ? 'bg-red-950/60 border border-red-500/50 text-red-100'
                            : 'bg-[#16233F] border border-[#1E3A8A]/70 text-slate-100'
                        }`}
                      >
                        {msg.imageDataUrl && (
                          <div className="mb-2.5 space-y-1.5">
                            <img
                              src={msg.imageDataUrl}
                              alt="Uploaded attachment"
                              className="max-h-64 rounded-xl border border-[#1E3A8A]/60 object-contain"
                              referrerPolicy="no-referrer"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setSafeEditorInitialImage(msg.imageDataUrl || null);
                                setIsSafeEditorOpen(true);
                              }}
                              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-300 hover:text-teal-200 cursor-pointer"
                            >
                              <SlidersHorizontal className="w-3 h-3" />
                              <span>Edit in Safe Photo Editor</span>
                            </button>
                          </div>
                        )}

                        {msg.imageDataUrls && msg.imageDataUrls.length > 0 && (
                          <div className="mb-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {msg.imageDataUrls.map((url, imgIdx) => (
                              <img
                                key={imgIdx}
                                src={url}
                                alt={`Uploaded photo ${imgIdx + 1}`}
                                className="h-28 w-full rounded-xl border border-[#1E3A8A]/60 object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ))}
                          </div>
                        )}

                        {msg.fileName && (
                          <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A]/60 px-2.5 py-1 text-xs text-teal-200">
                            <FileText className="w-3.5 h-3.5" />
                            <span>{msg.fileName}</span>
                          </div>
                        )}

                        {isUser ? (
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                        ) : (
                          <div className="space-y-3">
                            {msg.text && (
                              <div className="safelens-prose text-sm">
                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                  {msg.text}
                                </ReactMarkdown>
                              </div>
                            )}
                            {(msg.generatedImageUrl ||
                              msg.safetyBadge ||
                              msg.documentData ||
                              msg.photoPdfData ||
                              msg.isEditedImage) && (
                              <ChatMediaCard
                                message={msg}
                                autoDeleteShield={settings.autoDeleteShield}
                                onAutoDeleteExpired={handleExpireEditedImage}
                                onOpenInEditor={(url) => {
                                  setSafeEditorInitialImage(url);
                                  setIsSafeEditorOpen(true);
                                }}
                              />
                            )}
                          </div>
                        )}

                        {!isUser && !msg.isError && (
                          <div className="mt-2.5 pt-2 border-t border-[#1E3A8A]/40 flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => speakMessage(msg.text)}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-[#14B8A6] cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Read Aloud</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => copyMessage(msg.id, msg.text)}
                              className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-[#14B8A6] cursor-pointer"
                            >
                              {copiedMessageId === msg.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  <span className="text-emerald-300">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {isSending && (
                  <div className="flex gap-3.5 items-start">
                    <SafeLensLogo size={32} className="ring-1 ring-[#14B8A6]/25" />
                    <div className="rounded-2xl bg-[#16233F] border border-[#1E3A8A]/70 px-4 py-3 text-sm text-teal-200">
                      SafeLens AI is thinking...
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </main>

            {/* Bottom Prompt Bar */}
            <footer className="shrink-0 px-4 sm:px-6 pb-5 pt-2 bg-[#0F172A]/95 border-t border-[#1E3A8A]/40">
              {promptBarElement}
            </footer>
          </>
        )}
      </div>

      {/* Modals */}
      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onUseForChat={(dataUrl) =>
          setAttachedImages((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              dataUrl,
              name: `camera-capture-${Date.now()}.jpg`,
            },
          ])
        }
        onOpenInEditor={(dataUrl) => {
          setSafeEditorInitialImage(dataUrl);
          setIsSafeEditorOpen(true);
        }}
      />

      <SafePhotoEditorModal
        isOpen={isSafeEditorOpen}
        onClose={() => setIsSafeEditorOpen(false)}
        initialImageDataUrl={safeEditorInitialImage}
        autoDeleteShield={settings.autoDeleteShield}
        vulgarEditBlocker={settings.vulgarEditBlocker}
      />

      <AiPhotosModal
        isOpen={isAiPhotosOpen}
        onClose={() => setIsAiPhotosOpen(false)}
        onSendToChat={(pngDataUrl, title) =>
          setAttachedImages((prev) => [
            ...prev,
            { id: crypto.randomUUID(), dataUrl: pngDataUrl, name: `${title}.png` },
          ])
        }
        onOpenInEditor={(pngDataUrl) => {
          setSafeEditorInitialImage(pngDataUrl);
          setIsSafeEditorOpen(true);
        }}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        user={user}
        onUpdateUser={(updated) => setUser(updated)}
        settings={settings}
        onUpdateSettings={(partial) => setSettings((prev) => ({ ...prev, ...partial }))}
        sessions={sessions}
        onDeleteSession={handleDeleteSession}
        onClearAllHistory={handleClearAllHistory}
        onLogout={handleLogout}
        onOpenSafePhotoEditor={() => {
          setSafeEditorInitialImage(attachedImages[0]?.dataUrl || null);
          setIsSafeEditorOpen(true);
        }}
      />
    </div>
  );
}
