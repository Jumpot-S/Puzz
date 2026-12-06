import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import QRCode from 'qrcode';
import { db, type Profile } from '../../services/db';
import { consonants, words } from '../../services/content';
import { download } from '../../services/backup';
import { Pic } from '../../components/ui';
import Recorder from './Recorder';

const EMOJI = ['⭐', '🐘', '🐱', '🐶', '🍎', '🍌', '🏠', '🚗', '📘', '⚽', '🌸', '☀️', '👩', '👨', '🎈', '🎁'];

export default function Words({ profiles }: { profiles: Profile[] }) {
  const list = useLiveQuery(() => db.customWords.toArray(), []) ?? [];
  const [en, setEn] = useState('');
  const [th, setTh] = useState('');
  const [emoji, setEmoji] = useState('⭐');
  const [image, setImage] = useState<Blob>();
  const [listId, setListId] = useState(0);
  const [qr, setQr] = useState('');
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');

  const add = async () => {
    if (!en.trim() || !th.trim()) return setMessage('กรอกคำอังกฤษและคำไทย');
    await db.customWords.add({ en: en.trim(), th: th.trim(), emoji, image, listId });
    setEn(''); setTh(''); setImage(undefined); setMessage('เพิ่มแล้ว');
  };
  const mine = list.filter((w) => w.listId === listId);
  const share = () => JSON.stringify({ app: 'suankham-words', words: mine.map(({ en, th, emoji }) => ({ en, th, emoji })) });

  const importText = async (raw: string) => {
    try {
      const data = JSON.parse(raw);
      if (data.app !== 'suankham-words' || !Array.isArray(data.words)) throw new Error();
      const rows = data.words.filter((w: { en?: unknown; th?: unknown }) => typeof w.en === 'string' && typeof w.th === 'string')
        .slice(0, 500).map((w: { en: string; th: string; emoji?: unknown }) => ({ en: w.en.slice(0, 40), th: w.th.slice(0, 40), emoji: typeof w.emoji === 'string' ? w.emoji.slice(0, 8) : '⭐', listId }));
      await db.customWords.bulkAdd(rows);
      setMessage(`นำเข้า ${rows.length} คำ`);
    } catch { setMessage('ไฟล์รายการคำไม่ถูกต้อง'); }
  };

  const found = search.trim()
    ? [
        ...consonants.filter((c) => c.say.includes(search)).map((c) => ({ id: c.id, th: c.say, en: c.en })),
        ...words.filter((w) => w.th.includes(search) || w.en.toLowerCase().includes(search.toLowerCase())),
      ].slice(0, 6)
    : [];

  return (
    <div className="flex flex-col gap-3">
      <section className="card flex flex-col gap-2">
        <h2 className="font-bold">เพิ่มคำของเรา</h2>
        <label>รายการของ
          <select className="field" value={listId} onChange={(e) => { setListId(Number(e.target.value)); setQr(''); }}>
            <option value={0}>ผู้เล่นทุกคน</option>
            {profiles.map((p) => <option key={p.id} value={p.id}>{p.nickname}</option>)}
          </select>
        </label>
        <input className="field" placeholder="English" value={en} maxLength={40} onChange={(e) => setEn(e.target.value)} />
        <input className="field" placeholder="ภาษาไทย" value={th} maxLength={40} onChange={(e) => setTh(e.target.value)} />
        <div className="flex flex-wrap gap-1">
          {EMOJI.map((x) => <button key={x} className={`btn ${x === emoji && !image ? 'bg-sky' : ''}`} onClick={() => { setEmoji(x); setImage(undefined); }}><Pic emoji={x} size="1.6rem" /></button>)}
        </div>
        <label>หรือใช้รูปถ่าย (ไม่ควรถ่ายหน้าเด็ก)
          <input type="file" accept="image/*" className="field py-2" onChange={(e) => setImage(e.target.files?.[0])} />
        </label>
        <button className="btn-main" onClick={() => void add()}>➕ เพิ่มคำ</button>
        <p role="status">{message}</p>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">รายการคำ ({mine.length})</h2>
        {mine.map((w) => (
          <div key={w.id} className="border-b pb-2">
            <div className="flex items-center gap-2">
              <Pic emoji={w.emoji} image={w.image} size="2.5rem" /><b className="flex-1">{w.en} · {w.th}</b>
              <button className="btn" aria-label="ลบคำ" onClick={() => void db.customWords.delete(w.id!)}>🗑️</button>
            </div>
            <Recorder lang="en" id={`custom_${w.id}`} text={w.en} />
            <Recorder lang="th" id={`custom_${w.id}`} text={w.th} />
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button className="btn" disabled={!mine.length} onClick={() => download('word-list.json', share(), 'application/json')}>⬇️ ไฟล์ JSON</button>
          <button className="btn" disabled={!mine.length} onClick={() => QRCode.toDataURL(share(), { width: 480 }).then(setQr, () => setMessage('คำเยอะเกินกว่าจะใส่ใน QR ให้ส่งเป็นไฟล์แทน'))}>🔳 QR</button>
          <label className="btn">⬆️ นำเข้า<input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => { void e.target.files?.[0]?.text().then(importText); e.target.value = ''; }} /></label>
        </div>
        {qr && <img src={qr} alt="QR รายการคำ" className="mx-auto w-60" />}
        <label>หรือวางข้อความที่อ่านได้จาก QR
          <textarea className="field py-2" rows={2} onBlur={(e) => { if (e.target.value.trim()) { void importText(e.target.value); e.target.value = ''; } }} />
        </label>
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="font-bold">ห้องอัดเสียง</h2>
        <p>ค้นหาคำในหลักสูตร แล้วอัดเสียงของคุณแทนเสียงเดิม</p>
        <input className="field" placeholder="ค้นหา เช่น ก, แมว, cat" value={search} onChange={(e) => setSearch(e.target.value)} />
        {found.map((w) => (
          <div key={w.id} className="border-b pb-2">
            <Recorder lang="th" id={w.id} text={w.th} />
            {!w.id.startsWith('th_') && <Recorder lang="en" id={w.id} text={w.en} />}
          </div>
        ))}
      </section>
    </div>
  );
}
