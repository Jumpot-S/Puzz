import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, defaultSettings, type Profile, type Settings } from '../services/db';
import { configureAudio, onNoVoice } from '../services/audio';
import { setVolumes } from '../services/sfx';
import type { Word } from '../services/content';

interface App {
  ready: boolean;
  profile?: Profile & { id: number };
  customWords: Word[];
  select: (id: number | null) => void;
}
const Ctx = createContext<App>({ ready: false, customWords: [], select: () => {} });
export const useApp = () => useContext(Ctx);

const remembered = () => { try { return Number(localStorage.getItem('profile')) || null; } catch { return null; } };

export function AppProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<number | null>(remembered);
  const [notice, setNotice] = useState('');
  const loaded = useLiveQuery(async () => ({ forId: id, profile: id ? await db.profiles.get(id) : undefined }), [id]);
  // ระหว่างสลับผู้เล่น ค่าที่อ่านได้ยังเป็นของคนเก่า จึงถือว่ายังไม่พร้อม
  const [stuck, setStuck] = useState(false);
  // ฐานข้อมูลบน iOS บางครั้งตอบช้า/ไม่ตอบ: รอ 4 วินาทีแล้วเข้าหน้าเลือกผู้เล่นพร้อมข้อความ
  useEffect(() => { const t = setTimeout(() => setStuck(true), 4000); return () => clearTimeout(t); }, []);
  const current = loaded?.forId === id;
  useEffect(() => { window.bootStep?.(current ? 'db-ready' : 'db-wait', current ? 100 : 90, 'กำลังอ่านข้อมูลในเครื่อง…'); }, [current]);
  const profile = current ? (loaded.profile as App['profile']) : undefined;
  const custom = useLiveQuery(() => db.customWords.toArray(), []) ?? [];

  const select = useCallback((next: number | null) => {
    setId(next);
    try { localStorage.setItem('profile', String(next ?? '')); } catch { /* ใช้ต่อได้โดยไม่จำ */ }
  }, []);

  useEffect(() => {
    const s: Settings = profile?.settings ?? defaultSettings(0);
    configureAudio(s);
    setVolumes(s.school ? s.sfx * 0.4 : s.sfx, s.school ? 0 : s.music);
  }, [profile?.settings]);

  useEffect(() => {
    let timer = 0;
    const off = onNoVoice((text) => {
      setNotice(text);
      clearTimeout(timer);
      timer = window.setTimeout(() => setNotice(''), 3500);
    });
    return () => { off(); clearTimeout(timer); };
  }, []);

  const customWords: Word[] = custom
    .filter((w) => w.listId === 0 || w.listId === profile?.id)
    .map((w) => ({
      id: `custom_${w.id}`, en: w.en, th: w.th, emoji: w.emoji, image: w.image, category: 'custom', level: 'K',
      phonics: { initial: w.en[0]?.toLowerCase() ?? '', cvc: false, sight: false },
      thai: { initial: w.th.match(/[ก-ฮ]/)?.[0] ?? '', class: '', tone: '', final: '', cluster: false },
    }));

  return (
    <Ctx.Provider value={{ ready: current || stuck, profile, customWords, select }}>
      {children}
      {notice && (
        <div role="status" className="pointer-events-none fixed inset-x-3 top-20 z-50 rounded-2xl border-4 border-berry bg-white p-3 text-center">
          <p className="text-4xl font-bold">{notice}</p>
          <p className="text-sm">เครื่องนี้ไม่มีเสียงอ่าน จึงแสดงข้อความแทน</p>
        </div>
      )}
    </Ctx.Provider>
  );
}
