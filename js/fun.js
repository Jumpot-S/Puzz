// ลูกเล่น: เสียงเอฟเฟกต์ พลุกระดาษ สัตว์เลี้ยง และสมุดสติกเกอร์
window.Fun = (() => {
  const load = (k, d) => { try { return localStorage.getItem('puzz.' + k) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem('puzz.' + k, v); } catch {} };
  const $ = id => document.getElementById(id);

  // ---------- เสียงเอฟเฟกต์ (สร้างสด ไม่ต้องมีไฟล์เสียง) ----------
  let audio = null, muted = load('muted', '0') === '1';
  const TUNES = {
    land: [196, 131],
    pass: [523, 659, 784, 1047],
    retry: [330, 294],
    clear: [784, 988, 1175, 1568, 1175, 1568],
    gift: [392, 523, 659, 784, 1047, 1319],
  };
  function sound(name) {
    if (muted) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      TUNES[name].forEach((f, i) => {
        const t = audio.currentTime + i * 0.09;
        const osc = audio.createOscillator(), gain = audio.createGain();
        osc.type = 'triangle';
        osc.frequency.value = f;
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc.connect(gain).connect(audio.destination);
        osc.start(t);
        osc.stop(t + 0.2);
      });
    } catch {}
  }
  function renderMute() {
    $('mute').textContent = muted ? '🔇' : '🔔';
    $('mute').setAttribute('aria-pressed', muted);
  }

  // ---------- พลุกระดาษ ----------
  const canvas = $('confetti'), ctx = canvas.getContext('2d');
  let bits = [], running = false;
  function confetti(count = 80) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    for (let i = 0; i < count; i++) {
      bits.push({
        x: innerWidth / 2, y: innerHeight * 0.45,
        vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 13 - 2,
        r: Math.random() * 6 + 4, turn: Math.random() * 6,
        color: `hsl(${Math.random() * 360} 90% 60%)`,
      });
    }
    if (!running) { running = true; requestAnimationFrame(step); }
  }
  function step() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    bits = bits.filter(b => b.y < canvas.height + 20);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.vy += 0.35; b.vx *= 0.98; b.turn += 0.2;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.turn);
      ctx.fillStyle = b.color;
      ctx.fillRect(-b.r / 2, -b.r / 3, b.r, b.r / 1.5);
      ctx.restore();
    }
    if (bits.length) requestAnimationFrame(step);
    else running = false;
  }

  // ---------- สัตว์เลี้ยง โตตามจำนวนดาว ----------
  const PETS = [
    [0, '🥚', 'ไข่ปริศนา'], [15, '🐣', 'ลูกเจี๊ยบเพิ่งฟัก'], [40, '🐥', 'ลูกเจี๊ยบ'], [80, '🐔', 'แม่ไก่'],
    [150, '🦚', 'นกยูง'], [250, '🦄', 'ยูนิคอร์น'], [400, '🐉', 'มังกร'],
  ];
  function pet(score) {
    let i = 0;
    while (i + 1 < PETS.length && score >= PETS[i + 1][0]) i++;
    const [from, icon, name] = PETS[i];
    const next = PETS[i + 1];
    return {
      stage: i, icon, name,
      progress: next ? (score - from) / (next[0] - from) : 1,
      left: next ? next[0] - score : 0,
    };
  }
  function showPet(score) {
    const p = pet(score);
    for (const el of document.querySelectorAll('.petIcon')) el.textContent = p.icon;
    for (const el of document.querySelectorAll('.petBar i')) el.style.width = p.progress * 100 + '%';
    $('homePet').textContent = `${p.name} · ⭐ ${score}` + (p.left ? ` · อีก ${p.left} ดาวจะโต` : ' · โตเต็มที่แล้ว');
  }
  function say(text) {
    $('bubble').textContent = text;
    const el = $('petGame');
    el.classList.remove('jump');
    void el.offsetWidth; // เริ่มแอนิเมชันใหม่
    el.classList.add('jump');
  }

  // ---------- สมุดสติกเกอร์ ----------
  let stickers;
  try { stickers = new Set(JSON.parse(load('stickers', '[]'))); } catch { stickers = new Set(); }
  const key = (lang, item) => `${lang}:${item.t}`;
  // คืนค่า true เมื่อได้สติกเกอร์ใหม่
  function collect(lang, item) {
    if (stickers.has(key(lang, item))) return false;
    stickers.add(key(lang, item));
    save('stickers', JSON.stringify([...stickers]));
    return true;
  }
  function album(lang, level, onTap) {
    const items = DATA[lang].levels[level].items;
    const got = items.filter(it => stickers.has(key(lang, it))).length;
    $('albumTitle').textContent = `สติกเกอร์ ${got} / ${items.length}`;
    $('albumGrid').replaceChildren(...items.map(it => {
      const have = stickers.has(key(lang, it));
      const b = document.createElement('button');
      b.className = 'sticker' + (have ? ' have' : '');
      b.disabled = !have;
      const icon = document.createElement('span');
      icon.textContent = have ? it.hint.split(' ')[0] : '❔';
      const label = document.createElement('small');
      label.textContent = have ? it.t : '';
      b.append(icon, label);
      b.setAttribute('aria-label', have ? it.t : 'ยังไม่ได้สะสม');
      b.onclick = () => onTap(it);
      return b;
    }));
  }

  $('mute').onclick = () => { muted = !muted; save('muted', muted ? '1' : '0'); renderMute(); };
  renderMute();

  return { sound, confetti, pet, showPet, say, collect, album };
})();
