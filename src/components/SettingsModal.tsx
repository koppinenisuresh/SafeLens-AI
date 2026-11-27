import { useState } from 'react';
import {
  Check,
  Globe,
  History,
  Info,
  LogOut,
  Mail,
  Shield,
  SlidersHorizontal,
  Tag,
  Trash2,
  UserCheck,
  Volume2,
  X,
} from 'lucide-react';
import type { AppSettings, ChatSession, LanguageOption, UserProfile } from '../types';

export type SettingsTab =
  | 'Gmail'
  | 'Security'
  | 'Language'
  | 'Voice'
  | 'History'
  | 'Accounts'
  | 'Version'
  | 'Logout'
  | 'Info';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
  user: UserProfile;
  onUpdateUser: (updated: UserProfile) => void;
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  sessions: ChatSession[];
  onDeleteSession: (id: string) => void;
  onClearAllHistory: () => void;
  onLogout: () => void;
  onOpenSafePhotoEditor: () => void;
}

const TABS: Array<{ id: SettingsTab; icon: typeof Mail }> = [
  { id: 'Gmail', icon: Mail },
  { id: 'Security', icon: Shield },
  { id: 'Language', icon: Globe },
  { id: 'Voice', icon: Volume2 },
  { id: 'History', icon: History },
  { id: 'Accounts', icon: UserCheck },
  { id: 'Version', icon: Tag },
  { id: 'Logout', icon: LogOut },
  { id: 'Info', icon: Info },
];

