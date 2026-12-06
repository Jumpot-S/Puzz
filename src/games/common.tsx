// ตัวช่วยที่หลายเกมใช้ร่วมกัน
import type { Ctx, Item } from '../components/GameShell';
import { byLevel, choices, fresh, words, wordClips, type Lang, type Word } from '../services/content';
import { Pic } from '../components/ui';

export const pool = (ctx: Ctx, filter: (w: Word) => boolean = () => true) =>
  [...byLevel(words, ctx.level, ctx.diff), ...ctx.custom].filter(filter);

export interface ChoiceItem extends Item { word: Word; options: Word[] }

export function choiceItem(ctx: Ctx, filter?: (w: Word) => boolean, base = 3): ChoiceItem {
  const list = pool(ctx, filter);
  const word = fresh(list, ctx.used);
  return { id: word.id, word, clips: wordClips(word, ctx.lang), options: choices(word, list, base + ctx.diff) };
}

export const WordPic = ({ word, size }: { word: Word; size?: string }) => <Pic emoji={word.emoji} image={word.image} size={size} label={word.th} />;
export const text = (w: Word, lang: Lang) => (lang === 'th' ? w.th : w.en);
/** คำใบ้: ตัวอักษรแรก + รูป */
export const firstLetter = (item: { word?: Word }, lang: Lang = 'en') =>
  item.word && <span className="flex items-center justify-center gap-2"><WordPic word={item.word} size="2rem" /> {[...text(item.word, lang)][0]}…</span>;
