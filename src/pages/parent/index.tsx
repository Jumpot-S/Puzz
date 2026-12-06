import { lazy, Suspense, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useApp } from '../../components/AppContext';
import { Header, Page } from '../../components/ui';
import { db, deleteProfile, type Profile, type Settings } from '../../services/db';
import { download, exportAll, importAll } from '../../services/backup';
import { LEVELS } from '../../services/content';
import { levelName } from '../Profiles';
import Gate from './Gate';
import Words from './Words';

const Dashboard = lazy(() => import('./Dashboard'));
const TABS = [['report', '📊 รายงาน'], ['words', '📝 คำและเสียง'], ['settings', '⚙️ ตั้งค่า'], ['backup', '💾 สำรอง']] as const;

export default function Parent() {
  const { profile, select } = useApp();
  const profiles = (useLiveQuery(() => db.profiles.toArray(), []) ?? []) as (Profile & { id: number })[];
  const [passed, setPassed] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('report');
  const [chosen, setChosen] = useState(0);
  const [message, setMessage] = useState('');
  if (!passed) return <Gate onPass={() => setPassed(true)} />;
  const who = profiles.find((p) => p.id === chosen) ?? profiles.find((p) => p.id === profile?.id) ?? profiles[0];

  const set = (patch: Partial<Settings>) => db.profiles.update(who.id, { settings: { ...who.settings, ...patch } });
  const toggle = (key: 'leftHanded' | 'school' | 'slow' | 'thaiThenEnglish' | 'vibrate', label: string) => (
    <label className="flex min-h-12 items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={who.settings[key]} onChange={(e) => void set({ [key]: e.target.checked })} />{label}</label>
  );

  return (
    <Page>
      <Header title="ผู้ปกครอง / ครู" />
      <div className="no-print grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TABS.map(([k, label]) => <button key={k} className={`btn text-base ${tab === k ? 'bg-sun' : ''}`} aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      {who && (tab === 'report' || tab === 'settings') && (
        <label>ผู้เล่น
          <select className="field" value={who.id} onChange={(e) => setChosen(Number(e.target.value))}>
            {profiles.map((p) => <option key={p.id} value={p.id}>{p.nickname}</option>)}
          </select>
        </label>
      )}
      {!who && tab !== 'backup' && tab !== 'words' && <p>ยังไม่มีผู้เล่น</p>}
      {tab === 'report' && who && <Suspense fallback={<p>กำลังโหลด…</p>}><Dashboard profile={who} /></Suspense>}
      {tab === 'words' && <Words profiles={profiles} />}
      {tab === 'settings' && who && (
        <div className="card flex flex-col gap-3">
          <label>ระดับ
            <select className="field" value={who.level} onChange={(e) => void db.profiles.update(who.id, { level: Number(e.target.value) })}>
              {LEVELS.map((_, i) => <option key={i} value={i}>{levelName(i)}</option>)}
            </select>
          </label>
          <label>การแปลเป็นเสียงไทย
            <select className="field" value={who.settings.thMode} onChange={(e) => void set({ thMode: e.target.value as Settings['thMode'] })}>
              <option value="auto">อัตโนมัติ: อังกฤษ แล้วไทย</option>
              <option value="delayed">หน่วงเวลา: ไทยตามหลัง 2 วินาที</option>
              <option value="tap">แตะปุ่มไทยเท่านั้น</option>
            </select>
          </label>
          <p className="text-sm">คำสั่งเกมของ อ.1 ถึง ป.2 พูดสองภาษาเสมอ</p>
          {toggle('slow', 'พูดช้าลง')}
          {toggle('thaiThenEnglish', 'เกมเขียนอักษรไทย: บอกความหมายอังกฤษด้วย')}
          {toggle('leftHanded', 'ถนัดซ้าย (กลับด้านปุ่ม)')}
          {toggle('school', 'โหมดโรงเรียน (ไม่มีดนตรี เสียงเอฟเฟกต์เบาลง)')}
          {toggle('vibrate', 'สั่นเมื่อตอบผิด (เครื่องที่รองรับ)')}
          <label>ดนตรีประกอบ<input type="range" min={0} max={1} step={0.1} className="w-full" value={who.settings.music} onChange={(e) => void set({ music: Number(e.target.value) })} /></label>
          <label>เสียงเอฟเฟกต์<input type="range" min={0} max={1} step={0.1} className="w-full" value={who.settings.sfx} onChange={(e) => void set({ sfx: Number(e.target.value) })} /></label>
          <label>จำกัดเวลาเล่นต่อวัน
            <select className="field" value={who.settings.limitMin} onChange={(e) => void set({ limitMin: Number(e.target.value) })}>
              {[0, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m ? `${m} นาที` : 'ไม่จำกัด'}</option>)}
            </select>
          </label>
          <button className="btn text-berry" onClick={() => {
            if (!confirm(`ลบผู้เล่น "${who.nickname}" และความคืบหน้าทั้งหมด?`)) return;
            void deleteProfile(who.id).then(() => { if (profile?.id === who.id) select(null); setChosen(0); });
          }}>🗑️ ลบผู้เล่นนี้</button>
        </div>
      )}
      {tab === 'backup' && (
        <div className="card flex flex-col gap-3">
          <p>ข้อมูลทั้งหมดอยู่ในเครื่องนี้เท่านั้น ควรสำรองไว้เป็นระยะ</p>
          <button className="btn-main" onClick={() => void exportAll().then((j) => download(`suankham-backup-${new Date().toLocaleDateString('sv')}.json`, j, 'application/json'))}>⬇️ สำรองข้อมูล</button>
          <label className="btn">⬆️ กู้คืนจากไฟล์ (แทนที่ข้อมูลเดิม)
            <input type="file" accept=".json,application/json" className="sr-only" onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file && confirm('แทนที่ข้อมูลทั้งหมดด้วยไฟล์นี้?')) {
                void file.text().then(importAll).then(() => setMessage('กู้คืนแล้ว'), () => setMessage('กู้คืนไม่ได้: ไฟล์ไม่ถูกต้อง ข้อมูลเดิมยังอยู่'));
              }
            }} />
          </label>
          <p role="status">{message}</p>
        </div>
      )}
    </Page>
  );
}