export function SettingsModal({
  isOpen,
  onClose,
  initialTab = 'Gmail',
  user,
  onUpdateUser,
  settings,
  onUpdateSettings,
  sessions,
  onDeleteSession,
  onClearAllHistory,
  onLogout,
  onOpenSafePhotoEditor,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [profileName, setProfileName] = useState(user.fullName);
  const [profileEmail, setProfileEmail] = useState(user.email);
  const [gmailInput, setGmailInput] = useState(settings.gmailLinkedEmail || user.email);
  const [accountStatus, setAccountStatus] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  function handleSaveAccount() {
    setAccountStatus(null);
    const cleanName = profileName.trim();
    const cleanEmail = profileEmail.trim().toLowerCase();
    if (cleanName.length < 2) {
      setAccountStatus('Full Name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAccountStatus('Please enter a valid Email Address.');
      return;
    }
    onUpdateUser({
      ...user,
      fullName: cleanName,
      email: cleanEmail,
    });
    setAccountStatus('Account profile saved.');
  }

  function handleTestVoice() {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const sampleText =
      settings.language === 'Telugu'
        ? 'నమస్కారం! సేఫ్‌లెన్స్ AI కి స్వాగతం.'
        : settings.language === 'Tanglish'
        ? 'Namaskaram! SafeLens AI ready ga undi, mee question adagandi.'
        : 'Hello! SafeLens AI voice assistant is active and ready to help.';
    const utterance = new SpeechSynthesisUtterance(sampleText);
    utterance.rate = settings.voiceSpeed;
    utterance.lang = settings.voiceAccent;
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091020]/85 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="SafeLens AI Settings"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-[#16233F] border border-[#1E3A8A] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#1E3A8A]/70 bg-[#101B33]">
          <h2 className="text-base font-bold text-white">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#1E3A8A]/50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row flex-1 min-h-0">
          {/* Left 9-Tab Navigation */}
          <nav
            aria-label="Settings Categories"
            className="sm:w-52 shrink-0 bg-[#0F172A]/80 border-b sm:border-b-0 sm:border-r border-[#1E3A8A]/60 p-2.5 flex sm:flex-col gap-1 overflow-x-auto sm:overflow-y-auto"
          >
            {TABS.map(({ id, icon: Icon }) => {
              const isSelected = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setAccountStatus(null);
                  }}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#0D9488] text-white'
                      : id === 'Logout'
                      ? 'text-red-300 hover:bg-red-950/40'
                      : 'text-slate-300 hover:bg-[#16233F] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{id}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSafePhotoEditor();
              }}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-teal-300 hover:bg-[#16233F] hover:text-teal-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 sm:mt-1 sm:border-t sm:border-[#1E3A8A]/50 sm:pt-3"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>Safe Photo Editor</span>
            </button>
          </nav>

          {/* Right Panel Content */}
          <div className="flex-1 p-5 sm:p-6 overflow-y-auto">
            {activeTab === 'Gmail' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">Gmail</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Linked Google account information for passwordless SafeLens AI access.
                  </p>
                </div>
                <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs text-slate-400">Linked Google Email</div>
                      <div className="text-sm font-semibold text-white mt-0.5">
                        {settings.gmailLinkedEmail || user.email}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-emerald-300">
                      {settings.gmailConnected ? 'Connected' : 'Not Linked'}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#1E3A8A]/50 flex gap-2">
                    <input
                      type="email"
                      value={gmailInput}
                      onChange={(e) => setGmailInput(e.target.value)}
                      placeholder="your.name@gmail.com"
                      className="flex-1 rounded-lg bg-[#16233F] border border-[#1E3A8A] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#14B8A6]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          gmailLinkedEmail: gmailInput.trim() || user.email,
                          gmailConnected: true,
                        })
                      }
                      className="rounded-lg bg-[#0D9488] hover:bg-[#14B8A6] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                    >
                      Update Gmail
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Security' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">Security</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Control real-time privacy shields and AI content moderation guards.
                  </p>
                </div>

                <div className="space-y-3">
                  {(
                    [
                      {
                        key: 'autoDeleteShield',
                        title: '1-Minute Auto-Delete Shield',
                        desc: 'Automatically wipes edited photos from screen and memory after 01:00.',
                      },
                      {
                        key: 'vulgarEditBlocker',
                        title: 'Vulgar Edit Blocker',
                        desc: 'Runs AI safety screening on every edit prompt to block vulgar, harmful, or deepfake edits.',
                      },
                      {
                        key: 'passwordlessProtection',
                        title: 'Passwordless Protection',
                        desc: 'Maintains password-free session authentication without storing user passwords.',
                      },
                    ] as const
                  ).map((item) => {
                    const enabled = settings[item.key];
                    return (
                      <div
                        key={item.key}
                        className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-4 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-sm font-semibold text-white">{item.title}</div>
                          <p className="text-xs text-slate-300 mt-0.5">{item.desc}</p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() => onUpdateSettings({ [item.key]: !enabled })}
                          className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                            enabled ? 'bg-[#0D9488]' : 'bg-slate-700'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                              enabled ? 'translate-x-6' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'Language' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">Language</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Choose the primary language for SafeLens AI responses. Tanglish input is always understood automatically.
                  </p>
                </div>
                <div className="grid gap-2.5">
                  {(
                    [
                      {
                        value: 'English' as LanguageOption,
                        label: 'English',
                        sub: 'Clear, natural English responses (still understands Tanglish queries)',
                      },
                      {
                        value: 'Telugu' as LanguageOption,
                        label: 'Telugu (తెలుగు)',
                        sub: 'Responds in native Telugu script for accessible reading',
                      },
                      {
                        value: 'Tanglish' as LanguageOption,
                        label: 'Tanglish (Telugu in English Letters)',
                        sub: 'Understands & replies naturally in conversational Tanglish',
                      },
                    ] as const
                  ).map((opt) => {
                    const selected = settings.language === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onUpdateSettings({ language: opt.value })}
                        className={`w-full rounded-xl p-4 border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0D9488]/20 border-[#14B8A6] text-white'
                            : 'bg-[#0F172A] border-[#1E3A8A]/80 text-slate-200 hover:border-[#1E3A8A]'
                        }`}
                      >
                        <div>
                          <div className="text-sm font-semibold">{opt.label}</div>
                          <div className="text-xs text-slate-300 mt-0.5">{opt.sub}</div>
                        </div>
                        {selected && <Check className="w-5 h-5 text-[#14B8A6] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'Voice' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">Voice</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Configure speech-to-text recognition accent and voice assistant playback speed.
                  </p>
                </div>

                <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-4 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-200 mb-2">
                      <span>Voice Assistant Speed</span>
                      <span className="font-mono tabular-nums text-teal-300">
                        {settings.voiceSpeed.toFixed(2)}x
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[0.75, 1.0, 1.25, 1.5].map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => onUpdateSettings({ voiceSpeed: spd })}
                          className={`rounded-lg py-2 font-mono tabular-nums text-xs font-semibold border cursor-pointer ${
                            settings.voiceSpeed === spd
                              ? 'bg-[#0D9488] border-[#14B8A6] text-white'
                              : 'bg-[#16233F] border-[#1E3A8A] text-slate-300 hover:text-white'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="voice-accent-select"
                      className="block text-xs font-semibold text-slate-200 mb-2"
                    >
                      Voice Accent & Speech Locale
                    </label>
                    <select
                      id="voice-accent-select"
                      value={settings.voiceAccent}
                      onChange={(e) =>
                        onUpdateSettings({
                          voiceAccent: e.target.value as AppSettings['voiceAccent'],
                        })
                      }
                      className="w-full rounded-xl bg-[#16233F] border border-[#1E3A8A] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#14B8A6]"
                    >
                      <option value="en-IN">English (India · Tanglish Friendly)</option>
                      <option value="en-US">English (United States)</option>
                      <option value="en-GB">English (United Kingdom)</option>
                      <option value="te-IN">Telugu (India)</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleTestVoice}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A8A] hover:bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 text-[#14B8A6]" />
                    <span>Preview Voice Settings</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'History' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">History</h3>
                    <p className="text-xs text-slate-300 mt-1">
                      Manage or clear your saved conversations ({sessions.length} total).
                    </p>
                  </div>
                  {sessions.length > 0 && (
                    confirmClear ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmClear(false)}
                          className="text-xs text-slate-300 hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClearAllHistory();
                            setConfirmClear(false);
                          }}
                          className="rounded-lg bg-red-600 hover:bg-red-500 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          Confirm Clear All
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClear(true)}
                        className="rounded-lg border border-red-400/50 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-950/50 cursor-pointer"
                      >
                        Clear All History
                      </button>
                    )
                  )}
                </div>

                {sessions.length === 0 ? (
                  <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/70 p-5 text-center text-xs text-slate-400">
                    No saved chat history right now.
                  </div>
                ) : (
                  <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {sessions.map((s) => (
                      <li
                        key={s.id}
                        className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/70 px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">
                            {s.title}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                            {s.messages.length} messages
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteSession(s.id)}
                          aria-label={`Delete ${s.title}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-300 hover:bg-[#16233F] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {activeTab === 'Accounts' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">Accounts</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Manage your SafeLens AI profile name and email address.
                  </p>
                </div>

                <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-4 space-y-3">
                  <div>
                    <label
                      htmlFor="settings-profile-name"
                      className="block text-xs font-semibold text-slate-200 mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="settings-profile-name"
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full rounded-lg bg-[#16233F] border border-[#1E3A8A] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="settings-profile-email"
                      className="block text-xs font-semibold text-slate-200 mb-1"
                    >
                      Email Address
                    </label>
                    <input
                      id="settings-profile-email"
                      type="email"
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      className="w-full rounded-lg bg-[#16233F] border border-[#1E3A8A] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#14B8A6]"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-teal-300">{accountStatus}</span>
                    <button
                      type="button"
                      onClick={handleSaveAccount}
                      className="rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Save Profile
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Version' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">Version</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Current application release and blueprint build information.
                  </p>
                </div>
                <div className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-4 space-y-2">
                  <div className="text-sm font-bold text-[#14B8A6]">
                    SafeLens AI v2.0 - Blueprint Edition
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Includes Multimodal Universal Q&A, Tanglish Conversational Understanding, Textbook Photo Solver, Safe Photo Editor with 1-Minute Auto-Delete Timer, and Passwordless Security Architecture.
                  </p>
                </div>
              </div>
            )}

            {activeTab === 'Logout' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">Logout</h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Sign out of your active SafeLens AI passwordless session and return to the login screen.
                  </p>
                </div>
                <div className="rounded-xl bg-[#0F172A] border border-red-500/40 p-4 space-y-3">
                  <p className="text-xs text-slate-200">
                    Signed in as <span className="font-semibold text-white">{user.fullName}</span> ({user.email}).
                  </p>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-500 px-4 py-2.5 text-xs font-semibold text-white cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Logout & Return to Login Screen</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'Info' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">
                    About SafeLens AI & 4 Core Blueprint Technologies
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    SafeLens AI combines helpful multimodal intelligence with strict privacy and content safety guardrails.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      title: '1. Artificial Intelligence',
                      desc: 'Powers universal knowledge reasoning, Tanglish comprehension, and step-by-step academic tutoring.',
                    },
                    {
                      title: '2. Machine Learning',
                      desc: 'Drives real-time safety classification to detect and block vulgar, harmful, or deepfake photo edits.',
                    },
                    {
                      title: '3. Image Processing',
                      desc: 'Performs high-precision client-side canvas color grading, enhancement, and 60-second memory purging.',
                    },
                    {
                      title: '4. Computer Vision',
                      desc: 'Reads textbook pages, equations, and camera captures to deliver verified step-by-step solutions.',
                    },
                  ].map((tech) => (
                    <div
                      key={tech.title}
                      className="rounded-xl bg-[#0F172A] border border-[#1E3A8A]/80 p-3.5"
                    >
                      <div className="text-xs font-bold text-[#14B8A6]">{tech.title}</div>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{tech.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
