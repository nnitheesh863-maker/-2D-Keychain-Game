export class AudioManager {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  playConfirm() {
    if (this.muted) return;

    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') this.context.resume();

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(620, now);
    oscillator.frequency.exponentialRampToValueAtTime(440, now + 0.12);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.15);
  }

  playDenied() {
    if (this.muted) return;

    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') this.context.resume();

    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(190, now);
    oscillator.frequency.exponentialRampToValueAtTime(125, now + 0.16);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.19);
  }

  dispose() {
    this.context?.close();
    this.context = null;
  }
}
