export type AmbientSoundKind = "off" | "brown" | "rain" | "binaural";

class FocusSoundEngine {
  private ctx: AudioContext | null = null;
  private activeNodes: AudioNode[] = [];
  private oscNodes: OscillatorNode[] = [];
  private sourceNode: AudioBufferSourceNode | null = null;
  private masterGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  stopAmbient() {
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
      } catch {
        // Ignore already-stopped source
      }
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }

    for (const osc of this.oscNodes) {
      try {
        osc.stop();
      } catch {
        // Ignore
      }
      osc.disconnect();
    }
    this.oscNodes = [];

    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    }
    this.activeNodes = [];
    this.masterGain = null;
  }

  startAmbient(kind: AmbientSoundKind): boolean {
    this.stopAmbient();
    if (kind === "off") return true;

    const ctx = this.ensureContext();
    if (!ctx) return false;

    const master = ctx.createGain();
    master.gain.value = kind === "binaural" ? 0.045 : 0.09;
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeNodes.push(master);

    if (kind === "binaural") {
      // Gentle 200Hz / 210Hz alpha-band hum (soft and soothing)
      const oscLeft = ctx.createOscillator();
      const oscRight = ctx.createOscillator();
      oscLeft.type = "sine";
      oscRight.type = "sine";
      oscLeft.frequency.value = 200;
      oscRight.frequency.value = 210;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 340;

      oscLeft.connect(filter);
      oscRight.connect(filter);
      filter.connect(master);

      oscLeft.start();
      oscRight.start();
      this.oscNodes.push(oscLeft, oscRight);
      this.activeNodes.push(filter);
      return true;
    }

    // Create 3-second seamless noise buffer for Brown Noise or Soft Rain
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      if (kind === "brown") {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 3.2;
      } else {
        // Soft rain base
        lastOut = (lastOut + 0.06 * white) / 1.06;
        data[i] = lastOut * 2.1 + white * 0.14;
      }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = kind === "brown" ? "lowpass" : "bandpass";
    filter.frequency.value = kind === "brown" ? 280 : 950;
    if (kind === "rain") {
      filter.Q.value = 0.6;
    }

    source.connect(filter);
    filter.connect(master);
    source.start();

    this.sourceNode = source;
    this.activeNodes.push(filter);
    return true;
  }

  playTimerChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;

      const startAt = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.08, startAt + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.6);
    });
  }
}

export const focusSoundEngine = new FocusSoundEngine();
