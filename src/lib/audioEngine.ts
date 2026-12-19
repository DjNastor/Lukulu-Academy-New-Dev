import type { DawPatternPayload, DawTrack, DawTrackType, PianoRollNote } from '../types/academy';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * LukuluAudioEngine
 * Real-time browser synthesis and sample playback engine isolated from UI state.
 * Inspired by clean engine/UI separation principles: no React state mutates inside audio scheduling.
 */
export class LukuluAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private reverbBuffer: AudioBuffer | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private customSamples: Map<string, AudioBuffer> = new Map();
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

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Tempo-synced delay send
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

  public triggerTrackHit(
    track: DawTrack,
    midiPitch?: number,
    velocity = 0.85,
    durationSec = 0.25
  ) {
    try {
      const ctx = this.ensureContext();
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

    // Play user-loaded custom sample if assigned to this channel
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
      filter.Q.value = 1.4;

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
      filter.frequency.setValueAtTime(Math.min(1200, cutoffHz * 0.6 + 180), time);
      filter.Q.value = 2.0;

      const dur = Math.max(0.18, durationSec);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.75, time + 0.012);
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
      filter.Q.value = 0.8;

      const dur = Math.max(0.35, durationSec);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.26, time + 0.03);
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

    // lead / pluck
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6000, cutoffHz + 1800), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, cutoffHz * 0.45), time + 0.22);
    filter.Q.value = 1.8;

    const dur = Math.max(0.18, durationSec);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.38, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(eqLow);
    osc.start(time);
    osc.stop(time + dur + 0.04);
  }

  public async renderToWav(
    payload: DawPatternPayload,
    bpm: number,
    swing: number,
    scope: 'pattern' | 'song' = 'pattern'
  ): Promise<Blob> {
    const stepDur = 60 / bpm / 4;
    const patternLen = payload.patternLength ?? 16;
    const totalSteps = scope === 'song' ? 8 * 16 : patternLen;
    const tailSec = 1.5;
    const totalDuration = totalSteps * stepDur + tailSec;
    const sampleRate = 44100;
    const offline = new OfflineAudioContext(2, Math.ceil(totalDuration * sampleRate), sampleRate);

    const comp = offline.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.ratio.value = 4;
    const master = offline.createGain();
    master.gain.value = payload.masterVolume ?? 0.82;
    comp.connect(master);
    master.connect(offline.destination);

    const noise = this.createNoiseBuffer(offline, 1.0);
    const hasSolo = payload.tracks.some((t) => t.solo);

    for (let s = 0; s < totalSteps; s++) {
      const localStep = s % patternLen;
      const barIdx = Math.floor(s / 16);
      const swingOffset = localStep % 2 === 1 ? (swing / 100) * stepDur * 0.5 : 0;
      const t = s * stepDur + swingOffset;

      payload.tracks.forEach((track) => {
        if (track.muted || (hasSolo && !track.solo)) return;
        if (scope === 'song') {
          const activeInBar = payload.playlist.some(
            (b) => b.trackId === track.id && barIdx >= b.barStart && barIdx < b.barStart + b.barLength
          );
          if (!activeInBar) return;
        }
        const isMelodic = track.type === 'bass' || track.type === 'chord' || track.type === 'lead';
        if (isMelodic) {
          const matchingNotes: PianoRollNote[] = payload.notes.filter(
            (n) => n.trackId === track.id && n.step === localStep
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
              null,
              null,
              noise,
              this.customSamples.get(track.id)
            );
          });
        } else if (track.steps[localStep]) {
          this.scheduleVoice(
            offline,
            t,
            track,
            undefined,
            0.85,
            stepDur * 1.5,
            comp,
            null,
            null,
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

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1;
  const bitDepth = 16;
  const samples = buffer.length;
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
      let s = buffer.getChannelData(ch)[i];
      s = Math.max(-1, Math.min(1, s));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export const audioEngine = new LukuluAudioEngine();
