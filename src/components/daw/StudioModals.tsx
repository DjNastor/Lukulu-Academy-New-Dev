import { Download, History, Trash2 } from 'lucide-react';
import type { DawPatternPayload, DawProjectRecord } from '../../types/academy';
import { FL_SHORTCUTS_LIST } from './dawConstants';

export interface SavedGuestProject {
  id: string;
  title: string;
  bpm: number;
  swing: number;
  payload: DawPatternPayload;
  savedAt: string;
}

export interface ProjectVersionSnapshot {
  id: string;
  savedAt: string;
  bpm: number;
  swing: number;
  title: string;
  payload: DawPatternPayload;
}

interface LoadModalProps {
  env: 'demo' | 'student' | 'developer';
  guestProjects: SavedGuestProject[];
  studentProjects: DawProjectRecord[];
  versionHistory: ProjectVersionSnapshot[];
  onClose: () => void;
  onLoadProject: (proj: {
    id: string;
    title: string;
    bpm: number;
    swing: number;
    payload: DawPatternPayload;
  }) => void;
  onDeleteGuest: (id: string) => void;
  onDeleteStudent: (id: string) => void;
  onRestoreVersion: (snap: ProjectVersionSnapshot) => void;
}

export function LoadProjectsModal({
  env,
  guestProjects,
  studentProjects,
  versionHistory,
  onClose,
  onLoadProject,
  onDeleteGuest,
  onDeleteStudent,
  onRestoreVersion,
}: LoadModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#17171A] border border-[#2C2C33] rounded-xl max-w-lg w-full p-6 space-y-5 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">
            {env === 'demo' ? 'Saved Demo Projects (Local)' : 'Saved Student Projects'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>

        {env === 'demo' ? (
          guestProjects.length === 0 ? (
            <p className="text-sm text-[#A1A1AA]">No demo projects saved locally yet.</p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {guestProjects.map((gp) => (
                <div
                  key={gp.id}
                  className="flex items-center justify-between gap-2 bg-[#101012] border border-[#2C2C33] rounded-lg px-3.5 py-2.5"
                >
                  <button
                    type="button"
                    onClick={() => onLoadProject(gp)}
                    className="flex-1 text-left cursor-pointer"
                  >
                    <p className="text-sm font-medium text-white">{gp.title}</p>
                    <p className="text-[11px] text-[#7A7A85] font-mono">
                      {gp.bpm} BPM · Swing {gp.swing}%
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteGuest(gp.id)}
                    className="p-1.5 text-[#7A7A85] hover:text-red-400 cursor-pointer"
                    aria-label="Delete project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : studentProjects.length === 0 ? (
          <p className="text-sm text-[#A1A1AA]">No saved cloud projects yet.</p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {studentProjects.map((sp) => (
              <div
                key={sp.id}
                className="flex items-center justify-between gap-2 bg-[#101012] border border-[#2C2C33] rounded-lg px-3.5 py-2.5"
              >
                <button
                  type="button"
                  onClick={() =>
                    onLoadProject({
                      id: sp.id,
                      title: sp.title,
                      bpm: sp.bpm,
                      swing: sp.swing,
                      payload: sp.patternPayload,
                    })
                  }
                  className="flex-1 text-left cursor-pointer"
                >
                  <p className="text-sm font-medium text-white">{sp.title}</p>
                  <p className="text-[11px] text-[#7A7A85] font-mono">
                    {sp.bpm} BPM · Swing {sp.swing}%
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteStudent(sp.id)}
                  className="p-1.5 text-[#7A7A85] hover:text-red-400 cursor-pointer"
                  aria-label="Delete project"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Local Autosave & Version History Snapshots */}
        {versionHistory.length > 0 && (
          <div className="pt-4 border-t border-[#2C2C33] space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C9964B]">
              <History className="w-3.5 h-3.5" />
              <span>Session Version History (Recovery)</span>
            </div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {versionHistory.map((snap) => (
                <button
                  key={snap.id}
                  type="button"
                  onClick={() => onRestoreVersion(snap)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-[#121215] border border-[#2C2C33] hover:border-[#C9964B]/60 rounded-lg text-left text-xs cursor-pointer"
                >
                  <span className="truncate text-[#E4E4E7]">{snap.title}</span>
                  <span className="font-mono text-[10px] text-[#7A7A85] shrink-0">
                    {new Date(snap.savedAt).toLocaleTimeString()}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ShortcutsModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#17171A] border border-[#2C2C33] rounded-xl max-w-2xl w-full p-6 space-y-5 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              FL Studio Shortcuts &amp; 10-Step Workflow
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Active inside this browser studio and aligned with official Windows &amp; Mac FL Studio keys.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {FL_SHORTCUTS_LIST.map((s) => (
            <div
              key={s.key}
              className="flex items-center justify-between gap-2 bg-[#101012] border border-[#2C2C33] rounded-lg px-3 py-2"
            >
              <span className="text-[#D4D4D8]">{s.desc}</span>
              <kbd className="font-mono text-[11px] text-[#C9964B] bg-[#1F1F24] border border-[#35353C] px-1.5 py-0.5 rounded shrink-0">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>

        <div className="bg-[#121215] border border-[#2C2C33] rounded-lg p-4 space-y-2">
          <p className="text-xs font-semibold text-[#C9964B]">
            The 10-Step Beginner Workflow (Lukulu Curriculum)
          </p>
          <p className="text-xs text-[#D4D4D8] leading-relaxed">
            1. New Project → 2. Set Tempo → 3. Choose Sounds (Browser) → 4. Create Drums (Channel Rack) →
            5. Create Melody / Chords (Piano Roll) → 6. Arrange in Playlist → 7. Route to Mixer →
            8. Add Effects &amp; Mix → 9. Save Project → 10. Export Final Song (WAV)
          </p>
        </div>

        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href="/assets/aistudio/FL_Studio_Beginner_Workflow_8cbde61c.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#C9964B] text-[#101012] text-xs font-semibold rounded-lg hover:bg-[#DEAB62]"
          >
            <Download className="w-3.5 h-3.5" />
            Open 10-Step Workflow PDF
          </a>
          <a
            href="/assets/aistudio/fl_studio_shortcuts_98ac8404.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#35353C] text-xs font-medium text-white rounded-lg hover:border-[#C9964B]/60"
          >
            <Download className="w-3.5 h-3.5 text-[#C9964B]" />
            Open Full Shortcuts PDF
          </a>
        </div>
      </div>
    </div>
  );
}
