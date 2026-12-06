// สร้างไฟล์ MP3 ที่ยังไม่มี ด้วย Google Cloud TTS หรือ Azure Speech
//   TTS_PROVIDER=google GOOGLE_TTS_KEY=... npm run audio
//   TTS_PROVIDER=azure AZURE_SPEECH_KEY=... AZURE_SPEECH_REGION=southeastasia npm run audio
// ตัวเลือก: --limit=10 , --dry-run
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { audioItems } from './audio-items.mjs';

const RATE = 0.9;
const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const env = (name) => {
  if (!process.env[name]) throw new Error(`ยังไม่ได้ตั้งค่า ${name}`);
  return process.env[name];
};
const providers = {
  async google({ lang, text }) {
    const voice = lang === 'th' ? { languageCode: 'th-TH', name: 'th-TH-Neural2-C' } : { languageCode: 'en-US', name: 'en-US-Neural2-F' };
    const res = await fetch('https://texttospeech.googleapis.com/v1/text:synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env('GOOGLE_TTS_KEY') },
      body: JSON.stringify({ input: { text }, voice, audioConfig: { audioEncoding: 'MP3', speakingRate: RATE, sampleRateHertz: 22050 } }),
    });
    if (!res.ok) throw new Error(`Google ${res.status}: ${await res.text()}`);
    return Buffer.from((await res.json()).audioContent, 'base64');
  },
  async azure({ lang, text }) {
    const [code, name] = lang === 'th' ? ['th-TH', 'th-TH-PremwadeeNeural'] : ['en-US', 'en-US-JennyNeural'];
    const res = await fetch(`https://${env('AZURE_SPEECH_REGION')}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': env('AZURE_SPEECH_KEY'), 'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3', 'User-Agent': 'suankham',
      },
      body: `<speak version="1.0" xml:lang="${code}"><voice name="${name}"><prosody rate="${RATE}">${escape(text)}</prosody></voice></speak>`,
    });
    if (!res.ok) throw new Error(`Azure ${res.status}: ${await res.text()}`);
    return Buffer.from(await res.arrayBuffer());
  },
};

const args = process.argv.slice(2);
const limit = Number(args.find((a) => a.startsWith('--limit='))?.split('=')[1] ?? Infinity);
const file = (i) => new URL(`../public/audio/${i.lang}/${i.id}.mp3`, import.meta.url);
const missing = audioItems().filter((i) => !existsSync(file(i)));
console.log(`ต้องสร้าง ${missing.length} ไฟล์`);
if (!args.includes('--dry-run')) {
  const name = process.env.TTS_PROVIDER || 'google';
  const make = providers[name];
  if (!make) throw new Error(`ไม่รู้จักผู้ให้บริการ ${name}`);
  for (const lang of ['en', 'th']) mkdirSync(new URL(`../public/audio/${lang}/`, import.meta.url), { recursive: true });
  let n = 0;
  for (const item of missing.slice(0, limit)) {
    writeFileSync(file(item), await make(item));
    if (++n % 50 === 0) console.log(n);
  }
  console.log(`สร้างแล้ว ${n} ไฟล์`);
}
