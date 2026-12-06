import { useCallback, useState } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { meta } from '../meta';
import { pool, WordPic } from '../common';
import { clip, shuffle, type Word } from '../../services/content';

type Kind = 'pic' | 'en' | 'th';
interface Card { key: string; word: Word; kind: Kind }
interface Board extends Item { cards: Card[]; pairs: number }
const KINDS: Kind[][] = [['pic', 'en'], ['pic', 'th'], ['en', 'th']];

export default function MemoryMatch() {
  const make = useCallback((ctx: Ctx): Board => {
    const pairs = Math.min(8, (ctx.level <= 2 ? 3 : ctx.level <= 4 ? 4 : 6) + ctx.diff);
    const chosen: Word[] = [];
    for (const w of shuffle(pool(ctx))) {
      if (chosen.every((c) => c.emoji !== w.emoji && c.th !== w.th && c.en !== w.en)) chosen.push(w);
      if (chosen.length === pairs) break;
    }
    // อนุบาลจับคู่รูปกับคำอังกฤษ ชั้นโตสลับ 3 แบบ
    const cards = chosen.flatMap((word, i) => (ctx.level <= 2 ? KINDS[0] : KINDS[i % 3]).map((kind) => ({ key: `${word.id}-${kind}`, word, kind })));
    return { id: `board_${ctx.index}_${Date.now()}`, cards: shuffle(cards), pairs: chosen.length, clips: [] };
  }, []);
  return <GameShell meta={meta('memory-match')} rounds={1} make={make}>{(item, api) => <Round board={item} api={api} />}</GameShell>;
}

function Round({ board, api }: { board: Board; api: Api }) {
  const [open, setOpen] = useState<Card[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const flip = (card: Card) => {
    if (open.length === 2 || open.includes(card) || matched.includes(card.word.id)) return;
    const w = card.word;
    api.say(card.kind === 'th' ? [clip('th', w.id, w.th)] : [clip('en', w.id, w.en), clip('th', w.id, w.th)]);
    const next = [...open, card];
    setOpen(next);
    if (next.length < 2) return;
    if (next[0].word.id === w.id) {
      const done = [...matched, w.id];
      setMatched(done);
      setOpen([]);
      api.note(w.id, true);
      if (done.length === board.pairs) api.done();
    } else setTimeout(() => setOpen([]), 1500);
  };
  return (
    <div className="grid flex-1 content-center gap-2" style={{ gridTemplateColumns: `repeat(${board.cards.length > 9 ? 4 : 3}, minmax(0,1fr))` }}>
      {board.cards.map((c, i) => {
        const up = open.includes(c) || matched.includes(c.word.id);
        return (
          <button key={c.key} onClick={() => flip(c)} aria-label={up ? c.word.th : `การ์ดใบที่ ${i + 1}`}
            className={`btn aspect-square h-auto w-full flex-col break-all p-1 ${up ? 'pop-in' : 'bg-leaf text-white'} ${matched.includes(c.word.id) ? 'border-4 border-leaf bg-sky' : ''}`}>
            {!up ? <span className="text-4xl">❓</span> : c.kind === 'pic' ? <WordPic word={c.word} size="3.5rem" /> : (
              <><span className="text-lg leading-tight">{c.kind === 'en' ? c.word.en : c.word.th}</span><small>{c.kind === 'en' ? 'EN' : 'ไทย'}</small></>
            )}
          </button>
        );
      })}
    </div>
  );
}
