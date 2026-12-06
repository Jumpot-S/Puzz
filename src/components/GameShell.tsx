// โครงร่วมของทุกเกม: คำสั่งเสียงสองภาษา ความคืบหน้า คำใบ้ พัก ปุ่มไทย และหน้าสรุปผล
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useApp } from './AppContext';
import { Header, Loader, Page, Pic, ThButton, buzz, celebrate } from './ui';
import { play, preload, stopAudio, unlockAudio, type Clip } from '../services/audio';
import { phrase, pick, type Lang, type Word } from '../services/content';
import { Adaptive, blockedGame, record, saveSession } from '../services/progress';
import { MASCOT, feedPet, giveSticker } from '../services/rewards';
import { sfx } from '../services/sfx';
import type { Skill } from '../services/db';
import type { GameMeta } from '../games/meta';

export interface Item { id: string; clips: Clip[]; word?: Word }
export interface Ctx { lang: Lang; diff: number; used: Set<string>; index: number; level: number; custom: Word[]; profileId: number }
export interface Api {
  lang: Lang; level: number; diff: number; misses: number;
  /** ตอบถูก: ให้ดาว แล้วไปข้อถัดไป */
  done: (answer?: Clip[]) => void;
  /** ตอบผิด: โยกเบา ๆ + คำใบ้ */
  miss: () => void;
  say: (clips: Clip[], slower?: boolean) => void;
  /** บันทึกผลของคำย่อย โดยยังไม่จบข้อ */
  note: (itemId: string, correct: boolean) => void;
}

