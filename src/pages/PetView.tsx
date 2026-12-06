import { Pic } from '../components/ui';
import type { Pet } from '../services/db';

/** ช้างตัวใหญ่ขึ้นตามขั้น พร้อมเครื่องแต่งตัว */
export default function PetView({ pet, size }: { pet?: Pet; size: number }) {
  const scale = 0.55 + (pet?.stage ?? 0) * 0.11;
  return (
    <span className="relative inline-grid place-items-center" style={{ width: `${size}rem`, height: `${size}rem` }}>
      <span className="bob"><Pic emoji="🐘" size={`${size * scale}rem`} label="ช้างน้อย" /></span>
      {pet?.outfit && <span className="absolute right-0 top-0"><Pic emoji={pet.outfit} size={`${size * 0.35}rem`} /></span>}
    </span>
  );
}
