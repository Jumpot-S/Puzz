import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useApp } from '../components/AppContext';
import { Header, Page, Pic } from '../components/ui';
import { db } from '../services/db';
import { MASCOT, OUTFITS, STAGES, STAGE_NAMES } from '../services/rewards';
import { phrase } from '../services/content';
import { play } from '../services/audio';
import { sfx } from '../services/sfx';
import PetView from './PetView';

export default function PetPage() {
  const { profile } = useApp();
  const pet = useLiveQuery(() => db.pet.get(profile!.id), [profile!.id]);
  const [hop, setHop] = useState(0);
  const stars = pet?.starsFed ?? 0;
  const stage = pet?.stage ?? 0;
  const next = STAGES[stage + 1];
  return (
    <Page>
      <Header title={MASCOT} th={phrase('feed')} />
      <div className="card flex flex-col items-center gap-3">
        <button key={hop} className={hop ? 'wobble' : ''} aria-label={`ทักทาย${MASCOT}`}
          onClick={() => { setHop(hop + 1); sfx('chime'); void play(phrase('feed')); }}>
          <PetView pet={pet} size={14} />
        </button>
        <p className="text-2xl font-bold">{STAGE_NAMES[stage]} · ขั้น {stage + 1}/5</p>
        <p>กินดาวไปแล้ว ⭐ {stars}{next ? ` · อีก ${next - stars} ดวงจะโต` : ' · โตเต็มที่แล้ว'}</p>
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="ชุดแต่งตัว">
          {OUTFITS.map((o) => {
            const open = stars >= o.stars;
            return (
              <button key={o.stars} disabled={!open} aria-pressed={pet?.outfit === o.icon} className={`tile flex-col ${pet?.outfit === o.icon ? 'border-4 border-leaf bg-sky' : ''}`}
                onClick={() => void db.pet.update(profile!.id, { outfit: o.icon })}>
                {o.icon ? <Pic emoji={o.icon} size="2.5rem" /> : '🚫'}
                {!open && <small className="text-sm">⭐{o.stars}</small>}
              </button>
            );
          })}
        </div>
      </div>
    </Page>
  );
}
