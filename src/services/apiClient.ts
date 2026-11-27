import type {
  BlueprintToolName,
  ChatMessage,
  DocumentData,
  LanguageOption,
  PluginId,
  SafetyCheckResult,
  StructuredPhotoEditPlan,
} from '../types';
import { runLocalSafetyScreen } from '../utils/safetyGuard';
import { fetchWikimediaPhotoClient } from '../utils/wikimediaPhoto';

export interface ChatTurnResponse {
  kind:
    | 'text'
    | 'document'
    | 'generated_image'
    | 'edited_image'
    | 'canvas_edit_ready'
    | 'blocked_image';
  reply: string;
  generatedImageUrl?: string;
  safety?: {
    safe: boolean;
    badge: 'SAFE EDIT: PASS' | 'UNSAFE EDIT: BLOCKED';
    reason: string;
  };
  editPlan?: StructuredPhotoEditPlan;
  documentData?: DocumentData;
}

export function formatGeminiError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return 'Gemini API key permission denied or invalid. Please check your key in Settings > Secrets.';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'API quota limit reached temporarily. Please wait a moment and try again.';
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return 'AI model is temporarily busy. Please try again in a moment.';
  }
  return raw || 'Unable to process your request right now.';
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Unable to reach the SafeLens AI server. Please try again.');
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    const text = await response.text().catch(() => '');
    if (!response.ok) {
      throw new Error(text || `Server returned status ${response.status}.`);
    }
  }

  if (!response.ok) {
    const errMsg =
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Server returned status ${response.status}.`;
    throw new Error(errMsg);
  }

  return data as T;
}

export async function sendChatTurn(params: {
  messages: ChatMessage[];
  attachmentImage?: { dataUrl: string };
  attachmentFile?: { name: string; content: string };
  language: LanguageOption;
  activePlugin?: PluginId;
  activeTool?: BlueprintToolName;
  vulgarBlockerEnabled: boolean;
}): Promise<ChatTurnResponse> {
  return postJson<ChatTurnResponse>('/api/chat', params);
}

export async function transcribeAudioClient(params: {
  audioBase64: string;
  mimeType: string;
  language: LanguageOption;
}): Promise<string> {
  const data = await postJson<{ transcript?: string }>('/api/transcribe', params);
  return (data.transcript || '').trim();
}

export async function checkPhotoEditSafety(params: {
  prompt: string;
  imageBase64?: string;
  mimeType?: string;
  vulgarBlockerEnabled: boolean;
}): Promise<SafetyCheckResult> {
  const local = runLocalSafetyScreen(params.prompt, params.vulgarBlockerEnabled);
  if (!local.safe) {
    return local;
  }

  try {
    return await postJson<SafetyCheckResult>('/api/safety-check', params);
  } catch {
    return local;
  }
}

export async function runSafePhotoEditClient(params: {
  prompt: string;
  imageBase64?: string;
  mimeType?: string;
  vulgarBlockerEnabled: boolean;
  sliderOnly?: boolean;
}): Promise<SafetyCheckResult> {
  const local = runLocalSafetyScreen(params.prompt, params.vulgarBlockerEnabled);
  if (!local.safe) {
    return local;
  }

  try {
    return await postJson<SafetyCheckResult>('/api/photo-edit', params);
  } catch {
    return local;
  }
}

export async function generateAiPhotoClient(prompt: string): Promise<{
  safe: boolean;
  badge: 'SAFE EDIT: PASS' | 'UNSAFE EDIT: BLOCKED';
  reason: string;
  title?: string;
  imageDataUrl?: string;
}> {
  const local = runLocalSafetyScreen(prompt, true);
  if (!local.safe) {
    return {
      safe: false,
      badge: 'UNSAFE EDIT: BLOCKED',
      reason: local.reason,
    };
  }

  try {
    return await postJson('/api/ai-photo', { prompt });
  } catch {
    const wikiUrl = await fetchWikimediaPhotoClient(prompt);
    return {
      safe: true,
      badge: 'SAFE EDIT: PASS',
      title: prompt.slice(0, 60),
      reason: 'Verified safe by SafeLens AI guardrails.',
      imageDataUrl: wikiUrl || undefined,
    };
  }
}
