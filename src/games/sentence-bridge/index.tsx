import { useCallback, useState } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { meta } from '../meta';
import { byLevel, clip, enTh, fresh, sentences, shuffle } from '../../services/content';
import { sfx } from '../../services/sfx';

interface Bridge extends Item { planks: string[]; order: number[]; meaning: string }

export default function SentenceBridge() {
  const make = useCallback((ctx: Ctx): Bridge => {
    const s = fresh(byLevel(sentences, ctx.level, ctx.diff), ctx.used);
    const planks = s.tiles[ctx.lang];
    let order = shuffle(planks.map((_, i) => i));
    if (order.every((v, i) => v === i)) order = order.reverse();
    return { id: s.id, planks, order, meaning: s.th, clips: ctx.lang === 'th' ? [clip('th', s.id, s.th)] : enTh(s) };
  }, []);
  return (
    <GameShell meta={meta('sentence-bridge')} make={make} hint={(i) => <>แผ่นแรกคือ <b>{i.planks[0]}</b></>}>
      {(item, api) => <Round item={item} api={api} />}
    </GameShell>
  );
}

function Round({ item, api }: { item: Bridge; api: Api }) {
  const [placed, setPlaced] = useState<number[]>([]);
  const done = placed.length === item.planks.length;
  const tap = (i: number) => {
    // คำซ้ำในประโยคใช้แผ่นไหนก็ได้
    if (item.planks[i] !== item.planks[placed.length]) return api.miss();
    const next = [...placed, i];
    setPlaced(next);
    sfx('pop');
    if (next.length === item.planks.length) api.done(item.clips);
  };
  return (
    <div className="flex flex-1 flex-col justify-around gap-4">
      {api.lang === 'en' && <p className="text-center text-2xl">{item.meaning}</p>}
      <div className="relative min-h-32 rounded-3xl bg-gradient-to-b from-sky to-[#5aa9e6] p-3">
        <span className="absolute top-1 text-4xl transition-all duration-1000" style={{ left: done ? 'calc(100% - 3rem)' : `${(placed.length / item.planks.length) * 80}%` }}>🚶</span>
        <div className="mt-12 flex flex-wrap justify-center gap-1">
          {item.planks.map((_, i) => (
            <span key={i} className={`min-h-12 min-w-14 rounded-lg border-b-8 px-2 py-2 text-center text-xl font-bold ${i < placed.length ? 'border-[#6d4c41] bg-[#d7a86e]' : 'border-white/60 bg-white/30'}`}>
              {i < placed.length ? item.planks[i] : ''}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        {item.order.map((i) => (
          <button key={i} className={`tile bg-[#d7a86e] text-2xl ${placed.includes(i) ? 'invisible' : ''}`} onClick={() => tap(i)}>{item.planks[i]}</button>
        ))}
      </div>
    </div>
  );
}
