// Web Audio API Sound System — 100% procedural synthesis (footsteps, train horn, pass-by, thunder, weather ambience, dholak groove)

class SoundSystem {
  private ctx: AudioContext | null = null;
  public soundEnabled = true;
  public musicEnabled = true;
  private bgInterval: number | null = null;
  private ambNode: AudioNode | null = null;
  private ambGain: GainNode | null = null;
  private activeAmbMode: 'none' | 'rain' | 'wind' | 'thunder' | 'cosmic' = 'none';
  private masterFilter: BiquadFilterNode | null = null;
  private echoDelay: DelayNode | null = null;
  private echoWet: GainNode | null = null;
  private inTunnel = false;
  private oceanNode: AudioBufferSourceNode | null = null;
  private oceanGain: GainNode | null = null;
  private oceanActive = false;

  init() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.buildTunnelBus();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private buildTunnelBus() {
    if (!this.ctx) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 18000;
    filter.Q.value = 0.7;

    const delay = this.ctx.createDelay(0.5);
    delay.delayTime.value = 0.145;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.28;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.0;

    filter.connect(this.ctx.destination);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wet);
    wet.connect(this.ctx.destination);

    this.masterFilter = filter;
    this.echoDelay = delay;
    this.echoWet = wet;
  }

  private getOutput(): AudioNode {
    return this.masterFilter || this.ctx!.destination;
  }

  setInTunnel(active: boolean) {
    if (this.inTunnel === active) return;
    this.inTunnel = active;
    if (!this.ctx || !this.masterFilter || !this.echoWet) return;
    const now = this.ctx.currentTime;
    this.masterFilter.frequency.cancelScheduledValues(now);
    this.masterFilter.frequency.setTargetAtTime(active ? 1750 : 18000, now, 0.14);
    this.echoWet.gain.cancelScheduledValues(now);
    this.echoWet.gain.setTargetAtTime(active ? 0.34 : 0.0, now, 0.16);
  }

  private createPanner(pan = 0): AudioNode {
    if (!this.ctx) throw new Error('No ctx');
    const clamped = Math.max(-1, Math.min(1, pan));
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = clamped;
      panner.connect(this.getOutput());
      return panner;
    }
    return this.getOutput();
  }

  setCoastalAmbience(active: boolean) {
    if (this.oceanActive === active) return;
    this.oceanActive = active;
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      if (active) {
        if (!this.oceanNode) {
          const buf = this.createNoiseBuffer(3.0);
          if (!buf) return;
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(340, now);
          const lfo = this.ctx.createOscillator();
          lfo.frequency.setValueAtTime(0.14, now);
          const lfoGain = this.ctx.createGain();
          lfoGain.gain.setValueAtTime(160, now);
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          lfo.start();
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.0001, now);
          src.connect(filter);
          filter.connect(gain);
          gain.connect(this.getOutput());
          src.start();
          this.oceanNode = src;
          this.oceanGain = gain;
        }
        this.oceanGain?.gain.cancelScheduledValues(now);
        this.oceanGain?.gain.setTargetAtTime(0.032, now, 0.85);
      } else if (this.oceanGain) {
        this.oceanGain.gain.cancelScheduledValues(now);
        this.oceanGain.gain.setTargetAtTime(0.0001, now, 0.75);
      }
    } catch {
      // ignore
    }
  }

  private createNoiseBuffer(durationSec: number): AudioBuffer | null {
    if (!this.ctx) return null;
    const len = Math.floor(this.ctx.sampleRate * durationSec);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  playFootstep(isWet = false) {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const buf = this.createNoiseBuffer(0.055);
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = isWet ? 'bandpass' : 'lowpass';
      filter.frequency.setValueAtTime(isWet ? 1400 : 420, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(isWet ? 0.045 : 0.032, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutput());
      src.start(now);
    } catch {
      // ignore audio context error
    }
  }

  playTrainPassBy(pan = 0) {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const buf = this.createNoiseBuffer(0.42);
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, now);
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(190, now + 0.42);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.005, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.createPanner(pan));
      src.start(now);
    } catch {
      // ignore
    }
  }

  playThunder() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const buf = this.createNoiseBuffer(1.4);
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(60, now + 1.35);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutput());
      src.start(now);
    } catch {
      // ignore
    }
  }

  setWeatherAmbience(mode: 'none' | 'rain' | 'wind' | 'thunder' | 'cosmic', force = false) {
    if (!force && this.activeAmbMode === mode && (mode === 'none' || this.ambNode !== null)) return;
    this.activeAmbMode = mode;
    this.stopAmbienceOnly();
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running' || mode === 'none') return;
    try {
      const now = this.ctx.currentTime;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.connect(this.getOutput());
      this.ambGain = gain;

      if (mode === 'cosmic') {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(110, now);
        const lfo = this.ctx.createOscillator();
        lfo.frequency.setValueAtTime(0.25, now);
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(14, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start();
        osc.connect(gain);
        gain.gain.linearRampToValueAtTime(0.025, now + 0.6);
        osc.start();
        this.ambNode = osc;
      } else {
        const buf = this.createNoiseBuffer(2.0);
        if (!buf) return;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = this.ctx.createBiquadFilter();
        filter.type = mode === 'wind' ? 'bandpass' : 'lowpass';
        filter.frequency.setValueAtTime(mode === 'rain' || mode === 'thunder' ? 1450 : 480, now);
        if (mode === 'wind') filter.Q.setValueAtTime(1.6, now);
        src.connect(filter);
        filter.connect(gain);
        gain.gain.linearRampToValueAtTime(mode === 'rain' || mode === 'thunder' ? 0.032 : 0.025, now + 0.5);
        src.start();
        this.ambNode = src;
      }
    } catch {
      // ignore
    }
  }

  private stopAmbienceOnly() {
    if (this.ambNode) {
      try {
        (this.ambNode as AudioScheduledSourceNode).stop();
      } catch {
        // ignore
      }
      this.ambNode = null;
    }
    if (this.ambGain) {
      try {
        this.ambGain.disconnect();
      } catch {
        // ignore
      }
      this.ambGain = null;
    }
  }

  stopWeatherAmbience() {
    this.stopAmbienceOnly();
    if (this.oceanNode) {
      try {
        this.oceanNode.stop();
      } catch {
        // ignore
      }
      this.oceanNode = null;
    }
    if (this.oceanGain) {
      try {
        this.oceanGain.disconnect();
      } catch {
        // ignore
      }
      this.oceanGain = null;
    }
    this.oceanActive = false;
  }

  playTrainHorn() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      [440, 554.37].forEach((freq) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 0.97, now + 0.38);
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.075, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, now);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now);
        osc.stop(now + 0.45);
      });
    } catch {
      // ignore
    }
  }

  playCoin() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, now);
      osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.08);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(now);
      osc.stop(now + 0.22);
    } catch {
      // ignore
    }
  }

  playJump() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(650, now + 0.18);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(now);
      osc.stop(now + 0.2);
    } catch {
      // ignore
    }
  }

  playSlide() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const buf = this.createNoiseBuffer(0.24);
      if (!buf) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(820, now);
      filter.frequency.linearRampToValueAtTime(280, now + 0.24);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.getOutput());
      src.start(now);
    } catch {
      // ignore
    }
  }

  playLaneSwitch(pan = 0) {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.linearRampToValueAtTime(480, now + 0.08);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(gain);
      gain.connect(this.createPanner(pan));
      osc.start(now);
      osc.stop(now + 0.1);
    } catch {
      // ignore
    }
  }

  playCrash() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.35);
      oscGain.gain.setValueAtTime(0.28, now);
      oscGain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.connect(oscGain);
      oscGain.connect(this.getOutput());
      osc.start(now);
      osc.stop(now + 0.35);
    } catch {
      // ignore
    }
  }

  playPowerup() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      [440, 554.37, 659.25, 880].forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.05);
        gain.gain.setValueAtTime(0, now + idx * 0.05);
        gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.05 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.05 + 0.25);
        osc.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now + idx * 0.05);
        osc.stop(now + idx * 0.05 + 0.25);
      });
    } catch {
      // ignore
    }
  }

  playHoverboard() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.25);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(now);
      osc.stop(now + 0.3);
    } catch {
      // ignore
    }
  }

  playNearMiss(combo = 1) {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const buf = this.createNoiseBuffer(0.16);
      if (buf) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(2.5, now);
        filter.frequency.setValueAtTime(2200, now);
        filter.frequency.exponentialRampToValueAtTime(380, now + 0.16);
        const nGain = this.ctx.createGain();
        nGain.gain.setValueAtTime(0.1, now);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(this.getOutput());
        noise.start(now);
      }
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const baseFreq = 520 + Math.min(combo, 6) * 90;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.35, now + 0.12);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.getOutput());
      osc.start(now);
      osc.stop(now + 0.18);
    } catch {
      // ignore
    }
  }

  playMilestone() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.065);
        gain.gain.setValueAtTime(0, now + i * 0.065);
        gain.gain.linearRampToValueAtTime(0.12, now + i * 0.065 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.36);
        osc.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 0.36);
      });
    } catch {
      // ignore
    }
  }

  playShieldBreak() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      [980, 740, 520].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + i * 0.04 + 0.16);
        gain.gain.setValueAtTime(0.085, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.18);
        osc.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.18);
      });
    } catch {
      // ignore
    }
  }

  playMysteryBox() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.055);
        gain.gain.setValueAtTime(0, now + i * 0.055);
        gain.gain.linearRampToValueAtTime(0.12, now + i * 0.055 + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.34);
        osc.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now + i * 0.055);
        osc.stop(now + i * 0.055 + 0.34);
      });
    } catch {
      // ignore
    }
  }

  playSkyRing(combo = 1) {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const pitch = 1 + Math.min(combo - 1, 5) * 0.06;
      [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq * pitch, now + i * 0.04);
        osc.frequency.exponentialRampToValueAtTime(freq * pitch * 1.08, now + i * 0.04 + 0.28);
        gain.gain.setValueAtTime(0, now + i * 0.04);
        gain.gain.linearRampToValueAtTime(0.11, now + i * 0.04 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.32);
        osc.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.34);
      });
    } catch {
      // ignore
    }
  }

  playJetpackTakeoff() {
    if (!this.soundEnabled || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const now = this.ctx.currentTime;
      const buf = this.createNoiseBuffer(0.6);
      if (buf) {
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(1.4, now);
        filter.frequency.setValueAtTime(240, now);
        filter.frequency.exponentialRampToValueAtTime(1800, now + 0.45);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.02, now);
        gain.gain.linearRampToValueAtTime(0.13, now + 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.getOutput());
        src.start(now);
      }
      const osc = this.ctx.createOscillator();
      const g2 = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(130, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.38);
      g2.gain.setValueAtTime(0.05, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(g2);
      g2.connect(this.getOutput());
      osc.start(now);
      osc.stop(now + 0.44);
    } catch {
      // ignore
    }
  }

  startBackgroundMusic() {
    if (!this.musicEnabled || this.bgInterval) return;
    this.init();
    let step = 0;
    const intervalMs = (60 / 130 / 4) * 1000;
    this.bgInterval = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (step === 0 || step === 8 || step === 12) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(95, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);
        gain.gain.setValueAtTime(0.075, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now);
        osc.stop(now + 0.15);
      }
      if (step === 4 || step === 10 || step === 14) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.08);
        gain.gain.setValueAtTime(0.048, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now);
        osc.stop(now + 0.08);
      }
      const motif = [293.66, 0, 329.63, 0, 392.0, 0, 440.0, 0, 392.0, 0, 329.63, 0, 293.66, 0, 261.63, 0];
      const note = motif[step];
      if (note > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note * 2, now);
        gain.gain.setValueAtTime(0.016, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(this.getOutput());
        osc.start(now);
        osc.stop(now + 0.14);
      }
      step = (step + 1) % 16;
    }, intervalMs);
  }

  stopBackgroundMusic() {
    if (this.bgInterval) {
      clearInterval(this.bgInterval);
      this.bgInterval = null;
    }
  }
}

export const sounds = new SoundSystem();
