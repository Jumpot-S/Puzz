import { useCallback, useState } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { meta } from '../meta';
import { clip, fresh, shuffle } from '../../services/content';
import { Pic } from '../../components/ui';
import { TONE_SETS } from './sets';

interface Climb extends Item { options: [string, string, string][]; answer: string; step: number }

export default function ToneClimber() {
  const make = useCallback((ctx: Ctx): Climb => {
    const all = TONE_SETS.flatMap((set, s) => set.map((w, i) => ({ id: `tone_${s}_${i}`, set, w })));
    const chosen = fresh(all, ctx.used);
    const [word] = chosen.w;
    return { id: chosen.id, answer: word, step: ctx.index, options: shuffle(chosen.set), clips: [clip('th', chosen.id, word)] };
  }, []);
  return (
    <GameShell meta={meta('tone-climber')} rounds={8} make={make} hint={(i) => <>ความหมาย: {i.options.find((o) => o[0] === i.answer)![1]}</>}>
      {(item, api) => <Round item={item} api={api} />}
    </GameShell>
  );
}

function Round({ item, api }: { item: Climb; api: Api }) {
  const [up, setUp] = useState(false);
  return (
    <div className="flex flex-1 gap-3">
      <div className="relative w-20 rounded-2xl bg-gradient-to-t from-[#8d6e63] to-sky" aria-label={`ปีนได้ ${item.step} ขั้น`}>
        <span className="absolute left-1/2 -translate-x-1/2 text-4xl transition-all duration-700" style={{ bottom: `${((item.step + (up ? 1 : 0)) / 8) * 85}%` }}>🧗</span>
        <span className="absolute left-1/2 top-1 -translate-x-1/2 text-2xl">🚩</span>
      </div>
      <div className="flex flex-1 flex-col justify-center gap-4">
        {item.options.map(([w, , emoji]) => (
          <button key={w} className="tile justify-between px-6 text-5xl" disabled={up}
            onClick={() => { if (w === item.answer) { setUp(true); api.done(item.clips); } else api.miss(); }}>
            <span>{w}</span><Pic emoji={emoji} size="3rem" />
          </button>
        ))}
      </div>
    </div>
  );
}
