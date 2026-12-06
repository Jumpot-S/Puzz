import { useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import GameShell, { type Api, type Ctx } from '../../components/GameShell';
import { meta } from '../meta';
import { choiceItem, firstLetter, text, WordPic, type ChoiceItem } from '../common';
import { useApp } from '../../components/AppContext';
import { choices, shuffle, wordClips, words, type Word } from '../../services/content';
import { db, type Progress } from '../../services/db';

/** ครบกำหนดทบทวน: ถึงวัน nextDue แล้ว */
export const isDue = (p: Progress, now = Date.now()) => p.nextDue <= now;
export const isMastered = (p: Progress) => p.box >= 4;

export default function WordGarden() {
  const { profile, customWords } = useApp();
  const make = useCallback(async (ctx: Ctx): Promise<ChoiceItem> => {
    const all = [...words, ...ctx.custom];
    const mine = await db.progress.where('profileId').equals(ctx.profileId).toArray();
    const due = mine.filter((p) => isDue(p)).sort((a, b) => a.nextDue - b.nextDue);
    const word = due.map((p) => all.find((w) => w.id === p.itemId)).find((w): w is Word => !!w && !ctx.used.has(w.id));
    // ไม่มีคำค้างทบทวน: ปลูกคำใหม่
    if (!word) return choiceItem(ctx, (w) => !mine.some((p) => p.itemId === w.id));
    return { id: word.id, word, clips: wordClips(word, ctx.lang), options: choices(word, shuffle(all.filter((w) => w.level === word.level)), 3 + ctx.diff) };
  }, []);

  const mine = useLiveQuery(() => (profile ? db.progress.where('profileId').equals(profile.id).toArray() : []), [profile?.id]) ?? [];
  const all = [...words, ...customWords];
  const flowers = mine.map((p) => ({ p, w: all.find((w) => w.id === p.itemId) })).filter((f): f is { p: Progress; w: Word } => !!f.w);
  const garden = (
    <div className="w-full rounded-2xl bg-gradient-to-b from-sky to-[#9ccc65] p-3">
      <p className="font-bold">🌸 ดอกไม้ {flowers.filter((f) => isMastered(f.p)).length} · 🌱 กำลังโต {flowers.filter((f) => !isMastered(f.p)).length} · 💧 รอรดน้ำ {flowers.filter((f) => isDue(f.p)).length}</p>
      <div className="flex max-h-40 flex-wrap justify-center gap-2 overflow-y-auto">
        {flowers.slice(-60).map(({ p, w }) => {
          const droop = isDue(p) && p.box > 1;
          return (
            <span key={p.itemId} className="flex flex-col items-center text-xs" title={`${w.en} ${w.th}`}>
              <span className={`text-2xl ${droop ? 'rotate-[50deg] opacity-60' : ''}`}>{isMastered(p) ? '🌸' : '🌱'}</span>
              {w.th}{droop && ' 💧'}
            </span>
          );
        })}
      </div>
    </div>
  );

  return (
    <GameShell meta={meta('word-garden')} rounds={8} make={make} extra={garden} hint={(i) => firstLetter(i)}>
      {(item, api) => <Round item={item} api={api} />}
    </GameShell>
  );
}

function Round({ item, api }: { item: ChoiceItem; api: Api }) {
  return (
    <div className="grid flex-1 grid-cols-2 content-center gap-3">
      {item.options.map((w) => (
        <button key={w.id} className="tile min-h-32 flex-col" onClick={() => (w.id === item.word.id ? api.done(item.clips) : api.miss())}>
          <WordPic word={w} size="4.5rem" />
          {api.level >= 5 && <span className="text-lg">{text(w, api.lang === 'th' ? 'en' : 'th')}</span>}
        </button>
      ))}
    </div>
  );
}
