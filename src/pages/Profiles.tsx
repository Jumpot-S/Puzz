import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useApp } from '../components/AppContext';
import { Page, Pic } from '../components/ui';
import { db, defaultSettings } from '../services/db';
import { LEVELS, choices, shuffle, wordClips, words } from '../services/content';
import { play, unlockAudio, type Clip } from '../services/audio';
import { MASCOT } from '../services/rewards';

const AVATARS = ['🐘', '🐱', '🐶', '🐰', '🐼', '🦊', '🐸', '🐯', '🦄', '🐙'];
export const levelName = (i: number) => (i < 3 ? `อ.${i + 1}` : `ป.${i - 2}`);
const SUGGEST = [0, 2, 3, 5, 6, 8];

export default function Profiles() {
  const { select } = useApp();
  const go = useNavigate();
  const profiles = useLiveQuery(() => db.profiles.toArray(), []);
  const [step, setStep] = useState<'list' | 'new' | 'test' | 'level'>('list');
  const [nickname, setNickname] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [level, setLevel] = useState(0);

  async function create() {
    const id = await db.profiles.add({ nickname: nickname.trim() || 'หนู', avatar, level, createdAt: Date.now(), settings: defaultSettings(level) });
    await db.pet.put({ profileId: id, stage: 0, starsFed: 0, outfit: '' });
    select(id);
    go('/');
  }

  return (
    <Page>
      <h1 className="pt-4 text-center text-3xl font-bold text-leaf">🌻 สวนคำ WordGarden</h1>
      {step === 'list' && (
        <>
          <p className="text-center text-xl">ใครจะเล่น?</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {profiles?.map((p) => (
              <button key={p.id} className="tile min-h-32 flex-col" onClick={() => { unlockAudio(); select(p.id!); go('/'); }}>
                <Pic emoji={p.avatar} size="4rem" />
                <span className="text-xl">{p.nickname} · {levelName(p.level)}</span>
              </button>
            ))}
            {(profiles?.length ?? 0) < 6 && (
              <button className="tile min-h-32 flex-col border-dashed" onClick={() => { setNickname(''); setStep('new'); }}>
                <span className="text-5xl">➕</span><span className="text-xl">เพิ่มผู้เล่น</span>
              </button>
            )}
          </div>
          <Link to="/parent" className="btn mx-auto mt-auto">👨‍👩‍👧 ผู้ปกครอง / ครู</Link>
        </>
      )}
      {step === 'new' && (
        <div className="card flex flex-col gap-3">
          <label className="text-lg font-bold">ชื่อเล่น (ไม่ต้องใช้ชื่อจริง)
            <input className="field mt-1" maxLength={12} value={nickname} onChange={(e) => setNickname(e.target.value)} />
          </label>
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="เลือกตัวแทน">
            {AVATARS.map((a) => (
              <button key={a} className={`tile ${a === avatar ? 'border-4 border-leaf bg-sky' : ''}`} aria-pressed={a === avatar} onClick={() => setAvatar(a)}><Pic emoji={a} size="2.5rem" /></button>
            ))}
          </div>
          <button className="btn-main" onClick={() => { unlockAudio(); setStep('test'); }}>🎯 ลองเล่น 5 ข้อ เพื่อหาระดับ</button>
          <button className="btn" onClick={() => setStep('level')}>เลือกระดับเอง</button>
        </div>
      )}
      {step === 'test' && <Placement onDone={(score) => { setLevel(SUGGEST[score]); setStep('level'); }} />}
      {step === 'level' && (
        <div className="card flex flex-col items-center gap-3">
          <p className="text-xl font-bold">ระดับของ {nickname || 'หนู'} (เปลี่ยนภายหลังได้)</p>
          <div className="grid w-full grid-cols-3 gap-2">
            {LEVELS.map((_, i) => (
              <button key={i} className={`tile ${i === level ? 'border-4 border-leaf bg-sun' : ''}`} aria-pressed={i === level} onClick={() => setLevel(i)}>{levelName(i)}</button>
            ))}
          </div>
          <button className="btn-main" onClick={() => void create()}>🐘 ไปหา{MASCOT}</button>
        </div>
      )}
    </Page>
  );
}

interface Quiz { clips: Clip[]; show?: string; options: { label: string; emoji?: string; right: boolean }[] }

function quiz(): Quiz[] {
  const at = (id: string) => words.find((w) => w.id === id)!;
  const pictures = (id: string, lang: 'th' | 'en'): Quiz => {
    const w = at(id);
    return { clips: wordClips(w, lang), options: choices(w, words.filter((x) => x.level === w.level), 3).map((o) => ({ label: '', emoji: o.emoji, right: o.id === w.id })) };
  };
  return [
    pictures('w_cat', 'th'),
    pictures('w_banana', 'en'),
    { clips: [], show: '🐟', options: shuffle(['ปลา', 'นก', 'งู']).map((l) => ({ label: l, right: l === 'ปลา' })) },
    { clips: [], show: '🐘', options: shuffle(['elephant', 'elefant', 'eliphan']).map((l) => ({ label: l, right: l === 'elephant' })) },
    { clips: [], show: 'She reads a book in the library.', options: shuffle(['เธออ่านหนังสือในห้องสมุด', 'เธอซื้อหนังสือที่ตลาด', 'เขาเขียนจดหมายที่บ้าน']).map((l) => ({ label: l, right: l.includes('ห้องสมุด') })) },
  ];
}

function Placement({ onDone }: { onDone: (score: number) => void }) {
  const [items] = useState(quiz);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const item = items[i];
  const answer = (right: boolean) => {
    const total = score + (right ? 1 : 0);
    setScore(total);
    if (i + 1 >= items.length) return onDone(total);
    setI(i + 1);
    if (items[i + 1].clips.length) void play(items[i + 1].clips, { mode: 'auto' });
  };
  return (
    <div className="card flex flex-col items-center gap-4">
      <p aria-label={`ข้อ ${i + 1} จาก 5`}>{'⭐'.repeat(i + 1)}{'☆'.repeat(4 - i)}</p>
      {item.clips.length > 0 && <button className="btn-main" onClick={() => void play(item.clips, { mode: 'auto' })}>🔊 ฟัง</button>}
      {item.show && (item.show.length < 4 ? <Pic emoji={item.show} size="6rem" /> : <p className="text-center text-2xl">{item.show}</p>)}
      <div className="flex flex-wrap justify-center gap-3">
        {item.options.map((o, n) => (
          <button key={`${i}-${n}`} className="tile min-h-20 min-w-24 text-xl" onClick={() => answer(o.right)}>
            {o.emoji ? <Pic emoji={o.emoji} size="4rem" /> : o.label}
          </button>
        ))}
      </div>
      <button className="btn text-base" onClick={() => answer(false)}>ข้าม ➡️</button>
    </div>
  );
}
