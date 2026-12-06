import { useEffect, useState, type ReactNode, type PointerEvent as RPointerEvent } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { playThai, type Clip } from '../services/audio';

const code = (emoji: string) => {
  const points = [...emoji].map((c) => c.codePointAt(0)!);
  return (points.includes(0x200d) ? points : points.filter((p) => p !== 0xfe0f)).map((p) => p.toString(16)).join('-');
};

/** รูปจาก Twemoji ที่เก็บในแอป ถ้าไม่มีไฟล์ใช้อีโมจิของเครื่อง */
export function Pic({ emoji, image, size = '3rem', label = '' }: { emoji: string; image?: Blob; size?: string; label?: string }) {
  const [failed, setFailed] = useState(false);
  const [url, setUrl] = useState('');
  useEffect(() => {
    setFailed(false);
    if (!image) return setUrl('');
    const u = URL.createObjectURL(image);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [image, emoji]);
  if (failed) return <span role="img" aria-label={label} style={{ fontSize: size, lineHeight: 1.1 }}>{emoji}</span>;
  return (
    <img src={url || `${import.meta.env.BASE_URL}emoji/${code(emoji)}.svg`} alt={label} draggable={false}
      onError={() => setFailed(true)} style={{ width: size, height: size, objectFit: 'contain' }} />
  );
}

export function ThButton({ clips }: { clips?: Clip[] }) {
  return (
    <button className="btn min-h-16 min-w-16 border-leaf bg-leaf text-white" onClick={() => void playThai(clips)} aria-label="ฟังคำแปลภาษาไทย">
      🔊 <b>ไทย</b>
    </button>
  );
}

export function Header({ title, back = '/', th, children }: { title: ReactNode; back?: string; th?: Clip[] | boolean; children?: ReactNode }) {
  return (
    <header className="no-print flex items-center gap-2 py-2">
      <Link to={back} className="btn" aria-label="กลับ">⬅️</Link>
      <h1 className="min-w-0 flex-1 truncate text-center text-xl font-bold">{title}</h1>
      {children}
      {th && <ThButton clips={Array.isArray(th) ? th : undefined} />}
    </header>
  );
}

export const Page = ({ children, wide }: { children: ReactNode; wide?: boolean }) => (
  <main className={`mx-auto flex min-h-dvh flex-col gap-3 px-3 pb-6 pt-[env(safe-area-inset-top)] ${wide ? 'max-w-4xl' : 'max-w-2xl'}`}>{children}</main>
);

export const Loader = () => (
  <div className="grid min-h-dvh place-items-center" role="status" aria-label="กำลังโหลด">
    <div className="flex w-3/4 max-w-xs flex-col items-center gap-4">
      <span className="bob text-7xl">🐘</span>
      <div className="h-3 w-full overflow-hidden rounded-full bg-ink/10"><div className="h-full w-1/3 animate-[slide_1.2s_ease-in-out_infinite] rounded-full bg-leaf" /></div>
      <p>กำลังโหลด…</p>
    </div>
  </div>
);

export function celebrate(big = false) {
  void confetti({ particleCount: big ? 160 : 60, spread: big ? 100 : 65, origin: { y: 0.65 }, disableForReducedMotion: true });
}
export const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* ไม่รองรับ */ } };

/** ลากหรือแตะ: แตะ = onUse(), ลากไปปล่อยบน [data-drop] = onUse(ชื่อช่อง) */
export function Draggable({ onUse, children, className = '', label, disabled }: {
  onUse: (zone?: string) => void; children: ReactNode; className?: string; label?: string; disabled?: boolean;
}) {
  const [offset, setOffset] = useState<[number, number] | null>(null);
  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    const el = e.currentTarget, x = e.clientX, y = e.clientY;
    el.setPointerCapture(e.pointerId);
    let moved = false;
    const move = (ev: PointerEvent) => {
      moved ||= Math.hypot(ev.clientX - x, ev.clientY - y) > 8;
      if (moved) setOffset([ev.clientX - x, ev.clientY - y]);
    };
    const up = (ev: PointerEvent) => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      setOffset(null);
      if (ev.type === 'pointercancel') return;
      if (!moved) return onUse();
      const zone = document.elementsFromPoint(ev.clientX, ev.clientY).map((n) => (n as HTMLElement).dataset?.drop).find(Boolean);
      if (zone) onUse(zone);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };
  return (
    <button type="button" disabled={disabled} aria-label={label} onPointerDown={down}
      onClick={(e) => { if (e.detail === 0) onUse(); }}
      className={`touch-none ${className}`}
      style={offset ? { transform: `translate(${offset[0]}px, ${offset[1]}px)`, zIndex: 30, position: 'relative' } : undefined}>
      {children}
    </button>
  );
}
