import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo } from 'react';
import { audioEngine } from '../../lib/audioEngine';
import { makeSafeId } from '../../lib/firebase';
import type { DawTrack, PianoRollNote } from '../../types/academy';
import { midiLabel, SCALES } from './dawConstants';

interface PianoRollViewProps {
  tracks: DawTrack[];
  notes: PianoRollNote[];
  selectedTrackId: string;
  onSelectTrack: (trackId: string) => void;
  selectedNoteId: string | null;
  onSelectNote: (noteId: string | null) => void;
  selectedScale: string;
  onChangeScale: (scale: string) => void;
  onToggleNote: (pitch: number, step: number) => void;
  onUpdateSelectedNote: (patch: Partial<PianoRollNote>) => void;
  onDeleteSelectedNote: () => void;
  onStampChord: (chordLabel: string, notesToAdd: PianoRollNote[], root: number, stepPos: number) => void;
  onClearTrackNotes: () => void;
  isPlaying: boolean;
  currentStep: number;
}

export function PianoRollView({
  tracks,
  notes,
  selectedTrackId,
  onSelectTrack,
  selectedNoteId,
  onSelectNote,
  selectedScale,
  onChangeScale,
  onToggleNote,
  onUpdateSelectedNote,
  onDeleteSelectedNote,
  onStampChord,
  onClearTrackNotes,
  isPlaying,
  currentStep,
}: PianoRollViewProps) {
  const melodicTracks = useMemo(
    () => tracks.filter((t) => t.type === 'bass' || t.type === 'chord' || t.type === 'lead'),
    [tracks]
  );

  const activeTrack =
    melodicTracks.find((t) => t.id === selectedTrackId) ?? melodicTracks[0] ?? tracks[0];

  // FIX: Resolve octave range from track.type rather than hardcoded track ID
  const pianoRange = useMemo(() => {
    if (activeTrack?.type === 'bass') return Array.from({ length: 13 }, (_, i) => 55 - i);
    if (activeTrack?.type === 'chord') return Array.from({ length: 13 }, (_, i) => 67 - i);
    return Array.from({ length: 13 }, (_, i) => 79 - i);
  }, [activeTrack?.type]);

  const selectedNote = notes.find((n) => n.id === selectedNoteId) || null;
  const activeTrackId = activeTrack?.id ?? selectedTrackId;

  return (
    <div className="space-y-4 min-w-[760px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-display text-base font-semibold mr-2">Piano Roll</h2>
          {melodicTracks.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onSelectTrack(t.id);
                onSelectNote(null);
              }}
              className={`px-3 py-1 text-xs font-medium rounded-md border cursor-pointer ${
                activeTrackId === t.id
                  ? 'bg-[#2A2216] border-[#C9964B] text-[#C9964B]'
                  : 'bg-[#17171A] border-[#2C2C33] text-[#A1A1AA]'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label className="text-[#7A7A85]">Scale:</label>
          <select
            value={selectedScale}
            onChange={(e) => onChangeScale(e.target.value)}
            className="px-2 py-1 bg-[#17171A] border border-[#2C2C33] rounded text-xs"
            aria-label="Scale highlight"
          >
            <option value="all">Chromatic (All)</option>
            <option value="amin">A Minor</option>
            <option value="cmaj">C Major</option>
            <option value="dmin">D Minor</option>
            <option value="fmin">F Minor</option>
            <option value="gmin">G Minor</option>
          </select>
          <div className="hidden md:flex items-center gap-1">
            <span className="text-[#7A7A85] mr-0.5">Stamp:</span>
            {[
              { label: 'Maj', intervals: [0, 4, 7] },
              { label: 'Min', intervals: [0, 3, 7] },
              { label: 'm7', intervals: [0, 3, 7, 10] },
            ].map((chord) => (
              <button
                key={chord.label}
                type="button"
                onClick={() => {
                  const defaultRoot = activeTrack?.type === 'bass' ? 45 : activeTrack?.type === 'lead' ? 69 : 57;
                  const root = selectedNote ? selectedNote.pitch : defaultRoot;
                  const stepPos = selectedNote ? selectedNote.step : 0;
                  const stamped: PianoRollNote[] = chord.intervals.map((semis) => ({
                    id: makeSafeId('note'),
                    trackId: activeTrackId,
                    pitch: Math.min(76, root + semis),
                    step: stepPos,
                    length: 4,
                    velocity: 0.78,
                  }));
                  onStampChord(chord.label, stamped, root, stepPos);
                }}
                className="px-2 py-1 text-[#E4E4E7] bg-[#1F1F24] hover:text-[#C9964B] border border-[#2C2C33] rounded cursor-pointer"
                title={`Stamp ${chord.label} chord at selected note or root`}
              >
                +{chord.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClearTrackNotes}
            className="px-2.5 py-1 text-[#A1A1AA] hover:text-red-400 border border-[#2C2C33] rounded cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      {selectedNote && (
        <div className="bg-[#17171A] border border-[#C9964B]/50 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="font-mono text-[#C9964B]">
            Note {midiLabel(selectedNote.pitch)} · Step {selectedNote.step + 1} · Len {selectedNote.length}
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onUpdateSelectedNote({ step: Math.max(0, selectedNote.step - 1) })}
                className="p-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer"
                title="Move left"
                aria-label="Move note left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onUpdateSelectedNote({ step: Math.min(15, selectedNote.step + 1) })}
                className="p-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer"
                title="Move right"
                aria-label="Move note right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <label className="flex items-center gap-1.5">
              <span className="text-[#7A7A85]">Len</span>
              <input
                type="range"
                min={1}
                max={8}
                value={selectedNote.length}
                onChange={(e) => onUpdateSelectedNote({ length: Number(e.target.value) })}
                className="studio-slider w-16"
              />
            </label>
            <label className="flex items-center gap-1.5">
              <span className="text-[#7A7A85]">Vel</span>
              <input
                type="range"
                min={20}
                max={100}
                value={Math.round(selectedNote.velocity * 100)}
                onChange={(e) => onUpdateSelectedNote({ velocity: Number(e.target.value) / 100 })}
                className="studio-slider w-16"
              />
              <span className="font-mono tabular-nums">{Math.round(selectedNote.velocity * 100)}%</span>
            </label>
            <button type="button" onClick={onDeleteSelectedNote} className="text-red-400 hover:underline cursor-pointer">
              Delete
            </button>
          </div>
        </div>
      )}

      <div className="bg-[#151518] border border-[#2C2C33] rounded-xl overflow-hidden">
        {pianoRange.map((midi) => {
          const label = midiLabel(midi);
          const isBlackKey = label.includes('#');
          const inScale = SCALES[selectedScale]?.includes(midi % 12) ?? true;
          return (
            <div key={midi} className="flex border-b border-[#202026] last:border-b-0">
              <button
                type="button"
                onClick={() => {
                  if (activeTrack) audioEngine.triggerTrackHit(activeTrack, midi, 0.85, 0.4);
                }}
                className={`w-16 shrink-0 px-2.5 py-2 text-left font-mono text-[11px] border-r border-[#2C2C33] cursor-pointer ${
                  isBlackKey
                    ? 'bg-[#0E0E10] text-[#7A7A85]'
                    : inScale
                    ? 'bg-[#1D1B17] text-[#E6C591]'
                    : 'bg-[#17171A] text-[#A1A1AA]'
                }`}
              >
                {label}
              </button>
              <div className="flex-1 grid grid-cols-16">
                {Array.from({ length: 16 }, (_, stepIdx) => {
                  const noteHere = notes.find(
                    (n) => n.trackId === activeTrackId && n.pitch === midi && n.step === stepIdx
                  );
                  const isCurrent = isPlaying && currentStep === stepIdx;
                  return (
                    <button
                      key={stepIdx}
                      type="button"
                      onClick={() => onToggleNote(midi, stepIdx)}
                      aria-label={`${label} step ${stepIdx + 1}${noteHere ? ' active' : ''}`}
                      className={`h-8 border-r border-[#1F1F25] last:border-r-0 transition-colors cursor-pointer ${
                        noteHere
                          ? noteHere.id === selectedNoteId
                            ? 'bg-[#E5B869] ring-1 ring-inset ring-white'
                            : 'bg-[#C9964B] hover:bg-[#DEAB62]'
                          : inScale
                          ? stepIdx % 4 === 0
                            ? 'bg-[#1E1C18] hover:bg-[#2A2620]'
                            : 'bg-[#181715] hover:bg-[#25221D]'
                          : 'bg-[#111114] hover:bg-[#1B1B20]'
                      } ${isCurrent ? 'ring-1 ring-inset ring-white/80' : ''}`}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
