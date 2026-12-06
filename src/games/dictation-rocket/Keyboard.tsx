const EN = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
// ผังเกษมณี ชั้นปกติและชั้นยกแคร่
const TH = ['ๅ/_ภถุึคตจขช', 'ๆไำพะัีรนยบลฃ', 'ฟหกดเ้่าสวง', 'ผปแอิืทมใฝ'];
const TH_SHIFT = ['+๑๒๓๔ู฿๕๖๗๘๙', '๐"ฎฑธํ๊ณฯญฐ,ฅ', 'ฤฆฏโฌ็๋ษศซ.', '()ฉฮฺ์?ฒฬฦ'];
import { useState } from 'react';
import { show } from '../spelling-train';

export default function Keyboard({ lang, onKey, onBack }: { lang: 'th' | 'en'; onKey: (c: string) => void; onBack: () => void }) {
  const [shift, setShift] = useState(false);
  const rows = lang === 'en' ? EN : shift ? TH_SHIFT : TH;
  const key = 'min-h-12 min-w-0 flex-1 rounded-lg border border-ink/30 bg-white text-xl font-bold shadow active:bg-sun';
  return (
    <div className="-mx-2 flex select-none flex-col gap-1" role="group" aria-label="แป้นพิมพ์">
      {rows.map((r) => (
        <div key={r} className="flex justify-center gap-[3px]">
          {[...r].map((c) => <button key={c} className={key} onClick={() => onKey(c)}>{show(c)}</button>)}
        </div>
      ))}
      <div className="flex gap-1">
        {lang === 'th' && <button className={`${key} ${shift ? '!bg-sun' : ''}`} aria-pressed={shift} onClick={() => setShift(!shift)}>⇧ ยกแคร่</button>}
        <button className={`${key} flex-[3]`} onClick={() => onKey(' ')}>␣ เว้นวรรค</button>
        {lang === 'en' && <button className={key} onClick={() => onKey("'")}>'</button>}
        <button className={key} onClick={onBack} aria-label="ลบ">⌫</button>
      </div>
    </div>
  );
}
