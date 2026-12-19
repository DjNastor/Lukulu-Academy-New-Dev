import { CheckCircle2, Circle, Compass, Send, ShieldCheck } from 'lucide-react';
import type { PracticalAssignment } from '../../types/academy';
import type {
  BridgeCheckResult,
  BridgeStudioMode,
  BridgeValidationReport,
  DawWorkspaceView,
} from '../../types/learningBridge';

interface GuidedTasksPaneProps {
  assignment: PracticalAssignment;
  studioMode: BridgeStudioMode;
  onChangeMode: (mode: BridgeStudioMode) => void;
  report: BridgeValidationReport;
  serverVerifiedReport: BridgeValidationReport | null;
  onFocusTask: (check: BridgeCheckResult) => void;
  env: 'demo' | 'student' | 'developer';
  isSignedIn: boolean;
  submissionNote: string;
  onSubmissionNoteChange: (val: string) => void;
  submitting: boolean;
  onSubmitAssignment: () => void;
  onSwitchWorkspace?: (ws: DawWorkspaceView) => void;
}

const MODE_LABELS: { id: BridgeStudioMode; label: string; desc: string }[] = [
  { id: 'guided', label: 'Guided', desc: 'Step highlights, live diagnostics & hints.' },
  { id: 'practice', label: 'Practice', desc: 'Checklist & diagnostics, hints on demand.' },
  { id: 'free', label: 'Free Studio', desc: 'Open creative session with no restrictions.' },
  { id: 'assessment', label: 'Assess', desc: 'Hints hidden for independent practical test.' },
];

export function GuidedTasksPane({
  assignment,
  studioMode,
  onChangeMode,
  report,
  serverVerifiedReport,
  onFocusTask,
  env,
  isSignedIn,
  submissionNote,
  onSubmissionNoteChange,
  submitting,
  onSubmitAssignment,
}: GuidedTasksPaneProps) {
  const activeModeMeta = MODE_LABELS.find((m) => m.id === studioMode) ?? MODE_LABELS[0];

  return (
    <aside
      aria-label="Guided tasks and assessment feedback"
      className="w-full lg:w-72 xl:w-80 bg-[#17171A] border-t lg:border-t-0 lg:border-l border-[#2C2C33] p-4 overflow-y-auto space-y-4 shrink-0"
    >
      {/* Learning Mode Switcher */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#C9964B]">
          <Compass className="w-3.5 h-3.5" />
          <span>Studio Mode</span>
        </div>
        <div className="grid grid-cols-2 gap-1 bg-[#101012] border border-[#2C2C33] rounded-lg p-1 text-[11px]">
          {MODE_LABELS.map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => onChangeMode(mode.id)}
              className={`px-2 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                studioMode === mode.id
                  ? 'bg-[#C9964B] text-[#101012] font-semibold'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[#7A7A85] leading-snug">{activeModeMeta.desc}</p>
      </div>

      {studioMode === 'free' ? (
        <div className="bg-[#121215] border border-[#2C2C33] rounded-lg p-4 space-y-2">
          <p className="text-xs font-semibold text-white">Free Studio Mode Active</p>
          <p className="text-xs text-[#A1A1AA] leading-relaxed">
            Explore patterns, synthesizers, mixer EQ, and multi-bar arrangements freely. Switch back to Guided or
            Practice Mode any time to run assignment checks.
          </p>
        </div>
      ) : (
        <>
          {/* Live Requirement Check with Actionable Diagnostics */}
          <div className="bg-[#121215] border border-[#2C2C33] rounded-lg p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-white">Live Requirement Check</span>
              <span className="font-mono text-[#C9964B] tabular-nums">
                {report.passedCount}/{report.totalCount} ({report.percent}%)
              </span>
            </div>
            <div className="h-1.5 bg-[#26262C] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C9964B] transition-all duration-300"
                style={{ width: `${report.percent}%` }}
              />
            </div>
            <p className="text-[11px] text-[#A1A1AA] leading-snug">{report.summary}</p>
            <ul className="space-y-2 pt-1">
              {report.checks.map((check) => (
                <li key={check.id}>
                  <button
                    type="button"
                    onClick={() => onFocusTask(check)}
                    className={`w-full text-left flex items-start gap-2 p-2 rounded-md border transition-colors cursor-pointer ${
                      check.done
                        ? 'bg-[#131916] border-emerald-900/50'
                        : 'bg-[#18181D] border-[#2C2C33] hover:border-[#C9964B]/60'
                    }`}
                  >
                    {check.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-[#7A7A85] mt-0.5 shrink-0" />
                    )}
                    <span className="min-w-0">
                      <span
                        className={`block text-xs leading-snug ${
                          check.done ? 'text-[#A1A1AA] line-through' : 'text-[#F4F4F5]'
                        }`}
                      >
                        {check.label}
                      </span>
                      {studioMode !== 'assessment' && (
                        <span
                          className={`block text-[10px] mt-0.5 leading-snug ${
                            check.done ? 'text-emerald-400/80' : 'text-[#E3C08D]'
                          }`}
                        >
                          {check.feedback}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {studioMode === 'guided' && assignment.hints.length > 0 && (
            <div className="bg-[#1F1B15] border border-[#423624] rounded-lg p-3.5 space-y-1.5">
              <h3 className="text-xs font-semibold text-[#C9964B]">Guided Hints</h3>
              {assignment.hints.map((h, i) => (
                <p key={i} className="text-xs text-[#D4C7B0] leading-relaxed">
                  — {h}
                </p>
              ))}
            </div>
          )}

          {studioMode === 'assessment' && (
            <p className="text-xs text-[#A1A1AA] bg-[#121215] border border-[#2C2C33] rounded-lg p-3">
              Assessment Mode hides diagnostic hints so you can complete the exercise independently.
            </p>
          )}
        </>
      )}

      {serverVerifiedReport && (
        <div className="bg-[#131B16] border border-emerald-700/50 rounded-lg p-3 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Server Check Recorded</span>
          </div>
          <p className="text-[11px] text-emerald-100/85 leading-snug">
            {serverVerifiedReport.summary}
          </p>
        </div>
      )}

      {assignment.checklist.length > 0 && (
        <div className="bg-[#121215] border border-[#2C2C33] rounded-lg p-3 space-y-1.5">
          <p className="text-xs font-semibold text-white">Required Outcome</p>
          <ul className="space-y-1 text-[11px] text-[#A1A1AA] leading-relaxed">
            {assignment.checklist.map((item, i) => (
              <li key={i}>— {item}</li>
            ))}
          </ul>
        </div>
      )}

      {env === 'student' && isSignedIn && (
        <div className="pt-3 border-t border-[#2C2C33] space-y-2.5">
          <textarea
            rows={3}
            value={submissionNote}
            onChange={(e) => onSubmissionNoteChange(e.target.value)}
            maxLength={2000}
            placeholder={assignment.submissionPrompt}
            className="w-full px-3 py-2 bg-[#101012] border border-[#2C2C33] rounded-lg text-xs text-white placeholder-[#7A7A85] resize-none focus:border-[#C9964B] outline-none"
          />
          <button
            type="button"
            onClick={onSubmitAssignment}
            disabled={submitting}
            className="w-full py-2.5 bg-[#C9964B] text-[#101012] text-xs font-semibold rounded-lg hover:bg-[#DEAB62] disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? 'Validating & Submitting...' : 'Submit Practical'}
          </button>
        </div>
      )}
    </aside>
  );
}
