import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { useApp } from '../components/AppContext';
import { Page, Pic, ThButton, celebrate } from '../components/ui';
import { games } from '../games/meta';
import { db } from '../services/db';
import { blockedGame, startOfDay, DAY } from '../services/progress';
import { MASCOT, chestId, openChest, questState } from '../services/rewards';
import { phrase, type Word } from '../services/content';
import { play, unlockAudio } from '../services/audio';
import { sfx } from '../services/sfx';
import { levelName } from './Profiles';
import PetView from './PetView';

export default function Home() {
  const { profile } = useApp();
  const id = profile!.id;
  const sessions = useLiveQuery(() => db.sessions.where('profileId').equals(id).toArray(), [id]) ?? [];
  const pet = useLiveQuery(() => db.pet.get(id), [id]);
  const opened = useLiveQuery(async () => !!(await db.rewards.get([id, chestId()])), [id]);
  const blocked = useLiveQuery(() => blockedGame(id), [id]);
  const [prize, setPrize] = useState<Word | null>(null);
  const quest = questState(sessions);
  const mine = games.filter((g) => profile!.level >= g.min && profile!.level <= g.max);
  const others = games.filter((g) => !mine.includes(g));
  const last = sessions.at(-1);
  // แนะนำทักษะที่ต่างจากรอบล่าสุด
  const suggested = mine.find((g) => g.id !== last?.gameId && !last?.skill.endsWith(g.skill === 'writing' ? 'Write' : 'Listen'));
  const away = !!last && last.startedAt < startOfDay() - DAY;

  useEffect(() => { if (away) void play(phrase('welcome'), { mode: 'auto' }); }, [away]);

  const card = (g: (typeof games)[number], dim = false) => (
    <Link key={g.id} to={`/play/${g.id}`} onClick={unlockAudio}
      className={`tile relative min-h-32 flex-col gap-1 text-center ${dim ? 'opacity-70' : ''} ${blocked === g.id ? 'grayscale' : ''}`}>
      <Pic emoji={g.icon} size="3.5rem" />
      <span className="text-lg leading-tight">{g.th}</span>
      <span className="text-sm font-normal">{g.en} · {g.skill === 'writing' ? '✏️' : '👂'}</span>
      {suggested?.id === g.id && <span className="absolute -top-2 rounded-full bg-berry px-2 text-sm text-white">แนะนำ</span>}
    </Link>
  );

  return (
    <Page wide>
      <header className="flex items-center gap-2 py-2">
        <Link to="/profiles" className="btn" aria-label="เปลี่ยนผู้เล่น"><Pic emoji={profile!.avatar} size="2rem" /></Link>
        <h1 className="min-w-0 flex-1 truncate text-xl font-bold">{profile!.nickname} · {levelName(profile!.level)}</h1>
        <Link to="/parent" className="btn" aria-label="ผู้ปกครอง">⚙️</Link>
        <ThButton clips={phrase('home')} />
      </header>
      {away && <p className="card text-center text-xl">Welcome back! ยินดีต้อนรับกลับมา 🤗</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/pet" className="card flex items-center gap-3">
          <PetView pet={pet} size={4} />
          <span><b className="text-xl">{MASCOT}</b><br />⭐ {pet?.starsFed ?? 0}</span>
        </Link>
        <section className="card" aria-label="ภารกิจวันนี้">
          <b>ภารกิจวันนี้</b>
          {quest.tasks.map((t) => <p key={t.label}>{t.done ? '✅' : '⬜'} {t.icon} {t.label}</p>)}
          {quest.complete && !opened && (
            <button className="btn-main bob w-full" onClick={() => void openChest(id).then((w) => { if (w) { setPrize(w); sfx('chest'); celebrate(true); } })}>🎁 เปิดหีบสมบัติ</button>
          )}
          {opened && <p className="font-bold text-leaf">🎉 เปิดหีบวันนี้แล้ว</p>}
        </section>
      </div>
      <Link to="/stickers" className="btn">📒 สมุดสติกเกอร์</Link>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{mine.map((g) => card(g))}</div>
      {others.length > 0 && (
        <details>
          <summary className="btn w-full">เกมระดับอื่น</summary>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">{others.map((g) => card(g, true))}</div>
        </details>
      )}
      <Link to="/about" className="mx-auto mt-4 p-3 underline">เกี่ยวกับแอป · ติดตั้ง · เล่นออฟไลน์</Link>

      {prize && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-ink/80 p-4" role="dialog" aria-modal="true">
          <div className="card pop-in flex flex-col items-center gap-3">
            <p className="text-2xl font-bold">🌟 สติกเกอร์ทอง!</p>
            <span className="rounded-full bg-sun p-4"><Pic emoji={prize.emoji} size="7rem" /></span>
            <p className="text-3xl">{prize.en} · {prize.th}</p>
            <button className="btn-main" onClick={() => setPrize(null)}>เย้!</button>
          </div>
        </div>
      )}
    </Page>
  );
}
