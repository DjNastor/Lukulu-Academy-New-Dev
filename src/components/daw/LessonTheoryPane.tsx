import { BookOpen, FileText, Headphones, Play } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import type { PracticalAssignment } from '../../types/academy';
import type { BridgeAudioExample } from '../../types/learningBridge';

interface LessonTheoryPaneProps {
  assignment: PracticalAssignment;
  bpm: number;
  audioExamples: BridgeAudioExample[];
  onOpenTheoryLesson?: () => void;
}

export function LessonTheoryPane({
  assignment,
  bpm,
  audioExamples,
  onOpenTheoryLesson,
}: LessonTheoryPaneProps) {
  return (
    <aside
      aria-label="Lesson theory and audio examples"
      className="w-full lg:w-72 xl:w-80 bg-[#151518] border-b lg:border-b-0 lg:border-r border-[#2C2C33] p-4 overflow-y-auto space-y-5 shrink-0"
    >
      <div>
        <p className="text-[11px] font-semibold text-[#C9964B] mb-1">
          {assignment.moduleCode || 'Lukulu Studio Lab'}
        </p>
        <h2 className="font-display text-base font-semibold leading-snug text-white mb-1.5">
          {assignment.title}
        </h2>
        <p className="text-[11px] text-[#A1A1AA] mb-2">
          {assignment.genre ? `${assignment.genre} · ` : ''}
          {assignment.durationLabel ? `${assignment.durationLabel} · ` : ''}
          Pass mark {assignment.passingScore ?? 70}%
        </p>
        <p className="text-xs text-[#D4D4D8] leading-relaxed">{assignment.objective}</p>
      </div>

      {/* Real Web Audio Example Buttons */}
      {audioExamples.length > 0 && (
        <div className="bg-[#121215] border border-[#2C2C33] rounded-lg p-3 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Headphones className="w-3.5 h-3.5 text-[#C9964B]" />
            <span>Hear Concept Examples</span>
          </div>
          <p className="text-[11px] text-[#7A7A85] leading-snug">
            Tap any example to audition real synthesized audio at {bpm} BPM.
          </p>
          <div className="space-y-1.5">
            {audioExamples.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => audioEngine.playDemoExample(ex.id, bpm)}
                className="w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-md bg-[#1A1A20] border border-[#2C2C33] hover:border-[#C9964B]/70 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-white truncate">{ex.label}</p>
                  <p className="text-[10px] text-[#A1A1AA] leading-snug">{ex.description}</p>
                </div>
                <Play className="w-3.5 h-3.5 text-[#C9964B] shrink-0 mt-0.5 fill-current" />
              </button>
            ))}
          </div>
        </div>
      )}

      {assignment.steps.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-white">Lesson Workflow</p>
          <ol className="space-y-1.5 text-xs text-[#D4D4D8] list-decimal list-inside leading-relaxed">
            {assignment.steps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      <div className="pt-3 border-t border-[#26262C] space-y-2">
        <p className="text-xs font-semibold text-white">Theory Reference</p>
        <p className="text-[11px] text-[#A1A1AA] leading-relaxed">{assignment.theoryReference}</p>
        {onOpenTheoryLesson && (
          <button
            type="button"
            onClick={onOpenTheoryLesson}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C9964B] hover:underline cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Open Full Theory Lesson
          </button>
        )}
      </div>

      <div className="pt-3 border-t border-[#26262C] space-y-1.5">
        <p className="text-[11px] font-semibold text-[#A1A1AA]">Reference PDFs</p>
        <div className="flex flex-col gap-1">
          <a
            href="/assets/aistudio/FL_Studio_Beginner_Workflow_8cbde61c.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] text-[#D4D4D8] hover:text-[#C9964B]"
          >
            <FileText className="w-3 h-3 shrink-0" />
            10-Step Beginner Workflow PDF
          </a>
          <a
            href="/assets/aistudio/fl_studio_shortcuts_98ac8404.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[11px] text-[#D4D4D8] hover:text-[#C9964B]"
          >
            <FileText className="w-3 h-3 shrink-0" />
            FL Studio Shortcuts PDF
          </a>
        </div>
      </div>
    </aside>
  );
}
