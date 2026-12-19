import { describe, expect, it } from 'vitest';
import {
  createDawPreset,
  FLAGSHIP_PROGRAMME,
  getAllAssignments,
  getAllLessons,
  INITIAL_COURSES,
  PRICING_TIERS,
} from '../data/curriculum';
import { encodePcmWav, midiToFreq } from '../lib/audioEngine';
import { normalizePayloadToV2, validateAssignmentPayload } from '../lib/learningBridge';

describe('Audio Engine pure helpers', () => {
  it('computes accurate equal-temperament frequencies from MIDI pitch', () => {
    expect(midiToFreq(69)).toBeCloseTo(440, 4);
    expect(midiToFreq(57)).toBeCloseTo(220, 4);
    expect(midiToFreq(60)).toBeCloseTo(261.6256, 3);
  });

  it('encodes valid stereo 16-bit 44.1 kHz RIFF/WAVE headers and clamps samples', () => {
    const left = new Float32Array([0, 0.5, 1.5, -1.5]);
    const right = new Float32Array([0, -0.5, 0.25, -0.25]);
    const buf = encodePcmWav([left, right], 44100);
    const view = new DataView(buf);
    const readStr = (offset: number, len: number) =>
      String.fromCharCode(...new Uint8Array(buf, offset, len));

    expect(readStr(0, 4)).toBe('RIFF');
    expect(readStr(8, 4)).toBe('WAVE');
    expect(readStr(12, 4)).toBe('fmt ');
    expect(readStr(36, 4)).toBe('data');
    expect(view.getUint16(20, true)).toBe(1); // PCM format
    expect(view.getUint16(22, true)).toBe(2); // Stereo
    expect(view.getUint32(24, true)).toBe(44100);
    expect(view.getUint16(34, true)).toBe(16); // 16-bit
    expect(view.getUint32(40, true)).toBe(4 * 2 * 2); // 4 frames * 2 ch * 2 bytes
    // Clamped +1.5 -> 0x7fff, -1.5 -> -0x8000
    expect(view.getInt16(44 + 8, true)).toBe(0x7fff);
    expect(view.getInt16(44 + 12, true)).toBe(-0x8000);
  });
});

describe('Lukulu Learning Bridge & dynamic diagnostics', () => {
  it('migrates legacy v1 single-pattern payloads cleanly into v2 multi-pattern studio', () => {
    const v1 = createDawPreset('afrohouse_drums').payload;
    expect(v1.patterns).toBeUndefined();
    const v2 = normalizePayloadToV2(v1);
    expect(v2.schemaVersion).toBe(2);
    expect(v2.patterns?.length).toBeGreaterThanOrEqual(3);
    expect(v2.activePatternId).toBe('pat-1');
    expect(v2.playlist.every((b) => Boolean(b.patternId))).toBe(true);
  });

  it('passes M02 Afro House preset when played and saved, and flags missing kick hits', () => {
    const preset = createDawPreset('afrohouse_drums');
    const passing = validateAssignmentPayload('assign-afrohouse-drums', preset.bpm, preset.payload, {
      hasPlayed: true,
      hasSaved: true,
    });
    expect(passing.passed).toBe(true);
    expect(passing.passedCount).toBe(passing.totalCount);

    const brokenPayload = {
      ...preset.payload,
      tracks: preset.payload.tracks.map((t) =>
        t.type === 'kick' ? { ...t, steps: t.steps.map((_, i) => i === 0 || i === 8) } : t
      ),
    };
    const failing = validateAssignmentPayload('assign-afrohouse-drums', 120, brokenPayload, {});
    const kickCheck = failing.checks.find((c) => c.id === 'kick');
    expect(kickCheck?.done).toBe(false);
    expect(kickCheck?.feedback).toContain('5');
    expect(kickCheck?.feedback).toContain('13');
  });

  it('validates M03 melody, M06 sound design, M07 mix headroom, and M08 WAV export rules', () => {
    const midi = createDawPreset('midi_melody');
    const m03 = validateAssignmentPayload('assign-midi-melody', midi.bpm, midi.payload, {
      hasPlayed: true,
      hasSaved: true,
    });
    expect(m03.passed).toBe(true);

    const sound = createDawPreset('sound_design');
    const m06 = validateAssignmentPayload('assign-sound-design', sound.bpm, sound.payload, {
      hasPlayed: true,
      hasSaved: true,
      hasAdjustedSynth: true,
    });
    expect(m06.passed).toBe(true);

    const unmixed = createDawPreset('mix_balance');
    const m07 = validateAssignmentPayload('assign-mix-balance', unmixed.bpm, unmixed.payload, {});
    expect(m07.passed).toBe(false);

    const master = createDawPreset('final_master');
    const m08MissingWav = validateAssignmentPayload('assign-final-master', master.bpm, master.payload, {
      hasExportedWav: false,
    });
    expect(m08MissingWav.checks.find((c) => c.id === 'wav-export')?.done).toBe(false);
  });
});

describe('Curriculum & Pricing integrity', () => {
  it('contains unique lesson and assignment IDs and covers M01–M08 production labs', () => {
    const lessons = getAllLessons();
    const assignments = getAllAssignments();
    expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length);
    expect(new Set(assignments.map((a) => a.id)).size).toBe(assignments.length);
    expect(assignments.length).toBe(8);
    expect(INITIAL_COURSES.length).toBe(2);

    const flCourse = INITIAL_COURSES.find((c) => c.id === 'fl-studio-production');
    const bizCourse = INITIAL_COURSES.find((c) => c.id === 'music-business');
    expect(flCourse?.modules.length).toBe(4);
    expect(flCourse?.modules.reduce((n, m) => n + m.lessons.length, 0)).toBe(10);
    expect(bizCourse?.modules.length).toBe(4);
    expect(bizCourse?.modules.reduce((n, m) => n + m.lessons.length, 0)).toBe(7);
    expect(lessons.length).toBe(17);

    lessons.forEach((lesson) => {
      lesson.quiz.forEach((q) => {
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
      });
    });
  });

  it('preserves Smart 3-Tier Pricing structure and accurate lesson counts', () => {
    expect(PRICING_TIERS.map((t) => t.id)).toEqual([
      'fl-studio-production',
      'combined-programme',
      'music-business',
    ]);
    const allPricingCopy = [
      FLAGSHIP_PROGRAMME.summary,
      ...FLAGSHIP_PROGRAMME.includes,
      ...PRICING_TIERS.flatMap((t) => t.includes),
    ].join(' ');
    expect(allPricingCopy).not.toContain('13 lessons');
    expect(allPricingCopy).toContain('10 guided lessons');
    expect(allPricingCopy).toContain('7 guided lessons');
    expect(allPricingCopy).toContain('17 lessons');
  });
});
