import { useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../services/db';
import { play } from '../../services/audio';
import { startRecording } from '../../services/recorder';

export default function Recorder({ lang, id, text }: { lang: 'en' | 'th'; id: string; text: string }) {
  const key = `${lang}:${id}`;
  const saved = useLiveQuery(() => db.recordings.get(key), [key]);
  const stop = useRef<null | (() => Promise<Blob>)>(null);
  const [on, setOn] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => () => void stop.current?.(), []);
  const toggle = async () => {
    setError('');
    try {
      if (stop.current) {
        const end = stop.current;
        stop.current = null;
        setOn(false);
        await db.recordings.put({ key, blob: await end() });
      } else {
        stop.current = await startRecording();
        setOn(true);
      }
    } catch { setError('ใช้ไมโครโฟนไม่ได้ ตรวจการอนุญาตของเบราว์เซอร์'); }
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="min-w-24 flex-1">{lang === 'th' ? 'ไทย' : 'EN'}: <b>{text}</b> {saved && '🎙️'}</span>
      <button className={`btn ${on ? 'bg-berry text-white' : ''}`} onClick={() => void toggle()}>{on ? '⏹️ หยุด' : '⏺️ อัด'}</button>
      <button className="btn" onClick={() => void play([{ lang, id, text }])} aria-label="ฟัง">▶️</button>
      {saved && <button className="btn" onClick={() => void db.recordings.delete(key)} aria-label="ลบเสียงที่อัด">🗑️</button>}
      {error && <p role="alert" className="w-full text-berry">{error}</p>}
    </div>
  );
}
