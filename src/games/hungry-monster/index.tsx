import { useCallback, useState } from 'react';
import GameShell, { type Api, type Ctx } from '../../components/GameShell';
import { meta } from '../meta';
import { choiceItem, firstLetter, WordPic, type ChoiceItem } from '../common';
import { Draggable, Pic } from '../../components/ui';
import { clip } from '../../services/content';

const FOODS = new Set(['fruits', 'food', 'custom']);

export default function HungryMonster() {
  const make = useCallback((ctx: Ctx) => {
    const item = choiceItem(ctx, (w) => FOODS.has(w.category));
    const w = item.word;
    const en = clip('en', `want_${w.id}`, `I want ${w.en}.`);
    const th = clip('th', `want_${w.id}`, `ฉันอยากกิน${w.th}`);
    return { ...item, clips: ctx.lang === 'th' ? [th] : [en, th] };
  }, []);
  return <GameShell meta={meta('hungry-monster')} make={make} hint={(i) => firstLetter(i)}>{(item, api) => <Round item={item} api={api} />}</GameShell>;
}

function Round({ item, api }: { item: ChoiceItem; api: Api }) {
  const [fed, setFed] = useState(false);
  const feed = (id: string) => {
    if (id === item.word.id) { setFed(true); api.done(item.clips); }
    else api.miss();
  };
  return (
    <div className="flex flex-1 flex-col items-center justify-around gap-4">
      <div data-drop="mouth" className="grid h-48 w-48 place-items-center rounded-full border-4 border-dashed border-berry bg-white">
        <span className={fed ? 'pop-in' : 'bob'}><Pic emoji={fed ? '😋' : '👾'} size="8rem" label="สัตว์ประหลาด" /></span>
      </div>
      <p className="text-center text-lg">ลากหรือแตะอาหารเพื่อป้อน</p>
      <div className="flex flex-wrap justify-center gap-3">
        {item.options.map((w) => (
          <Draggable key={w.id} label={w.th} disabled={fed} className="tile h-24 w-24" onUse={(zone) => (zone === undefined || zone === 'mouth') && feed(w.id)}>
            <WordPic word={w} size="4rem" />
          </Draggable>
        ))}
      </div>
    </div>
  );
}
