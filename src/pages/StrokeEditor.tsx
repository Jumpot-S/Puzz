// หน้านักพัฒนา (#/dev/strokes): วาด/แก้เส้นแล้วส่งออก JSON
import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { Header, Page } from '../components/ui';
import { strokeData } from '../games/magic-trace/strokes';
import { download } from '../services/backup';
import type { Pt } from '../services/trace';

export default function StrokeEditor() {
  const [char, setChar] = useState('ก');
  const [strokes, setStrokes] = useState<Pt[][]>(strokeData.get('ก') ?? []);
  const svg = useRef<SVGSVGElement>(null);
  const drawing = useRef(false);
  const point = (e: RPointerEvent): Pt => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    return [Math.round(p.x), Math.round(p.y)];
  };
  const json = JSON.stringify({ char, strokes });
  return (
    <Page>
      <Header title="Stroke Editor" />
      <select className="field" value={char} aria-label="ตัวอักษร" onChange={(e) => { setChar(e.target.value); setStrokes(strokeData.get(e.target.value) ?? []); }}>
        {[...strokeData.keys()].map((c) => <option key={c}>{c}</option>)}
      </select>
      <svg ref={svg} viewBox="0 0 100 100" className="aspect-square w-full touch-none border-2 border-ink bg-white"
        onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); setStrokes((s) => [...s, [p]]); }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const p = point(e);
          setStrokes((s) => {
            const last = s[s.length - 1], q = last[last.length - 1];
            return Math.hypot(p[0] - q[0], p[1] - q[1]) < 3 ? s : [...s.slice(0, -1), [...last, p]];
          });
        }}
        onPointerUp={() => { drawing.current = false; }}>
        <text x="50" y="80" textAnchor="middle" fontSize="80" opacity="0.12">{char}</text>
        {strokes.map((s, i) => (
          <g key={i}>
            <polyline points={s.join(' ')} fill="none" stroke="#12664f" strokeWidth="2" />
            <circle cx={s[0][0]} cy={s[0][1]} r="2.5" fill="#c2366b" />
            <text x={s[0][0] + 3} y={s[0][1]} fontSize="6">{i + 1}</text>
          </g>
        ))}
      </svg>
      <div className="flex gap-2">
        <button className="btn" onClick={() => setStrokes(strokes.slice(0, -1))}>↩️ ลบเส้นล่าสุด</button>
        <button className="btn" onClick={() => setStrokes([])}>🧽 ล้าง</button>
        <button className="btn" disabled={!strokes.length} onClick={() => download(`u${char.codePointAt(0)!.toString(16).padStart(4, '0')}.json`, json, 'application/json')}>⬇️ ส่งออก JSON</button>
      </div>
      <textarea readOnly className="field h-32 font-mono text-xs" value={json} aria-label="JSON" />
    </Page>
  );
}
