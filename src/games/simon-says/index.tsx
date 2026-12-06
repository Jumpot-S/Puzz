import { useCallback } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { meta } from '../meta';
import { clip, pick, shuffle } from '../../services/content';

// สีมีสัญลักษณ์กำกับ ไม่ต้องอาศัยสีอย่างเดียว
const COLOURS = [
  { en: 'red', th: 'สีแดง', hex: '#d32f2f', mark: '▲' }, { en: 'blue', th: 'สีน้ำเงิน', hex: '#1976d2', mark: '●' },
  { en: 'green', th: 'สีเขียว', hex: '#388e3c', mark: '■' }, { en: 'yellow', th: 'สีเหลือง', hex: '#fbc02d', mark: '★' },
];
const THINGS = [
  { en: 'car', th: 'รถ', d: 'M8 62 V48 L24 44 34 28 H70 L82 44 94 48 V62 H82 a10 10 0 0 1-20 0 H40 a10 10 0 0 1-20 0 Z' },
  { en: 'house', th: 'บ้าน', d: 'M50 10 92 46 H80 V88 H60 V62 H40 V88 H20 V46 H8 Z' },
  { en: 'fish', th: 'ปลา', d: 'M8 30 28 50 8 70 Z M24 50 C40 16 76 20 94 50 76 80 40 84 24 50 Z' },
  { en: 'balloon', th: 'ลูกโป่ง', d: 'M50 8 C14 8 14 62 46 70 L40 80 H48 L50 94 53 94 52 80 H60 L54 70 C86 62 86 8 50 8 Z' },
  { en: 'flower', th: 'ดอกไม้', d: 'M50 6a16 16 0 0 1 15 21 16 16 0 0 1 10 30 16 16 0 0 1-25 14 16 16 0 0 1-25-14 16 16 0 0 1 10-30A16 16 0 0 1 50 6ZM46 70h8v24h-8Z' },
];
interface Obj { key: string; thing: number; colour: number }
interface Order extends Item { objects: Obj[]; answer: string; mark: string }

export default function SimonSays() {
  const make = useCallback((ctx: Ctx): Order => {
    const count = 4 + ctx.diff + (ctx.level >= 4 ? 1 : 0);
    const combos = shuffle(THINGS.flatMap((_, thing) => COLOURS.map((__, colour) => ({ key: `${thing}-${colour}`, thing, colour }))));
    const objects = combos.slice(0, count);
    const target = pick(objects);
    const t = THINGS[target.thing], c = COLOURS[target.colour];
    let en = `Touch the ${c.en} ${t.en}.`, th = `แตะ${t.th}${c.th}`, id = `simon_${t.en}_${c.en}`;
    // ยากขึ้น: สั่งตามตำแหน่ง
    if (ctx.diff > 0 && Math.random() < 0.5) {
      const left = Math.random() < 0.5;
      const picked = left ? objects[0] : objects[objects.length - 1];
      en = `Touch the thing on the far ${left ? 'left' : 'right'}.`;
      th = `แตะของที่อยู่${left ? 'ซ้าย' : 'ขวา'}สุด`;
      id = `simon_${left ? 'left' : 'right'}`;
      return { id: `${id}_${ctx.index}`, objects, answer: picked.key, mark: left ? '⬅️' : '➡️', clips: clips(ctx, id, en, th) };
    }
    return { id: `${id}_${ctx.index}`, objects, answer: target.key, mark: c.mark, clips: clips(ctx, id, en, th) };
  }, []);
  return (
    <GameShell meta={meta('simon-says')} rounds={8} make={make} hint={(i) => <>มองหาเครื่องหมาย <b>{i.mark}</b></>}>
      {(item, api) => <Round item={item} api={api} />}
    </GameShell>
  );
}
const clips = (ctx: Ctx, id: string, en: string, th: string) => (ctx.lang === 'th' ? [clip('th', id, th)] : [clip('en', id, en), clip('th', id, th)]);

function Round({ item, api }: { item: Order; api: Api }) {
  return (
    <div className="flex flex-1 items-center">
      {/* แถวเดียวเรียงซ้ายไปขวา เพื่อให้คำสั่งซ้าย/ขวาชัดเจน */}
      <div className="flex w-full justify-between gap-1">
        {item.objects.map((o) => (
          <button key={o.key} aria-label={`${THINGS[o.thing].th}${COLOURS[o.colour].th}`} className="min-h-16 min-w-0 flex-1 rounded-2xl bg-white p-1 shadow"
            onClick={() => (o.key === item.answer ? api.done(item.clips) : api.miss())}>
            <svg viewBox="0 0 100 100" className="w-full">
              <path d={THINGS[o.thing].d} fill={COLOURS[o.colour].hex} stroke="#17332b" strokeWidth="3" strokeLinejoin="round" />
              <text x="50" y="58" textAnchor="middle" fontSize="20" fill="#fff" stroke="#17332b" strokeWidth="3" paintOrder="stroke">{COLOURS[o.colour].mark}</text>
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
