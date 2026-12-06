// คิวเสียงกลาง: ไม่มีสองคลิปดังพร้อมกัน
import { Howl, Howler } from 'howler';
import manifest from '../content/audio-manifest.json';
import { db, type Settings } from './db';
import { duck } from './sfx';

export interface Clip { lang: 'en' | 'th'; id: string; text: string }
const files = manifest as Record<string, number>;
export const audioPath = (key: string) => `${import.meta.env.BASE_URL}audio/${key}.mp3`;

let token = 0;
let current: { stop: () => void } | null = null;
let settings: Pick<Settings, 'thMode' | 'slow'> = { thMode: 'auto', slow: false };
let lastThai: Clip[] = [];
let warned = false;
const listeners = new Set<(text: string) => void>();

/** แจ้งเมื่อเครื่องไม่มีเสียงของภาษานั้น เพื่อแสดงข้อความตัวใหญ่แทน */
export const onNoVoice = (fn: (text: string) => void) => { listeners.add(fn); return () => void listeners.delete(fn); };
export const configureAudio = (s: Settings) => { settings = s; };

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : undefined);
synth()?.getVoices();

function voiceFor(lang: 'en' | 'th') {
  const voices = synth()?.getVoices() ?? [];
  const match = voices.filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(lang));
  return { voice: match.find((v) => v.localService) ?? match[0], known: voices.length > 0 };
}

function playUrl(url: string, rate: number) {
  return new Promise<boolean>((resolve) => {
    const howl = new Howl({
      src: [url], format: ['mp3', 'wav', 'webm', 'm4a'], rate, html5: false,
      onend: () => done(true), onloaderror: () => done(false), onplayerror: () => done(false),
    });
    const timer = setTimeout(() => done(false), 15000);
    function done(ok: boolean) { clearTimeout(timer); howl.unload(); resolve(ok); }
    current = { stop: () => { howl.stop(); done(true); } };
    howl.play();
  });
}

function speak(c: Clip, rate: number) {
  const s = synth();
  const { voice, known } = voiceFor(c.lang);
  if (!s || (known && !voice)) {
    if (!warned || c.lang === 'th') { warned = true; listeners.forEach((fn) => fn(c.text)); }
    return wait(900);
  }
  return new Promise<void>((resolve) => {
    const u = new SpeechSynthesisUtterance(c.text);
    u.lang = c.lang === 'th' ? 'th-TH' : 'en-US';
    if (voice) u.voice = voice;
    u.rate = rate;
    // บางเครื่องไม่ส่ง onend จึงต้องมีเวลาสำรอง
    const timer = setTimeout(done, 1500 + c.text.length * 130);
    function done() { clearTimeout(timer); resolve(); }
    u.onend = u.onerror = done;
    current = { stop: () => { s.cancel(); done(); } };
    s.speak(u);
  });
}

async function playOne(c: Clip, slower: boolean) {
  const rate = (settings.slow ? 0.75 : 1) * (slower ? 0.8 : 1);
  const key = `${c.lang}/${c.id}`;
  const recording = await db.recordings.get(`${c.lang}:${c.id}`).catch(() => undefined);
  if (recording) {
    const url = URL.createObjectURL(recording.blob);
    const ok = await playUrl(url, rate);
    URL.revokeObjectURL(url);
    if (ok) return;
  }
  if (files[key] && (await playUrl(audioPath(key), rate))) return;
  await speak(c, 0.9 * rate);
}

export function stopAudio() {
  token++;
  current?.stop();
  current = null;
  synth()?.cancel();
  duck(false);
}

export interface PlayOptions { mode?: Settings['thMode']; slower?: boolean }

/** เล่นคลิปตามลำดับ คืนค่าเมื่อจบหรือถูกแทรก */
export async function play(clips: Clip[], opts: PlayOptions = {}) {
  stopAudio();
  const mine = token;
  const mode = opts.mode ?? settings.thMode;
  const th = clips.filter((c) => c.lang === 'th');
  if (th.length) lastThai = th;
  const hasEnglish = clips.some((c) => c.lang === 'en');
  duck(true);
  let previous: Clip | undefined;
  for (const c of clips) {
    const translation = c.lang === 'th' && hasEnglish;
    if (translation && mode === 'tap') continue;
    if (previous) await wait(previous.lang === 'en' && translation && mode === 'delayed' ? 2000 : 400);
    if (mine !== token) return;
    await playOne(c, !!opts.slower);
    if (mine !== token) return;
    previous = c;
  }
  duck(false);
}

/** ปุ่ม TH: เล่นคำแปลไทยล่าสุดหรือที่ระบุ */
export const playThai = (clips?: Clip[]) => play(clips?.length ? clips.filter((c) => c.lang === 'th') : lastThai, { mode: 'auto' });

export function unlockAudio() {
  void Howler.ctx?.resume();
  const s = synth();
  if (s && !s.speaking) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; s.speak(u); }
}

export function preload(clips: Clip[]) {
  for (const c of clips) if (files[`${c.lang}/${c.id}`]) void fetch(audioPath(`${c.lang}/${c.id}`)).catch(() => {});
}
