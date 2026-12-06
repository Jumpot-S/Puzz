import { db, type Session, type Skill } from './db';

export const INTERVAL_DAYS = [0, 1, 3, 7, 14];
export const DAY = 86400000;
export const startOfDay = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);

/** กล่อง Leitner: ถูกเลื่อนขึ้นหนึ่งกล่อง ผิดกลับกล่อง 1 */
export function nextBox(box: number, correct: boolean) {
  const b = correct ? Math.min(5, box + 1) : 1;
  return { box: b, days: INTERVAL_DAYS[b - 1] };
}

export function record(profileId: number, itemId: string, skill: Skill, correct: boolean) {
  return db.transaction('rw', db.progress, async () => {
    const old = await db.progress.get([profileId, itemId]);
    const { box, days } = nextBox(old?.box ?? (correct ? 1 : 0), correct);
    const now = Date.now();
    await db.progress.put({
      profileId, itemId, skill, box,
      correct: (old?.correct ?? 0) + (correct ? 1 : 0),
      wrong: (old?.wrong ?? 0) + (correct ? 0 : 1),
      lastSeen: now,
      nextDue: days ? startOfDay(now) + days * DAY : now,
    });
  });
}

/** ปรับความยาก: พลาด 2 ครั้งติดง่ายลง, ถูก 5 ครั้งติดยากขึ้น */
export class Adaptive {
  diff = 0;
  private right = 0;
  private misses = 0;
  hit(correct: boolean) {
    if (correct) {
      this.misses = 0;
      if (++this.right >= 5) { this.diff = Math.min(1, this.diff + 1); this.right = 0; }
    } else {
      this.right = 0;
      if (++this.misses >= 2) { this.diff = Math.max(-1, this.diff - 1); this.misses = 0; }
    }
    return this.diff;
  }
}

export const saveSession = (s: Session) => db.transaction('rw', db.sessions, () => db.sessions.add(s));

export async function minutesToday(profileId: number) {
  const list = await db.sessions.where('profileId').equals(profileId).and((s) => s.startedAt >= startOfDay()).toArray();
  return list.reduce((n, s) => n + s.durationSec, 0) / 60;
}

/** เกมเดียวกันติดกันได้ไม่เกิน 2 รอบ */
export async function blockedGame(profileId: number) {
  const last = (await db.sessions.where('profileId').equals(profileId).toArray()).slice(-2);
  return last.length === 2 && last[0].gameId === last[1].gameId ? last[0].gameId : null;
}
