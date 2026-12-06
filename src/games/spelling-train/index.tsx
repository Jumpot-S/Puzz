import { useCallback, useState } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { meta } from '../meta';
import { pool, WordPic } from '../common';
import { fresh, shuffle, wordClips, type Lang, type Word } from '../../services/content';
import { Draggable } from '../../components/ui';
import { sfx } from '../../services/sfx';

interface Train extends Item { word: Word; letters: string[]; tiles: { key: number; ch: string }[] }
/** สระบน/ล่างและวรรณยุกต์แสดงบนวงกลมประ จะได้ไม่ลอย */
export const show = (ch: string) => (/[ัิ-ฺ็-๎]/.test(ch) ? `◌${ch}` : ch);
const spelling = (w: Word, lang: Lang) => [...(lang === 'th' ? w.th : w.en.toLowerCase())];

export default function SpellingTrain() {
  const make = useCallback((ctx: Ctx): Train => {
    const max = 6 + ctx.diff;
    const list = pool(ctx, (w) => {
      const s = ctx.lang === 'th' ? w.th : w.en;
      return /^[a-zA-Zก-๎]+$/.test(s) && s.length >= 2 && s.length <= max;
    });
    const word = fresh(list.length ? list : pool({ ...ctx, level: 3, diff: 0 }), ctx.used);
    const letters = spelling(word, ctx.lang);
    let tiles = shuffle(letters.map((ch, key) => ({ key, ch })));
    if (tiles.map((t) => t.ch).join('') === letters.join('')) tiles = tiles.reverse();
    return { id: word.id, word, letters, tiles, clips: wordClips(word, ctx.lang) };
  }, []);
  return (
    <GameShell meta={meta('spelling-train')} make={make} hint={(i) => <>ตัวแรกคือ <b>{show(i.letters[0])}</b></>}>
      {(item, api) => <Round item={item} api={api} />}
    </GameShell>
  );
}

function Round({ item, api }: { item: Train; api: Api }) {
  const [used, setUsed] = useState<number[]>([]);
  const [gone, setGone] = useState(false);
  const place = (key: number, ch: string) => {
    if (used.includes(key)) return;
    if (ch !== item.letters[used.length]) return api.miss();
    const next = [...used, key];
    setUsed(next);
    sfx('pop');
    if (next.length === item.letters.length) {
      sfx('whoosh');
      setTimeout(() => setGone(true), 600);
      api.done(item.clips);
    }
  };
  const done = used.length === item.letters.length;
  return (
    <div className="flex flex-1 flex-col items-center justify-around gap-4 overflow-hidden">
      <WordPic word={item.word} size="7rem" />
      {done && <p className="text-4xl font-bold">{item.letters.join('')}</p>}
      <div className={`flex flex-wrap items-end justify-center gap-1 transition-transform duration-1000 ${gone ? 'translate-x-[110vw]' : ''}`}>
        <span className="text-5xl">🚂</span>
        {item.letters.map((_, i) => (
          <div key={i} data-drop="car" className={`grid h-16 w-14 place-items-center rounded-t-xl border-4 border-b-8 border-leaf text-3xl font-bold ${i === used.length ? 'bg-sky' : 'bg-white'}`}>
            {i < used.length ? show(item.letters[i]) : ''}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {item.tiles.map((t) => (
          <Draggable key={t.key} className={`tile ${used.includes(t.key) ? 'invisible' : ''}`} onUse={() => place(t.key, t.ch)}>{show(t.ch)}</Draggable>
        ))}
      </div>
    </div>
  );
}
