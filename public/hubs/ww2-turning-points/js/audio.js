// Synthesized Broadcast War-Room Soundscape (Web Audio API)
// Muted by default; user opt-in enables orchestral brass pad, twin-Merlin propeller hum,
// tactical sonar coordinate lock ping, and telegraph tick detents.

export class WarRoomAudio {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.masterGain = null;
  }

  toggle() {
    if (!this.enabled) {
      this._start();
    } else {
      this._stop();
    }
    return this.enabled;
  }

  _start() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);

      // 1. Deep documentary low-brass / cello room pedal (D1 + A1 fifth)
      const freqs = [36.71, 55.0, 73.42];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx === 1 ? "sawtooth" : "triangle";
        osc.frequency.value = f;

        const lp = this.ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = 135;

        const g = this.ctx.createGain();
        g.gain.value = idx === 1 ? 0.08 : 0.14;

        osc.connect(lp);
        lp.connect(g);
        g.connect(this.masterGain);
        osc.start();
      });

      // 2. Subtle LFO-modulated distant twin-engine Merlin propeller thrum
      const propOsc = this.ctx.createOscillator();
      propOsc.type = "sawtooth";
      propOsc.frequency.value = 61.5;

      const propFilter = this.ctx.createBiquadFilter();
      propFilter.type = "bandpass";
      propFilter.frequency.value = 95;
      propFilter.Q.value = 2.4;

      const propGain = this.ctx.createGain();
      propGain.gain.value = 0.045;

      const lfo = this.ctx.createOscillator();
      lfo.frequency.value = 0.135; // Synced to squadron flyby period!
      const lfoDepth = this.ctx.createGain();
      lfoDepth.gain.value = 0.035;
      lfo.connect(lfoDepth);
      lfoDepth.connect(propGain.gain);
      lfo.start();

      propOsc.connect(propFilter);
      propFilter.connect(propGain);
      propGain.connect(this.masterGain);
      propOsc.start();
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    this.enabled = true;
    this.masterGain.gain.setTargetAtTime(0.38, this.ctx.currentTime, 0.3);
  }

  _stop() {
    this.enabled = false;
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.18);
    }
  }

  playDetent() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Mechanical brass chronometer detent click
    const click = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    click.type = "triangle";
    click.frequency.setValueAtTime(520, now);
    click.frequency.exponentialRampToValueAtTime(115, now + 0.045);
    clickGain.gain.setValueAtTime(0.18, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    click.connect(clickGain);
    clickGain.connect(this.masterGain);
    click.start(now);
    click.stop(now + 0.055);

    // Subtle war-room radar target lock ping
    const ping = this.ctx.createOscillator();
    const pingGain = this.ctx.createGain();
    ping.type = "sine";
    ping.frequency.setValueAtTime(1046.5, now + 0.03);
    pingGain.gain.setValueAtTime(0.055, now + 0.03);
    pingGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.42);
    ping.connect(pingGain);
    pingGain.connect(this.masterGain);
    ping.start(now + 0.03);
    ping.stop(now + 0.45);
  }

  playZoomTick(zoomLevel = 1.0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    const baseFreq = 320 + zoomLevel * 115;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.06);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.07);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }
}
