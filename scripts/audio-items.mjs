// รายการคลิปทั้งหมดที่ต้องมีเสียง (id ตรงกับที่แอปใช้)
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const json = (f) => JSON.parse(read(`content/${f}`));

export function audioItems() {
  const items = new Map();
  const add = (lang, id, text) => items.set(`${lang}/${id}`, { lang, id, text });
  const both = (id, en, th) => { add('en', id, en); add('th', id, th); };
  const words = json('words.json');
  for (const w of words) {
    both(w.id, w.en, w.th);
    if (w.category === 'fruits' || w.category === 'food') both(`want_${w.id}`, `I want ${w.en}.`, `ฉันอยากกิน${w.th}`);
  }
  const letters = json('thai-letters.json');
  for (const c of letters.consonants) { add('th', c.id, c.say); add('en', `${c.id}_en`, c.en); }
  for (const v of letters.vowels) add('th', v.id, v.say);
  for (const t of letters.tones) add('th', t.id, t.name);
  for (const c of 'abcdefghijklmnopqrstuvwxyz') {
    const w = words.find((x) => x.en[0] === c && !x.en.includes(' ') && x.category !== 'numbers') ?? { en: 'box' };
    add('en', `letter_${c}`, `${c.toUpperCase()}. ${w.en}.`);
  }
  add('th', 'w_x', 'กล่อง');
  [['line down', 'เส้นตรงลง'], ['line across', 'เส้นนอน'], ['slanted line', 'เส้นเฉียง'], ['circle', 'วงกลม'], ['wave', 'เส้นคลื่น']]
    .forEach(([en, th], i) => both(`shape_${i}`, en, th));
  for (const s of json('sentences.json')) both(s.id, s.en, s.th);
  for (const s of json('stories.json')) for (const p of [...s.pages, ...s.questions]) both(p.id, p.en, p.th);
  for (const [key, p] of Object.entries(json('phrases.json'))) both(`ui_${key}`, p.en, p.th);
  for (const [c, ct] of [['red', 'สีแดง'], ['blue', 'สีน้ำเงิน'], ['green', 'สีเขียว'], ['yellow', 'สีเหลือง']]) {
    for (const [t, tt] of [['car', 'รถ'], ['house', 'บ้าน'], ['fish', 'ปลา'], ['balloon', 'ลูกโป่ง'], ['flower', 'ดอกไม้']]) {
      both(`simon_${t}_${c}`, `Touch the ${c} ${t}.`, `แตะ${tt}${ct}`);
    }
  }
  both('simon_left', 'Touch the thing on the far left.', 'แตะของที่อยู่ซ้ายสุด');
  both('simon_right', 'Touch the thing on the far right.', 'แตะของที่อยู่ขวาสุด');
  const sets = read('games/tone-climber/sets.ts').split('\n').filter((l) => l.trim().startsWith('[['));
  sets.forEach((line, s) => [...line.matchAll(/\['([^']+)', '/g)].forEach((m, i) => add('th', `tone_${s}_${i}`, m[1])));
  return [...items.values()];
}
