import { useCallback, useState } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { meta } from '../meta';
import { WordPic } from '../common';
import { clip, consonants, pick, shuffle, words, type Lang, type Word } from '../../services/content';
import { sfx } from '../../services/sfx';

interface Pond extends Item { fish: Word[]; targets: string[]; letter: string }
const initial = (w: Word, lang: Lang) => (lang === 'th' ? w.thai.initial : w.phonics.initial);

export default function FishingPhonics() {
  const make = useCallback((ctx: Ctx): Pond => {
    const list = [...words.filter((w) => w.level === 'K' || w.level === 'P1'), ...ctx.custom].filter((w) => w.category !== 'numbers' && w.category !== 'colours');
    const groups = new Map<string, Word[]>();
    for (const w of shuffle(list)) {
      const k = initial(w, ctx.lang);
      const g = groups.get(k) ?? [];
      if (k && g.every((x) => x.th !== w.th && x.en !== w.en)) groups.set(k, [...g, w]);
    }
    const usable = [...groups].filter(([k, g]) => g.length >= 2 && !ctx.used.has(`${ctx.lang}_${k}`));
    const [letter, group] = pick(usable);
    const targets = group.slice(0, ctx.diff > 0 ? 3 : 2);
    const others = shuffle(list.filter((w) => initial(w, ctx.lang) !== letter && targets.every((t) => t.emoji !== w.emoji))).slice(0, 3 + ctx.diff);
    const name = consonants.find((c) => c.char === letter)?.say ?? letter;
    const first = targets[0];
    const clips = ctx.lang === 'th'
      ? [clip('th', `sound_th_${letter.codePointAt(0)}`, `หาคำที่ขึ้นต้นด้วย ${name} เหมือน ${first.th}`)]
      : [clip('en', `sound_${letter}_${first.id}`, `Find words that start like ${first.en}.`), clip('th', `sound_like_${first.id}`, `หาคำที่ขึ้นต้นเสียงเดียวกับ ${first.th}`)];
    return { id: `${ctx.lang}_${letter}`, letter, clips, targets: targets.map((w) => w.id), fish: shuffle([...targets, ...others]) };
  }, []);
  return (
    <GameShell meta={meta('fishing-phonics')} make={make} hint={(i) => <>ขึ้นต้นด้วย <b>{i.letter}</b></>}>
      {(item, api) => <Round item={item} api={api} />}
    </GameShell>
  );
}

function Round({ item, api }: { item: Pond; api: Api }) {
  const [caught, setCaught] = useState<string[]>([]);
  const cast = (w: Word) => {
    api.say(api.lang === 'th' ? [clip('th', w.id, w.th)] : [clip('en', w.id, w.en), clip('th', w.id, w.th)]);
    if (!item.targets.includes(w.id)) return setTimeout(api.miss, 1200);
    sfx('pop');
    const next = [...caught, w.id];
    setCaught(next);
    if (next.length === item.targets.length) api.done();
  };
  return (
    <div className="flex flex-1 flex-col gap-3">
      <p className="text-center text-2xl" aria-label="จำนวนปลาที่ต้องตก">🪣 {item.targets.map((id) => (caught.includes(id) ? '🐟' : '⚪')).join(' ')}</p>
      <div className="grid flex-1 grid-cols-2 content-center gap-4 rounded-3xl bg-gradient-to-b from-sky to-[#5aa9e6] p-3 sm:grid-cols-3">
        {item.fish.map((w, i) => (
          <button key={w.id} disabled={caught.includes(w.id)} onClick={() => cast(w)} aria-label={w.th}
            className="bob relative flex min-h-24 items-center justify-center rounded-[50%] border-4 border-ink/20 bg-white/95 disabled:opacity-20" style={{ animationDelay: `${i * -0.5}s` }}>
            <WordPic word={w} size="3.5rem" />
            <span aria-hidden className="absolute -right-2 top-1/2 -translate-y-1/2 text-2xl text-white">◀</span>
          </button>
        ))}
      </div>
    </div>
  );
}
