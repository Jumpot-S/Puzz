(() => {
  const $ = id => document.getElementById(id);
  const COLS = 4, ROWS = 5;
  const COLORS = ['#ff9aa2', '#ffd166', '#8ee3a1', '#8ecbff', '#d3a8ff', '#ffb27a'];
  const SPEED = [1.1, 1.4, 1.7, 2]; // ช่องต่อวินาที

  // ---------- ค่าที่จำไว้ ----------
  const load = (k, d) => { try { return localStorage.getItem('puzz.' + k) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem('puzz.' + k, v); } catch {} };
  let lang = load('lang', 'th') === 'en' ? 'en' : 'th';
  let level = Math.min(3, Math.max(0, Number(load('level', 0)) || 0));
  let score = Number(load('score', 0)) || 0;
  let done = Number(load('done', 0)) || 0; // จำนวนครั้งที่เขียนผ่าน (ครบ 5 ได้กล่องของขวัญ)
  let combo = 0;
  let mode = load('mode', 'magic') === 'blocks' ? 'blocks' : 'magic';
  let hand = []; // การ์ดคำของดินสอวิเศษ
  const GIFT_EVERY = 5;

  function addStars(n) {
    const before = Fun.pet(score).stage;
    score += n;
    save('score', score);
    $('score').textContent = `⭐ ${score}`;
    Fun.showPet(score);
    return Fun.pet(score).stage > before; // สัตว์เลี้ยงโตขึ้น
  }
  function showGiftCount() {
    const n = done % GIFT_EVERY;
    $('giftCount').textContent = `🎁 ${n}/${GIFT_EVERY}`;
  }

  // ---------- เสียง ----------
  const synth = window.speechSynthesis;
  const findVoice = code => synth?.getVoices().find(v => v.lang.replace('_', '-').toLowerCase().startsWith(code.slice(0, 2)));
  function speak(text, queue, code = DATA[lang].voice) {
    if (!synth) return;
    if (!queue) synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = code;
    const v = findVoice(u.lang);
    if (v) u.voice = v;
    u.rate = 0.8;
    synth.speak(u);
  }
  // อ่านคำ ถ้าเป็นภาษาอังกฤษอ่านคำแปลไทยต่อ
  function speakItem(item, itemLang = lang) {
    speak(item.say, false, DATA[itemLang].voice);
    if (itemLang === 'en' && item.th) speak(item.th, true, DATA.th.voice);
  }
  function voiceHint() {
    let msg = '';
    if (!synth) msg = 'เบราว์เซอร์นี้อ่านออกเสียงไม่ได้ ลองใช้ Chrome, Edge หรือ Safari';
    else if (synth.getVoices().length) {
      // โหมดอังกฤษต้องใช้เสียงไทยอ่านคำแปลด้วย
      const missing = (lang === 'th' ? ['th'] : ['en', 'th']).filter(l => !findVoice(DATA[l].voice));
      if (missing.length) {
        msg = `เครื่องนี้ยังไม่มีเสียงอ่านภาษา${missing.map(l => l === 'th' ? 'ไทย' : 'อังกฤษ').join('และ')} ให้เพิ่มเสียงในการตั้งค่าของเครื่อง`;
      }
    }
    $('voiceHint').textContent = msg;
    $('voiceHint').hidden = !msg;
  }
  if (synth) synth.onvoiceschanged = voiceHint;

  // ---------- หน้าแรก ----------
  function renderHome() {
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    document.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.level) === level));
    $('levelInfo').textContent = DATA[lang].levels[level].info;
    Fun.showPet(score);
    voiceHint();
  }
  $('modes').onclick = e => {
    const b = e.target.closest('[data-mode]');
    if (b) { mode = b.dataset.mode; save('mode', mode); renderHome(); }
  };
  $('langs').onclick = e => {
    const b = e.target.closest('[data-lang]');
    if (b) { lang = b.dataset.lang; save('lang', lang); renderHome(); }
  };
  $('levels').onclick = e => {
    const b = e.target.closest('[data-level]');
    if (b) { level = Number(b.dataset.level); save('level', level); renderHome(); }
  };

  // ---------- กระดานตัวต่อ ----------
  const well = $('well');
  let cell = 60, grid = [], piece = null, bag = [], frame = 0, last = 0, playing = false, session = 0;

  function nextItem() {
    // ระดับตัวอักษรเรียงตามลำดับ ระดับคำสุ่มแบบไม่ซ้ำจนครบ
    if (!bag.length) {
      bag = DATA[lang].levels[level].items.slice();
      const ordered = level === 0 || (lang === 'en' && level === 1);
      if (!ordered) bag.sort(() => Math.random() - 0.5);
    }
    return bag.shift();
  }

  function resize() {
    const box = $('wellWrap').getBoundingClientRect();
    if (!box.width) return;
    cell = Math.floor(Math.min(box.width / COLS, box.height / ROWS));
    well.style.width = cell * COLS + 'px';
    well.style.height = cell * ROWS + 'px';
    grid.forEach((row, r) => row.forEach((b, c) => b && place(b, c, r)));
    if (piece?.el) place(piece, piece.col, piece.y);
  }
  window.addEventListener('resize', resize);

  function place(p, col, row) {
    const s = p.el.style;
    s.width = s.height = cell - 6 + 'px';
    s.left = col * cell + 3 + 'px';
    s.top = row * cell + 3 + 'px';
    const length = [...p.item.t.replace(/[ัิ-ฺ็-๎]/g, '')].length;
    s.fontSize = Math.min(cell * 0.5, (cell - 14) / (length * 0.62)) + 'px';
  }

  // แถวล่างสุดที่ว่างของคอลัมน์ (-1 = เต็ม)
  const floorOf = col => {
    for (let r = ROWS - 1; r >= 0; r--) if (!grid[r][col]) return r;
    return -1;
  };

  function spawn() {
    const open = [...Array(COLS).keys()].filter(c => floorOf(c) >= 0);
    const item = nextItem();
    const el = document.createElement('div');
    el.className = 'block falling';
    el.textContent = item.t;
    el.style.background = COLORS[Math.floor(Math.random() * COLORS.length)];
    const gold = Math.random() < 1 / 6;
    if (gold) el.classList.add('gold');
    const icon = document.createElement('i');
    icon.textContent = item.hint.split(' ')[0];
    el.append(icon);
    Fun.say(gold ? 'บล็อกทอง! ได้ดาว 2 เท่า' : 'บล็อกมาแล้ว!');
    well.append(el);
    piece = { el, item, gold, col: open[Math.floor(Math.random() * open.length)], y: 0 };
    place(piece, piece.col, 0);
    last = performance.now();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    if (!playing || !piece || !$('sheet').hidden) return;
    const floor = floorOf(piece.col);
    piece.y = Math.min(floor, piece.y + SPEED[level] * Math.min(0.05, (now - last) / 1000));
    last = now;
    place(piece, piece.col, piece.y);
    if (piece.y >= floor) land();
    else frame = requestAnimationFrame(tick);
  }

  function move(d) {
    if (!piece || piece.landed || !$('sheet').hidden) return;
    const col = piece.col + d;
    if (col < 0 || col >= COLS || floorOf(col) < Math.ceil(piece.y)) return;
    piece.col = col;
    place(piece, col, piece.y);
  }

  function drop() {
    if (!piece || piece.landed || !$('sheet').hidden) return;
    cancelAnimationFrame(frame);
    piece.y = floorOf(piece.col);
    land();
  }

  function land() {
    const p = piece;
    p.y = floorOf(p.col);
    p.landed = true;
    p.el.classList.remove('falling');
    Fun.sound('land');
    place(p, p.col, p.y);
    const id = session;
    setTimeout(() => { if (id === session) openSheet(); }, 250);
  }

  // ---------- ดินสอวิเศษ ----------
  function drawCard() {
    // ไม่ให้การ์ดซ้ำกับใบที่ถืออยู่
    let item = nextItem();
    while (hand.some(c => c && c.item.t === item.t)) item = nextItem();
    return { item, gold: Math.random() < 1 / 6 };
  }
  function renderCards() {
    $('cards').replaceChildren(...hand.map((card, i) => {
      const b = document.createElement('button');
      b.className = 'wordCard' + (card.gold ? ' gold' : '');
      const icon = document.createElement('span');
      icon.textContent = card.item.hint.split(' ')[0];
      const word = document.createElement('b');
      word.textContent = card.item.t;
      b.append(icon, word);
      b.onclick = () => {
        if (piece) return;
        piece = { item: card.item, gold: card.gold, slot: i };
        openSheet();
      };
      return b;
    }));
  }
  Magic.onTap = (itemLang, item) => speakItem(item, itemLang);

  // เริ่มรอบถัดไปตามเกมที่เลือก
  function resume() {
    if (mode === 'blocks') spawn();
    else Fun.say('แตะการ์ดเลย!');
  }

  // ---------- เขียนตาม ----------
  function openSheet() {
    const { item } = piece;
    $('sheet').hidden = false;
    $('prompt').textContent = `เขียนตาม  ${item.hint}`;
    const small = item.t.length > 4 && innerWidth < 500 && innerHeight > innerWidth;
    setMsg(small ? 'หมุนจอเป็นแนวนอน ตัวจะใหญ่ขึ้น' : 'ใช้นิ้วหรือเมาส์เขียนทับตัวสีจาง');
    $('writeButtons').hidden = false;
    $('news').textContent = '';
    $('next').hidden = true;
    Trace.start(item.t, level);
    speakItem(item);
  }

  function setMsg(text, good) {
    $('msg').textContent = text;
    $('msg').className = good ? 'good' : '';
  }

  $('hear').onclick = () => piece && speakItem(piece.item);
  $('clear').onclick = () => { Trace.clear(); setMsg(''); };
  $('check').onclick = () => {
    const result = Trace.check();
    if (!result.ok) {
      Fun.sound('retry');
      setMsg({
        empty: 'ลองเขียนก่อนนะ',
        missing: 'ยังไม่ครบ เขียนทับให้ทั่วตัวนะ',
        outside: 'ออกนอกเส้นเยอะไป กด “ลบ” แล้วลองใหม่นะ',
      }[result.why]);
      return;
    }
    Trace.finish();
    const { item, gold } = piece;
    combo++;
    done++;
    save('done', done);
    showGiftCount();
    const bonus = Math.min(3, combo - 1); // เขียนผ่านติดกันได้ดาวเพิ่ม
    const stars = result.stars * (gold ? 2 : 1) + bonus;
    const grew = addStars(stars);
    const fresh = Fun.collect(lang, item);
    setMsg(['เก่งมาก!', 'สุดยอด!', 'เยี่ยมไปเลย!', 'ว้าว!'][Math.floor(Math.random() * 4)] +
      ` +${stars} ⭐` + (combo > 1 ? ` 🔥คอมโบ ${combo}` : ''), true);
    const news = [];
    if (fresh) news.push(`ได้สติกเกอร์ใหม่ ${item.hint.split(' ')[0]}`);
    if (grew) news.push(`สัตว์เลี้ยงโตเป็น ${Fun.pet(score).icon}`);
    $('news').textContent = news.join(' · ');
    Fun.say(grew ? 'หนูโตขึ้นแล้ว!' : 'เก่งจังเลย!');
    Fun.sound(grew ? 'gift' : 'pass');
    Fun.confetti(grew || gold ? 160 : 70);
    $('writeButtons').hidden = true;
    $('next').hidden = false;
    $('next').focus();
    // อ่านคำที่เขียนก่อน แล้วจึงชม
    speakItem(item);
    speak('เก่งมาก', true, DATA.th.voice);
  };

  function closeSheet(keep) {
    if (!piece) return;
    synth?.cancel();
    $('sheet').hidden = true;
    const p = piece;
    piece = null;
    if (!keep) combo = 0;
    if (mode === 'magic') {
      if (keep) {
        Magic.add(lang, level, p.item, p.gold);
        Fun.sound('clear');
        hand[p.slot] = null;
        hand[p.slot] = drawCard();
        renderCards();
      }
    } else if (keep) {
      grid[p.y][p.col] = p;
      clearRows();
    } else {
      p.el.remove();
    }
    const id = session;
    setTimeout(() => {
      if (id !== session) return;
      if (keep && done % GIFT_EVERY === 0) openGift();
      else resume();
    }, mode === 'magic' ? 100 : 600);
  }

  // ---------- กล่องของขวัญ ----------
  function openGift() {
    $('gift').hidden = false;
    $('giftText').textContent = 'ได้กล่องของขวัญ! แตะเพื่อเปิด';
    $('giftBox').textContent = '🎁';
    $('giftBox').disabled = false;
    $('giftNext').hidden = true;
    Fun.sound('gift');
    $('giftBox').focus();
  }
  $('giftBox').onclick = () => {
    const n = 3 + Math.floor(Math.random() * 8);
    const grew = addStars(n);
    $('giftBox').textContent = ['🍭', '🍦', '🎈', '🏆', '🌈', '🚀'][Math.floor(Math.random() * 6)];
    $('giftBox').disabled = true;
    $('giftText').textContent = `ได้ดาวพิเศษ +${n} ⭐` + (grew ? ` และสัตว์เลี้ยงโตเป็น ${Fun.pet(score).icon}` : '');
    $('giftNext').hidden = false;
    $('giftNext').focus();
    Fun.sound('pass');
    Fun.confetti(150);
  };
  $('giftNext').onclick = () => { $('gift').hidden = true; resume(); };

  // ---------- สมุดสติกเกอร์ ----------
  $('openAlbum').onclick = () => {
    Fun.album(lang, level, item => speakItem(item));
    $('album').hidden = false;
    $('closeAlbum').focus();
  };
  $('closeAlbum').onclick = () => { synth?.cancel(); $('album').hidden = true; };
  $('next').onclick = () => closeSheet(true);
  $('skip').onclick = () => closeSheet(false);

  // แถวเต็ม: ระเบิดแถว ได้ดาวโบนัส แล้วบล็อกด้านบนเลื่อนลง
  function clearRows() {
    const full = grid.filter(row => row.every(Boolean));
    if (!full.length) return;
    const grew = addStars(5 * full.length);
    Fun.say(grew ? 'ครบแถว! หนูโตขึ้นด้วย' : `ครบแถว! โบนัส +${5 * full.length} ⭐`);
    Fun.sound('clear');
    Fun.confetti(120);
    full.flat().forEach(b => {
      b.el.classList.add('pop');
      setTimeout(() => b.el.remove(), 500);
    });
    grid = grid.filter(row => !full.includes(row));
    while (grid.length < ROWS) grid.unshift(Array(COLS).fill(null));
    const id = session;
    setTimeout(() => { if (id === session) resize(); }, 500);
  }

  // ---------- เข้า / ออกเกม ----------
  function start() {
    session++;
    playing = true;
    bag = [];
    combo = 0;
    Fun.showPet(score);
    showGiftCount();
    grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    piece = null;
    well.textContent = '';
    $('home').hidden = true;
    $('game').hidden = false;
    $('title').textContent = `${lang === 'th' ? 'ภาษาไทย' : 'English'} · ${['อนุบาล', 'ป.1', 'ป.2', 'ป.3'][level]}`;
    $('score').textContent = `⭐ ${score}`;
    $('game').dataset.mode = mode;
    // ปลดล็อกเสียงบน iOS ต้องพูดจากการกดปุ่มครั้งแรก
    speak(lang === 'th' ? 'เริ่มเลย' : "Let's play");
    if (mode === 'magic') {
      hand = [];
      for (let i = 0; i < 3; i++) hand.push(drawCard());
      renderCards();
      Magic.render();
    } else {
      resize();
    }
    resume();
  }
  function stop() {
    session++;
    playing = false;
    cancelAnimationFrame(frame);
    synth?.cancel();
    $('gift').hidden = true;
    $('game').hidden = true;
    Fun.showPet(score);
    $('home').hidden = false;
  }
  $('start').onclick = start;
  $('back').onclick = stop;
  $('left').onclick = () => move(-1);
  $('right').onclick = () => move(1);
  $('drop').onclick = drop;
  // แตะคอลัมน์บนกระดาน: เลื่อนบล็อกไปทางนั้น แตะคอลัมน์เดิมเพื่อปล่อยลง
  well.addEventListener('pointerdown', e => {
    if (!piece) return;
    const col = Math.floor((e.clientX - well.getBoundingClientRect().left) / cell);
    if (col === piece.col) drop();
    else move(Math.sign(col - piece.col));
  });
  document.addEventListener('keydown', e => {
    if (!playing || !$('sheet').hidden) return;
    const action = { ArrowLeft: () => move(-1), ArrowRight: () => move(1), ArrowDown: drop }[e.key];
    if (action) { e.preventDefault(); action(); }
  });

  // ---------- ติดตั้งเป็นแอป ----------
  let installPrompt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
    $('install').hidden = false;
  });
  $('install').onclick = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    installPrompt = null;
    $('install').hidden = true;
  };
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  $('iosHint').hidden = !ios || navigator.standalone === true;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

  renderHome();
})();
