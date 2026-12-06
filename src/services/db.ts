import Dexie, { type Table } from 'dexie';

export type Skill = 'thWrite' | 'thListen' | 'enWrite' | 'enListen';
export interface Settings {
  thMode: 'auto' | 'delayed' | 'tap'; slow: boolean; music: number; sfx: number;
  leftHanded: boolean; limitMin: number; school: boolean; thaiThenEnglish: boolean; vibrate: boolean;
}
export interface Profile { id?: number; nickname: string; avatar: string; level: number; createdAt: number; settings: Settings }
export interface Progress { profileId: number; itemId: string; box: number; correct: number; wrong: number; lastSeen: number; nextDue: number; skill: Skill }
export interface Session { id?: number; profileId: number; gameId: string; skill: Skill; startedAt: number; durationSec: number; score: number; total: number; stars: number }
export interface Reward { profileId: number; rewardId: string; type: 'sticker' | 'golden' | 'chest'; earnedAt: number }
export interface Pet { profileId: number; stage: number; starsFed: number; outfit: string }
export interface CustomWord { id?: number; en: string; th: string; emoji: string; image?: Blob; listId: number }
export interface Recording { key: string; blob: Blob }

export const defaultSettings = (level: number): Settings => ({
  thMode: level >= 6 ? 'delayed' : 'auto', slow: false, music: 0, sfx: 0.7,
  leftHanded: false, limitMin: 0, school: false, thaiThenEnglish: false, vibrate: true,
});

class KidsDb extends Dexie {
  profiles!: Table<Profile, number>;
  progress!: Table<Progress, [number, string]>;
  sessions!: Table<Session, number>;
  rewards!: Table<Reward, [number, string]>;
  pet!: Table<Pet, number>;
  customWords!: Table<CustomWord, number>;
  recordings!: Table<Recording, string>;
  settings!: Table<{ key: string; value: unknown }, string>;
  constructor() {
    super('kids-lang-games-db');
    this.version(1).stores({
      profiles: '++id',
      progress: '[profileId+itemId], profileId',
      sessions: '++id, profileId, startedAt',
      rewards: '[profileId+rewardId], profileId',
      pet: 'profileId',
      customWords: '++id, listId',
      recordings: 'key',
      settings: 'key',
    });
  }
}
export const db = new KidsDb();

export async function deleteProfile(id: number) {
  await db.transaction('rw', [db.profiles, db.progress, db.sessions, db.rewards, db.pet, db.customWords], async () => {
    await db.profiles.delete(id);
    await db.pet.delete(id);
    for (const t of [db.progress, db.sessions, db.rewards]) await t.where('profileId').equals(id).delete();
    await db.customWords.where('listId').equals(id).delete();
  });
}
