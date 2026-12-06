import { useCallback, useState } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { Pic } from '../../components/ui';
import { meta } from '../meta';
import { clip, consonants, englishLetters, enTh, phrase } from '../../services/content';
import { db, type Settings } from '../../services/db';
import { useApp } from '../../components/AppContext';
import TracePad, { type TraceMode } from './TracePad';
import { strokeData } from './strokes';

interface TraceItem extends Item { char: string; emoji: string; caption: string }
const SHAPES = [
  ['|', 'line down', 'เส้นตรงลง'], ['-', 'line across', 'เส้นนอน'], ['/', 'slanted line', 'เส้นเฉียง'],
  ['○', 'circle', 'วงกลม'], ['~', 'wave', 'เส้นคลื่น'],
];
type Set_ = 'letters' | 'lower' | 'shapes';

function all(lang: 'th' | 'en', set: Set_): TraceItem[] {
  if (set === 'shapes') {
    return SHAPES.map(([char, en, th], i) => ({ id: `shape_${i}`, char, emoji: '✨', caption: th, clips: enTh({ id: `shape_${i}`, en, th }) }));
  }
  if (lang === 'th') {
    return consonants.map((c) => ({ id: c.id, char: c.char, emoji: c.emoji, caption: c.say, clips: [clip('th', c.id, c.say)] }));
  }
  return englishLetters.map(({ char, word }) => {
    const c = set === 'lower' ? char : char.toUpperCase();
    const id = `letter_${char}`;
    return {
      id: `${id}_${set}`, char: c, emoji: word.emoji, caption: `${word.en} · ${word.th}`,
      clips: [clip('en', id, `${char.toUpperCase()}. ${word.en}.`), clip('th', word.id, word.th)],
    };
  });
}

export default function MagicTrace() {
  const { profile } = useApp();
  const [set, setSet] = useState<Set_>('letters');
  const [mode, setMode] = useState<TraceMode | 'auto'>('auto');
  const settings: Settings | undefined = profile?.settings;

  // เรียงตามลำดับ เริ่มจากตัวที่ยังไม่คล่อง
  const make = useCallback(async (ctx: Ctx) => {
    const list = all(ctx.lang, set);
    const done = await db.progress.where('profileId').equals(ctx.profileId).toArray();
    const box = new Map(done.map((p) => [p.itemId, p.box + p.lastSeen / 1e15]));
    const left = list.filter((x) => !ctx.used.has(x.id));
    left.sort((a, b) => (box.get(a.id) ?? 0) - (box.get(b.id) ?? 0));
    let item = left[0];
    if (!item) return null;
    if (ctx.lang === 'th' && settings?.thaiThenEnglish) {
      const c = consonants.find((x) => x.id === item.id);
      if (c) item = { ...item, clips: [...item.clips, clip('en', `${c.id}_en`, c.en)] };
    }
    return item;
  }, [set, settings?.thaiThenEnglish]);

  const chooser = (
    <div className="flex flex-col items-center gap-2">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="ชุดฝึก">
        {([['letters', '🔤 ก / ABC'], ['lower', '🔡 abc'], ['shapes', '➰ เส้น']] as const).map(([k, label]) => (
          <button key={k} className={`btn ${set === k ? 'bg-sky' : ''}`} aria-pressed={set === k} onClick={() => setSet(k)}>{label}</button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="แบบฝึก">
        {([['auto', '🪄 อัตโนมัติ'], ['guided', '🟢 มีเส้นนำ'], ['faded', '🌫️ เส้นจาง'], ['free', '✍️ เขียนเอง']] as const).map(([k, label]) => (
          <button key={k} className={`btn text-base ${mode === k ? 'bg-sky' : ''}`} aria-pressed={mode === k} onClick={() => setMode(k)}>{label}</button>
        ))}
      </div>
    </div>
  );

  return (
    <GameShell meta={meta('magic-trace')} rounds={set === 'shapes' ? 5 : 6} make={make} extra={chooser}>
      {(item, api) => <Round item={item} api={api} mode={mode === 'auto' ? (api.diff > 0 ? 'faded' : 'guided') : mode} />}
    </GameShell>
  );
}

function Round({ item, api, mode }: { item: TraceItem; api: Api; mode: TraceMode }) {
  const [done, setDone] = useState(false);
  const strokes = strokeData.get(item.char)!;
  // เด็กเล็กและคนที่เพิ่งพลาดได้ระยะผ่อนมากกว่า
  const tolerance = (api.level <= 2 ? 11 : 9) + Math.min(api.misses, 2) * 2;
  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-2">
      <p className="flex items-center gap-2 text-2xl font-bold"><Pic emoji={item.emoji} size="2.5rem" /> {item.caption}</p>
      <TracePad strokes={strokes} mode={mode} tolerance={tolerance}
        onHint={(kind) => { api.miss(); api.say(phrase(kind)); }}
        onDone={() => { setDone(true); api.done(item.clips); }} />
      {done && <div className="pop-in pointer-events-none absolute inset-0 grid place-items-center"><span className="bob"><Pic emoji={item.emoji} size="min(60vw,14rem)" /></span></div>}
    </div>
  );
}
