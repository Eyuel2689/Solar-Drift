export class SolarAudioEngine {
  private ctx: AudioContext | null = null;
  private sfxMuted = false;
  private musicMuted = false;

  // Continuous engine rig
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;

  // Pulsing bass groove timer
  private grooveTimer: number | null = null;
  private grooveStep = 0;
  private isPlaying = false;

  public unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.initEngineRig();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private initEngineRig() {
    if (!this.ctx) return;
    const oscA = this.ctx.createOscillator();
    const oscB = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    oscA.type = 'sawtooth';
    oscB.type = 'triangle';
    oscA.frequency.value = 62;
    oscB.frequency.value = 124.5;

    filter.type = 'lowpass';
    filter.frequency.value = 210;
    filter.Q.value = 2.2;

    gain.gain.value = 0.0;

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    oscA.start();
    oscB.start();

    this.engineOscA = oscA;
    this.engineOscB = oscB;
    this.engineFilter = filter;
    this.engineGain = gain;
  }

  public setSfxMuted(muted: boolean) {
    this.sfxMuted = muted;
    if (muted && this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  public setMusicMuted(muted: boolean) {
    this.musicMuted = muted;
  }

  public setActive(active: boolean) {
    this.isPlaying = active;
    if (!active) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.14);
      }
      this.stopGroove();
    } else {
      this.startGroove();
    }
  }

  public updateEngine(speedNorm: number, isBoosting: boolean, airborne: boolean) {
    if (!this.ctx || !this.engineOscA || !this.engineOscB || !this.engineFilter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    if (this.sfxMuted || !this.isPlaying) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    const boostAdd = isBoosting ? 38 : 0;
    const airAdd = airborne ? 14 : 0;
    const baseFreq = 58 + speedNorm * 68 + boostAdd + airAdd;
    this.engineOscA.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineOscB.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(
      180 + speedNorm * 420 + (isBoosting ? 580 : 0),
      now,
      0.08
    );
    this.engineGain.gain.setTargetAtTime(isBoosting ? 0.055 : 0.032, now, 0.08);
  }

  private startGroove() {
    if (this.grooveTimer !== null) return;
    // Warm driving 128 BPM synthwave bass pulse (D minor pentatonic progression)
    const bassNotes = [
      73.42, 73.42, 110.0, 73.42, 87.31, 87.31, 98.0, 82.41,
      65.41, 65.41, 98.0, 65.41, 82.41, 82.41, 98.0, 110.0,
    ];

    this.grooveTimer = window.setInterval(() => {
      if (!this.isPlaying || this.musicMuted || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      const freq = bassNotes[this.grooveStep % bassNotes.length];
      this.grooveStep += 1;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, now);
      filter.frequency.exponentialRampToValueAtTime(140, now + 0.16);

      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);

      // Subtle crisp off-beat hi-hat tick
      if (this.grooveStep % 2 === 0) {
        const hatOsc = this.ctx.createOscillator();
        const hatGain = this.ctx.createGain();
        hatOsc.type = 'triangle';
        hatOsc.frequency.setValueAtTime(1850, now);
        hatOsc.frequency.exponentialRampToValueAtTime(620, now + 0.03);
        hatGain.gain.setValueAtTime(0.012, now);
        hatGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.035);
        hatOsc.connect(hatGain);
        hatGain.connect(this.ctx.destination);
        hatOsc.start(now);
        hatOsc.stop(now + 0.04);
      }
    }, 220);
  }

  private stopGroove() {
    if (this.grooveTimer !== null) {
      clearInterval(this.grooveTimer);
      this.grooveTimer = null;
    }
  }

  public playRing(combo: number) {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const scale = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];
    const base = scale[Math.min(combo, scale.length - 1)];

    [1, 1.5].forEach((mult, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(base * mult, t);
      osc.frequency.exponentialRampToValueAtTime(base * mult * 1.06, t + 0.18);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playShard() {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(740, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playNearMiss() {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playJump() {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.24);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  public playShieldRepair() {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playImpact(fatal: boolean) {
    if (this.sfxMuted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = fatal ? 0.48 : 0.28;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(fatal ? 820 : 620, now);
    filter.frequency.exponentialRampToValueAtTime(75, now + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(fatal ? 0.28 : 0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);

    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + dur);
    subGain.gain.setValueAtTime(0.24, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    sub.connect(subGain);
    subGain.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + dur);
  }

  public dispose() {
    this.stopGroove();
    try {
      this.engineOscA?.stop();
      this.engineOscB?.stop();
      this.ctx?.close();
    } catch {
      // Ignore already closed audio context
    }
    this.ctx = null;
  }
}
