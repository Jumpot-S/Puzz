import { db, type Session } from './db';
import { startOfDay } from './progress';
import { pick, words } from './content';

export const MASCOT = 'ปุยฝ้าย';
export const STAGES = [0, 20, 60, 140, 300];
export const STAGE_NAMES = ['ช้างแรกเกิด', 'ช้างจิ๋ว', 'ช้างน้อย', 'ช้างรุ่น', 'พญาช้างน้อย'];
export const OUTFITS = [
  { icon: '', stars: 0 }, { icon: '🎀', stars: 10 }, { icon: '🧢', stars: 40 },
  { icon: '👓', stars: 90 }, { icon: '🎩', stars: 180 }, { icon: '👑', stars: 350 },
];
export const stageOf = (stars: number) => STAGES.filter((s) => stars >= s).length - 1;

export async function feedPet(profileId: number, stars: number) {
  return db.transaction('rw', db.pet, async () => {
    const pet = (await db.pet.get(profileId)) ?? { profileId, stage: 0, starsFed: 0, outfit: '' };
    const before = pet.stage;
    pet.starsFed += stars;
    pet.stage = stageOf(pet.starsFed);
    await db.pet.put(pet);
    return pet.stage > before;
  });
}

/** ให้สติกเกอร์ของคำนี้; 1 ใน 20 เป็นสีทอง */
export async function giveSticker(profileId: number, wordId: string) {
  if (!words.some((w) => w.id === wordId)) return null;
  return db.transaction('rw', db.rewards, async () => {
    const old = await db.rewards.get([profileId, wordId]);
    const golden = Math.random() < 0.05;
    if (old && (old.type === 'golden' || !golden)) return null;
    const type = golden ? ('golden' as const) : ('sticker' as const);
    await db.rewards.put({ profileId, rewardId: wordId, type, earnedAt: Date.now() });
    return type;
  });
}

export function questState(sessions: Session[]) {
  const today = sessions.filter((s) => s.startedAt >= startOfDay() && s.total > 0);
  const tasks = [
    { label: 'เล่นเกมฝึกฟัง 1 รอบ', icon: '👂', done: today.some((s) => s.skill.endsWith('Listen')) },
    { label: 'เล่นเกมฝึกเขียน 1 รอบ', icon: '✏️', done: today.some((s) => s.skill.endsWith('Write')) },
    { label: 'สะสม 15 ดาว', icon: '⭐', done: today.reduce((n, s) => n + s.stars, 0) >= 15 },
  ];
  return { tasks, complete: tasks.every((t) => t.done) };
}
export const chestId = () => `chest-${new Date(startOfDay()).toLocaleDateString('sv')}`;

export async function openChest(profileId: number) {
  return db.transaction('rw', db.rewards, db.pet, async () => {
    if (await db.rewards.get([profileId, chestId()])) return null;
    await db.rewards.put({ profileId, rewardId: chestId(), type: 'chest', earnedAt: Date.now() });
    const owned = new Set((await db.rewards.where('profileId').equals(profileId).toArray()).filter((r) => r.type === 'golden').map((r) => r.rewardId));
    const word = pick(words.filter((w) => !owned.has(w.id)));
    await db.rewards.put({ profileId, rewardId: word.id, type: 'golden', earnedAt: Date.now() });
    return word;
  });
}
