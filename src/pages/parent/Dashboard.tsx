import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db, type Profile, type Skill } from '../../services/db';
import { DAY, startOfDay } from '../../services/progress';
import { consonants, sentences, words } from '../../services/content';
import { download } from '../../services/backup';

const SKILLS: [Skill, string][] = [['thWrite', 'เขียนไทย'], ['thListen', 'ฟังไทย'], ['enWrite', 'เขียนอังกฤษ'], ['enListen', 'ฟังอังกฤษ']];

export default function Dashboard({ profile }: { profile: Profile & { id: number } }) {
  const data = useLiveQuery(async () => ({
    sessions: await db.sessions.where('profileId').equals(profile.id).toArray(),
    progress: await db.progress.where('profileId').equals(profile.id).toArray(),
    custom: await db.customWords.toArray(),
  }), [profile.id]);
  if (!data) return <p>กำลังโหลด…</p>;
  const { sessions, progress, custom } = data;

  const label = (id: string) => {
    const w = words.find((x) => x.id === id) ?? custom.find((x) => `custom_${x.id}` === id);
    if (w) return `${w.en} (${w.th})`;
    return consonants.find((c) => c.id === id)?.say ?? sentences.find((s) => s.id === id)?.en ?? id;
  };
  const days = Array.from({ length: 30 }, (_, i) => {
    const from = startOfDay(startOfDay() - (29 - i) * DAY + DAY / 2);
    const sec = sessions.filter((s) => s.startedAt >= from && s.startedAt < from + DAY).reduce((n, s) => n + s.durationSec, 0);
    return { day: new Date(from).getDate(), minutes: Math.round(sec / 6) / 10 };
  });
  const accuracy = SKILLS.map(([key, name]) => {
    const list = sessions.filter((s) => s.skill === key);
    const total = list.reduce((n, s) => n + s.total, 0);
    return { name, percent: total ? Math.round((list.reduce((n, s) => n + s.score, 0) / total) * 100) : null };
  });
  const mastered = progress.filter((p) => p.box >= 4);
  const weak = progress.filter((p) => p.wrong > 0 && p.box <= 2).sort((a, b) => b.wrong - a.wrong).slice(0, 15);

  const csv = () => {
    const cell = (v: unknown) => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    const rows = [['คำ', 'ทักษะ', 'กล่อง', 'ถูก', 'ผิด', 'เล่นล่าสุด'],
      ...progress.map((p) => [label(p.itemId), SKILLS.find((s) => s[0] === p.skill)?.[1] ?? p.skill, p.box, p.correct, p.wrong, new Date(p.lastSeen).toLocaleDateString('th-TH')])];
    download(`progress-${profile.nickname}.csv`, '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
  };

  return (
    <div className="flex flex-col gap-3">
      <section className="card">
        <h2 className="font-bold">นาทีที่เล่นต่อวัน (30 วันล่าสุด) · วันนี้ {days[29].minutes} นาที</h2>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={days}><XAxis dataKey="day" fontSize={11} /><YAxis width={30} fontSize={11} /><Tooltip /><Bar dataKey="minutes" name="นาที" fill="#12664f" isAnimationActive={false} /></BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="card">
        <h2 className="font-bold">ตอบถูกในครั้งแรก</h2>
        {accuracy.map((a) => <p key={a.name} className="flex justify-between border-b py-1"><span>{a.name}</span><b>{a.percent === null ? 'ยังไม่มีข้อมูล' : `${a.percent}%`}</b></p>)}
      </section>
      <section className="card">
        <h2 className="font-bold">คำที่คล่องแล้ว {mastered.length} คำ</h2>
        <p>{mastered.slice(-40).map((p) => label(p.itemId)).join(', ') || '-'}</p>
        <h2 className="mt-3 font-bold">คำที่ควรฝึกเพิ่ม</h2>
        <ul className="list-disc pl-5">{weak.length ? weak.map((p) => <li key={p.itemId}>{label(p.itemId)} · ผิด {p.wrong} ครั้ง</li>) : <li>ยังไม่มี</li>}</ul>
      </section>
      <div className="no-print flex gap-2">
        <button className="btn" onClick={csv}>⬇️ CSV</button>
        <button className="btn" onClick={() => window.print()}>🖨️ พิมพ์รายงาน</button>
      </div>
    </div>
  );
}
