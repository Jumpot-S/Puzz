import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { StrokeCheck, freeScore, type Pt } from '../../services/trace';

export type TraceMode = 'guided' | 'faded' | 'free';
const line = (s: Pt[]) => s.map((p) => p.join(',')).join(' ');
const common = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export default function TracePad({ strokes, mode, tolerance, onDone, onHint }: {
  strokes: Pt[][]; mode: TraceMode; tolerance: number;
  onDone: () => void; onHint: (kind: 'head' | 'direction' | 'retry') => void;
}) {
  const [step, setStep] = useState(0);
  const [drawn, setDrawn] = useState<Pt[][]>([]);
  const [finished, setFinished] = useState(false);
  const check = useRef<StrokeCheck | null>(null);
  const pointer = useRef<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => { check.current = new StrokeCheck(strokes[Math.min(step, strokes.length - 1)], tolerance); }, [strokes, step, tolerance]);

  const point = (e: RPointerEvent): Pt => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10];
  };

  const down = (e: RPointerEvent) => {
    if (finished || pointer.current !== null) return;
    e.preventDefault();
    const p = point(e);
    if (mode !== 'free') {
      const start = check.current!.canStart(p);
      if (start !== 'ok') return onHint(start);
    }
    svg.current!.setPointerCapture(e.pointerId);
    pointer.current = e.pointerId;
    if (mode !== 'free') check.current!.add(p);
    setDrawn((d) => [...d, [p]]);
  };

  const move = (e: RPointerEvent) => {
    if (e.pointerId !== pointer.current) return;
    const p = point(e);
    setDrawn((d) => [...d.slice(0, -1), [...d[d.length - 1], p]]);
    if (mode === 'free') return;
    // เติมจุดระหว่างกลาง เผื่อนิ้วลากเร็ว
    const last = drawn.at(-1)?.at(-1) ?? p;
    const n = Math.max(1, Math.ceil(Math.hypot(p[0] - last[0], p[1] - last[1]) / 3));
    for (let i = 1; i <= n; i++) check.current!.add([last[0] + ((p[0] - last[0]) * i) / n, last[1] + ((p[1] - last[1]) * i) / n]);
    if (check.current!.done) complete();
  };

  function complete() {
    pointer.current = null;
    if (step + 1 >= strokes.length) {
      setFinished(true);
      onDone();
    } else setStep(step + 1);
  }

  const up = (e: RPointerEvent) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    if (mode === 'free') return;
    if (check.current!.done) return complete();
    if (check.current!.messy) {
      check.current = new StrokeCheck(strokes[step], tolerance);
      setDrawn((d) => d.slice(0, step));
      onHint('retry');
    }
  };

  const checkFree = () => {
    if (freeScore(strokes, drawn, tolerance).ok) { setFinished(true); onDone(); }
    else { setDrawn([]); onHint('retry'); }
  };

  const target = strokes[Math.min(step, strokes.length - 1)];
  const dots = !finished && mode !== 'free';
  const path = `M${target.map((p) => p.join(' ')).join(' L')}`;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg ref={svg} viewBox="-6 -6 112 112" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className="aspect-square w-full max-w-[min(100%,56dvh)] touch-none select-none rounded-3xl border-4 border-dashed border-leaf/40 bg-white"
        role="img" aria-label="กระดานเขียนตามเส้น">
        <defs>
          <linearGradient id="rainbow" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100">
            {['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'].map((c, i) => <stop key={c} offset={i / 5} stopColor={c} />)}
          </linearGradient>
        </defs>
        {(mode !== 'free' || finished) && strokes.map((s, i) => (
          <polyline key={i} points={line(s)} {...common} stroke="#12664f" strokeWidth={11}
            opacity={mode === 'faded' ? (i === step ? 0.12 : 0.07) : i === step ? 0.28 : 0.14} />
        ))}
        {drawn.map((s, i) => <polyline key={`d${i}`} points={line(s)} {...common} stroke="#17332b" strokeWidth={5} opacity={finished ? 0 : 0.8} />)}
        {strokes.slice(0, finished ? strokes.length : step).map((s, i) => <polyline key={`r${i}`} points={line(s)} {...common} stroke="url(#rainbow)" strokeWidth={9} />)}
        {dots && (
          <>
            {mode === 'guided' && (
              <>
                <path d={path} {...common} stroke="#c2366b" strokeWidth={1.2} strokeDasharray="1 5" />
                <circle r="3.5" fill="#c2366b" key={step}>
                  <animateMotion dur="2.5s" repeatCount="indefinite" path={path} />
                </circle>
                <Arrow path={target} />
              </>
            )}
            <circle cx={target[0][0]} cy={target[0][1]} r="5.5" fill="#ffc43d" stroke="#17332b" strokeWidth="1.5" />
            <text x={target[0][0]} y={target[0][1] + 2.6} textAnchor="middle" fontSize="7" fontWeight="bold">{step + 1}</text>
          </>
        )}
      </svg>
      {mode === 'free' && !finished && (
        <div className="flex gap-3">
          <button className="btn" onClick={() => setDrawn([])}>🧽 ลบ</button>
          <button className="btn-main" disabled={!drawn.length} onClick={checkFree}>✅ ตรวจ</button>
        </div>
      )}
    </div>
  );
}

function Arrow({ path }: { path: Pt[] }) {
  const i = Math.max(1, Math.floor(path.length / 2));
  const [ax, ay] = path[i - 1], [bx, by] = path[i];
  const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  return <path d="M-3 -3 L3 0 L-3 3 Z" fill="#c2366b" transform={`translate(${bx} ${by}) rotate(${angle})`} />;
}
