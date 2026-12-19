import { Copy } from 'lucide-react';
import type { DawPattern, DawTrack, PlaylistBlock } from '../../types/academy';

interface PlaylistViewProps {
  tracks: DawTrack[];
  patterns: DawPattern[];
  playlist: PlaylistBlock[];
  selectedClipId: string | null;
  currentBar: number;
  onJumpToBar: (bar: number) => void;
  onCellClick: (trackId: string, barIdx: number) => void;
  onModifyClip: (action: 'left' | 'right' | 'shorter' | 'longer' | 'duplicate' | 'delete') => void;
  onAssignClipPattern: (clipId: string, patternId: string) => void;
  onSwitchToSong: () => void;
}

export function PlaylistView({
  tracks,
  patterns,
  playlist,
  selectedClipId,
  currentBar,
  onJumpToBar,
  onCellClick,
  onModifyClip,
  onAssignClipPattern,
  onSwitchToSong,
}: PlaylistViewProps) {
  const selectedClip = playlist.find((b) => b.id === selectedClipId) || null;

  return (
    <div className="space-y-4 min-w-[700px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold">Playlist &amp; 8-Bar Arrangement</h2>
          <p className="text-xs text-[#7A7A85]">
            Place clips across bars 1–8 and assign independent patterns (Pat 1, Pat 2, Pat 3...) to build song sections.
          </p>
        </div>
        <button
          type="button"
          onClick={onSwitchToSong}
          className="px-3 py-1.5 text-xs font-medium text-[#C9964B] border border-[#C9964B]/50 rounded-md cursor-pointer"
        >
          Switch to Song Playback
        </button>
      </div>

      {selectedClip && (
        <div className="bg-[#17171A] border border-[#C9964B]/50 rounded-lg px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-mono text-[#C9964B]">
            Clip: {selectedClip.label} · Bars {selectedClip.barStart + 1}–
            {selectedClip.barStart + selectedClip.barLength}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedClip.patternId || patterns[0]?.id || 'pat-1'}
              onChange={(e) => onAssignClipPattern(selectedClip.id, e.target.value)}
              className="px-2 py-1 bg-[#101012] border border-[#35353C] rounded text-xs text-white"
              aria-label="Assign pattern to clip"
            >
              {patterns.map((p, idx) => (
                <option key={p.id} value={p.id}>
                  Pat {idx + 1}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onModifyClip('left')}
              className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer"
            >
              Move ←
            </button>
            <button
              type="button"
              onClick={() => onModifyClip('right')}
              className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer"
            >
              Move →
            </button>
            <button
              type="button"
              onClick={() => onModifyClip('shorter')}
              className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer"
            >
              - Len
            </button>
            <button
              type="button"
              onClick={() => onModifyClip('longer')}
              className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded cursor-pointer"
            >
              + Len
            </button>
            <button
              type="button"
              onClick={() => onModifyClip('duplicate')}
              className="px-2 py-1 bg-[#1F1F24] border border-[#2C2C33] rounded inline-flex items-center gap-1 cursor-pointer"
            >
              <Copy className="w-3 h-3" /> Dup
            </button>
            <button
              type="button"
              onClick={() => onModifyClip('delete')}
              className="px-2 py-1 text-red-400 border border-[#2C2C33] rounded cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      <div className="bg-[#151518] border border-[#2C2C33] rounded-xl p-4">
        <div className="flex items-center mb-2 pl-40">
          <div className="flex-1 grid grid-cols-8 gap-1.5">
            {Array.from({ length: 8 }, (_, b) => (
              <button
                key={b}
                type="button"
                onClick={() => onJumpToBar(b)}
                className={`text-center font-mono text-[11px] py-1 rounded cursor-pointer ${
                  currentBar === b
                    ? 'bg-[#C9964B] text-[#101012] font-semibold'
                    : 'text-[#7A7A85] hover:bg-[#1F1F24]'
                }`}
                title={`Jump playhead to Bar ${b + 1}`}
              >
                Bar {b + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          {tracks.map((track) => (
            <div key={track.id} className="flex items-center gap-3">
              <div className="w-36 shrink-0 text-xs font-medium text-[#E4E4E7] truncate">
                {track.name}
              </div>
              <div className="flex-1 grid grid-cols-8 gap-1.5">
                {Array.from({ length: 8 }, (_, barIdx) => {
                  const hit = playlist.find(
                    (blk) =>
                      blk.trackId === track.id &&
                      barIdx >= blk.barStart &&
                      barIdx < blk.barStart + blk.barLength
                  );
                  const isSel = hit && hit.id === selectedClipId;
                  const patIdx = hit
                    ? Math.max(0, patterns.findIndex((p) => p.id === hit.patternId)) + 1
                    : 0;
                  return (
                    <button
                      key={barIdx}
                      type="button"
                      onClick={() => onCellClick(track.id, barIdx)}
                      aria-label={`${track.name} bar ${barIdx + 1}`}
                      className={`h-9 rounded border text-[10px] font-mono transition-colors cursor-pointer ${
                        hit
                          ? isSel
                            ? 'bg-[#C9964B] border-white text-[#101012] font-semibold'
                            : patIdx === 2
                            ? 'bg-[#21262D] border-[#5D87B8]/80 text-[#9FC3EA]'
                            : patIdx >= 3
                            ? 'bg-[#251E2B] border-[#9A72B8]/80 text-[#D0B3EA]'
                            : 'bg-[#2B2318] border-[#C9964B]/80 text-[#E5C287]'
                          : 'bg-[#1A1A1F] border-[#26262D] hover:border-[#45454F]'
                      }`}
                    >
                      {hit ? (barIdx === hit.barStart ? `P${patIdx}` : '—') : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
