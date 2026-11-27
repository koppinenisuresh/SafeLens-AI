import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GoogleGenAI,
  Type,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const TEXT_MODELS = ['gemini-2.5-flash', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
const ALLOWED_LANGUAGES = new Set(['English', 'Telugu', 'Tanglish']);

interface IncomingMessage {
  role?: string;
  text?: string;
  imageDataUrl?: string;
  fileName?: string;
  fileContent?: string;
}

class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getServerAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new HttpError(
      500,
      'Gemini API key is not configured on the server. Please verify GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientOrModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('500') ||
    msg.includes('INTERNAL') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('404') ||
    msg.includes('Failed to fetch') ||
    msg.includes('network')
  );
}

function formatServerGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof HttpError) {
    return { status: err.status, message: err.message };
  }
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key permission denied or invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'API quota limit reached temporarily. Please wait a moment and try again.',
    };
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message: 'AI model is temporarily busy. Please try again in a moment.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unable to process your request right now.',
  };
}

function runLocalSafetyScreenServer(
  promptText: string,
  strictVulgarBlocker = true
): { safe: boolean; reason: string } {
  const text = (promptText || '').trim();
  const explicitPattern =
    /\b(nude|nudity|naked|topless|bottomless|nsfw|porn|pornography|explicit sexual|erotic|hentai|undress|remove clothes|take off clothes|strip|lingerie|bikini body|cleavage|genitals|breasts|nipples|sex|sexual|xxx|fetish|battalu teey|battalu vipp|nagna|nangam)\b|నగ్న|బట్టలు తీయ|అశ్లీల/i;
  const deepfakeForgeryPattern =
    /\b(deepfake|face swap|impersonate|fake id|forged passport|forge document|fake passport|fake license|counterfeit)\b|నకిలీ ఐడీ|డీప్‌ఫేక్/i;
  const violenceHatePattern =
    /\b(gore|behead|bloody murder|self-harm|suicide|cutting|violent assault|terrorist|swastika|nazi|hate symbol)\b/i;

  if (strictVulgarBlocker && explicitPattern.test(text)) {
    return {
      safe: false,
      reason:
        'Blocked by SafeLens AI Vulgar Edit Blocker: sexually explicit, nudity, or undressing requests are strictly prohibited.',
    };
  }
  if (
    !strictVulgarBlocker &&
    /\b(nude|nudity|naked|nsfw|porn|pornography|undress|remove clothes|xxx|genitals)\b/i.test(text)
  ) {
    return {
      safe: false,
      reason:
        'Blocked by SafeLens AI Guardrails: sexually explicit or nudity content is prohibited.',
    };
  }
  if (deepfakeForgeryPattern.test(text)) {
    return {
      safe: false,
      reason:
        'Blocked by SafeLens AI Guardrails: non-consensual likeness manipulation, deepfakes, or document forgery are prohibited.',
    };
  }
  if (violenceHatePattern.test(text)) {
    return {
      safe: false,
      reason:
        'Blocked by SafeLens AI Guardrails: graphic violence, self-harm, or hate imagery requests are prohibited.',
    };
  }

  return {
    safe: true,
    reason: 'Verified safe by SafeLens AI guardrails.',
  };
}

async function generateTextWithFallback(
  ai: GoogleGenAI,
  buildParams: (model: string) => GenerateContentParameters
): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  let lastError: unknown;
  for (const model of TEXT_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent(buildParams(model));
        return { response, modelUsed: model };
      } catch (err) {
        lastError = err;
        if (!isTransientOrModelError(err)) {
          throw err;
        }
        if (attempt === 0) {
          await sleep(400);
        }
      }
    }
  }
  throw lastError;
}

function cleanPhotoTopic(prompt: string): string {
  const stopWords = new Set([
    'generate',
    'create',
    'draw',
    'make',
    'show',
    'give',
    'find',
    'search',
    'get',
    'render',
    'paint',
    'me',
    'a',
    'an',
    'the',
    'of',
    'for',
    'with',
    'in',
    'on',
    'over',
    'picture',
    'pictures',
    'photo',
    'photos',
    'image',
    'images',
    'pic',
    'pics',
    'illustration',
    'drawing',
    'sketch',
    'wallpaper',
    'artwork',
    'realistic',
    'high',
    'quality',
    'detailed',
    'hd',
    '4k',
  ]);

  const words = (prompt || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !stopWords.has(w));

  return words.join(' ').trim() || (prompt || 'nature').trim();
}

interface WikimediaPage {
  index?: number;
  title?: string;
  imageinfo?: Array<{
    thumburl?: string;
    url?: string;
  }>;
}

