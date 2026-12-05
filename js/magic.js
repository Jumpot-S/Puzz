// ฉากของดินสอวิเศษ: ของที่เสกแล้วจะอยู่ในฉากและบันทึกไว้ในเครื่อง
window.Magic = (() => {
  const MAX = 20; // ต่อฉาก เกินแล้วของเก่าสุดหายไป
  const scene = document.getElementById('scene');
  const load = (k, d) => { try { return localStorage.getItem('puzz.' + k) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem('puzz.' + k, v); } catch {} };
  let things = [];
  try {
    const stored = JSON.parse(load('world', '[]'));
    if (Array.isArray(stored)) things = stored;
  } catch {}
  let place = ['farm', 'sea', 'space'].includes(load('place', '')) ? load('place', '') : 'farm';
  let onTap = () => {};

  function node(thing, isNew) {
    const item = DATA[thing.lang]?.levels[thing.level]?.items.find(i => i.t === thing.t);
    if (!item) return null;
    const b = document.createElement('button');
    b.className = 'thing' + (isNew ? ' new' : '') + (thing.gold ? ' golden' : '');
    b.style.left = thing.x + '%';
    b.style.top = thing.y + '%';
    const icon = document.createElement('span');
    icon.textContent = item.hint.split(' ')[0];
    icon.style.animationDelay = -(thing.x % 7) / 2 + 's';
    const label = document.createElement('small');
    label.textContent = item.t;
    b.append(icon, label);
    b.onclick = () => onTap(thing.lang, item);
    return b;
  }

  function render(newThing) {
    scene.dataset.place = place;
    for (const b of document.querySelectorAll('[data-place]:not(#scene)')) {
      b.setAttribute('aria-pressed', b.dataset.place === place);
    }
    const here = things.filter(t => t.place === place);
    scene.replaceChildren(...here.map(t => node(t, t === newThing)).filter(Boolean));
    if (!here.length) {
      const p = document.createElement('p');
      p.textContent = 'ฉากยังว่างอยู่ เลือกการ์ดข้างล่าง แล้วเขียนเพื่อเสกของ';
      scene.append(p);
    }
  }

  // เลือกตำแหน่งที่ห่างจากของเดิมที่สุดจากหลาย ๆ จุดสุ่ม
  function spot() {
    const here = things.filter(t => t.place === place);
    let best = null, far = -1;
    for (let i = 0; i < 25; i++) {
      const p = { x: 3 + Math.random() * 76, y: 4 + Math.random() * 70 };
      const d = Math.min(1e9, ...here.map(t => Math.hypot(t.x - p.x, t.y - p.y)));
      if (d > far) { far = d; best = p; }
    }
    return best;
  }

  function add(lang, level, item, gold) {
    const thing = { lang, level, t: item.t, gold, place, ...spot() };
    things.push(thing);
    const here = things.filter(t => t.place === place);
    if (here.length > MAX) things.splice(things.indexOf(here[0]), 1);
    save('world', JSON.stringify(things));
    render(thing);
  }

  document.getElementById('places').onclick = e => {
    const b = e.target.closest('[data-place]');
    if (b) { place = b.dataset.place; save('place', place); render(); }
  };

  return { add, render, set onTap(fn) { onTap = fn; } };
})();
