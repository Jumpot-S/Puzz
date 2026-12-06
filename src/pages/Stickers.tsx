import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useApp } from '../components/AppContext';
import { Header, Page, Pic } from '../components/ui';
import { db } from '../services/db';
import { enTh, words } from '../services/content';
import { play } from '../services/audio';

const PAGES: Record<string, string> = {
  animals: '🐘 สัตว์', fruits: '🍌 ผลไม้', food: '🍚 อาหาร', colours: '🌈 สี', numbers: '🔢 ตัวเลข', family: '👪 ครอบครัว',
  body: '✋ ร่างกาย', school: '🏫 โรงเรียน', home: '🏠 บ้าน', clothes: '👕 เสื้อผ้า', transport: '🚗 ยานพาหนะ', weather: '☀️ อากาศ',
  jobs: '👩‍🏫 อาชีพ', places: '🛕 สถานที่', actions: '🏃 การกระทำ', feelings: '😀 ความรู้สึก', time: '🕐 เวลา', culture: '🙏 ไทย',
  things: '🎈 สิ่งของ', cvc: '🔤 คำสั้น',
};

export default function Stickers() {
  const { profile } = useApp();
  const rewards = useLiveQuery(() => db.rewards.where('profileId').equals(profile!.id).toArray(), [profile!.id]) ?? [];
  const [page, setPage] = useState('animals');
  const have = new Map(rewards.map((r) => [r.rewardId, r.type]));
  const list = words.filter((w) => w.category === page);
  return (
    <Page wide>
      <Header title="สมุดสติกเกอร์" th />
      <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="หน้าสติกเกอร์">
        {Object.entries(PAGES).map(([k, label]) => (
          <button key={k} className={`btn shrink-0 ${k === page ? 'bg-sun' : ''}`} aria-pressed={k === page} onClick={() => setPage(k)}>{label}</button>
        ))}
      </div>
      <p className="text-center font-bold">สะสมแล้ว {list.filter((w) => have.has(w.id)).length} / {list.length}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {list.map((w) => {
          const type = have.get(w.id);
          return (
            <button key={w.id} disabled={!type} onClick={() => void play(enTh(w))}
              className={`tile min-h-28 flex-col p-1 ${type === 'golden' ? '!border-4 !border-sun !bg-[#fff2b3]' : ''}`}>
              {type ? <Pic emoji={w.emoji} size="3rem" /> : <span className="text-4xl">❔</span>}
              {type && <><span className="text-base leading-tight">{w.en}</span><span className="text-sm leading-tight">{w.th}</span></>}
              {type === 'golden' && <span aria-label="สติกเกอร์ทอง">🌟</span>}
            </button>
          );
        })}
      </div>
    </Page>
  );
}