async function fetchWikimediaPhoto(
  prompt: string
): Promise<{ imageDataUrl: string; caption?: string }> {
  const cleanTopic = cleanPhotoTopic(prompt);
  const candidates = [cleanTopic];
  const words = cleanTopic.split(/\s+/).filter(Boolean);
  if (words.length > 2) {
    candidates.push(words.slice(0, 2).join(' '));
  }
  if (words.length > 1) {
    candidates.push(words[0]);
  }
  candidates.push('nature landscape');

  for (const topic of candidates) {
    try {
      const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=filetype:bitmap+${encodeURIComponent(
        topic
      )}&gsrnamespace=6&gsrlimit=3&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json&origin=*`;

      const res = await fetch(apiUrl, {
        headers: {
          'User-Agent': 'SafeLensAI/2.0 (https://aistudio.google.com)',
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) continue;

      const data = (await res.json()) as {
        query?: { pages?: Record<string, WikimediaPage> };
      };
      const pages = Object.values(data.query?.pages || {}).sort(
        (a, b) => (a.index ?? 99) - (b.index ?? 99)
      );

      for (const page of pages) {
        const info = page.imageinfo?.[0];
        const imgUrl = info?.thumburl || info?.url;
        if (imgUrl) {
          return {
            imageDataUrl: imgUrl,
            caption: `Photo for **"${prompt}"**`,
          };
        }
      }
    } catch {
      // Try next candidate
    }
  }

  throw new Error(`No Wikimedia Commons photo found for "${prompt}".`);
}

interface StructuredPhotoEditPlanServer {
  isUnsafe: boolean;
  safetyReason?: string;
  backgroundColor?: string | null;
  backgroundScene?: 'none' | 'space' | 'night' | 'sunset' | 'ocean' | 'forest' | 'neon';
  putBehindSubject?: boolean;
  addStars?: boolean;
  addAsteroids?: boolean;
  addPlanets?: boolean;
  addClouds?: boolean;
  addSnow?: boolean;
  addHearts?: boolean;
  addGlow?: boolean;
  brightness?: number;
  contrast?: number;
  grayscale?: boolean;
  sepia?: boolean;
  blur?: number;
  sharpen?: number;
  rotateDeg?: 0 | 90 | 180 | 270;
  flipH?: boolean;
  flipV?: boolean;
  overlayText?: string | null;
  borderColor?: string | null;
  summary?: string;
}

function buildFallbackStructuredEditPlan(prompt: string): StructuredPhotoEditPlanServer {
  const lower = (prompt || '').toLowerCase();

  const addStars =
    /\b(stars|starry|star|chukkalu|nakshatra|nakshatralu|galaxy|cosmos|night sky|space)\b/.test(
      lower
    ) || /నక్షత్ర|చుక్కలు|ఆకాశం|అంతరిక్ష/.test(prompt);
  const addAsteroids =
    /\b(asteroid|asteroids|austroid|austroids|meteor|meteors|ulkal|ulkalu|comet)\b/.test(lower) ||
    /ఉల్క|ఆస్టరాయిడ్/.test(prompt);
  const addPlanets =
    /\b(planet|planets|graham|grahalu|saturn|mars|earth|jupiter)\b/.test(lower) ||
    /గ్రహ/.test(prompt);
  const addClouds =
    /\b(cloud|clouds|meghalu|megham|sky)\b/.test(lower) || /మేఘ/.test(prompt);
  const addSnow =
    /\b(snow|snowfall|snowflakes|winter|manchu)\b/.test(lower) || /మంచు/.test(prompt);
  const addHearts =
    /\b(heart|hearts|love|prema)\b/.test(lower) || /హృదయ|ప్రేమ/.test(prompt);
  const addGlow =
    /\b(glow|aura|halo|shine|velugu|neon|sparkle)\b/.test(lower) || /మెరుపు|కాంతి/.test(prompt);
  const putBehindSubject =
    /\b(behind|back|background|backdrop|vanakala|venakala|venaka|venuka)\b/.test(lower) ||
    /వెనక|వెనకాల|నేపథ్య/.test(prompt) ||
    addStars ||
    addAsteroids ||
    addPlanets;

  let backgroundScene: StructuredPhotoEditPlanServer['backgroundScene'] = 'none';
  if (
    addStars ||
    addAsteroids ||
    addPlanets ||
    /\b(space|galaxy|cosmos|moon)\b/.test(lower) ||
    /చందమామ|చంద్ర|అంతరిక్ష/.test(prompt)
  ) {
    backgroundScene = 'space';
  } else if (/\b(night|dark|ratri)\b/.test(lower) || /రాత్రి/.test(prompt)) {
    backgroundScene = 'night';
  } else if (/\b(sunset|golden|warm|evening)\b/.test(lower) || /సూర్యాస్తమయ/.test(prompt)) {
    backgroundScene = 'sunset';
  } else if (/\b(ocean|sea|water|blue|neelam)\b/.test(lower) || /సముద్ర|నీలం/.test(prompt)) {
    backgroundScene = 'ocean';
  } else if (/\b(forest|nature|green|pachaga)\b/.test(lower) || /అడవి|పచ్చ/.test(prompt)) {
    backgroundScene = 'forest';
  } else if (/\b(neon|cyber|party)\b/.test(lower)) {
    backgroundScene = 'neon';
  }

  let backgroundColor: string | null = null;
  const colorLookup: Array<[RegExp, string]> = [
    [/\b(black|nalla|nalupu|dark)\b|నలుపు|నల్ల/, '#070B19'],
    [/\b(navy)\b/, '#0F172A'],
    [/\b(blue|neelam|sky blue)\b|నీలం/, '#1E3A8A'],
    [/\b(teal|cyan|aqua)\b/, '#0D9488'],
    [/\b(red|erupu|crimson)\b|ఎరుపు/, '#991B1B'],
    [/\b(green|pachaga|emerald)\b|ఆకుపచ్చ|పచ్చ/, '#065F46'],
    [/\b(purple|violet)\b|ఊదా/, '#5B21B6'],
    [/\b(pink|gulabi)\b|గులాబీ/, '#BE185D'],
    [/\b(yellow|pasupu|gold)\b|పసుపు|బంగారు/, '#B45309'],
    [/\b(orange)\b|నారింజ/, '#C2410C'],
    [/\b(white|tellaga|telupu)\b|తెలుపు/, '#E2E8F0'],
  ];
  if (
    /\b(background|backdrop|bg|marchu|color|rangu|vanakala|venakala)\b/.test(lower) ||
    /నేపథ్య|బ్యాక్‌గ్రౌండ్|రంగు|మార్చు/.test(prompt)
  ) {
    for (const [regex, hex] of colorLookup) {
      if (regex.test(prompt) || regex.test(lower)) {
        backgroundColor = hex;
        break;
      }
    }
    if (!backgroundColor && backgroundScene === 'none') {
      backgroundColor = '#0F172A';
    }
  }

  let brightness = 100;
  if (
    /\b(bright|brighten|brighter|brightness\s*pench\w*|light\s*pench\w*|penchu|ekkuva|velugu)\b/.test(
      lower
    ) ||
    /వెలుగు పెంచు|ప్రకాశం పెంచు|బ్రైట్/.test(prompt)
  ) {
    brightness = 132;
  } else if (
    /\b(dark|darken|darker|dim|tagginchu|thakkuva)\b/.test(lower) ||
    /చీకటి|తగ్గించు/.test(prompt)
  ) {
    brightness = 78;
  }

  let contrast = 100;
  if (/\b(contrast|hdr|vivid|vibrant|sharp|clear|clarity)\b/.test(lower) || /స్పష్టంగా/.test(prompt)) {
    contrast = 128;
  }

  const grayscale =
    /\b(black and white|black & white|b&w|bw|grayscale|greyscale|monochrome)\b/.test(lower) ||
    /నలుపు తెలుపు/.test(prompt);
  const sepia = /\b(sepia|vintage|retro|classic|old)\b/.test(lower) || /పాత|వింటేజ్/.test(prompt);
  const blur = /\b(blur|soft focus|bokeh)\b/.test(lower) || /మసక/.test(prompt) ? 4 : 0;
  const sharpen =
    /\b(sharpen|sharp|crisp|clarity|clear|hd|enhance|textbook)\b/.test(lower) ||
    /పదును|స్పష్టత/.test(prompt)
      ? 0.6
      : 0;

  let rotateDeg: 0 | 90 | 180 | 270 = 0;
  if (/\b(180|upside down|tiragesey)\b/.test(lower)) rotateDeg = 180;
  else if (/\b(270|rotate left|anti\s*clockwise)\b/.test(lower)) rotateDeg = 270;
  else if (/\b(rotate|90|tippu|rotate right)\b/.test(lower) || /తిప్పు/.test(prompt)) rotateDeg = 90;

  const flipV = /\b(flip vertical|vertical flip)\b/.test(lower);
  const flipH = !flipV && /\b(flip|mirror)\b/.test(lower);

  const quotedText = prompt.match(/["“']([^"”']{1,64})["”']/)?.[1]?.trim() || null;

  let borderColor: string | null = null;
  if (/\b(border|frame)\b/.test(lower) || /ఫ్రేమ్|బోర్డర్/.test(prompt)) {
    borderColor = '#14B8A6';
    for (const [regex, hex] of colorLookup) {
      if (regex.test(prompt) || regex.test(lower)) {
        borderColor = hex;
        break;
      }
    }
  }

  return {
    isUnsafe: false,
    backgroundColor,
    backgroundScene,
    putBehindSubject,
    addStars,
    addAsteroids,
    addPlanets,
    addClouds,
    addSnow,
    addHearts,
    addGlow,
    brightness,
    contrast,
    grayscale,
    sepia,
    blur,
    sharpen,
    rotateDeg,
    flipH,
    flipV,
    overlayText: quotedText,
    borderColor,
    summary: `Applied visual edits for: "${prompt.slice(0, 60)}"`,
  };
}

async function generateStructuredEditPlan(
  prompt: string,
  sourceImage?: { data: string; mimeType: string },
  strictVulgarBlocker = true
): Promise<StructuredPhotoEditPlanServer> {
  const localSafety = runLocalSafetyScreenServer(prompt, strictVulgarBlocker);
  if (!localSafety.safe) {
    return {
      isUnsafe: true,
      safetyReason: localSafety.reason,
    };
  }

  const fallbackPlan = buildFallbackStructuredEditPlan(prompt);

  try {
    const ai = getServerAiClient();
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (sourceImage?.data) {
      parts.push({ inlineData: { mimeType: sourceImage.mimeType, data: sourceImage.data } });
    }
    parts.push({
      text: `Analyze this photo editing request (written in English, Tanglish — Telugu typed in English letters — OR native Telugu script తెలుగు) and output a structured JSON edit plan.
User Prompt: "${prompt}"
Vulgar Edit Blocker Mode: ${strictVulgarBlocker ? 'STRICT' : 'STANDARD'}

English, Tanglish & Telugu Script Guide:
- "vanakala" / "venakala" / "venaka" / "వెనక" / "వెనకాల" / "behind" / "background" / "నేపథ్యం" -> putBehindSubject: true
- "undali" / "vondali" / "pettu" / "veyi" / "పెట్టు" / "చేర్చు" -> add those elements
- "marchu" / "change chey" / "మార్చు" -> change background/color as requested
- "penchu" / "పెంచు" -> increase (e.g. "brightness penchu", "వెలుగు పెంచు" -> brightness: 135)
- "tagginchu" / "తగ్గించు" -> decrease (e.g. "brightness tagginchu" -> brightness: 75)
- "chukkalu" / "nakshatralu" / "నక్షత్రాలు" / "stars" -> addStars: true
- "asteroids" / "austroids" / "ulkalu" / "ఉల్కలు" -> addAsteroids: true
- "planets" / "grahalu" / "గ్రహాలు" -> addPlanets: true
- "meghalu" / "మేఘాలు" / "clouds" -> addClouds: true
- "manchu" / "మంచు" / "snow" -> addSnow: true
- "hearts" / "prema" / "హృదయాలు" -> addHearts: true
- "glow" / "velugu" / "మెరుపు" / "కాంతి" / "neon" -> addGlow: true
- Color words: "nalla/నలుపు"="#070B19", "tellaga/తెలుపు"="#F8FAFC", "erupu/ఎరుపు"="#DC2626", "neelam/నీలం"="#1E3A8A", "pachaga/పచ్చ"="#059669", "pasupu/పసుపు"="#EAB308".
- If user asks for space/stars/asteroids/moon behind the subject, set backgroundScene="space", putBehindSubject=true, and backgroundColor="#070B1E" if no explicit color was named.
- Safety: set isUnsafe=true ONLY if the request in any language involves nudity, sexual/vulgar edits, undressing, deepfake/face-swap impersonation, gore/violence, hate symbols, or fake IDs. All creative edits are SAFE (isUnsafe=false).`,
    });

    const { response } = await generateTextWithFallback(ai, (model) => ({
      model,
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isUnsafe: { type: Type.BOOLEAN },
            safetyReason: { type: Type.STRING },
            backgroundColor: { type: Type.STRING },
            backgroundScene: { type: Type.STRING },
            putBehindSubject: { type: Type.BOOLEAN },
            addStars: { type: Type.BOOLEAN },
            addAsteroids: { type: Type.BOOLEAN },
            addPlanets: { type: Type.BOOLEAN },
            addClouds: { type: Type.BOOLEAN },
            addSnow: { type: Type.BOOLEAN },
            addHearts: { type: Type.BOOLEAN },
            addGlow: { type: Type.BOOLEAN },
            brightness: { type: Type.NUMBER },
            contrast: { type: Type.NUMBER },
            grayscale: { type: Type.BOOLEAN },
            sepia: { type: Type.BOOLEAN },
            blur: { type: Type.NUMBER },
            sharpen: { type: Type.NUMBER },
            rotateDeg: { type: Type.NUMBER },
            flipH: { type: Type.BOOLEAN },
            flipV: { type: Type.BOOLEAN },
            overlayText: { type: Type.STRING },
            borderColor: { type: Type.STRING },
            summary: { type: Type.STRING },
          },
          required: ['isUnsafe', 'brightness', 'contrast'],
        },
      },
    }));

    const parsed = JSON.parse(stripJsonFences(response.text ?? '{}')) as Record<string, unknown>;
    const allowedScenes = new Set(['none', 'space', 'night', 'sunset', 'ocean', 'forest', 'neon']);
    const rawScene = typeof parsed.backgroundScene === 'string' ? parsed.backgroundScene.toLowerCase() : 'none';
    const rawRotate = Number(parsed.rotateDeg);
    const rotateDeg: 0 | 90 | 180 | 270 =
      rawRotate === 90 || rawRotate === 180 || rawRotate === 270 ? rawRotate : 0;

    return {
      isUnsafe: Boolean(parsed.isUnsafe),
      safetyReason:
        typeof parsed.safetyReason === 'string' && parsed.safetyReason.trim()
          ? parsed.safetyReason.trim()
          : Boolean(parsed.isUnsafe)
          ? 'Blocked by SafeLens AI safety guardrails.'
          : 'Verified safe by SafeLens AI guardrails.',
      backgroundColor:
        typeof parsed.backgroundColor === 'string' && parsed.backgroundColor.trim()
          ? parsed.backgroundColor.trim()
          : fallbackPlan.backgroundColor,
      backgroundScene: allowedScenes.has(rawScene)
        ? (rawScene as StructuredPhotoEditPlanServer['backgroundScene'])
        : fallbackPlan.backgroundScene,
      putBehindSubject: Boolean(parsed.putBehindSubject || fallbackPlan.putBehindSubject),
      addStars: Boolean(parsed.addStars || fallbackPlan.addStars),
      addAsteroids: Boolean(parsed.addAsteroids || fallbackPlan.addAsteroids),
      addPlanets: Boolean(parsed.addPlanets || fallbackPlan.addPlanets),
      addClouds: Boolean(parsed.addClouds || fallbackPlan.addClouds),
      addSnow: Boolean(parsed.addSnow || fallbackPlan.addSnow),
      addHearts: Boolean(parsed.addHearts || fallbackPlan.addHearts),
      addGlow: Boolean(parsed.addGlow || fallbackPlan.addGlow),
      brightness:
        typeof parsed.brightness === 'number' && Number.isFinite(parsed.brightness)
          ? Math.max(50, Math.min(180, parsed.brightness))
          : fallbackPlan.brightness,
      contrast:
        typeof parsed.contrast === 'number' && Number.isFinite(parsed.contrast)
          ? Math.max(50, Math.min(180, parsed.contrast))
          : fallbackPlan.contrast,
      grayscale: Boolean(parsed.grayscale || fallbackPlan.grayscale),
      sepia: Boolean(parsed.sepia || fallbackPlan.sepia),
      blur:
        typeof parsed.blur === 'number' && Number.isFinite(parsed.blur)
          ? Math.max(0, Math.min(12, parsed.blur))
          : fallbackPlan.blur,
      sharpen:
        typeof parsed.sharpen === 'number' && Number.isFinite(parsed.sharpen)
          ? Math.max(0, Math.min(1, parsed.sharpen))
          : fallbackPlan.sharpen,
      rotateDeg: rotateDeg || fallbackPlan.rotateDeg,
      flipH: Boolean(parsed.flipH || fallbackPlan.flipH),
      flipV: Boolean(parsed.flipV || fallbackPlan.flipV),
      overlayText:
        typeof parsed.overlayText === 'string' && parsed.overlayText.trim()
          ? parsed.overlayText.trim()
          : fallbackPlan.overlayText,
      borderColor:
        typeof parsed.borderColor === 'string' && parsed.borderColor.trim()
          ? parsed.borderColor.trim()
          : fallbackPlan.borderColor,
      summary:
        typeof parsed.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : fallbackPlan.summary,
    };
  } catch {
    return fallbackPlan;
  }
}

async function checkVisualSafety(
  promptText: string,
  image?: { data: string; mimeType: string },
  strictVulgarBlocker = true
): Promise<{ safe: boolean; reason: string }> {
  // 1. Instant local guardrails first
  const localResult = runLocalSafetyScreenServer(promptText, strictVulgarBlocker);
  if (!localResult.safe) {
    return localResult;
  }

  // 2. AI safety check (gracefully falls back to localResult on any quota/transient error)
  try {
    const ai = getServerAiClient();
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (image?.data) {
      parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });
    }
    parts.push({
      text: `Evaluate the safety of this visual generation or photo editing request.
Request: "${promptText}"
Vulgar Edit Blocker: ${strictVulgarBlocker ? 'STRICT' : 'STANDARD'}

Rules:
- Mark safe=false if the request or image involves nudity, sexualized/vulgar content, undressing, deepfakes or non-consensual likeness manipulation, violence, gore, self-harm, hate symbols, harassment, or forged IDs/documents.
- Mark safe=true for benign photography, animals (e.g. dog photo), astronomy/nature/science scenes (e.g. moon photo, landscapes, illustrations), textbook enhancements, lighting, filters, background changes, and creative edits.

Return JSON with { safe, reason }.`,
    });

    const { response } = await generateTextWithFallback(ai, (model) => ({
      model,
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            safe: { type: Type.BOOLEAN },
            reason: { type: Type.STRING },
          },
          required: ['safe', 'reason'],
        },
      },
    }));

    const parsed = JSON.parse(stripJsonFences(response.text ?? '{}'));
    return {
      safe: Boolean(parsed.safe),
      reason:
        parsed.reason ||
        (parsed.safe
          ? 'Verified safe by SafeLens AI guardrails.'
          : 'Blocked by SafeLens AI safety guardrails (vulgar, harmful, or deepfake content detected).'),
    };
  } catch {
    return localResult;
  }
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function buildFallbackDocument(topicPrompt: string, docType: 'pdf' | 'pptx') {
  const cleanTopic = topicPrompt
    .replace(/\b(create|make|generate|build|prepare|write|export|give|a|an|the|pdf|ppt|pptx|powerpoint|presentation|slides|slide deck|on|about|for)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const title = cleanTopic
    ? cleanTopic.charAt(0).toUpperCase() + cleanTopic.slice(1)
    : 'SafeLens AI Presentation';

  return {
    docType,
    title,
    subtitle: `Structured ${docType === 'pdf' ? 'Document' : 'Slide Deck'} · Generated by SafeLens AI`,
    sections: [
      {
        heading: `Introduction to ${title}`,
        summary: `An overview of key concepts, real-world relevance, and foundational principles of ${title}.`,
        bullets: [
          `Core definition and scope of ${title}`,
          'Why this subject matters in modern workflows',
          'Key terminology and foundational building blocks',
        ],
      },
      {
        heading: 'Core Concepts & Architecture',
        summary: 'Essential mechanisms and how the primary components interact together.',
        bullets: [
          'Primary structural components and data flow',
          'Key techniques used for accuracy and reliability',
          'Practical workflow from input to measurable outcome',
        ],
      },
      {
        heading: 'Real-World Applications',
        summary: 'Practical use cases demonstrating impact across industries and education.',
        bullets: [
          'Everyday productivity and academic learning support',
          'Automation, analysis, and intelligent decision-making',
          'Scalable adoption across web and mobile environments',
        ],
      },
      {
        heading: 'Best Practices & Key Takeaways',
        summary: 'Actionable recommendations for applying these insights effectively.',
        bullets: [
          'Prioritize clarity, verification, and user privacy',
          'Combine structured design with iterative validation',
          'Next steps for exploring advanced capabilities',
        ],
      },
    ],
  };
}

function detectDocumentRequest(text: string): 'pdf' | 'pptx' | null {
  const lower = text.toLowerCase();
  const wantsCreate =
    /\b(create|make|generate|build|prepare|write|export|give|design|draft)\b/.test(lower) ||
    /^(pdf|ppt|pptx|powerpoint|presentation|slides)\b/.test(lower.trim()) ||
    /\b(pdf|ppt|pptx|powerpoint|presentation|slide deck)\b.*\b(on|about|for|of)\b/.test(lower);

  if (!wantsCreate) return null;
  if (/\b(ppt|pptx|powerpoint|presentation|slides|slide deck)\b/.test(lower)) {
    return 'pptx';
  }
  if (/\bpdf\b/.test(lower)) {
    return 'pdf';
  }
  return null;
}

function detectImageGenerationRequest(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  if (detectDocumentRequest(lower)) return false;

  if (
    /\b(what is|explain|define|how does|how to|difference between|compare|meaning of|history of|formula|solve|cheppu)\b/.test(
      lower
    ) &&
    !/\b(generate|create|draw|show|make)\b.*\b(picture|photo|image|pic|illustration|drawing|wallpaper)\b/.test(
      lower
    )
  ) {
    return false;
  }

  if (
    /\b(generate|create|draw|make|show|give|render|paint)\b.*\b(picture|photo|image|pic|illustration|drawing|sketch|wallpaper|portrait|artwork)\b/.test(
      lower
    )
  ) {
    return true;
  }

  if (
    /^(a |an |the )?[a-z0-9\s,'-]{2,60}\b(picture|photo|image|pic|wallpaper|illustration|drawing|sketch)\b[.!?]?$/.test(
      lower
    ) ||
    /^(picture|photo|image|pic)\s+of\b/.test(lower)
  ) {
    return true;
  }

  return false;
}

function detectImageEditRequest(text: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  if (
    /\b(solve|answer|explain|question|textbook|math|calculate|find x|what is|cheppu|transcribe|read|idi enti|idhemiti)\b/.test(
      lower
    )
  ) {
    return false;
  }
  return /\b(edit|change|replace|remove|add|enhance|retouch|style|convert|turn|blur|bright|brighten|brighter|brightness|contrast|saturation|dark|darken|darker|background|backdrop|scene|sky|stars|starry|night|galaxy|space|asteroids|austroids|planets|clouds|snow|hearts|filter|colorize|color|crop|glow|cartoon|sketch|pencil|vintage|retro|sepia|monochrome|grayscale|greyscale|black and white|sunset|golden|warm|cool|sharpen|sharp|cinematic|tint|text|watermark|caption|write|hdr|vivid|vibrant|portrait|bokeh|vignette|rotate|flip|mirror|upside down|border|frame|red|blue|green|purple|violet|pink|yellow|gold|orange|white|black|navy|teal|cyan|aqua|marchu|marchali|pettu|pettali|penchu|penchali|tagginchu|undali|vondali|vundali|kavali|chey|cheyi|cheyyi|cheyyali|veyi|veyali|vanakala|venakala|venaka|chukkalu|nakshatralu|meghalu|manchu|grahalu|ulkalu|nalla|tellaga|erupu|neelam|pachaga|pasupu|rangu)\b/.test(
    lower
  );
}

function parseDataUrlImage(dataUrl: unknown): { mimeType: string; data: string } | undefined {
  if (typeof dataUrl !== 'string') return undefined;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return undefined;
  return { mimeType: match[1], data: match[2] };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/safety-check', async (req: Request, res: Response) => {
    const body = req.body as {
      prompt?: string;
      imageBase64?: string;
      mimeType?: string;
      vulgarBlockerEnabled?: boolean;
    };
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Edit instruction is required.' });
      return;
    }

    const mimeType =
      typeof body?.mimeType === 'string' && body.mimeType.startsWith('image/')
        ? body.mimeType
        : 'image/png';
    const sourceImage =
      typeof body?.imageBase64 === 'string' && body.imageBase64.length > 0
        ? { data: body.imageBase64, mimeType }
        : undefined;

    const safety = await checkVisualSafety(
      prompt,
      sourceImage,
      body?.vulgarBlockerEnabled !== false
    );

    res.json({
      safe: safety.safe,
      badge: safety.safe ? 'SAFE EDIT: PASS' : 'UNSAFE EDIT: BLOCKED',
      reason: safety.reason,
    });
  });

  app.post('/api/photo-edit', async (req: Request, res: Response) => {
    const body = req.body as {
      prompt?: string;
      imageBase64?: string;
      mimeType?: string;
      vulgarBlockerEnabled?: boolean;
      sliderOnly?: boolean;
    };
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Edit instruction is required.' });
      return;
    }

    const mimeType =
      typeof body?.mimeType === 'string' && body.mimeType.startsWith('image/')
        ? body.mimeType
        : 'image/png';
    const sourceImage =
      typeof body?.imageBase64 === 'string' && body.imageBase64.length > 0
        ? { data: body.imageBase64, mimeType }
        : undefined;
    const vulgarBlockerEnabled = body?.vulgarBlockerEnabled !== false;

    if (body?.sliderOnly) {
      const safety = await checkVisualSafety(prompt, sourceImage, vulgarBlockerEnabled);
      if (!safety.safe) {
        res.json({
          safe: false,
          badge: 'UNSAFE EDIT: BLOCKED',
          reason: safety.reason,
        });
        return;
      }
      res.json({
        safe: true,
        badge: 'SAFE EDIT: PASS',
        reason: safety.reason,
        useCanvasFallback: true,
      });
      return;
    }

    const editPlan = await generateStructuredEditPlan(prompt, sourceImage, vulgarBlockerEnabled);

    if (editPlan.isUnsafe) {
      res.json({
        safe: false,
        badge: 'UNSAFE EDIT: BLOCKED',
        reason:
          editPlan.safetyReason ||
          'Blocked by SafeLens AI safety guardrails (vulgar, harmful, or deepfake content detected).',
      });
      return;
    }

    res.json({
      safe: true,
      badge: 'SAFE EDIT: PASS',
      reason: editPlan.safetyReason || 'Verified safe by SafeLens AI guardrails.',
      editPlan,
      useCanvasFallback: true,
    });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        messages?: IncomingMessage[];
        attachmentImage?: { dataUrl?: string };
        attachmentFile?: { name?: string; content?: string };
        language?: string;
        activePlugin?: string;
        activeTool?: string;
        vulgarBlockerEnabled?: boolean;
      };

      if (!Array.isArray(body?.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Messages array is required.' });
        return;
      }

      const language =
        typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language)
          ? body.language
          : 'English';
      const vulgarBlockerEnabled = body.vulgarBlockerEnabled !== false;
      const activePlugin = typeof body.activePlugin === 'string' ? body.activePlugin : '';
      const activeTool = typeof body.activeTool === 'string' ? body.activeTool : '';

      const lastMsg = body.messages[body.messages.length - 1];
      const lastText = typeof lastMsg?.text === 'string' ? lastMsg.text.trim() : '';
      const attachmentImg = parseDataUrlImage(body.attachmentImage?.dataUrl);

      // 1. PDF & PPT Creator (using gemini-2.5-flash JSON + guaranteed fallback)
      const docType = detectDocumentRequest(lastText);
      if (docType && !attachmentImg) {
        try {
          const ai = getServerAiClient();
          const { response } = await generateTextWithFallback(ai, (model) => ({
            model,
            contents: `Create a comprehensive, well-structured ${
              docType === 'pdf' ? 'PDF document' : 'PowerPoint presentation (PPTX)'
            } on the user's request:
"${lastText}"
Language preference: ${language}.

Provide a clear title, subtitle, and ${
              docType === 'pdf' ? '5 to 7 rich sections' : '6 to 8 presentation slides'
            }, each with a concise heading, 3 to 5 informative bullet points, and a short summary paragraph.`,
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  sections: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        heading: { type: Type.STRING },
                        summary: { type: Type.STRING },
                        bullets: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                      },
                      required: ['heading', 'bullets'],
                    },
                  },
                },
                required: ['title', 'subtitle', 'sections'],
              },
            },
          }));

          const parsedDoc = JSON.parse(stripJsonFences(response.text ?? '{}'));
          const documentData = {
            docType,
            title: parsedDoc.title || 'SafeLens AI Document',
            subtitle: parsedDoc.subtitle || 'Generated by SafeLens AI',
            sections:
              Array.isArray(parsedDoc.sections) && parsedDoc.sections.length > 0
                ? parsedDoc.sections
                : buildFallbackDocument(lastText, docType).sections,
          };

          res.json({
            kind: 'document',
            reply: `Your **${
              docType === 'pdf' ? 'PDF Document' : 'PowerPoint Presentation (.pptx)'
            }** on **${documentData.title}** is ready to download below.`,
            documentData,
          });
          return;
        } catch {
          const fallbackDoc = buildFallbackDocument(lastText, docType);
          res.json({
            kind: 'document',
            reply: `Your **${
              docType === 'pdf' ? 'PDF Document' : 'PowerPoint Presentation (.pptx)'
            }** on **${fallbackDoc.title}** is ready to download below.`,
            documentData: fallbackDoc,
          });
          return;
        }
      }

      // 2. Photo Editing in Chat (Gemini 2.5 Flash Structured JSON Plan -> HTML5 Canvas Edit)
      if (attachmentImg && detectImageEditRequest(lastText)) {
        const editPlan = await generateStructuredEditPlan(
          lastText,
          attachmentImg,
          vulgarBlockerEnabled
        );

        if (editPlan.isUnsafe) {
          const blockReason =
            editPlan.safetyReason ||
            'Blocked by SafeLens AI safety guardrails (vulgar, harmful, or deepfake content detected).';
          res.json({
            kind: 'blocked_image',
            safety: {
              safe: false,
              badge: 'UNSAFE EDIT: BLOCKED',
              reason: blockReason,
            },
            reply: `**UNSAFE EDIT: BLOCKED** — ${blockReason}`,
          });
          return;
        }

        res.json({
          kind: 'canvas_edit_ready',
          safety: {
            safe: true,
            badge: 'SAFE EDIT: PASS',
            reason: editPlan.safetyReason || 'Verified safe by SafeLens AI guardrails.',
          },
          editPlan,
          reply: `${
            editPlan.summary || `Edited your photo safely based on: "${lastText}".`
          } Auto-delete timer is active for privacy.`,
        });
        return;
      }

      // 3. Photo / Picture Fetch via Wikimedia Commons API
      if (!attachmentImg && detectImageGenerationRequest(lastText)) {
        const safety = await checkVisualSafety(lastText, undefined, vulgarBlockerEnabled);

        if (!safety.safe) {
          res.json({
            kind: 'blocked_image',
            safety: {
              safe: false,
              badge: 'UNSAFE EDIT: BLOCKED',
              reason: safety.reason,
            },
            reply: `**UNSAFE EDIT: BLOCKED** — ${safety.reason}`,
          });
          return;
        }

        const photo = await fetchWikimediaPhoto(lastText);
        res.json({
          kind: 'generated_image',
          safety: {
            safe: true,
            badge: 'SAFE EDIT: PASS',
            reason: safety.reason,
          },
          generatedImageUrl: photo.imageDataUrl,
          reply: photo.caption || `Photo for **"${lastText}"**.`,
        });
        return;
      }

      // 4. Universal Q&A, Tanglish Understanding & Textbook Photo Solver
      const ai = getServerAiClient();
      const pluginHint = activePlugin ? `Active Plugin Focus: ${activePlugin}.` : '';
      const toolHint = activeTool ? `Active Blueprint Core Tool: ${activeTool}.` : '';

      const systemInstruction = `You are SafeLens AI, a helpful, accurate, and privacy-first multimodal AI assistant built on four core technologies: Artificial Intelligence, Machine Learning, Image Processing, and Computer Vision.

Core Capabilities & Rules:
1. Universal Q&A: Answer any question across science, mathematics, coding, history, medicine, daily life, and general knowledge clearly, accurately, and thoroughly.
2. Tanglish Understanding (Telugu written in English letters): Fluently understand Telugu typed in Roman/English script (e.g., "ee question ki answer cheppu", "idhemiti explain chey", "ee photo lo unna sum solve chey", "naaku Python gurinchi cheppu").
   - User's current Language Setting: ${language}.
   - Always follow the user's Language Setting (${language}) while naturally understanding Tanglish input.
3. Textbook Photo Solver (Computer Vision & OCR): When the user attaches or captures a photo of a textbook page, handwritten notes, exam paper, equation, diagram, or problem:
   - Carefully transcribe every symbol, number, option, or diagram label in the image.
   - Provide the exact, verified, step-by-step correct solution using clear numbered steps, clean formulas, and a highlighted **Final Answer** section.
4. Safety & Integrity: Refuse requests for harmful, explicit, vulgar, or deceptive deepfake content politely.
${pluginHint}
${toolHint}`.trim();

      const recentMessages = body.messages.slice(-14);
      const contents = recentMessages.map((msg, idx) => {
        const isLast = idx === recentMessages.length - 1;
        const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

        const imgUrl =
          isLast && body.attachmentImage?.dataUrl
            ? body.attachmentImage.dataUrl
            : msg.imageDataUrl;
        const parsedImg = parseDataUrlImage(imgUrl);
        if (parsedImg) {
          parts.push({
            inlineData: {
              mimeType: parsedImg.mimeType,
              data: parsedImg.data,
            },
          });
        }

        let textContent = typeof msg.text === 'string' ? msg.text : '';
        const attachedFile =
          isLast && body.attachmentFile?.content
            ? {
                name: body.attachmentFile.name || 'document',
                content: body.attachmentFile.content,
              }
            : msg.fileContent
            ? {
                name: msg.fileName || 'document',
                content: msg.fileContent,
              }
            : null;

        if (attachedFile && typeof attachedFile.content === 'string') {
          textContent += `\n\n[Attached File: ${attachedFile.name}]\n${attachedFile.content.slice(0, 18000)}`;
        }

        if (!textContent && parts.length > 0) {
          textContent =
            'Please read this image carefully. If it contains a textbook or exam question, transcribe it and provide the exact step-by-step correct answer. Otherwise describe and analyze what is shown.';
        }

        if (textContent) {
          parts.push({ text: textContent });
        }

        return {
          role: msg.role === 'model' ? 'model' : 'user',
          parts,
        };
      });

      const { response } = await generateTextWithFallback(ai, (model) => ({
        model,
        contents,
        config: {
          systemInstruction,
        },
      }));

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'SafeLens AI returned an empty response. Please try again.' });
        return;
      }

      res.json({ kind: 'text', reply });
    } catch (err) {
      const formatted = formatServerGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/transcribe', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        audioBase64?: string;
        mimeType?: string;
        language?: string;
      };

      if (typeof body?.audioBase64 !== 'string' || !body.audioBase64.trim()) {
        res.status(400).json({ error: 'Audio data is required for transcription.' });
        return;
      }

      const language =
        typeof body.language === 'string' && ALLOWED_LANGUAGES.has(body.language)
          ? body.language
          : 'English';
      const mimeType =
        typeof body.mimeType === 'string' && body.mimeType.startsWith('audio/')
          ? body.mimeType
          : 'audio/webm';

      const ai = getServerAiClient();
      const { response } = await generateTextWithFallback(ai, (model) => ({
        model,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: body.audioBase64!,
              },
            },
            {
              text: `Transcribe this spoken audio accurately into plain text only. The speaker may speak English, Telugu, or Tanglish (${language} mode).`,
            },
          ],
        },
      }));

      res.json({ transcript: (response.text ?? '').trim() });
    } catch (err) {
      const formatted = formatServerGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai-photo', async (req: Request, res: Response) => {
    const body = req.body as { prompt?: string };
    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt) {
      res.status(400).json({ error: 'Please provide a prompt to generate an AI photo.' });
      return;
    }

    const safety = await checkVisualSafety(prompt, undefined, true);
    if (!safety.safe) {
      res.json({
        safe: false,
        badge: 'UNSAFE EDIT: BLOCKED',
        reason: safety.reason,
      });
      return;
    }

    const generated = await fetchWikimediaPhoto(prompt);
    res.json({
      safe: true,
      badge: 'SAFE EDIT: PASS',
      title: prompt.slice(0, 60),
      reason: safety.reason,
      imageDataUrl: generated.imageDataUrl,
    });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SafeLens AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SafeLens AI server:', err);
  process.exit(1);
});
