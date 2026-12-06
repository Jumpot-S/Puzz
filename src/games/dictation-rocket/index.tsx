import { useCallback, useEffect, useState } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { meta } from '../meta';
import { pool, WordPic } from '../common';
import { byLevel, clip, enTh, fresh, sentences, wordClips, type Word } from '../../services/content';
import { sfx } from '../../services/sfx';
import Keyboard from './Keyboard';
import { show } from '../spelling-train';

interface Dictation extends Item { answer: string; meaning: string }
/** ไม่สนตัวพิมพ์ใหญ่เล็ก เว้นวรรคเกิน และเครื่องหมายวรรคตอน */
export const normalise = (s: string, lang: 'th' | 'en') => {
  const t = s.toLowerCase().replace(/[.,!?"]/g, '').trim();
  return lang === 'th' ? t.replace(/\s+/g, '') : t.replace(/\s+/g, ' ');
};

export default function DictationRocket() {
  const make = useCallback((ctx: Ctx): Dictation => {
    // ป.5 ขึ้นไป หรือเมื่อเก่งขึ้น ให้เขียนประโยค
    if ((ctx.level >= 7 && ctx.index % 2 === 1) || (ctx.diff > 0 && ctx.level >= 6)) {
      const s = fresh(byLevel(sentences, ctx.level, ctx.diff), ctx.used);
      return {
        id: s.id, answer: normalise(ctx.lang === 'th' ? s.th : s.en, ctx.lang), meaning: s.th,
        clips: ctx.lang === 'th' ? [clip('th', s.id, s.th)] : enTh(s),
      };
    }
    const w: Word = fresh(pool(ctx, (x) => (ctx.lang === 'th' ? x.th.length : x.en.length) <= 10 + ctx.diff * 3), ctx.used);
    return { id: w.id, word: w, answer: normalise(ctx.lang === 'th' ? w.th : w.en, ctx.lang), meaning: w.th, clips: wordClips(w, ctx.lang) };
  }, []);
  return (
    <GameShell meta={meta('dictation-rocket')} make={make} hint={(i) => <>ขึ้นต้นว่า <b>{[...i.answer].slice(0, 2).join('')}…</b></>}>
      {(item, api) => <Round item={item} api={api} />}
    </GameShell>
  );
}

function Round({ item, api }: { item: Dictation; api: Api }) {
  const [typed, setTyped] = useState('');
  const [done, setDone] = useState(false);
  const chars = [...typed];
  const answer = [...item.answer];
  const correct = chars.findIndex((c, i) => c.toLowerCase() !== answer[i]);
  const fuel = (correct < 0 ? chars.length : correct) / answer.length;

  const add = (c: string) => {
    if (done || chars.length >= answer.length + 3) return;
    const next = typed + c;
    setTyped(next);
    if (normalise(next, api.lang) === item.answer) {
      setDone(true);
      sfx('whoosh');
      api.done(item.clips);
    } else if (c !== ' ' && c.toLowerCase() !== answer[[...next].length - 1]) api.miss();
    else sfx('pop');
  };
  const back = () => !done && setTyped(chars.slice(0, -1).join(''));

  useEffect(() => {
    // ใช้คีย์บอร์ดจริงบนคอมพิวเตอร์ได้ด้วย
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      if (e.key === 'Backspace') back();
      else if ([...e.key].length === 1) { e.preventDefault(); add(e.key); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="flex flex-1 flex-col justify-between gap-2">
      <div className="flex items-center justify-center gap-3">
        <span className={`text-5xl transition-transform duration-1000 ${done ? '-translate-y-[60vh]' : ''}`}>🚀</span>
        <div className="h-5 w-40 overflow-hidden rounded-full border-2 border-ink/30 bg-white" role="progressbar" aria-label="เชื้อเพลิง" aria-valuenow={Math.round(fuel * 100)}>
          <div className="h-full bg-sun transition-all" style={{ width: `${(done ? 1 : fuel) * 100}%` }} />
        </div>
        {item.word && <WordPic word={item.word} size="3rem" />}
      </div>
      <div className="flex min-h-16 flex-wrap content-center justify-center gap-1 rounded-2xl border-4 border-dashed border-leaf/40 bg-white p-2 text-3xl" aria-live="polite">
        {chars.map((c, i) => {
          const ok = c.toLowerCase() === answer[i];
          return (
            <span key={i} className={`min-w-6 border-b-4 text-center ${ok ? 'border-leaf text-leaf' : 'border-dashed border-berry text-berry'}`}>
              {c === ' ' ? '␣' : show(c)}<small className="block text-xs">{ok ? '✓' : '↻'}</small>
            </span>
          );
        })}
        {!done && <span className="animate-pulse">▏</span>}
      </div>
      <Keyboard lang={api.lang} onKey={add} onBack={back} />
    </div>
  );
}