export default function GameShell<T extends Item>({ meta, rounds = 6, make, children, hint, langs = meta.langs, extra }: {
  meta: GameMeta;
  rounds?: number;
  make: (ctx: Ctx) => T | null | Promise<T | null>;
  children: (item: T, api: Api) => ReactNode;
  hint?: (item: T) => ReactNode;
  langs?: Lang[];
  extra?: ReactNode;
}) {
  const { profile, customWords } = useApp();
  const [lang, setLang] = useState<Lang>(langs[0]);
  const [phase, setPhase] = useState<'intro' | 'play' | 'end' | 'empty' | 'blocked'>('intro');
  const [item, setItem] = useState<T | null>(null);
  const [index, setIndex] = useState(0);
  const [misses, setMisses] = useState(0);
  const [stars, setStars] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cheer, setCheer] = useState('');
  const area = useRef<HTMLDivElement>(null);
  const [grew, setGrew] = useState(false);
  const run = useRef({ adaptive: new Adaptive(), used: new Set<string>(), start: 0, correct: 0, total: 0, stars: 0, locked: false, alive: true, saved: true });

  useEffect(() => {
    run.current.alive = true;
    return () => { run.current.alive = false; stopAudio(); void finish(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (profile) void blockedGame(profile.id).then((g) => { if (g === meta.id) { setPhase('blocked'); void play(phrase('variety'), { mode: 'auto' }); } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id]);

  const skill = `${lang}${meta.skill === 'writing' ? 'Write' : 'Listen'}` as Skill;
  const sessionRef = useRef({ profileId: 0, skill });
  if (profile) sessionRef.current = { profileId: profile.id, skill };

  async function finish() {
    const r = run.current;
    if (r.saved || !r.total) return;
    r.saved = true;
    await saveSession({
      profileId: sessionRef.current.profileId, skill: sessionRef.current.skill, gameId: meta.id,
      startedAt: r.start, durationSec: Math.round((Date.now() - r.start) / 1000),
      score: r.correct, total: r.total, stars: r.stars,
    });
  }

  const load = useCallback(async (i: number, l: Lang) => {
    if (!profile) return;
    const r = run.current;
    const next = await make({ lang: l, diff: r.adaptive.diff, used: r.used, index: i, level: profile.level, custom: customWords, profileId: profile.id });
    if (!r.alive) return;
    if (!next) {
      if (i === 0) return setPhase('empty');
      await finish();
      return end();
    }
    r.used.add(next.id);
    r.locked = false;
    setItem(next);
    setIndex(i);
    setMisses(0);
    setCheer('');
    preload(next.clips);
    return next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, customWords, make]);

  if (!profile) return <Loader />;
  const young = profile.level <= 4; // อนุบาล ถึง ป.2 ฟังคำสั่งสองภาษาเสมอ
  const instruction = phrase(meta.id);

  function end() {
    setPhase('end');
    sfx('chime');
    celebrate(true);
    void play(phrase(pick(['praise1', 'praise2', 'praise3'])), { mode: 'auto' });
  }

  async function begin() {
    unlockAudio();
    if ((await blockedGame(profile!.id)) === meta.id) {
      setPhase('blocked');
      return void play(phrase('variety'), { mode: 'auto' });
    }
    Object.assign(run.current, { adaptive: new Adaptive(), used: new Set(), start: Date.now(), correct: 0, total: 0, stars: 0, saved: false });
    setStars(0);
    setGrew(false);
    const first = await load(0, lang);
    if (!first) return;
    setPhase('play');
    const intro = young ? instruction : instruction.slice(0, 1);
    await play(intro, { mode: young ? 'auto' : undefined });
    if (run.current.alive) void play(first.clips);
  }

  const api: Api = {
    lang, level: profile.level, diff: run.current.adaptive.diff, misses,
    say: (clips, slower) => void play(clips, { slower }),
    note: (id, ok) => { run.current.adaptive.hit(ok); void record(profile.id, id, skill, ok); },
    miss: () => {
      if (run.current.locked || !item) return;
      run.current.adaptive.hit(false);
      if (misses === 0) void record(profile.id, item.word?.id ?? item.id, skill, false);
      setMisses((m) => m + 1);
      // โยกด้วย Web Animations เพื่อไม่ให้สถานะของข้อถูกสร้างใหม่
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        area.current?.animate({ transform: ['translateX(0)', 'translateX(-9px)', 'translateX(9px)', 'translateX(0)'] }, { duration: 400 });
      }
      sfx('soft');
      if (profile.settings.vibrate) buzz(60);
      void play(item.clips, { slower: true });
    },
    done: (answer) => {
      const r = run.current;
      if (r.locked || !item) return;
      r.locked = true;
      const first = misses === 0;
      const gain = first ? 2 : 1;
      r.total++;
      r.stars += gain;
      if (first) { r.correct++; r.adaptive.hit(true); void record(profile.id, item.word?.id ?? item.id, skill, true); }
      setStars(r.stars);
      void feedPet(profile.id, gain).then((up) => up && setGrew(true));
      if (item.word) void giveSticker(profile.id, item.word.id).then((t) => t === 'golden' && setCheer('🌟 ได้สติกเกอร์ทอง!'));
      setCheer(pick(['เก่งมาก! 🎉', 'สุดยอด! 🌟', 'ว้าว! 👏']));
      sfx('pop');
      celebrate();
      const praise = phrase(pick(['praise1', 'praise2', 'praise3']));
      const spoken = play([...(answer ?? []), ...praise]);
      // รอเสียงจบ แต่ไม่ให้เด็กต้องรอนานเกินไป
      void Promise.all([
        new Promise((res) => setTimeout(res, 1400)),
        Promise.race([spoken, new Promise((res) => setTimeout(res, 7000))]),
      ]).then(async () => {
        if (!r.alive) return;
        if (index + 1 >= rounds) { await finish(); return end(); }
        const next = await load(index + 1, lang);
        if (next) void play(next.clips);
      });
    },
  };

  const title = <><span aria-hidden>{meta.icon}</span> {meta.th}</>;

  if (phase !== 'play' || !item) {
    return (
      <Page>
        <Header title={title} th={instruction} />
        <div className="card flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <span className="bob"><Pic emoji={phase === 'end' ? '🐘' : meta.icon} size="7rem" /></span>
          {phase === 'intro' && (
            <>
              <p className="text-2xl font-bold">{instruction[0].text}</p>
              <p className="text-lg">{instruction[1].text}</p>
              {langs.length > 1 && (
                <div className="flex gap-3" role="group" aria-label="เลือกภาษา">
                  {langs.map((l) => (
                    <button key={l} aria-pressed={lang === l} className={`btn text-2xl ${lang === l ? 'border-4 border-leaf bg-sky' : ''}`} onClick={() => setLang(l)}>
                      {l === 'th' ? 'ก ไทย' : 'A English'}
                    </button>
                  ))}
                </div>
              )}
              {extra}
              <button className="btn-main px-10 py-4" onClick={() => void begin()}>▶️ เล่น</button>
              <button className="btn" onClick={() => { unlockAudio(); void play(instruction, { mode: 'auto' }); }}>🔊 ฟังคำสั่ง</button>
            </>
          )}
          {phase === 'end' && (
            <>
              <p className="text-3xl font-bold">ได้ {stars} ดาว</p>
              <p className="text-3xl" aria-hidden>{'⭐'.repeat(Math.min(stars, 16))}</p>
              <p>{MASCOT}กินดาวอย่างอร่อย{grew ? ' แล้วตัวโตขึ้นด้วย!' : ''}</p>
              <button className="btn-main" onClick={() => void begin()}>🔁 เล่นอีกรอบ</button>
              <Link className="btn" to="/">🏠 กลับหน้าแรก</Link>
            </>
          )}
          {phase === 'empty' && (
            <>
              <p className="text-xl">ยังไม่มีข้อให้เล่นตอนนี้ ลองเล่นเกมอื่นก่อนนะ</p>
              <Link className="btn-main" to="/">🏠 กลับหน้าแรก</Link>
            </>
          )}
          {phase === 'blocked' && (
            <>
              <p className="text-2xl font-bold">เล่นเกมนี้ 2 รอบแล้ว ลองเกมอื่นกันนะ</p>
              <Link className="btn-main" to="/">🎲 เลือกเกมอื่น</Link>
            </>
          )}
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <Header title={title} th={item.clips.some((c) => c.lang === 'en') ? item.clips : instruction}>
        <button className="btn" onClick={() => { stopAudio(); setPaused(true); }} aria-label="พัก">⏸️</button>
      </Header>
      <div className="flex items-center gap-2">
        <div className="flex flex-1 flex-wrap" aria-label={`ข้อ ${index + 1} จาก ${rounds}`}>
          {Array.from({ length: rounds }, (_, i) => <span key={i} className={i <= index ? '' : 'opacity-30 grayscale'}>{i < index ? '🌟' : i === index ? '⭐' : '☆'}</span>)}
        </div>
        <button className="btn" onClick={() => void play(item.clips, { mode: 'auto' })} aria-label="ฟังอีกครั้ง">🔊</button>
        <button className="btn" onClick={() => void play(item.clips, { slower: true, mode: 'auto' })} aria-label="ฟังช้า ๆ">🐢</button>
      </div>
      <div key={`${item.id}-${index}`} className="flex flex-1 flex-col">
        <div ref={area} data-area className="flex flex-1 flex-col">{children(item, api)}</div>
      </div>
      <div className="min-h-10 text-center" aria-live="polite">
        {cheer ? (
          <motion.p key={cheer} initial={{ scale: 0 }} animate={{ scale: 1 }} className="text-3xl font-bold text-leaf">{cheer}</motion.p>
        ) : misses > 0 && hint ? (
          <div className="rounded-xl bg-sky px-3 py-1 text-xl">💡 {hint(item)}</div>
        ) : misses > 0 ? <p className="text-xl">ลองอีกครั้งนะ 😊</p> : null}
      </div>
      {paused && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label="พักเกม">
          <div className="card flex flex-col items-center gap-3">
            <span className="text-6xl">⏸️</span>
            <button className="btn-main" onClick={() => setPaused(false)}>▶️ เล่นต่อ</button>
            <Link className="btn" to="/">🏠 ออก</Link>
            <ThButton clips={instruction} />
          </div>
        </div>
      )}
    </Page>
  );
}
