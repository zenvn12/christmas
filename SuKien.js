// Màn pháo hoa đặc biệt Đinh Mùi 2027: vẽ trên canvas riêng, không đụng engine pháo hoa.
(function () {
  const stage = document.querySelector('.stage-container');
  const wrap = document.querySelector('.countdown-wrap');
  if (!stage || !wrap) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'show-canvas';
  stage.insertBefore(canvas, wrap);
  const ctx = canvas.getContext('2d');

  // Lấy các điểm sáng từ một hình vẽ trên canvas tạm
  function sample(w, h, step, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = g.strokeStyle = '#fff';
    draw(g);
    const data = g.getImageData(0, 0, w, h).data, points = [];
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step)
        if (data[(y * w + x) * 4 + 3] > 128) points.push([x - w / 2, y - h / 2]);
    return points;
  }

  function textPoints(text, W, H) {
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = '900 100px Arial';
    const size = Math.floor(Math.min(H * 0.24, W * 90 / probe.measureText(text).width));
    return sample(Math.ceil(W), Math.ceil(size * 1.7), Math.max(3, Math.round(size / 24)), g => {
      g.font = '900 ' + size + 'px Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, W / 2, size * 0.9);
    });
  }

  // Dáng dê nhìn nghiêng: sừng cong, râu, đuôi ngắn
  function goatPoints(W, H) {
    const s = Math.min(W / 240, H / 340, 1.6);
    return sample(Math.ceil(220 * s), Math.ceil(200 * s), 3, g => {
      g.scale(s, s);
      g.lineWidth = 2.5;
      g.stroke(new Path2D('M60 90 Q100 80 140 92 L155 60 Q165 48 178 55 L205 82 Q200 94 186 90 L172 86 L165 125 Q158 140 150 142 L154 185 L144 185 L136 145 L128 185 L118 185 L120 140 Q100 145 82 138 L80 185 L70 185 L66 140 L52 185 L42 185 L52 125 Q45 108 60 90 L45 72 L68 88'));
      g.stroke(new Path2D('M163 54 Q150 8 105 20 Q140 24 152 62 M172 53 Q172 20 140 8'));
      g.stroke(new Path2D('M184 91 L182 116 L174 89 M156 62 L136 70 L153 72'));
      g.beginPath(); g.arc(178, 69, 2.5, 0, 7); g.fill();
    });
  }

  const WORDS = [['CHÚC', '#ff4d5a'], ['MỪNG', '#ffc93c'], ['NĂM', '#4fe38a'], ['MỚI', '#5ab8ff'], ['2027', '#ffd76a']];
  const TIMES = [0, 2300, 4600, 6900, 9500];
  let bursts = [], events = [], clock = 0, last = 0, W = 0, H = 0;

  function sound(name) {
    if (typeof soundManager !== 'undefined') soundManager.playSound(name);
  }

  function addBurst(points, color, x, y, at, hold, faint) {
    bursts.push({ points, color, x, y, at, hold, faint, popped: false });
  }

  function start() {
    clock = 0;
    bursts = [];
    WORDS.forEach(([text, color], i) =>
      addBurst(textPoints(text, W, H), color, W / 2, H * 0.54, TIMES[i], text === '2027' ? 2200 : 1100));
    // Dê được giấu: mờ, lẫn giữa tia sáng ngẫu nhiên và pháo thường
    const goat = goatPoints(W, H);
    addBurst(goat, '#d9b45a', W / 2, H * 0.56, 12600, 3800, true);
    const noise = Array.from({ length: 160 }, () => [(Math.random() - 0.5) * W * 0.8, (Math.random() - 0.5) * H * 0.45]);
    addBurst(noise, '#ffe9b0', W / 2, H * 0.54, 12600, 3800, true);
    events = [12600, 13800, 15600];
    window.tetShowActive = true;
    wrap.classList.add('dimmed');
  }

  function drawBurst(b) {
    const t = clock - b.at;
    if (t < 0) {
      if (t > -700) { // quả pháo bay lên
        const y = b.y + (H - b.y) * Math.pow(-t / 700, 2);
        ctx.globalAlpha = 1;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x - 2, y, 4, 14);
      }
      return;
    }
    if (!b.popped) { b.popped = true; sound('burst'); }
    const fade = Math.max(0, (t - 700 - b.hold) / 900);
    if (fade >= 1) return;
    const spread = 1 - Math.pow(1 - Math.min(1, t / 700), 3);
    const size = b.faint ? 2 : 2.8;
    ctx.fillStyle = b.color;
    b.points.forEach(([px, py], i) => {
      const x = b.x + px * spread;
      const y = b.y + py * spread + fade * fade * 60;
      const twinkle = 0.75 + 0.25 * Math.sin(clock / 90 + i);
      const alpha = (1 - fade) * twinkle * (b.faint ? 0.55 : 1);
      ctx.globalAlpha = alpha * 0.2;
      ctx.fillRect(x - size, y - size, size * 2.5, size * 2.5);
      ctx.globalAlpha = alpha;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    });
  }

  function frame(now) {
    const dt = Math.min(50, now - last);
    last = now;
    requestAnimationFrame(frame);
    // Đứng yên khi đang tạm dừng, chưa tải xong hoặc mất focus
    if (stage.classList.contains('remove') || !isRunning() || document.hidden) return;
    if (window.tetShowQueued && !window.tetShowActive) {
      window.tetShowQueued = false;
      W = stage.clientWidth; H = stage.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      start();
    }
    if (!window.tetShowActive) return;
    clock += dt;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    bursts.forEach(drawBurst);
    if (events.length && clock >= events[0]) { events.shift(); startSequence(); }
    if (clock > 18500) {
      ctx.clearRect(0, 0, W, H);
      window.tetShowActive = false;
      wrap.classList.remove('dimmed');
    }
  }
  requestAnimationFrame(frame);

  if (location.hash === '#thu') window.tetShowQueued = true; // xem thử
})();
