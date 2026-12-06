// ล้างแคชของเวอร์ชันเก่า (puzz-v1..v3) เพื่อไม่ให้หน้าเก่าถูกเสิร์ฟต่อ
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => /^puzz-v\d+$/.test(k)).map((k) => caches.delete(k)))));
});
