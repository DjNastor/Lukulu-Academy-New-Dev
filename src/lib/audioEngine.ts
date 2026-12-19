import type { DawPattern, DawPatternPayload, DawTrack, DawTrackType, PianoRollNote } from '../types/academy';
import type { DemoExampleId } from '../types/learningBridge';

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * LukuluAudioEngine
 * Real-time browser synthesis, sample playback, metering, and offline rendering engine
 * isolated from React state. No UI mutations occur inside audio scheduling.
 */
export class LukuluAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterAnalyser: AnalyserNode | null = null;
  private analyserData: Float32Array<ArrayBuffer> | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private reverbBuffer: AudioBuffer | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private customSamples: Map<string, AudioBuffer> = new Map();
  private channelPeaks: Map<string, { peak: number; updatedAt: number }> = new Map();
  public lastError: string | null = null;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -10;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.14;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.82;

      this.masterAnalyser = this.ctx.createAnalyser();
      this.masterAnalyser.fftSize = 512;
      this.masterAnalyser.smoothingTimeConstant = 0.72;
      this.analyserData = new Float32Array(new ArrayBuffer(this.masterAnalyser.fftSize * 4));

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.masterAnalyser);
      this.masterAnalyser.connect(this.ctx.destination);

      // Tempo-synced dotted-eighth delay send
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.375;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.3;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 3400;

      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.compressor);

      // Algorithmic studio room reverb send
      this.reverbNode = this.ctx.createConvolver();
      this.reverbBuffer = this.createImpulseResponse(this.ctx, 1.7, 2.7);
      this.reverbNode.buffer = this.reverbBuffer;
      const reverbGain = this.ctx.createGain();
      reverbGain.gain.value = 0.5;
      this.reverbNode.connect(reverbGain);
      reverbGain.connect(this.compressor);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.0);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getState(): string {
    return this.ctx ? this.ctx.state : 'idle';
  }

  public getSampleRate(): number {
    return this.ctx?.sampleRate ?? 44100;
  }

  public getCurrentTime(): number {
    return this.ctx?.currentTime ?? 0;
  }

  public setMasterVolume(vol: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, vol)), this.ctx.currentTime, 0.02);
    }
  }

  public setDelayTempo(bpm: number) {
    if (this.delayNode && this.ctx) {
      const dottedEighth = (60 / bpm) * 0.75;
      this.delayNode.delayTime.setTargetAtTime(Math.min(0.95, dottedEighth), this.ctx.currentTime, 0.05);
    }
  }

  public getMasterLevel(): { peak: number; rms: number; clipping: boolean } {
    if (!this.masterAnalyser || !this.analyserData) {
      return { peak: 0, rms: 0, clipping: false };
    }
    this.masterAnalyser.getFloatTimeDomainData(this.analyserData);
    let sumSq = 0;
    let peak = 0;
    for (let i = 0; i < this.analyserData.length; i++) {
      const v = Math.abs(this.analyserData[i]);
      sumSq += v * v;
      if (v > peak) peak = v;
    }
    const rms = Math.sqrt(sumSq / this.analyserData.length);
    return {
      peak: Math.min(1, peak),
      rms: Math.min(1, rms),
      clipping: peak >= 0.98,
    };
  }

  public getTrackLevel(trackId: string): number {
    const entry = this.channelPeaks.get(trackId);
    if (!entry) return 0;
    const elapsedSec = (performance.now() - entry.updatedAt) / 1000;
    const decayed = entry.peak * Math.exp(-elapsedSec * 6.5);
    return decayed < 0.01 ? 0 : Math.min(1, decayed);
  }

  private recordTrackHit(trackId: string, volume: number, velocity: number) {
    const peak = Math.min(1, Math.max(0, volume * velocity));
    const current = this.getTrackLevel(trackId);
    this.channelPeaks.set(trackId, {
      peak: Math.max(current, peak),
      updatedAt: performance.now(),
    });
  }

  public async loadCustomSample(trackId: string, file: File): Promise<{ name: string; duration: number }> {
    const ctx = this.ensureContext();
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    this.customSamples.set(trackId, audioBuffer);
    return { name: file.name, duration: audioBuffer.duration };
  }

  public hasCustomSample(trackId: string): boolean {
    return this.customSamples.has(trackId);
  }

  public getLoadedSampleCount(): number {
    return this.customSamples.size;
  }

  private createNoiseBuffer(ctx: BaseAudioContext, seconds: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private createImpulseResponse(ctx: BaseAudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  public triggerMetronome(accent: boolean, time?: number) {
    try {
      const ctx = this.ensureContext();
      const t = time ?? ctx.currentTime + 0.005;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(accent ? 1320 : 880, t);
      g.gain.setValueAtTime(accent ? 0.24 : 0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.055);
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err);
    }
  }

  /** Plays genuine real-time Web Audio lesson examples for Guided Studio Mode */
  public playDemoExample(exampleId: DemoExampleId, bpm = 120) {
    const ctx = this.ensureContext();
    const now = ctx.currentTime + 0.03;
    const stepDur = 60 / bpm / 4;
    const mkTrack = (id: string, type: DawTrackType, vol = 0.85, reverb = 0.12): DawTrack => ({
      id,
      name: id,
      type,
      volume: vol,
      pan: 0,
      muted: false,
      solo: false,
      reverb,
      delay: 0.05,
      cutoff: 0.78,
      eqLow: 0,
      eqMid: 0,
      eqHigh: 0,
      steps: [],
    });

    if (exampleId === 'kick') {
      this.scheduleStepAt(now, mkTrack('demo-kick', 'kick', 0.9, 0.04), undefined, 0.95, 0.35);
      return;
    }
    if (exampleId === 'four-on-floor') {
      const k = mkTrack('demo-kick', 'kick', 0.88, 0.04);
      [0, 4, 8, 12].forEach((s) => this.scheduleStepAt(now + s * stepDur, k, undefined, 0.9, 0.3));
      return;
    }
    if (exampleId === 'backbeat') {
      const k = mkTrack('demo-kick', 'kick', 0.82, 0.04);
      const c = mkTrack('demo-clap', 'clap', 0.78, 0.2);
      [0, 4, 8, 12].forEach((s) => this.scheduleStepAt(now + s * stepDur, k, undefined, 0.85, 0.3));
      [4, 12].forEach((s) => this.scheduleStepAt(now + s * stepDur, c, undefined, 0.9, 0.2));
      return;
    }
    if (exampleId === 'afro-hats') {
      const h = mkTrack('demo-hat', 'hat', 0.56, 0.08);
      const oh = mkTrack('demo-oh', 'openhat', 0.52, 0.18);
      [0, 2, 4, 6, 8, 10, 12, 14].forEach((s) => this.scheduleStepAt(now + s * stepDur, h, undefined, 0.75, 0.08));
      [2, 6, 10, 14].forEach((s) => this.scheduleStepAt(now + s * stepDur + stepDur * 0.12, oh, undefined, 0.8, 0.25));
      return;
    }
    if (exampleId === 'afro-perc') {
      const k = mkTrack('demo-kick', 'kick', 0.7, 0.04);
      const p = mkTrack('demo-perc', 'perc', 0.76, 0.18);
      [0, 4, 8, 12].forEach((s) => this.scheduleStepAt(now + s * stepDur, k, undefined, 0.65, 0.25));
      [3, 6, 9, 13, 15].forEach((s) => this.scheduleStepAt(now + s * stepDur, p, undefined, 0.85, 0.16));
      return;
    }
    if (exampleId === 'bass-groove') {
      const b = mkTrack('demo-bass', 'bass', 0.82, 0.02);
      [
        { s: 0, pitch: 45, len: 3 },
        { s: 6, pitch: 45, len: 2 },
        { s: 8, pitch: 48, len: 3 },
        { s: 12, pitch: 43, len: 4 },
      ].forEach((n) => this.scheduleStepAt(now + n.s * stepDur, b, n.pitch, 0.88, n.len * stepDur));
      return;
    }
    if (exampleId === 'amin-chord') {
      const ch = mkTrack('demo-chord', 'chord', 0.56, 0.34);
      [57, 60, 64].forEach((pitch) => this.scheduleStepAt(now, ch, pitch, 0.72, 1.4));
      return;
    }
    const lead = mkTrack('demo-lead', 'lead', 0.58, 0.28);
    [
      { s: 0, pitch: 69 },
      { s: 3, pitch: 72 },
      { s: 6, pitch: 71 },
      { s: 10, pitch: 76 },
      { s: 13, pitch: 72 },
    ].forEach((n) => this.scheduleStepAt(now + n.s * stepDur, lead, n.pitch, 0.82, stepDur * 2.2));
  }

  public triggerTrackHit(
    track: DawTrack,
    midiPitch?: number,
    velocity = 0.85,
    durationSec = 0.25
  ) {
    try {
      const ctx = this.ensureContext();
      this.recordTrackHit(track.id, track.volume, velocity);
      this.scheduleVoice(
        ctx,
        ctx.currentTime + 0.005,
        track,
        midiPitch,
        velocity,
        durationSec,
        this.compressor!,
        this.reverbNode!,
        this.delayNode!,
        this.noiseBuffer!,
        this.customSamples.get(track.id)
      );
      this.lastError = null;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err);
    }
  }

  public scheduleStepAt(
    time: number,
    track: DawTrack,
    midiPitch?: number,
    velocity = 0.85,
    durationSec = 0.25
  ) {
    const ctx = this.ensureContext();
    this.recordTrackHit(track.id, track.volume, velocity);
    this.scheduleVoice(
      ctx,
      time,
      track,
      midiPitch,
      velocity,
      durationSec,
      this.compressor!,
      this.reverbNode!,
      this.delayNode!,
      this.noiseBuffer!,
      this.customSamples.get(track.id)
    );
  }

  private scheduleVoice(
    ctx: BaseAudioContext,
    time: number,
    track: DawTrack,
    midiPitch: number | undefined,
    velocity: number,
    durationSec: number,
    dest: AudioNode,
    reverbDest: AudioNode | null,
    delayDest: AudioNode | null,
    noiseBuffer: AudioBuffer,
    customBuffer?: AudioBuffer
  ) {
    // 3-band channel EQ chain
    const eqLow = ctx.createBiquadFilter();
    eqLow.type = 'lowshelf';
    eqLow.frequency.value = 220;
    eqLow.gain.value = track.eqLow ?? 0;

    const eqMid = ctx.createBiquadFilter();
    eqMid.type = 'peaking';
    eqMid.frequency.value = 1200;
    eqMid.Q.value = 1.0;
    eqMid.gain.value = track.eqMid ?? 0;

    const eqHigh = ctx.createBiquadFilter();
    eqHigh.type = 'highshelf';
    eqHigh.frequency.value = 4200;
    eqHigh.gain.value = track.eqHigh ?? 0;

    const outGain = ctx.createGain();
    outGain.gain.value = Math.max(0.001, track.volume * velocity);

    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, track.pan));

    eqLow.connect(eqMid);
    eqMid.connect(eqHigh);
    eqHigh.connect(outGain);
    outGain.connect(panner);
    panner.connect(dest);

    if (reverbDest && track.reverb > 0.01) {
      const send = ctx.createGain();
      send.gain.value = track.reverb * 0.6;
      panner.connect(send);
      send.connect(reverbDest);
    }

    if (delayDest && track.delay > 0.01) {
      const send = ctx.createGain();
      send.gain.value = track.delay * 0.42;
      panner.connect(send);
      send.connect(delayDest);
    }

    if (customBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = customBuffer;
      if (midiPitch !== undefined) {
        src.playbackRate.value = Math.pow(2, (midiPitch - 60) / 12);
      }
      src.connect(eqLow);
      src.start(time);
      return;
    }

    const type: DawTrackType = track.type;
    const cutoffHz = 200 + track.cutoff * 9000;
    const resonanceQ = Math.max(0.5, Math.min(12, track.resonance ?? 1.4));
    const attack = Math.max(0.005, Math.min(0.5, track.attack ?? 0.012));
    const release = Math.max(0.04, Math.min(1.2, track.release ?? Math.max(0.16, durationSec)));

    if (type === 'kick') {
      const osc = ctx.createOscillator();
      const click = ctx.createOscillator();
      const gain = ctx.createGain();
      const clickGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.1);
      osc.frequency.exponentialRampToValueAtTime(34, time + 0.34);

      gain.gain.setValueAtTime(1.0, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.38);

      click.type = 'triangle';
      click.frequency.setValueAtTime(920, time);
      click.frequency.exponentialRampToValueAtTime(180, time + 0.018);
      clickGain.gain.setValueAtTime(0.3, time);
      clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.022);

      osc.connect(gain);
      click.connect(clickGain);
      gain.connect(eqLow);
      clickGain.connect(eqLow);
      osc.start(time);
      click.start(time);
      osc.stop(time + 0.4);
      click.stop(time + 0.03);
      return;
    }

    if (type === 'snare') {
      const body = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, time);
      body.frequency.exponentialRampToValueAtTime(125, time + 0.09);
      bodyGain.gain.setValueAtTime(0.65, time);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
      body.connect(bodyGain);
      bodyGain.connect(eqLow);
      body.start(time);
      body.stop(time + 0.14);

      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 0.7;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.7, time);
      nGain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(eqLow);
      src.start(time);
      src.stop(time + 0.18);
      return;
    }

    if (type === 'clap') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 0.9;
      filter.connect(eqLow);

      [0, 0.011, 0.024].forEach((offset, idx) => {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const g = ctx.createGain();
        const peak = idx === 2 ? 0.72 : 0.45;
        const tail = idx === 2 ? 0.18 : 0.04;
        g.gain.setValueAtTime(peak, time + offset);
        g.gain.exponentialRampToValueAtTime(0.001, time + offset + tail);
        src.connect(g);
        g.connect(filter);
        src.start(time + offset);
        src.stop(time + offset + tail + 0.02);
      });
      return;
    }

    if (type === 'hat' || type === 'openhat') {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = type === 'hat' ? 6800 : 5400;

      const g = ctx.createGain();
      const decay = type === 'hat' ? 0.055 : 0.28;
      g.gain.setValueAtTime(type === 'hat' ? 0.42 : 0.36, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + decay);

      src.connect(hp);
      hp.connect(g);
      g.connect(eqLow);
      src.start(time);
      src.stop(time + decay + 0.03);
      return;
    }

    if (type === 'perc' || type === 'sample') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(type === 'sample' ? 420 : 310, time);
      osc.frequency.exponentialRampToValueAtTime(165, time + 0.09);

      filter.type = 'bandpass';
      filter.frequency.value = Math.min(2600, cutoffHz);
      filter.Q.value = resonanceQ;

      g.gain.setValueAtTime(0.75, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      osc.connect(filter);
      filter.connect(g);
      g.connect(eqLow);
      osc.start(time);
      osc.stop(time + 0.16);
      return;
    }

    const freq = midiToFreq(midiPitch ?? (type === 'bass' ? 45 : type === 'chord' ? 57 : 69));

    if (type === 'bass') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc1.type = 'triangle';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 0.5, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(1400, cutoffHz * 0.6 + 180), time);
      filter.Q.value = resonanceQ;

      const dur = Math.max(durationSec, release);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.75, time + attack);
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(g);
      g.connect(eqLow);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.03);
      osc2.stop(time + dur + 0.03);
      return;
    }

    if (type === 'chord') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.003, time);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(3400, cutoffHz), time);
      filter.Q.value = Math.min(8, resonanceQ);

      const dur = Math.max(0.35, durationSec, release);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.26, time + Math.max(0.02, attack));
      g.gain.exponentialRampToValueAtTime(0.001, time + dur);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(g);
      g.connect(eqLow);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.05);
      osc2.stop(time + dur + 0.05);
      return;
    }

    // lead / pluck with ADSR & filter envelope
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const decayTime = Math.max(0.08, Math.min(1.0, track.decay ?? 0.22));
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6000, cutoffHz + 1800), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, cutoffHz * 0.42), time + decayTime);
    filter.Q.value = resonanceQ;

    const dur = Math.max(0.18, durationSec, release);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.38, time + attack);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(eqLow);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  /**
   * Renders stereo 16-bit 44.1 kHz WAV with FULL FX routing (3-band EQ, Reverb, Tempo-Synced Delay,
   * Master Compressor, Custom Samples) matching live playback. Supports multi-pattern Song arrangements.
   */
  public async renderToWav(
    payload: DawPatternPayload,
    bpm: number,
    swing: number,
    scope: 'pattern' | 'song' = 'pattern'
  ): Promise<Blob> {
    const stepDur = 60 / bpm / 4;
    const activePattern: DawPattern | undefined =
      payload.patterns?.find((p) => p.id === payload.activePatternId) ?? payload.patterns?.[0];
    const patternLen = activePattern?.length ?? payload.patternLength ?? 16;
    const totalSteps = scope === 'song' ? 8 * 16 : patternLen;
    const tailSec = 2.0; // Allow reverb/delay tails to decay cleanly
    const totalDuration = totalSteps * stepDur + tailSec;
    const sampleRate = 44100;
    const offline = new OfflineAudioContext(2, Math.ceil(totalDuration * sampleRate), sampleRate);

    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.14;

    const master = offline.createGain();
    master.gain.value = payload.masterVolume ?? 0.82;
    comp.connect(master);
    master.connect(offline.destination);

    // Offline reverb send matching live studio bus
    const reverbNode = offline.createConvolver();
    reverbNode.buffer = this.createImpulseResponse(offline, 1.7, 2.7);
    const reverbGain = offline.createGain();
    reverbGain.gain.value = 0.5;
    reverbNode.connect(reverbGain);
    reverbGain.connect(comp);

    // Offline tempo-synced delay send matching live studio bus
    const delayNode = offline.createDelay(1.0);
    delayNode.delayTime.value = Math.min(0.95, (60 / bpm) * 0.75);
    const delayFeedback = offline.createGain();
    delayFeedback.gain.value = 0.3;
    const delayFilter = offline.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 3400;
    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(comp);

    const noise = this.createNoiseBuffer(offline, 1.0);
    const hasSolo = payload.tracks.some((t) => t.solo);

    for (let s = 0; s < totalSteps; s++) {
      const barIdx = Math.floor(s / 16);
      const localBarStep = s % 16;
      const fallbackStep = s % patternLen;
      const swingOffset = localBarStep % 2 === 1 ? (swing / 100) * stepDur * 0.5 : 0;
      const t = s * stepDur + swingOffset;

      payload.tracks.forEach((track) => {
        if (track.muted || (hasSolo && !track.solo)) return;

        let sourcePattern: DawPattern | undefined = activePattern;
        if (scope === 'song') {
          const matchingBlock = payload.playlist.find(
            (b) => b.trackId === track.id && barIdx >= b.barStart && barIdx < b.barStart + b.barLength
          );
          if (!matchingBlock) return;
          if (matchingBlock.patternId && payload.patterns) {
            sourcePattern = payload.patterns.find((p) => p.id === matchingBlock.patternId) ?? activePattern;
          }
        }

        const effectiveLen = sourcePattern?.length ?? patternLen;
        const stepIdx = scope === 'song' ? s % effectiveLen : fallbackStep;
        const steps = sourcePattern ? sourcePattern.stepsByTrack[track.id] ?? track.steps : track.steps;
        const notesPool = sourcePattern ? sourcePattern.notes : payload.notes;
        const isMelodic = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';

        if (isMelodic) {
          const matchingNotes: PianoRollNote[] = notesPool.filter(
            (n) => n.trackId === track.id && n.step === stepIdx
          );
          matchingNotes.forEach((note) => {
            this.scheduleVoice(
              offline,
              t,
              track,
              note.pitch,
              note.velocity,
              note.length * stepDur,
              comp,
              reverbNode,
              delayNode,
              noise,
              this.customSamples.get(track.id)
            );
          });
        } else if (steps[stepIdx]) {
          this.scheduleVoice(
            offline,
            t,
            track,
            undefined,
            0.85,
            stepDur * 1.5,
            comp,
            reverbNode,
            delayNode,
            noise,
            this.customSamples.get(track.id)
          );
        }
      });
    }

    const rendered = await offline.startRendering();
    return encodeWav(rendered);
  }
}

export function encodePcmWav(channels: Float32Array[], sampleRate: number): ArrayBuffer {
  const numChannels = Math.max(1, channels.length);
  const samples = channels[0]?.length ?? 0;
  const format = 1;
  const bitDepth = 16;
  const blockAlign = (numChannels * bitDepth) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      let s = channels[ch][i] ?? 0;
      s = Math.max(-1, Math.min(1, s));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return arrayBuffer;
}

export function encodeWav(buffer: AudioBuffer): Blob {
  const channels: Float32Array[] = [];
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }
  return new Blob([encodePcmWav(channels, buffer.sampleRate)], { type: 'audio/wav' });
}

export const audioEngine = new LukuluAudioEngine();
