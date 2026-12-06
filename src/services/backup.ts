import { db } from './db';

const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result as string);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});

async function encode(row: object) {
  const out: Record<string, unknown> = { ...row };
  for (const [k, v] of Object.entries(out)) if (v instanceof Blob) out[k] = { __blob: await toDataUrl(v) };
  return out;
}
function decode(row: Record<string, unknown>) {
  const out = { ...row };
  for (const [k, v] of Object.entries(out)) {
    const url = (v as { __blob?: string } | null)?.__blob;
    if (typeof url !== 'string') continue;
    const [head, data] = url.split(',');
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    out[k] = new Blob([bytes], { type: head.slice(5).replace(';base64', '') });
  }
  return out;
}

export async function exportAll() {
  const tables: Record<string, unknown[]> = {};
  for (const t of db.tables) tables[t.name] = await Promise.all((await t.toArray()).map(encode));
  return JSON.stringify({ app: 'suankham', version: 1, tables });
}

export async function importAll(text: string) {
  const data = JSON.parse(text);
  if (data?.app !== 'suankham' || !data.tables?.profiles) throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองของสวนคำ');
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear();
      await t.bulkPut((data.tables[t.name] ?? []).map(decode));
    }
  });
}

export function download(name: string, content: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
