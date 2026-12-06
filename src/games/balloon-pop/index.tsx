import { useCallback, useState } from 'react';
import GameShell, { type Api, type Ctx } from '../../components/GameShell';
import { meta } from '../meta';
import { choiceItem, firstLetter, WordPic, type ChoiceItem } from '../common';
import { sfx } from '../../services/sfx';

const COLOURS = [['#e57373', '▲'], ['#64b5f6', '●'], ['#81c784', '■'], ['#ffd54f', '★']];

export default function BalloonPop() {
  const make = useCallback((ctx: Ctx) => choiceItem(ctx), []);
  return <GameShell meta={meta('balloon-pop')} rounds={8} make={make} hint={(i) => firstLetter(i)}>{(item, api) => <Round item={item} api={api} />}</GameShell>;
}

function Round({ item, api }: { item: ChoiceItem; api: Api }) {
  const [gone, setGone] = useState<string[]>([]);
  return (
    <div className="grid flex-1 grid-cols-2 content-center justify-items-center gap-4 overflow-hidden">
      {item.options.map((w, i) => (
        <button key={w.id} aria-label={w.th} disabled={gone.includes(w.id)}
          onClick={() => {
            if (w.id === item.word.id) { sfx('pop'); setGone(item.options.map((o) => o.id)); api.done(item.clips); }
            else { sfx('whoosh'); setGone((g) => [...g, w.id]); api.miss(); }
          }}
          className={`flex flex-col items-center transition-all duration-700 ${gone.includes(w.id) ? (w.id === item.word.id ? 'scale-150 opacity-0' : '-translate-y-[80vh] opacity-0') : ''}`}>
          <span className="bob grid h-36 w-32 place-items-center rounded-[50%] border-4 border-ink/20 shadow-lg" style={{ background: COLOURS[i][0], animationDelay: `${i * -0.6}s` }}>
            <span className="grid h-24 w-24 place-items-center rounded-full bg-white/90"><WordPic word={w} size="4rem" /></span>
          </span>
          <span aria-hidden className="text-ink/60">{COLOURS[i][1]}<br />│</span>
        </button>
      ))}
    </div>
  );
}
