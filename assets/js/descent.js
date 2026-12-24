// Gradient descent on a curve with two valleys. Everything it does is here.
{
  const loss = w => 0.1 * w ** 4 - 0.6 * w ** 2 + 0.25 * w + 1.6;
  const gradient = w => 0.4 * w ** 3 - 1.2 * w + 0.25;
  const STEPS = 30, LO = -3.1, HI = 3.1, TOP = 5.6;
  const $ = id => document.getElementById(id);
  const svg = $('descent'), lr = $('lr'), start = $('start');

  function run() {
    const rate = +lr.value, path = [+start.value];
    for (let i = 0; i < STEPS; i++) {
      const w = path[i] - rate * gradient(path[i]);
      path.push(w);
      if (Math.abs(w) > 50) break;
    }
    return path;
  }

  function say(path) {
    const end = path[path.length - 1], n = path.length - 1;
    if (Math.abs(end) > 4) return `It flew off the curve after ${n} steps. The step size is too big.`;
    if (Math.abs(gradient(end)) > 0.02) {
      const turns = path.slice(-6).filter((w, i, a) => i > 1 && (w - a[i - 1]) * (a[i - 1] - a[i - 2]) < 0).length;
      return turns > 2 ? `Still bouncing after ${n} steps. Each step jumps over the bottom.` : `Still on its way after ${n} steps. The slope or the step size is small, so it crawls.`;
    }
    const k = path.findIndex((_, i) => path.slice(i).every(w => Math.abs(gradient(w)) < 0.02));
    if (Math.abs(end - 0.212) < 0.05) return 'It stopped on the hilltop. The slope there is zero, so it can’t tell which way is down.';
    return end < 0 ? `Settled in the deepest valley after ${k} steps.`
      : `Settled after ${k} steps, but in the shallower valley. Start further left to find the deeper one.`;
  }

  function draw() {
    const W = svg.clientWidth, H = Math.min(420, W * 0.72);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.height = H + 'px';
    const X = w => 16 + (w - LO) / (HI - LO) * (W - 32), Y = l => H - 26 - l / TOP * (H - 60);
    const on = w => w >= LO && w <= HI;
    const pts = Array.from({ length: 160 }, (_, i) => LO + (HI - LO) * i / 159);
    const curve = pts.map((w, i) => `${i ? 'L' : 'M'}${X(w).toFixed(1)} ${Y(loss(w)).toFixed(1)}`).join('');
    const path = run();
    let hops = '';
    for (let i = 1; i < path.length && on(path[i - 1]); i++) {
      const [a, b] = [path[i - 1], Math.max(LO - 1, Math.min(HI + 1, path[i]))];
      hops += `M${X(a)} ${Y(loss(a))}L${X(b)} ${Y(loss(b))}`;
    }
    const end = path[path.length - 1];
    svg.innerHTML =
      `<path d="${curve}L${X(HI)} ${H}L${X(LO)} ${H}Z" fill="#a9d8ff" opacity=".22"/><path d="${curve}" fill="none" stroke="#a9d8ff" stroke-width="3"/>` +
      `<path d="${hops}" fill="none" stroke="#ef7c00" stroke-width="2.5"/>` +
      path.filter(on).map((w, i) => `<circle cx="${X(w)}" cy="${Y(loss(w))}" r="${i ? 4.5 : 8}" fill="${i ? '#ef7c00' : '#fff'}"/>`).join('') +
      (on(end) ? `<circle cx="${X(end)}" cy="${Y(loss(end))}" r="10" fill="none" stroke="#fff" stroke-width="2.5"/>` : '') +
      `<text x="${X(0.2)}" y="26" text-anchor="middle">higher is a worse model</text>`;
    $('lr-out').value = $('lr-code').textContent = (+lr.value).toFixed(2);
    $('start-out').value = (+start.value).toFixed(2);
    $('descent-status').textContent = say(path);
  }

  lr.addEventListener('input', draw);
  start.addEventListener('input', draw);
  svg.addEventListener('click', e => {
    const r = svg.getBoundingClientRect();
    start.value = LO + (e.clientX - r.left - 16) / (r.width - 32) * (HI - LO);
    draw();
  });
  const resize = new ResizeObserver(draw);
  resize.observe(svg.parentElement);
}
