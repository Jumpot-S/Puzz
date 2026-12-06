// สร้างไฟล์ JSON ใน src/content จากไฟล์ข้อความที่แก้ง่ายใน scripts/content-src
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { strokes } from './content-src/strokes.mjs';

const src = (f) => readFileSync(new URL(`./content-src/${f}`, import.meta.url), 'utf8');
const lines = (f) => src(f).split('\n').filter((l) => l.trim() && !l.startsWith('#'));
const out = (f, data) => writeFileSync(new URL(`../src/content/${f}`, import.meta.url), JSON.stringify(data, null, 1) + '\n');

// ---------- คำ ----------
const MID = 'กจดตฎฏบปอ';
const HIGH = 'ขฃฉฐถผฝศษสห';
const CLUSTER = /^[เแโใไ]?[กขคตปพผบ][รลว](?=[ะ-ฺเ-๎ก-ฮ])/;
const SIGHT = new Set(['one', 'two', 'look', 'give', 'read', 'ask', 'think']);
const finalGroup = (th) => {
  const s = th.replace(/[่-๋์]/g, '');
  const last = s.at(-1);
  if (!/[ก-ฮ]/.test(last) || s.length < 2) return 'ก กา';
  if (last === 'ง') return 'กง';
  if (last === 'ม') return 'กม';
  if (last === 'ย') return 'เกย';
  if (last === 'ว') return 'เกอว';
  if ('กขคฆ'.includes(last)) return 'กก';
  if ('จชซฌฎฏฐฑฒดตถทธศษส'.includes(last)) return 'กด';
  if ('บปพฟภ'.includes(last)) return 'กบ';
  if ('ญณนรลฬ'.includes(last)) return 'กน';
  return 'ก กา';
};
const ids = new Map();
const words = [];
for (const line of lines('words.txt')) {
  const [category, rest] = [line.slice(0, line.indexOf('|')), line.slice(line.indexOf('|') + 1)];
  for (const entry of rest.split(';')) {
    const parts = entry.trim().split(' ');
    const [level, emoji] = parts;
    const th = parts.at(-1);
    const en = parts.slice(2, -1).join(' ');
    const slug = en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const n = (ids.get(slug) ?? 0) + 1;
    ids.set(slug, n);
    const initial = th.match(/[ก-ฮ]/)?.[0] ?? '';
    const tone = th.match(/[่-๋]/)?.[0] ?? '';
    words.push({
      id: n > 1 ? `w_${slug}-${n}` : `w_${slug}`,
      en, th, emoji, category, level,
      phonics: { initial: en[0].toLowerCase(), cvc: /^[^aeiou ][aeiou][^aeiouwy ]$/i.test(en), sight: SIGHT.has(en) },
      thai: {
        initial,
        class: MID.includes(initial) ? 'กลาง' : HIGH.includes(initial) ? 'สูง' : 'ต่ำ',
        tone,
        final: finalGroup(th),
        cluster: CLUSTER.test(th),
      },
    });
  }
}
out('words.json', words);

// ---------- ประโยค ----------
const sentences = lines('sentences.txt').map((l, i) => {
  const [level, en, th] = l.split('|');
  return { id: `s${String(i + 1).padStart(3, '0')}`, level, en, th: th.replaceAll(' ', ''), tiles: { en: en.split(' '), th: th.split(' ') } };
});
out('sentences.json', sentences);

// ---------- นิทาน ----------
const stories = [];
for (const l of lines('stories.txt')) {
  if (l.startsWith('=')) {
    const [level, emoji, en, th] = l.slice(1).split('|');
    stories.push({ id: `st${String(stories.length + 1).padStart(2, '0')}`, level, emoji, title: { en, th }, pages: [], questions: [] });
    continue;
  }
  const story = stories.at(-1);
  if (l.startsWith('?')) {
    const [en, th, ...options] = l.slice(1).split('|');
    story.questions.push({
      id: `${story.id}q${story.questions.length + 1}`, en, th,
      options: options.map((o) => ({ emoji: o.split(' ')[0], text: o.slice(o.indexOf(' ') + 1) })),
      answer: 0,
    });
  } else {
    const [emoji, en, th] = l.split('|');
    story.pages.push({ id: `${story.id}p${story.pages.length + 1}`, emoji, en, th });
  }
}
out('stories.json', stories);

// ---------- เส้นเขียน ----------
mkdirSync(new URL('../src/content/strokes/', import.meta.url), { recursive: true });
for (const [char, list] of Object.entries(strokes)) {
  const file = `u${char.codePointAt(0).toString(16).padStart(4, '0')}.json`;
  writeFileSync(new URL(`../src/content/strokes/${file}`, import.meta.url), JSON.stringify({ char, strokes: list }) + '\n');
}
console.log(`words ${words.length}, sentences ${sentences.length}, stories ${stories.length}, strokes ${Object.keys(strokes).length}`);
