import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { audioEngine } from '../../lib/audioEngine';
import type { DawTrack } from '../../types/academy';

interface MixerViewProps {
  tracks: DawTrack[];
  masterVolume: number;
  isPlaying: boolean;
  onUpdateTrack: (trackId: string, patch: Partial<DawTrack>) => void;
  onChangeMasterVolume: (vol: number) => void;
  onSynthTweak?: () => void;
}

export function MixerView({
  tracks,
  masterVolume,
  isPlaying,
  onUpdateTrack,
  onChangeMasterVolume,
  onSynthTweak,
}: MixerViewProps) {
  const [masterMeter, setMasterMeter] = useState({ peak: 0, rms: 0, clipping: false });
  const [channelMeters, setChannelMeters] = useState<Record<string, number>>({});

  useEffect(() => {
    let rafId = 0;
    const sampleMeters = () => {
      setMasterMeter(audioEngine.getMasterLevel());
      const next: Record<string, number> = {};
      tracks.forEach((t) => {
        next[t.id] = audioEngine.getTrackLevel(t.id);
      });
      setChannelMeters(next);
      rafId = window.requestAnimationFrame(sampleMeters);
    };
    if (isPlaying || tracks.some((t) => audioEngine.getTrackLevel(t.id) > 0.01)) {
      rafId = window.requestAnimationFrame(sampleMeters);
    } else {
      // One gentle poll loop so individual channel auditions also light meters
      const id = window.setInterval(() => {
        const hasAny = tracks.some((t) => audioEngine.getTrackLevel(t.id) > 0.01);
        const m = audioEngine.getMasterLevel();
        if (hasAny || m.peak > 0.01) {
          setMasterMeter(m);
          const next: Record<string, number> = {};
          tracks.forEach((t) => {
            next[t.id] = audioEngine.getTrackLevel(t.id);
          });
          setChannelMeters(next);
        }
      }, 120);
      return () => window.clearInterval(id);
    }
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, tracks]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-base font-semibold">
          Mixer, 3-Band EQ, Live Meters &amp; Synth Lab
        </h2>
        <p className="text-xs text-[#7A7A85]">
          Real Web Audio processing: 3-band EQ (220 Hz · 1.2 kHz · 4.2 kHz), sends, filter cutoff/resonance, and ADSR envelopes.
        </p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
        {tracks.map((track) => {
          const isSynth = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';
          const level = Math.round((channelMeters[track.id] ?? 0) * 100);
          return (
            <div
              key={track.id}
              className="bg-[#151518] border border-[#2C2C33] rounded-xl p-3.5 space-y-2.5 text-[11px]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold truncate">{track.name}</p>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => onUpdateTrack(track.id, { muted: !track.muted })}
                    className={`px-1.5 py-0.5 rounded font-mono text-[10px] border cursor-pointer ${
                      track.muted ? 'border-red-500 text-red-400' : 'border-[#2C2C33] text-[#7A7A85]'
                    }`}
                  >
                    M
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateTrack(track.id, { solo: !track.solo })}
                    className={`px-1.5 py-0.5 rounded font-mono text-[10px] border cursor-pointer ${
                      track.solo ? 'border-[#C9964B] text-[#C9964B]' : 'border-[#2C2C33] text-[#7A7A85]'
                    }`}
                  >
                    S
                  </button>
                </div>
              </div>

              {/* Per-channel live level bar */}
              <div className="h-1.5 bg-[#0D0D10] rounded-full overflow-hidden" aria-label={`${track.name} meter`}>
                <div
                  className={`h-full transition-[width] duration-75 ${
                    level >= 90 ? 'bg-red-400' : level >= 70 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, level)}%` }}
                />
              </div>

              <label className="block">
                <span className="flex justify-between text-[#A1A1AA] mb-0.5">
                  <span>Volume</span>
                  <span className="font-mono tabular-nums">{Math.round(track.volume * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(track.volume * 100)}
                  onChange={(e) => onUpdateTrack(track.id, { volume: Number(e.target.value) / 100 })}
                  className="studio-slider w-full"
                />
              </label>
              <label className="block">
                <span className="flex justify-between text-[#7A7A85] mb-0.5">
                  <span>Pan</span>
                  <span className="font-mono tabular-nums">{Math.round(track.pan * 100)}</span>
                </span>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={Math.round(track.pan * 100)}
                  onChange={(e) => onUpdateTrack(track.id, { pan: Number(e.target.value) / 100 })}
                  className="studio-slider w-full"
                />
              </label>

              <div className="pt-2 border-t border-[#26262C] space-y-1.5">
                <label className="block">
                  <span className="flex justify-between text-[#7A7A85]">
                    <span>EQ Low</span>
                    <span className="font-mono tabular-nums">{track.eqLow ?? 0} dB</span>
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    value={track.eqLow ?? 0}
                    onChange={(e) => onUpdateTrack(track.id, { eqLow: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-[#7A7A85]">
                    <span>EQ Mid</span>
                    <span className="font-mono tabular-nums">{track.eqMid ?? 0} dB</span>
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    value={track.eqMid ?? 0}
                    onChange={(e) => onUpdateTrack(track.id, { eqMid: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </label>
                <label className="block">
                  <span className="flex justify-between text-[#7A7A85]">
                    <span>EQ High</span>
                    <span className="font-mono tabular-nums">{track.eqHigh ?? 0} dB</span>
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    value={track.eqHigh ?? 0}
                    onChange={(e) => onUpdateTrack(track.id, { eqHigh: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </label>
              </div>

              <div className="pt-2 border-t border-[#26262C] grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[#7A7A85] block">Rev {Math.round(track.reverb * 100)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(track.reverb * 100)}
                    onChange={(e) => onUpdateTrack(track.id, { reverb: Number(e.target.value) / 100 })}
                    className="studio-slider w-full"
                  />
                </label>
                <label className="block">
                  <span className="text-[#7A7A85] block">Dly {Math.round(track.delay * 100)}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(track.delay * 100)}
                    onChange={(e) => onUpdateTrack(track.id, { delay: Number(e.target.value) / 100 })}
                    className="studio-slider w-full"
                  />
                </label>
              </div>

              {/* Synth Envelope & Filter Controls (M06 Sound Design) */}
              {isSynth && (
                <div className="pt-2 border-t border-[#26262C] space-y-1.5">
                  <p className="text-[10px] font-semibold text-[#C9964B]">Synth Lab</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[#7A7A85] block">Cut {Math.round(track.cutoff * 100)}%</span>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={Math.round(track.cutoff * 100)}
                        onChange={(e) => {
                          onUpdateTrack(track.id, { cutoff: Number(e.target.value) / 100 });
                          onSynthTweak?.();
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[#7A7A85] block">Res {(track.resonance ?? 1.4).toFixed(1)}</span>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={Math.round((track.resonance ?? 1.4) * 10)}
                        onChange={(e) => {
                          onUpdateTrack(track.id, { resonance: Number(e.target.value) / 10 });
                          onSynthTweak?.();
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[#7A7A85] block">Atk {Math.round((track.attack ?? 0.012) * 1000)}ms</span>
                      <input
                        type="range"
                        min={5}
                        max={400}
                        value={Math.round((track.attack ?? 0.012) * 1000)}
                        onChange={(e) => {
                          onUpdateTrack(track.id, { attack: Number(e.target.value) / 1000 });
                          onSynthTweak?.();
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[#7A7A85] block">Rel {Math.round((track.release ?? 0.22) * 1000)}ms</span>
                      <input
                        type="range"
                        min={50}
                        max={1000}
                        value={Math.round((track.release ?? 0.22) * 1000)}
                        onChange={(e) => {
                          onUpdateTrack(track.id, { release: Number(e.target.value) / 1000 });
                          onSynthTweak?.();
                        }}
                        className="studio-slider w-full"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Master Bus with Real AnalyserNode Metering */}
        <div className="bg-[#1B1813] border border-[#C9964B]/50 rounded-xl p-3.5 flex flex-col justify-between gap-3 text-[11px]">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-[#C9964B]" />
                <p className="text-xs font-semibold text-[#C9964B]">Master Bus</p>
              </div>
              {masterMeter.clipping && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-red-500/20 text-red-400 border border-red-500/40">
                  CLIP
                </span>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-mono text-[#A1A1AA]">
                <span>Peak</span>
                <span>{Math.round(masterMeter.peak * 100)}%</span>
              </div>
              <div className="h-2.5 bg-[#0D0D10] rounded-full overflow-hidden border border-[#2C2C33]">
                <div
                  className={`h-full transition-[width] duration-75 ${
                    masterMeter.clipping
                      ? 'bg-red-500'
                      : masterMeter.peak >= 0.78
                      ? 'bg-amber-400'
                      : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.round(masterMeter.peak * 100))}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-[#7A7A85]">
                <span>RMS</span>
                <span>{Math.round(masterMeter.rms * 100)}%</span>
              </div>
              <div className="h-1.5 bg-[#0D0D10] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C9964B] transition-[width] duration-75"
                  style={{ width: `${Math.min(100, Math.round(masterMeter.rms * 100))}%` }}
                />
              </div>
            </div>

            <label className="block">
              <span className="flex justify-between text-[#E4E4E7] mb-1">
                <span>Output</span>
                <span className="font-mono tabular-nums">{Math.round(masterVolume * 100)}%</span>
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(masterVolume * 100)}
                onChange={(e) => onChangeMasterVolume(Number(e.target.value) / 100)}
                className="studio-slider w-full"
              />
            </label>
          </div>
          <p className="text-[10px] text-[#A1A1AA] leading-snug">
            Compressor active. WAV export renders full 3-band EQ, reverb, and tempo-synced delay at 16-bit 44.1 kHz.
          </p>
        </div>
      </div>
    </div>
  );
}
