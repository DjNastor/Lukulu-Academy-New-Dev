export const NOTE_LABELS: Record<number, string> = {
  0: 'C', 1: 'C#', 2: 'D', 3: 'D#', 4: 'E', 5: 'F',
  6: 'F#', 7: 'G', 8: 'G#', 9: 'A', 10: 'A#', 11: 'B',
};

export const SCALES: Record<string, number[]> = {
  all: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  amin: [9, 11, 0, 2, 4, 5, 7],
  cmaj: [0, 2, 4, 5, 7, 9, 11],
  dmin: [2, 4, 5, 7, 9, 10, 0],
  fmin: [5, 7, 8, 10, 0, 1, 3],
  gmin: [7, 9, 10, 0, 2, 3, 5],
};

export function midiLabel(midi: number): string {
  const octave = Math.floor(midi / 12) - 1;
  return `${NOTE_LABELS[midi % 12]}${octave}`;
}

export const FL_SHORTCUTS_LIST = [
  { key: 'Space', desc: 'Start / Stop Playback' },
  { key: 'F5', desc: 'Open Playlist (Arrangement)' },
  { key: 'F6', desc: 'Open Channel Rack / Step Sequencer' },
  { key: 'F7', desc: 'Open Piano Roll' },
  { key: 'F8', desc: 'Open Sample Browser' },
  { key: 'F9', desc: 'Open Mixer, EQ & Synth Lab' },
  { key: 'L', desc: 'Toggle Pattern / Song Mode' },
  { key: 'Ctrl/Cmd + Z', desc: 'Undo Edit' },
  { key: 'Ctrl/Cmd + Shift + Z', desc: 'Redo Edit' },
  { key: 'Ctrl/Cmd + M', desc: 'Toggle Metronome Click' },
  { key: 'Ctrl/Cmd + S', desc: 'Save Project' },
  { key: 'Ctrl/Cmd + R', desc: 'Export Stereo WAV (Full FX)' },
];
