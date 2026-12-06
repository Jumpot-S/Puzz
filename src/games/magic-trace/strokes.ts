import type { Pt } from '../../services/trace';

const files = import.meta.glob<{ char: string; strokes: number[][][] }>('../../content/strokes/*.json', { eager: true, import: 'default' });
export const strokeData = new Map(Object.values(files).map((f) => [f.char, f.strokes as Pt[][]]));
