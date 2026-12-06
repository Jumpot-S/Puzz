// ทางเดียวที่เกมใช้อ่านเนื้อหา
import wordsJson from '../content/words.json';
import letters from '../content/thai-letters.json';
import sentencesJson from '../content/sentences.json';
import storiesJson from '../content/stories.json';
import phrasesJson from '../content/phrases.json';
import type { Clip } from './audio';

export type Lang = 'th' | 'en';
export const LEVELS = ['K1', 'K2', 'K3', 'P1', 'P2', 'P3', 'P4', 'P5', 'P6'] as const;
export interface Word {
  id: string; en: string; th: string; emoji: string; category: string; level: string;
  phonics: { initial: string; cvc: boolean; sight: boolean };
  thai: { initial: string; class: string; tone: string; final: string; cluster: boolean };
  image?: Blob; listId?: number;
}
export type Sentence = (typeof sentencesJson)[number];
export type Story = (typeof storiesJson)[number];

export const words = wordsJson as Word[];
export const consonants = letters.consonants;
export const sentences = sentencesJson;
export const stories = storiesJson;
export const phrases = phrasesJson as Record<string, { en: string; th: string }>;

/** ระดับของผู้เล่น (0..8) -> ระดับคำ 0=K, 1..6=ป.1..ป.6 */
export const wordLevel = (level: number) => Math.max(0, level - 2);
export const levelNumber = (s: string) => (s.startsWith('P') ? Number(s[1]) : 0);

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

/** คัดรายการตามระดับ; diff -1 ง่ายลง, +1 ยากขึ้น */
export function byLevel<T extends { level: string }>(list: readonly T[], level: number, diff = 0): T[] {
  const present = list.map((x) => levelNumber(x.level));
  const centre = Math.min(Math.max(wordLevel(level) + diff, Math.min(...present)), Math.max(...present));
  return list.filter((x) => levelNumber(x.level) <= centre && levelNumber(x.level) >= centre - 1);
}

/** เลือกของที่ยังไม่ได้ใช้ในรอบนี้ */
export function fresh<T extends { id: string }>(pool: T[], used: Set<string>): T {
  const left = pool.filter((x) => !used.has(x.id));
  return pick(left.length ? left : pool);
}

/** ตัวเลือก: คำตอบ 1 + ตัวลวงที่ภาพและคำไม่ซ้ำ */
export function choices(answer: Word, pool: Word[], count: number): Word[] {
  const out = [answer];
  for (const w of shuffle(pool.length >= count * 2 ? pool : words)) {
    if (out.length >= count) break;
    if (out.every((o) => o.emoji !== w.emoji && o.en !== w.en && o.th !== w.th)) out.push(w);
  }
  return shuffle(out);
}

export const clip = (lang: Lang, id: string, text: string): Clip => ({ lang, id, text });
/** อังกฤษแล้วตามด้วยไทยเสมอ */
export const enTh = (item: { id: string; en: string; th: string }): Clip[] => [clip('en', item.id, item.en), clip('th', item.id, item.th)];
export const phrase = (key: string): Clip[] => enTh({ id: `ui_${key}`, ...phrases[key] });
/** ภาษาที่กำลังฝึก: ไทยอ่านไทย, อังกฤษอ่านอังกฤษแล้วแปลไทย */
export const wordClips = (w: Word, lang: Lang): Clip[] => (lang === 'th' ? [clip('th', w.id, w.th)] : enTh(w));

export const englishLetters = [...'abcdefghijklmnopqrstuvwxyz'].map((c) => {
  const w = words.find((x) => x.en[0] === c && !x.en.includes(' ') && x.category !== 'numbers');
  return { char: c, word: w ?? { id: 'w_x', en: 'box', th: 'กล่อง', emoji: '📦' } };
});
