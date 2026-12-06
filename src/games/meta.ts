import type { Lang } from '../services/content';

export interface GameMeta {
  id: string; icon: string; th: string; en: string;
  skill: 'writing' | 'listening';
  /** ระดับที่เหมาะ 0=K1 ... 8=ป.6 */
  min: number; max: number; langs: Lang[];
}
const both: Lang[] = ['en', 'th'];
const g = (id: string, icon: string, th: string, en: string, skill: GameMeta['skill'], min: number, max: number, langs = both): GameMeta =>
  ({ id, icon, th, en, skill, min, max, langs });

export const games: GameMeta[] = [
  g('magic-trace', '✏️', 'เขียนเสกมนต์', 'Magic Trace', 'writing', 0, 4, ['th', 'en']),
  g('balloon-pop', '🎈', 'แตะลูกโป่ง', 'Balloon Pop', 'listening', 0, 4),
  g('hungry-monster', '👾', 'สัตว์ประหลาดหิว', 'Hungry Monster', 'listening', 0, 5),
  g('spelling-train', '🚂', 'รถไฟสะกดคำ', 'Spelling Train', 'writing', 3, 6),
  g('memory-match', '🃏', 'จับคู่ความจำ', 'Memory Match', 'listening', 1, 8, ['en']),
  g('simon-says', '🕵️', 'นักสืบฟังคำสั่ง', 'Simon Says', 'listening', 1, 5),
  g('fishing-phonics', '🎣', 'ตกปลาเสียงต้น', 'Fishing Phonics', 'listening', 2, 4),
  g('tone-climber', '🧗', 'ปีนเสียงวรรณยุกต์', 'Tone Climber', 'listening', 4, 7, ['th']),
  g('dictation-rocket', '🚀', 'จรวดเขียนตามคำบอก', 'Dictation Rocket', 'writing', 5, 8),
  g('sentence-bridge', '🌉', 'สะพานประโยค', 'Sentence Bridge', 'writing', 4, 8),
  g('story-quest', '📖', 'ผจญภัยนิทาน', 'Story Quest', 'listening', 5, 8, ['en']),
  g('word-garden', '🌻', 'สวนคำศัพท์', 'Word Garden', 'listening', 0, 8),
];
export const meta = (id: string) => games.find((x) => x.id === id)!;
