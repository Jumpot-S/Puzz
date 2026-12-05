// คลังคำ: เพิ่ม/แก้คำได้ที่ไฟล์นี้
// t = ข้อความที่เขียนตาม, say = ข้อความที่อ่านออกเสียง, hint = คำอธิบายใต้โจทย์
const consonants =
  'ก:กอ ไก่:🐔,ข:ขอ ไข่:🥚,ฃ:ขอ ขวด:🍾,ค:คอ ควาย:🐃,ฅ:คอ คน:🧑,ฆ:คอ ระฆัง:🔔,ง:งอ งู:🐍,จ:จอ จาน:🍽️,ฉ:ฉอ ฉิ่ง:🎵,ช:ชอ ช้าง:🐘,' +
  'ซ:ซอ โซ่:⛓️,ฌ:ชอ เฌอ:🌳,ญ:ยอ หญิง:👧,ฎ:ดอ ชฎา:👑,ฏ:ตอ ปฏัก:📍,ฐ:ถอ ฐาน:🏛️,ฑ:ทอ มณโฑ:👸,ฒ:ทอ ผู้เฒ่า:👴,ณ:นอ เณร:🙏,ด:ดอ เด็ก:🧒,' +
  'ต:ตอ เต่า:🐢,ถ:ถอ ถุง:🛍️,ท:ทอ ทหาร:💂,ธ:ทอ ธง:🚩,น:นอ หนู:🐭,บ:บอ ใบไม้:🍃,ป:ปอ ปลา:🐟,ผ:ผอ ผึ้ง:🐝,ฝ:ฝอ ฝา:🫙,พ:พอ พาน:🏆,' +
  'ฟ:ฟอ ฟัน:🦷,ภ:พอ สำเภา:⛵,ม:มอ ม้า:🐴,ย:ยอ ยักษ์:👹,ร:รอ เรือ:🚤,ล:ลอ ลิง:🐒,ว:วอ แหวน:💍,ศ:สอ ศาลา:🛖,ษ:สอ ฤๅษี:🧙,ส:สอ เสือ:🐯,' +
  'ห:หอ หีบ:🧰,ฬ:ลอ จุฬา:🪁,อ:ออ อ่าง:🛁,ฮ:ฮอ นกฮูก:🦉';

const words = s => s.split(',').map(x => {
  const [t, icon, meaning] = x.split(':');
  return { t, say: t, hint: [icon, meaning].filter(Boolean).join(' ') };
});

const animals = 'Apple:🍎,Ball:⚽,Cat:🐱,Dog:🐶,Egg:🥚,Fish:🐟,Goat:🐐,Hat:👒,Ice cream:🍦,Juice:🧃,Kite:🪁,Lion:🦁,Moon:🌙,Nest:🪺,Orange:🍊,Pig:🐷,Queen:👸,Rabbit:🐰,Sun:☀️,Tiger:🐯,Umbrella:☂️,Van:🚐,Watch:⌚,Box:📦,Yo-yo:🪀,Zebra:🦓'
  .split(',').map(x => x.split(':'));

const abc = upper => animals.map(([word, icon], i) => {
  const c = String.fromCharCode(65 + i);
  return { t: upper ? c : c.toLowerCase(), say: `${c}. ${word}.`, hint: `${icon} ${word}` };
});

window.DATA = {
  th: {
    voice: 'th-TH',
    levels: [
      { info: 'พยัญชนะ ก - ฮ', items: consonants.split(',').map(x => {
        const [t, say, icon] = x.split(':');
        return { t, say, hint: `${icon} ${t} ${say.split(' ').slice(1).join(' ')}` };
      }) },
      { info: 'คำง่าย สระเดี่ยว', items: words('กา:🐦‍⬛,ตา:👁️,ปู:🦀,งู:🐍,มด:🐜,นก:🐦,มือ:✋,หู:👂,เสือ:🐯,เรือ:🚤,ขา:🦵,ยา:💊,ปลา:🐟,หมู:🐷,วัว:🐄,ใบ:🍃') },
      { info: 'คำมีวรรณยุกต์และตัวสะกด', items: words('บ้าน:🏠,แม่:👩,พ่อ:👨,น้ำ:💧,ม้า:🐴,ช้าง:🐘,ส้ม:🍊,ข้าว:🍚,ไก่:🐔,เสื้อ:👕,ดอกไม้:🌸,กล้วย:🍌,โต๊ะ:🪑,เพื่อน:🤝,โรงเรียน:🏫') },
      { info: 'คำยาว ควบกล้ำ และคำยาก', items: words('กระต่าย:🐰,จระเข้:🐊,จักรยาน:🚲,คุณครู:👩‍🏫,ครอบครัว:👪,ห้องสมุด:📚,ผีเสื้อ:🦋,สับปะรด:🍍,ธรรมชาติ:🏞️,ประเทศไทย:🇹🇭,กระเป๋า:🎒,พระจันทร์:🌙') },
    ],
  },
  en: {
    voice: 'en-US',
    levels: [
      { info: 'ตัวพิมพ์ใหญ่ A - Z', items: abc(true) },
      { info: 'ตัวพิมพ์เล็ก a - z', items: abc(false) },
      { info: 'คำสั้น 3-4 ตัวอักษร', items: words('cat:🐱:แมว,dog:🐶:หมา,pig:🐷:หมู,sun:☀️:ดวงอาทิตย์,hat:👒:หมวก,egg:🥚:ไข่,bus:🚌:รถเมล์,cow:🐄:วัว,ant:🐜:มด,fish:🐟:ปลา,bird:🐦:นก,book:📘:หนังสือ,milk:🥛:นม,tree:🌳:ต้นไม้,star:⭐:ดาว') },
      { info: 'คำยาวขึ้น', items: words('apple:🍎:แอปเปิล,banana:🍌:กล้วย,school:🏫:โรงเรียน,teacher:👩‍🏫:ครู,family:👪:ครอบครัว,rabbit:🐰:กระต่าย,elephant:🐘:ช้าง,flower:🌸:ดอกไม้,orange:🍊:ส้ม,water:💧:น้ำ,friend:🤝:เพื่อน,monkey:🐒:ลิง') },
    ],
  },
};
