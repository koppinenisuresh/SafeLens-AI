export type LanguageOption = 'English' | 'Telugu' | 'Tanglish';

export type BlueprintToolName =
  | 'Artificial Intelligence'
  | 'Machine Learning'
  | 'Image Processing'
  | 'Computer Vision';

export type PluginId =
  | 'universal-qa'
  | 'textbook-solver'
  | 'tanglish-tutor'
  | 'safe-photo-guard';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  provider: 'google' | 'email';
}

export interface DocumentSection {
  heading: string;
  summary?: string;
  bullets: string[];
}

export interface DocumentData {
  docType: 'pdf' | 'pptx';
  title: string;
  subtitle: string;
  sections: DocumentSection[];
}

export interface PhotoPdfData {
  fileName: string;
  title: string;
  images: Array<{ dataUrl: string; name: string }>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
  imageDataUrl?: string;
  imageDataUrls?: string[];
  generatedImageUrl?: string;
  isEditedImage?: boolean;
  safetyBadge?: 'SAFE EDIT: PASS' | 'UNSAFE EDIT: BLOCKED';
  safetyReason?: string;
  documentData?: DocumentData;
  photoPdfData?: PhotoPdfData;
  fileName?: string;
  fileContent?: string;
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface AppSettings {
  gmailLinkedEmail: string;
  gmailConnected: boolean;
  autoDeleteShield: boolean;
  vulgarEditBlocker: boolean;
  passwordlessProtection: boolean;
  language: LanguageOption;
  voiceSpeed: number;
  voiceAccent: 'en-IN' | 'en-US' | 'en-GB' | 'te-IN';
}

export interface PhotoAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  blur: number;
  sepia: number;
  vignette: number;
  hueRotate: number;
  filterSummary?: string;
}

export interface StructuredPhotoEditPlan {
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

export interface SafetyCheckResult {
  safe: boolean;
  badge: 'SAFE EDIT: PASS' | 'UNSAFE EDIT: BLOCKED';
  reason: string;
  editedImageUrl?: string;
  editPlan?: StructuredPhotoEditPlan;
  adjustments?: PhotoAdjustments;
}
