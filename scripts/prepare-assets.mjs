// คัดลอกเฉพาะรูป Twemoji ที่ใช้ และทำรายการไฟล์เสียงที่มีอยู่
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

const used = new Set();
const RE = /(?:\p{Regional_Indicator}{2}|[0-9#*]️?⃣|\p{Extended_Pictographic}️?(?:‍\p{Extended_Pictographic}️?)*)/gu;
for (const file of walk(join(root, 'src')).filter((f) => /\.(tsx?|json)$/.test(f))) {
  for (const m of readFileSync(file, 'utf8').match(RE) ?? []) used.add(m);
}
const out = join(root, 'public/emoji');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const from = join(root, 'node_modules/@twemoji/svg');
let copied = 0;
for (const emoji of used) {
  const points = [...emoji].map((c) => c.codePointAt(0));
  const name = (points.includes(0x200d) ? points : points.filter((p) => p !== 0xfe0f)).map((p) => p.toString(16)).join('-') + '.svg';
  if (existsSync(join(from, name))) { copyFileSync(join(from, name), join(out, name)); copied++; }
}

const manifest = {};
for (const lang of ['en', 'th']) {
  const dir = join(root, 'public/audio', lang);
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.mp3')).sort()) manifest[`${lang}/${f.slice(0, -4)}`] = statSync(join(dir, f)).size;
}
writeFileSync(join(root, 'src/content/audio-manifest.json'), JSON.stringify(manifest) + '\n');
console.log(`emoji ${copied}/${used.size}, audio ${Object.keys(manifest).length}`);
