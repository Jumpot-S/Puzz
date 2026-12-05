// กระดานเขียนตามรอย และการตรวจว่าเขียนทับตัวอักษรครบหรือไม่
window.Trace = (() => {
  const canvas = document.getElementById('pad');
  const ctx = canvas.getContext('2d');
  let text = '', level = 0, strokes = [], current = null, locked = false;
  let W = 0, H = 0, fontSize = 0, x = 0, y = 0, brush = 10;

  function layout() {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const dpr = window.devicePixelRatio || 1;
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = '500 100px Mali';
    const m = ctx.measureText(text);
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    fontSize = 100 * Math.min(W * 0.88 / w, H * 0.8 / h);
    const k = fontSize / 100;
    x = (W - w * k) / 2 + m.actualBoundingBoxLeft * k;
    y = (H - h * k) / 2 + m.actualBoundingBoxAscent * k;
    brush = Math.max(7, Math.min(26, fontSize * 0.07));
    return true;
  }

  function glyph(c, color) {
    c.font = `500 ${fontSize}px Mali`;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  function ink(c, list, width, color) {
    c.lineWidth = width; c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = color;
    for (const s of list) {
      c.beginPath();
      c.moveTo(s[0][0], s[0][1]);
      for (const p of s) c.lineTo(p[0], p[1]);
      c.stroke();
    }
  }

  function draw(done) {
    ctx.clearRect(0, 0, W, H);
    glyph(ctx, done ? '#1f8a5b' : '#d3d6ee');
    ink(ctx, strokes, brush, done ? 'rgba(255,201,51,.85)' : '#2b3a8c');
  }

  // สร้าง mask ขนาด W x H (หนึ่งพิกเซลต่อหนึ่ง CSS px)
  function mask(paint) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(W); c.height = Math.ceil(H);
    const g = c.getContext('2d', { willReadFrequently: true });
    paint(g);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const out = new Uint8Array(c.width * c.height);
    for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3] > 100 ? 1 : 0;
    return { px: out, w: c.width, h: c.height };
  }

  // ส่วนที่แยกกันของตัวอักษร (เช่น วรรณยุกต์ จุดบน i) ต้องเขียนครบทุกส่วน
  function parts({ px, w, h }) {
    const seen = new Uint8Array(px.length), list = [];
    for (let i = 0; i < px.length; i++) {
      if (!px[i] || seen[i]) continue;
      const part = [i]; seen[i] = 1;
      for (let n = 0; n < part.length; n++) {
        const p = part[n], cx = p % w;
        for (const q of [cx > 0 ? p - 1 : -1, cx < w - 1 ? p + 1 : -1, p - w, p + w]) {
          if (q >= 0 && q < px.length && px[q] && !seen[q]) { seen[q] = 1; part.push(q); }
        }
      }
      if (part.length > 12) list.push(part);
    }
    return list;
  }

  function check() {
    if (!strokes.length) return { ok: false, why: 'empty' };
    // เด็กเล็กได้เกณฑ์ผ่อนกว่า
    const need = [0.62, 0.68, 0.72, 0.75][level];
    const target = mask(g => glyph(g, '#000'));
    const covered = mask(g => ink(g, strokes, brush * 1.7, '#000'));
    const nearGlyph = mask(g => {
      glyph(g, '#000');
      g.font = `500 ${fontSize}px Mali`;
      g.lineWidth = brush * 2; g.lineJoin = 'round';
      g.strokeText(text, x, y);
    });
    const thin = mask(g => ink(g, strokes, 3, '#000'));
    let total = 0, hit = 0, worst = 1, drawn = 0, inside = 0;
    for (const part of parts(target)) {
      let n = 0;
      for (const i of part) n += covered.px[i];
      total += part.length; hit += n;
      worst = Math.min(worst, n / part.length);
    }
    for (let i = 0; i < thin.px.length; i++) {
      if (thin.px[i]) { drawn++; inside += nearGlyph.px[i]; }
    }
    const coverage = total ? hit / total : 0;
    const accuracy = drawn ? inside / drawn : 0;
    // ขีดมั่วเต็มกระดาน: หมึกจะทาพื้นที่ว่างรอบตัวอักษรไปด้วย
    let empty = 0, spilled = 0;
    for (let i = 0; i < nearGlyph.px.length; i++) {
      if (!nearGlyph.px[i]) { empty++; spilled += covered.px[i]; }
    }
    const spill = empty ? spilled / empty : 0;
    if (accuracy < need || spill > 0.4) return { ok: false, why: 'outside', coverage, accuracy, spill };
    if (coverage < need || worst < 0.4) return { ok: false, why: 'missing', coverage, accuracy };
    return { ok: true, stars: coverage > 0.9 && accuracy > 0.85 ? 3 : coverage > 0.8 ? 2 : 1, coverage, accuracy, spill };
  }

  const point = e => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left - canvas.clientLeft, e.clientY - r.top - canvas.clientTop];
  };
  canvas.addEventListener('pointerdown', e => {
    if (locked || current !== null) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    current = e.pointerId;
    const p = point(e);
    strokes.push([p, [p[0] + 0.1, p[1]]]);
    draw();
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== current) return;
    strokes[strokes.length - 1].push(point(e));
    draw();
  });
  for (const type of ['pointerup', 'pointercancel']) {
    canvas.addEventListener(type, e => { if (e.pointerId === current) current = null; });
  }
  // หมุนจอ / ย่อขยายหน้าต่าง: ตำแหน่งตัวอักษรเปลี่ยน จึงเริ่มเขียนใหม่
  new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect();
    if (!text || !r.width || (Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1)) return;
    if (!locked) strokes = [];
    else strokes = strokes.map(s => s.map(p => [p[0] * r.width / W, p[1] * r.height / H]));
    if (layout()) draw(locked);
  }).observe(canvas);

  return {
    async start(t, lv) {
      text = t; level = lv; strokes = []; current = null; locked = false;
      await document.fonts.load('500 100px Mali', t).catch(() => {});
      if (layout()) draw();
    },
    clear() { strokes = []; current = null; draw(); },
    check,
    finish() { locked = true; current = null; draw(true); },
    // ใช้ในการทดสอบ
    _target() { return { ...mask(g => glyph(g, '#000')), brush }; },
  };
})();
