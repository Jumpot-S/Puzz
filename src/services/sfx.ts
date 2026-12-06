// เสียงเอฟเฟกต์และดนตรีสังเคราะห์สด ไม่ต้องมีไฟล์
let ctx: AudioContext | null = null;
let sfxVolume = 0.7;
let musicVolume = 0;
let musicGain: GainNode | null = null;
let timer = 0;
let ducked = false;

function context() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq: number, at: number, length: number, volume: number, out: AudioNode, type: OscillatorType = 'sine') {
  const c = ctx!;
  const osc = c.createOscillator(), gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, c.currentTime + at);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), c.currentTime + at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + length);
  osc.connect(gain).connect(out);
  osc.start(c.currentTime + at);
  osc.stop(c.currentTime + at + length + 0.05);
}

const TUNES = { pop: [660, 880], whoosh: [300, 450, 600], chime: [523, 659, 784, 1047], soft: [330, 294], chest: [392, 523, 659, 784, 1047] };
export function sfx(name: keyof typeof TUNES) {
  const c = context();
  if (!c || !sfxVolume) return;
  TUNES[name].forEach((f, i) => tone(f, i * 0.09, 0.2, 0.18 * sfxVolume, c.destination, 'triangle'));
}

const LOOP = [262, 330, 392, 330, 294, 349, 440, 349];
export function setVolumes(sfxLevel: number, music: number) {
  sfxVolume = sfxLevel;
  musicVolume = music;
  clearInterval(timer);
  if (!music) { musicGain?.gain.setValueAtTime(0, ctx?.currentTime ?? 0); return; }
  const c = context();
  if (!c) return;
  if (!musicGain) { musicGain = c.createGain(); musicGain.connect(c.destination); }
  duck(ducked);
  let step = 0;
  timer = window.setInterval(() => {
    if (c.state === 'running' && !document.hidden) tone(LOOP[step++ % LOOP.length], 0, 0.5, 0.08, musicGain!);
  }, 450);
}
export function duck(on: boolean) {
  ducked = on;
  if (musicGain && ctx) musicGain.gain.setTargetAtTime(musicVolume * (on ? 0.15 : 1), ctx.currentTime, 0.1);
}
