// Web Audio API manager for real-time microphone waveform analysis + procedural aerospace audio cues

export class JarvisAudioEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaStream: MediaStream | null = null;
  private dataArray: Uint8Array<ArrayBuffer> | null = null;
  private micActive = false;

  public isMicActive(): boolean {
    return this.micActive;
  }

  public async enableMicrophone(): Promise<void> {
    if (this.micActive) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone input is unavailable in this browser context.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = this.audioCtx ?? new AudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);

    this.audioCtx = ctx;
    this.analyser = analyser;
    this.mediaStream = stream;
    this.dataArray = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    this.micActive = true;
  }

  public disableMicrophone(): void {
    this.micActive = false;
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }
    this.analyser = null;
    this.dataArray = null;
  }

  /**
   * Returns normalized bar levels [0..1] for N waveform bars from live Web Audio AnalyserNode
   */
  public sampleFrequencyBars(barCount: number): number[] | null {
    if (!this.micActive || !this.analyser || !this.dataArray) return null;
    this.analyser.getByteFrequencyData(this.dataArray);
    const bins = this.dataArray.length;
    const out: number[] = [];
    for (let i = 0; i < barCount; i++) {
      const binIndex = Math.min(bins - 1, Math.floor((i / barCount) * (bins * 0.75)));
      const normalized = this.dataArray[binIndex] / 255;
      out.push(Math.max(0.08, Math.min(1, normalized * 1.25)));
    }
    return out;
  }

  public playTone(kind: 'wake' | 'confirm' | 'alert', muted = false): void {
    if (muted || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) {
        this.audioCtx = new AudioCtx();
      }
      const ctx = this.audioCtx;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (kind === 'wake') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.06, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (kind === 'confirm') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.setValueAtTime(880, now + 0.06);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.16);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(320, now + 0.12);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.05, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.28);
      }
    } catch {
      // Audio playback blocked or unsupported
    }
  }
}

export const jarvisAudio = new JarvisAudioEngine();
