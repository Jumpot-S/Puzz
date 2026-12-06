import { useCallback, useEffect, useRef, useState } from 'react';
import GameShell, { type Api, type Ctx, type Item } from '../../components/GameShell';
import { meta } from '../meta';
import { byLevel, enTh, pick, shuffle, stories, type Story } from '../../services/content';
import { Pic } from '../../components/ui';
import { play } from '../../services/audio';
import { db } from '../../services/db';

type Page = Story['pages'][number];
type Question = Story['questions'][number];
interface Part extends Item { story: Story; page?: Page; question?: Question; options?: (Question['options'][number] & { right: boolean })[] }

export default function StoryQuest() {
  const chosen = useRef<Story>(stories[0]);
  const make = useCallback(async (ctx: Ctx): Promise<Part | null> => {
    if (ctx.index === 0) {
      // เลือกเรื่องที่ยังไม่เคยอ่านก่อน
      const seen = new Set((await db.progress.where('profileId').equals(ctx.profileId).toArray()).map((p) => p.itemId));
      const list = byLevel(stories, ctx.level, ctx.diff);
      const unread = list.filter((s) => !seen.has(s.questions[0].id));
      chosen.current = pick(unread.length ? unread : list);
    }
    const story = chosen.current;
    const page = story.pages[ctx.index];
    if (page) return { id: page.id, story, page, clips: enTh(page) };
    const question = story.questions[ctx.index - story.pages.length];
    if (!question) return null;
    const options = shuffle(question.options.map((o, i) => ({ ...o, right: i === question.answer })));
    return { id: question.id, story, question, options, clips: enTh(question) };
  }, []);
  return <GameShell meta={meta('story-quest')} rounds={7} make={make}>{(item, api) => <Round item={item} api={api} />}</GameShell>;
}

/** ไฮไลต์ทีละคำแบบคาราโอเกะ (ประมาณจังหวะจากความยาวคำ) */
function Karaoke({ text, run }: { text: string; run: number }) {
  const words = text.split(' ');
  const [at, setAt] = useState(-1);
  useEffect(() => {
    let i = 0, timer = 0;
    const step = () => {
      setAt(i);
      if (i < words.length) timer = window.setTimeout(step, 220 + words[i].length * 65);
      i++;
    };
    step();
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, run]);
  return (
    <p className="text-center text-3xl leading-relaxed">
      {words.map((w, i) => <span key={i} className={`rounded px-1 ${i === at ? 'bg-sun underline' : ''}`}>{w} </span>)}
    </p>
  );
}

function Round({ item, api }: { item: Part; api: Api }) {
  const [run, setRun] = useState(0);
  const [next, setNext] = useState(false);
  if (item.page) {
    return (
      <div className="flex flex-1 flex-col items-center justify-around gap-3">
        <p className="font-bold">{item.story.title.en} · {item.story.title.th}</p>
        <Pic emoji={item.page.emoji} size="9rem" />
        <div>
          <Karaoke text={item.page.en} run={run} />
          <p className="text-center text-xl text-ink/70">{item.page.th}</p>
        </div>
        <div className="flex gap-3">
          <button className="btn" onClick={() => { setRun(run + 1); void play(item.clips, { mode: 'auto' }); }}>🔁 อ่านอีกครั้ง</button>
          <button className="btn-main" disabled={next} onClick={() => { setNext(true); api.done(); }}>ต่อไป ▶️</button>
        </div>
      </div>
    );
  }
  const q = item.question!;
  return (
    <div className="flex flex-1 flex-col justify-center gap-3">
      <p className="text-center text-3xl font-bold">{q.en}</p>
      <p className="text-center text-xl">{q.th}</p>
      {item.options!.map((o) => (
        <button key={o.text} className="tile justify-start gap-4 text-2xl" onClick={() => (o.right ? api.done() : api.miss())}>
          <Pic emoji={o.emoji} size="3rem" /> {o.text}
        </button>
      ))}
    </div>
  );
}
