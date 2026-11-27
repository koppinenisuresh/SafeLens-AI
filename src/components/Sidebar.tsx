import {
  BrainCircuit,
  Cpu,
  Eye,
  Image as ImageIcon,
  MessageSquare,
  PanelLeftClose,
  Plus,
  Settings,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { SafeLensLogo } from './SafeLensLogo';
import type { BlueprintToolName, ChatSession, UserProfile } from '../types';

interface SidebarProps {
  isOpen: boolean;
  onToggleCollapse: () => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  activeTool: BlueprintToolName | null;
  onSelectBlueprintTool: (tool: BlueprintToolName) => void;
  onOpenSafePhotoEditor: () => void;
  onOpenSettings: () => void;
  user: UserProfile;
}

const BLUEPRINT_TOOLS: Array<{
  name: BlueprintToolName;
  icon: typeof BrainCircuit;
  hint: string;
}> = [
  {
    name: 'Artificial Intelligence',
    icon: BrainCircuit,
    hint: 'Universal Q&A & Tanglish',
  },
  {
    name: 'Machine Learning',
    icon: Cpu,
    hint: 'Safety Guardrail Classifier',
  },
  {
    name: 'Image Processing',
    icon: ImageIcon,
    hint: 'Safe Photo Editor (60s)',
  },
  {
    name: 'Computer Vision',
    icon: Eye,
    hint: 'Textbook Photo Solver',
  },
];

export function Sidebar({
  isOpen,
  onToggleCollapse,
  sessions,
  activeSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  activeTool,
  onSelectBlueprintTool,
  onOpenSafePhotoEditor,
  onOpenSettings,
  user,
}: SidebarProps) {
  if (!isOpen) return null;

  return (
    <aside
      aria-label="SafeLens AI Navigation"
      className="fixed inset-y-0 left-0 z-40 w-[272px] shrink-0 flex flex-col bg-[#0B1325] border-r border-[#1E3A8A]/70 text-slate-100 md:static md:z-auto"
    >
      {/* Top Brand + Collapse */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1E3A8A]/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <SafeLensLogo size={32} className="ring-1 ring-[#14B8A6]/25" />
          <span className="font-bold text-base tracking-tight text-white truncate">
            SafeLens AI
          </span>
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Collapse sidebar"
          title="Collapse sidebar"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#16233F] transition-colors cursor-pointer"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* New Chat & Safe Photo Editor Buttons */}
      <div className="p-3 space-y-2">
        <button
          type="button"
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0D9488] hover:bg-[#14B8A6] text-white font-semibold text-sm py-2.5 px-4 transition-colors cursor-pointer shadow-md shadow-[#0D9488]/20 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Chat</span>
        </button>

        <button
          type="button"
          onClick={onOpenSafePhotoEditor}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#16233F] hover:bg-[#1E3A8A]/70 border border-[#1E3A8A] text-teal-300 hover:text-teal-200 font-semibold text-sm py-2.5 px-4 transition-colors cursor-pointer whitespace-nowrap"
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>Safe Photo Editor</span>
        </button>
      </div>

      {/* Scrollable Chat History + Blueprint Core Tools */}
      <div className="flex-1 overflow-y-auto px-3 space-y-5 pb-3">
        {/* Chat History Section */}
        <div>
          <h2 className="px-2 mb-2 text-xs font-semibold text-slate-400 tracking-wide">
            Chat History
          </h2>
          {sessions.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-400">
              Your conversations will appear here.
            </p>
          ) : (
            <ul className="space-y-1">
              {sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                return (
                  <li key={session.id} className="group relative flex items-center">
                    <button
                      type="button"
                      onClick={() => onSelectSession(session.id)}
                      className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 pr-8 text-left text-sm transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#1E3A8A]/70 text-white font-medium'
                          : 'text-slate-300 hover:bg-[#16233F] hover:text-white'
                      }`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#14B8A6] shrink-0" />
                      <span className="truncate">{session.title || 'New Conversation'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(session.id);
                      }}
                      aria-label={`Delete ${session.title}`}
                      className="absolute right-1.5 p-1 rounded text-slate-400 opacity-0 group-hover:opacity-100 hover:text-red-300 hover:bg-[#0F172A] transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Blueprint Core Tools Section */}
        <div className="pt-2 border-t border-[#1E3A8A]/50">
          <h2 className="px-2 mb-2 text-xs font-semibold text-slate-400 tracking-wide">
            Blueprint Core Tools
          </h2>
          <ul className="space-y-1">
            {BLUEPRINT_TOOLS.map((tool) => {
              const Icon = tool.icon;
              const isSelected = activeTool === tool.name;
              return (
                <li key={tool.name}>
                  <button
                    type="button"
                    onClick={() => onSelectBlueprintTool(tool.name)}
                    className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0D9488]/20 border border-[#14B8A6]/60 text-white'
                        : 'border border-transparent text-slate-200 hover:bg-[#16233F] hover:text-white'
                    }`}
                  >
                    <div
                      className={`p-1.5 rounded-lg shrink-0 ${
                        isSelected
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-[#16233F] text-[#14B8A6]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{tool.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{tool.hint}</div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Bottom Settings Button & User Summary */}
      <div className="p-3 border-t border-[#1E3A8A]/60 space-y-2 bg-[#091020]">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <div className="w-7 h-7 rounded-full bg-[#1E3A8A] border border-[#14B8A6]/50 flex items-center justify-center text-xs font-bold text-teal-200 shrink-0">
            {user.fullName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">{user.fullName}</div>
            <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 hover:text-white bg-[#16233F]/80 hover:bg-[#1E3A8A]/60 border border-[#1E3A8A]/60 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Settings className="w-4 h-4 text-[#14B8A6] shrink-0" />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
}
