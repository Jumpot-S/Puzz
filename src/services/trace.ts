// ตรวจการเขียนตามเส้น: จุดเริ่ม ลำดับ ทิศทาง และความครบของเส้น
export type Pt = [number, number];

export function resample(path: Pt[], gap = 2.5): Pt[] {
  const out: Pt[] = [path[0]];
  for (let i = 1; i < path.length; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / gap));
    for (let s = 1; s <= n; s++) out.push([ax + ((bx - ax) * s) / n, ay + ((by - ay) * s) / n]);
  }
  return out;
}
const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export class StrokeCheck {
  readonly target: Pt[];
  private pointer = 0;
  private hit: boolean[];
  private inside = 0;
  private outside = 0;
  constructor(path: Pt[], readonly tolerance: number) {
    this.target = resample(path);
    this.hit = this.target.map(() => false);
  }
  get next(): Pt { return this.target[Math.min(this.pointer, this.target.length - 1)]; }
  get coverage() { return this.hit.filter(Boolean).length / this.target.length; }

  /** ต้องเริ่มใกล้จุดเริ่ม (หรือจุดที่ค้างไว้ถ้ายกนิ้ว) */
  canStart(p: Pt): 'ok' | 'head' | 'direction' {
    if (dist(p, this.next) <= this.tolerance * 1.4) return 'ok';
    return dist(p, this.target[this.target.length - 1]) <= this.tolerance * 1.4 ? 'direction' : 'head';
  }

  add(p: Pt) {
    // มองไปข้างหน้าช่วงสั้น ๆ เท่านั้น จึงลากย้อนทางหรือข้ามช่วงไม่ได้
    const end = Math.min(this.target.length, this.pointer + 10);
    let found = -1;
    for (let i = this.pointer; i < end; i++) if (dist(p, this.target[i]) <= this.tolerance) found = i;
    if (found >= 0) {
      for (let i = this.pointer; i <= found; i++) this.hit[i] = true;
      this.pointer = found;
    }
    if (this.target.some((t) => dist(p, t) <= this.tolerance * 1.6)) this.inside++;
    else this.outside++;
  }

  get done() {
    const atEnd = this.pointer >= this.target.length - 4 || dist(this.next, this.target[this.target.length - 1]) <= this.tolerance;
    return this.coverage >= 0.75 && atEnd && this.inside >= this.outside * 2;
  }
  get messy() { return this.outside > 15 && this.outside > this.inside; }
}

/** โหมดเขียนอิสระ: เทียบพื้นที่แบบผ่อนปรน ไม่ดูลำดับ */
export function freeScore(strokes: Pt[][], drawn: Pt[][], tolerance: number) {
  const target = strokes.flatMap((s) => resample(s));
  const user = drawn.filter((s) => s.length).flatMap((s) => resample(s));
  if (!user.length) return { ok: false, coverage: 0, accuracy: 0 };
  const near = (p: Pt, set: Pt[]) => set.some((q) => dist(p, q) <= tolerance);
  const coverage = target.filter((p) => near(p, user)).length / target.length;
  const accuracy = user.filter((p) => near(p, target)).length / user.length;
  return { ok: coverage >= 0.75 && accuracy >= 0.7, coverage, accuracy };
}
