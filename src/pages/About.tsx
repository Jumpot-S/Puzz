import { useEffect, useState } from 'react';
import { Header, Page } from '../components/ui';
import manifest from '../content/audio-manifest.json';
import { audioPath } from '../services/audio';
import { consonants, sentences, stories, words } from '../services/content';

const files = manifest as Record<string, number>;
const PACKS: [string, string, string[]][] = [
  ['K', 'อนุบาล', ['K']], ['P1-2', 'ป.1-2', ['P1', 'P2']], ['P3-4', 'ป.3-4', ['P3', 'P4']], ['P5-6', 'ป.5-6', ['P5', 'P6']],
];
function keysFor(levels: string[]) {
  const ids = new Set<string>([
    ...words.filter((w) => levels.includes(w.level)).map((w) => w.id),
    ...sentences.filter((s) => levels.includes(s.level)).map((s) => s.id),
    ...stories.filter((s) => levels.includes(s.level)).flatMap((s) => [...s.pages, ...s.questions].map((p) => p.id)),
    ...(levels.includes('K') ? consonants.map((c) => c.id) : []),
  ]);
  return Object.keys(files).filter((k) => ids.has(k.split('/')[1]));
}

export default function About() {
  const [done, setDone] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  const [prompt, setPrompt] = useState<(Event & { prompt: () => void }) | null>(window.installPrompt ?? null);
  useEffect(() => {
    const on = () => setPrompt(window.installPrompt ?? null);
    window.addEventListener('installready', on);
    return () => window.removeEventListener('installready', on);
  }, []);

  const fetchPack = async (name: string, keys: string[]) => {
    setError('');
    try {
      const cache = await caches.open('audio-packs');
      for (let i = 0; i < keys.length; i++) {
        const url = audioPath(keys[i]);
        if (!(await cache.match(url))) await cache.add(url);
        setDone((d) => ({ ...d, [name]: i + 1 }));
      }
    } catch { setError('ดาวน์โหลดไม่สำเร็จ ตรวจอินเทอร์เน็ตและพื้นที่ว่าง แล้วลองใหม่'); }
  };

  return (
    <Page>
      <Header title="เกี่ยวกับแอป" />
      <section className="card flex flex-col gap-2">
        <h2 className="font-bold">ติดตั้ง</h2>
        {prompt && <button className="btn-main" onClick={() => { prompt.prompt(); window.installPrompt = undefined; setPrompt(null); }}>📲 ติดตั้งลงเครื่อง</button>}
        <p>Android (Chrome): เมนู → ติดตั้งแอป<br />iPhone / iPad (Safari): ปุ่มแชร์ → เพิ่มไปยังหน้าจอโฮม<br />Windows / Mac (Chrome, Edge): ไอคอนติดตั้งในแถบที่อยู่</p>
      </section>
      <section className="card flex flex-col gap-2">
        <h2 className="font-bold">ดาวน์โหลดเสียงไว้เล่นออฟไลน์</h2>
        <p className="text-sm">เกมและรูปภาพถูกเก็บไว้ในเครื่องหลังเปิดครั้งแรกแล้ว ส่วนนี้สำหรับไฟล์เสียง</p>
        {PACKS.map(([name, label, levels]) => {
          const keys = keysFor(levels);
          const mb = keys.reduce((n, k) => n + files[k], 0) / 1048576;
          return (
            <div key={name} className="flex items-center gap-2">
              <span className="flex-1">{label}: {keys.length ? `${keys.length} ไฟล์ · ${mb.toFixed(1)} MB` : 'ยังไม่มีไฟล์เสียง ใช้เสียงของเครื่อง'}
                {done[name] ? ` · โหลดแล้ว ${done[name]}/${keys.length}` : ''}</span>
              <button className="btn text-base" disabled={!keys.length} onClick={() => void fetchPack(name, keys)}>Download for offline</button>
            </div>
          );
        })}
        <p role="alert" className="text-berry">{error}</p>
      </section>
      <section className="card text-sm">
        <h2 className="text-base font-bold">ความเป็นส่วนตัว</h2>
        <p>ไม่มีโฆษณา ไม่มีการซื้อในแอป ไม่ต้องล็อกอิน ไม่มีการติดตาม ข้อมูลเก็บในเครื่องนี้เท่านั้น เสียงอ่านของเครื่องบางรุ่นอาจประมวลผลออนไลน์โดยผู้ผลิตระบบ</p>
        <h2 className="mt-3 text-base font-bold">สัญญาอนุญาต</h2>
        <p>รูปภาพ Twemoji © Twitter, Inc และผู้ร่วมพัฒนา สัญญาอนุญาต CC BY 4.0<br />ฟอนต์ Noto Sans Thai Looped และ Andika สัญญาอนุญาต SIL Open Font License 1.1</p>
      </section>
    </Page>
  );
}
