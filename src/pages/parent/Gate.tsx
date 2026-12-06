import { useState } from 'react';
import { Header, Page } from '../../components/ui';

const ONES = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
export function thaiNumber(n: number) {
  const t = Math.floor(n / 10), o = n % 10;
  const tens = t === 0 ? '' : t === 1 ? 'สิบ' : t === 2 ? 'ยี่สิบ' : `${ONES[t]}สิบ`;
  return tens + (o === 1 && t > 0 ? 'เอ็ด' : ONES[o]);
}
const random = () => 21 + Math.floor(Math.random() * 79);

export default function Gate({ onPass }: { onPass: () => void }) {
  const [n, setN] = useState(random);
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(false);
  return (
    <Page>
      <Header title="สำหรับผู้ใหญ่" />
      <form className="card flex flex-col items-center gap-3" onSubmit={(e) => {
        e.preventDefault();
        if (Number(value) === n) return onPass();
        setWrong(true); setValue(''); setN(random());
      }}>
        <p className="text-xl">พิมพ์เป็นตัวเลข</p>
        <p className="text-3xl font-bold">{thaiNumber(n)}</p>
        <input className="field max-w-40 text-center text-2xl" inputMode="numeric" value={value} onChange={(e) => setValue(e.target.value)} aria-label="คำตอบ" />
        <button className="btn-main">ตกลง</button>
        {wrong && <p role="alert">ยังไม่ถูก ลองข้อใหม่</p>}
      </form>
    </Page>
  );
}
