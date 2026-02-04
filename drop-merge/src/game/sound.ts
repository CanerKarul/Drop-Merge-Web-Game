export class SoundManager {
  private context: AudioContext | null = null;
  private enabled = false;

  setEnabled(value: boolean) {
    this.enabled = value;
    if (value && !this.context) {
      this.context = new AudioContext();
    }
  }

  getEnabled() {
    return this.enabled;
  }

  playTone(frequency: number, duration = 0.12, type: OscillatorType = "sine") {
    if (!this.enabled) return;
    if (!this.context) this.context = new AudioContext();
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.value = 0.14;
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playDrop() {
    this.playTone(320, 0.1, "triangle");
  }

  playMerge(level: number) {
    const freq = 220 + level * 40;
    this.playTone(freq, 0.14, "sine");
  }

  playBigMerge() {
    this.playTone(520, 0.2, "triangle");
  }

  playGameOver() {
    this.playTone(160, 0.35, "sawtooth");
  }

  playClick() {
    this.playTone(420, 0.08, "square");
  }
}
