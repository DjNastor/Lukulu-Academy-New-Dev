import { Copy, Plus, Trash2, Upload } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import type { DawPattern, DawTrack, DawTrackType } from '../../types/academy';

interface ChannelRackViewProps {
  tracks: DawTrack[];
  patterns: DawPattern[];
  activePatternId: string;
  onSelectPattern: (id: string) => void;
  onDuplicatePattern: () => void;
  onAddPattern: () => void;
  patternLength: 16 | 32;
  onChangePatternLength: (len: 16 | 32) => void;
  swing: number;
  onChangeSwing: (swing: number) => void;
  newChannelType: DawTrackType;
  onChangeNewChannelType: (type: DawTrackType) => void;
  onAddChannel: () => void;
  onRemoveChannel: (trackId: string) => void;
  onUpdateTrack: (trackId: string, patch: Partial<DawTrack>) => void;
  onToggleStep: (trackId: string, stepIndex: number) => void;
  onUploadSample: (trackId: string, file?: File) => void;
  onOpenMelodicTrack: (trackId: string) => void;
  isPlaying: boolean;
  currentStep: number;
  highlightedControlId?: string | null;
}

export function ChannelRackView({
  tracks,
  patterns,
  activePatternId,
  onSelectPattern,
  onDuplicatePattern,
  onAddPattern,
  patternLength,
  onChangePatternLength,
  swing,
  onChangeSwing,
  newChannelType,
  onChangeNewChannelType,
  onAddChannel,
  onRemoveChannel,
  onUpdateTrack,
  onToggleStep,
  onUploadSample,
  onOpenMelodicTrack,
  isPlaying,
  currentStep,
  highlightedControlId,
}: ChannelRackViewProps) {
  return (
    <div className="space-y-3 min-w-[760px]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-base font-semibold">Channel Rack &amp; Step Sequencer</h2>
          {/* Multi-Pattern Selector */}
          <div className="inline-flex items-center bg-[#17171A] border border-[#2C2C33] rounded-md p-0.5 text-[11px] gap-0.5">
            {patterns.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPattern(p.id)}
                className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                  p.id === activePatternId
                    ? 'bg-[#C9964B] text-[#101012] font-semibold'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
                title={p.name}
              >
                Pat {idx + 1}
              </button>
            ))}
            <button
              type="button"
              onClick={onDuplicatePattern}
              className="px-1.5 py-0.5 text-[#A1A1AA] hover:text-[#C9964B] cursor-pointer"
              title="Duplicate current pattern"
              aria-label="Duplicate pattern"
            >
              <Copy className="w-3 h-3" />
            </button>
            {patterns.length < 6 && (
              <button
                type="button"
                onClick={onAddPattern}
                className="px-1.5 py-0.5 text-[#A1A1AA] hover:text-[#C9964B] cursor-pointer"
                title="Add blank pattern"
                aria-label="Add pattern"
              >
                <Plus className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="inline-flex bg-[#17171A] border border-[#2C2C33] rounded-md p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => onChangePatternLength(16)}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                patternLength === 16 ? 'bg-[#2A2216] text-[#C9964B] font-semibold' : 'text-[#A1A1AA]'
              }`}
            >
              16 Steps
            </button>
            <button
              type="button"
              onClick={() => onChangePatternLength(32)}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                patternLength === 32 ? 'bg-[#2A2216] text-[#C9964B] font-semibold' : 'text-[#A1A1AA]'
              }`}
            >
              32 Steps
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
            <span>Swing</span>
            <input
              type="range"
              min={0}
              max={40}
              value={swing}
              onChange={(e) => onChangeSwing(Number(e.target.value))}
              className="studio-slider w-14"
              aria-label="Swing amount"
            />
            <span className="font-mono tabular-nums w-8">{swing}%</span>
          </div>
          <select
            value={newChannelType}
            onChange={(e) => onChangeNewChannelType(e.target.value as DawTrackType)}
            className="px-2 py-1 bg-[#17171A] border border-[#2C2C33] rounded text-xs text-white"
            aria-label="New channel type"
          >
            <option value="kick">Kick</option>
            <option value="snare">Snare</option>
            <option value="clap">Clap</option>
            <option value="hat">Closed Hat</option>
            <option value="openhat">Open Hat</option>
            <option value="perc">Percussion</option>
            <option value="bass">Bass Synth</option>
            <option value="chord">Chord Synth</option>
            <option value="lead">Lead Synth</option>
            <option value="sample">Custom Sample</option>
          </select>
          <button
            type="button"
            onClick={onAddChannel}
            className="px-2.5 py-1 bg-[#C9964B] text-[#101012] rounded text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>

      <div className="bg-[#151518] border border-[#2C2C33] rounded-xl p-4 space-y-2.5 overflow-x-auto">
        {tracks.map((track) => {
          const isMelodic = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';
          const isSpotlight = highlightedControlId === `rack-${track.type}`;
          return (
            <div
              key={track.id}
              data-control-id={`rack-${track.type}`}
              className={`flex items-center gap-3 rounded-lg transition-all ${
                isSpotlight ? 'ring-2 ring-[#C9964B] ring-offset-2 ring-offset-[#151518] bg-[#1E1A13] p-1 -m-1' : ''
              }`}
            >
              <div className="w-56 shrink-0 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                  className={`w-6 h-6 text-[10px] font-mono rounded border cursor-pointer ${
                    track.muted ? 'bg-[#331B1B] border-red-500/60 text-red-400' : 'bg-[#1F1F24] border-[#2C2C33] text-[#A1A1AA]'
                  }`}
                  title="Mute"
                  aria-label={`Mute ${track.name}`}
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                  className={`w-6 h-6 text-[10px] font-mono rounded border cursor-pointer ${
                    track.solo ? 'bg-[#2A2216] border-[#C9964B] text-[#C9964B]' : 'bg-[#1F1F24] border-[#2C2C33] text-[#A1A1AA]'
                  }`}
                  title="Solo"
                  aria-label={`Solo ${track.name}`}
                >
                  S
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.triggerTrackHit(
                      track,
                      track.type === 'bass' ? 45 : track.type === 'chord' ? 57 : 69,
                      0.85
                    );
                    if (isMelodic) onOpenMelodicTrack(track.id);
                  }}
                  className="flex-1 text-left px-2.5 py-1.5 bg-[#1F1F24] border border-[#2C2C33] hover:border-[#C9964B]/60 rounded-md text-xs font-medium truncate cursor-pointer"
                  title={isMelodic ? 'Audition & edit in Piano Roll' : 'Audition channel'}
                >
                  {track.name}
                  {track.customSampleName ? ' *' : ''}
                </button>
                <label className="p-1.5 text-[#7A7A85] hover:text-[#C9964B] cursor-pointer" title="Load custom WAV/MP3 sample">
                  <Upload className="w-3.5 h-3.5" />
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => onUploadSample(track.id, e.target.files?.[0])}
                  />
                </label>
                {tracks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveChannel(track.id)}
                    className="p-1 text-[#5A5A65] hover:text-red-400 cursor-pointer"
                    title="Delete channel"
                    aria-label={`Remove ${track.name}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div
                className={`flex-1 grid gap-1 ${
                  patternLength === 32 ? 'min-w-[920px] grid-cols-16 sm:grid-cols-32' : 'grid-cols-16'
                }`}
              >
                {Array.from({ length: patternLength }, (_, idx) => {
                  const active = Boolean(track.steps[idx]);
                  const isBeatStart = idx % 4 === 0;
                  const isCurrent = isPlaying && currentStep === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onToggleStep(track.id, idx)}
                      aria-label={`${track.name} step ${idx + 1}${active ? ' active' : ''}`}
                      className={`h-8 rounded border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#C9964B] border-[#DEAB62]'
                          : isBeatStart
                          ? 'bg-[#222229] border-[#383842] hover:border-[#C9964B]/60'
                          : 'bg-[#17171B] border-[#26262C] hover:border-[#C9964B]/40'
                      } ${isCurrent ? 'ring-2 ring-white' : ''}`}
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
