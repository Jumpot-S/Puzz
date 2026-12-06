// ทดสอบตรรกะสำคัญและความครบของเนื้อหา
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';
import { audioItems } from './audio-items.mjs';

const json = (f) => JSON.parse(readFileSync(new URL(`../src/content/${f}`, import.meta.url), 'utf8'));
const words = json('words.json');
assert.ok(words.length >= 400, 'คำอย่างน้อย 400');
assert.equal(new Set(words.map((w) => w.id)).size, words.length, 'id คำไม่ซ้ำ');
assert.ok(words.every((w) => w.en && w.th && w.emoji && /^(K|P[1-6])$/.test(w.level)));
assert.ok(json('sentences.json').length >= 120);
const stories = json('stories.json');
assert.ok(stories.length >= 12 && stories.every((s) => s.pages.length >= 4 && s.questions.length === 3));
const letters = json('thai-letters.json');
assert.deepEqual([letters.consonants.length, letters.vowels.length, letters.tones.length], [44, 32, 4]);
const code = (c) => `strokes/u${c.codePointAt(0).toString(16).padStart(4, '0')}.json`;
const alphabet = 'abcdefghijklmnopqrstuvwxyz';
for (const c of [...letters.consonants.map((x) => x.char), ...alphabet, ...alphabet.toUpperCase()]) {
  assert.ok(json(code(c)).strokes.every((s) => s.length > 1 && s.every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100)), `เส้น ${c}`);
}
assert.ok(audioItems().length > 1500);

const server = await createServer({ configFile: false, server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
try {
  const { StrokeCheck, freeScore, resample } = await server.ssrLoadModule('/src/services/trace.ts');
  const run = (path, points) => {
    const c = new StrokeCheck(path, 9);
    const started = c.canStart(points[0]);
    if (started === 'ok') points.forEach((p) => c.add(p));
    return { started, done: c.done };
  };
  // ทุกเส้นของทุกตัว: ลากถูกทางต้องผ่าน ลากกลับทางต้องไม่ผ่าน
  for (const c of [...letters.consonants.map((x) => x.char), ...alphabet, ...alphabet.toUpperCase()]) {
    for (const [i, stroke] of json(code(c)).strokes.entries()) {
      const forward = resample(stroke, 2);
      assert.equal(run(stroke, forward).done, true, `ลากถูกทางต้องผ่าน ${c} เส้น ${i + 1}`);
      const [a, b] = [stroke[0], stroke.at(-1)];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 20) assert.notEqual(run(stroke, [...forward].reverse()).started, 'ok', `ลากกลับทาง ${c} เส้น ${i + 1}`);
    }
  }
  assert.equal(freeScore([[[20, 20], [80, 80]]], [[[20, 20], [80, 80]]], 9).ok, true);
  assert.equal(freeScore([[[20, 20], [80, 80]]], [[[80, 20], [20, 80]]], 9).ok, false);

  const { nextBox, Adaptive, INTERVAL_DAYS } = await server.ssrLoadModule('/src/services/progress.ts');
  assert.deepEqual(INTERVAL_DAYS, [0, 1, 3, 7, 14]);
  assert.deepEqual([nextBox(1, true), nextBox(5, true), nextBox(4, false)], [{ box: 2, days: 1 }, { box: 5, days: 14 }, { box: 1, days: 0 }]);
  const a = new Adaptive();
  a.hit(false); assert.equal(a.diff, 0); a.hit(false); assert.equal(a.diff, -1);
  for (let i = 0; i < 5; i++) a.hit(true);
  assert.equal(a.diff, 0);

  const { thaiNumber } = await server.ssrLoadModule('/src/pages/parent/Gate.tsx');
  assert.deepEqual([57, 21, 30, 99].map(thaiNumber), ['ห้าสิบเจ็ด', 'ยี่สิบเอ็ด', 'สามสิบ', 'เก้าสิบเก้า']);
} finally {
  await server.close();
}
console.log('ผ่านทุกข้อ');
