// The black box on the home page: probe a hidden curve, then open the box.
{
  const PROBES = 5, FIRST = [0.1, 0.92], LO = -2.6, HI = 2.6;
  const $ = id => document.getElementById(id);
  const svg = $('box'), where = $('where'), status = $('status');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let f, truth, xs, ys, opened, lift, algo, size;

  // Keep to curves that fit the box and have a few peaks to choose from.
  function goodSeed(seed) {
    for (;; seed++) {
      const v = GP.grid.map(GP.draw(seed)), top = Math.max(...v), at = GP.argmax(v) / 240;
      const peaks = v.filter((y, i) => y > v[i - 1] && y > v[i + 1]).length;
      if (top < 2.2 && top > 0.8 && Math.min(...v) > -2.3 && peaks > 2 && at > 0.05 && at < 0.95 &&
          FIRST.every(x => Math.abs(x - at) > 0.08)) return seed;
    }
  }

  function start(seed) {
    f = GP.draw(goodSeed(seed));
    truth = GP.grid.map(f);
    xs = [...FIRST]; ys = xs.map(f);
    opened = false; lift = 0; algo = null;
    where.value = 120;
    status.textContent = 'There’s a curve in this box. Find its highest point in five probes. Click anywhere on the box to start.';
    draw();
  }

  const left = () => PROBES + FIRST.length - xs.length;
  const share = y => {  // 0% is the lowest point of the curve, 100% the highest
    const lo = Math.min(...truth), hi = Math.max(...truth);
    return Math.round(100 * Math.min(1, (y - lo) / (hi - lo)));
  };

  function probe(x) {
    if (opened || left() === 0) return;
    if (xs.some(t => Math.abs(t - x) < 0.004)) { status.textContent = 'You already probed there. Try another spot.'; return; }
    const best = Math.max(...ys);
    xs.push(x); ys.push(f(x));
    if (left() === 0) return open();
    const n = left(), y = f(x);
    status.textContent = `${y > best ? 'That’s the highest so far.' : 'Not higher than your best.'} ${n} probe${n > 1 ? 's' : ''} left.`;
    draw();
  }

  function open() {
    if (opened) return;
    const used = xs.length;
    const ax = [...FIRST], ay = ax.map(f);
    while (ax.length < used) { const x = GP.ucb(ax, ay); ax.push(x); ay.push(f(x)); }
    const i = GP.argmax(ay);
    algo = used > FIRST.length ? { x: ax[i], y: ay[i] } : null;
    opened = true;
    if (algo) {
      const mine = share(Math.max(...ys)), its = share(algo.y), n = used - FIRST.length;
      const verdict = mine > its ? 'You beat the algorithm.' : mine === its ? 'You matched the algorithm.' : 'The algorithm got closer.';
      status.textContent = `${verdict} With ${n} probe${n > 1 ? 's' : ''} you got ${mine}% of the way to the top and it got ${its}%.`;
    } else status.textContent = 'You opened it without a single probe. Get a new box and try to find the peak first.';
    const t0 = performance.now();
    const tick = now => {
      const t = calm ? 1 : Math.max(0, Math.min(1, (now - t0) / 900));
      lift = 1 - (1 - t) ** 3;
      draw();
      if (t < 1 && opened) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function draw() {
    const W = svg.clientWidth;
    if (!W) return;
    const D = Math.min(56, W * 0.1), H = Math.min(400, W * 0.66), w = W - D, h = H - D;
    size = { w, D };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.height = H + 'px';
    svg.setAttribute('class', 'box' + (opened ? ' open' : ''));
    const X = x => 14 + x * (w - 28), Y = y => D + 12 + (HI - y) / (HI - LO) * (h - 24);
    const line = v => v.map((y, i) => `${i ? 'L' : 'M'}${X(GP.grid[i]).toFixed(1)} ${Y(y).toFixed(1)}`).join('');
    const { mean, sd } = GP.posterior(xs, ys);
    const clip = y => Math.max(LO, Math.min(HI, y));
    const upper = mean.map((m, i) => clip(m + 2 * sd[i])), lower = mean.map((m, i) => clip(m - 2 * sd[i]));
    const band = line(upper) + lower.map((y, i) => `L${X(GP.grid[i]).toFixed(1)} ${Y(y).toFixed(1)}`).reverse().join('') + 'Z';
    // The lid is hinged at the back edge. Its front edge swings up and over.
    const a = lift * 1.9, reach = D * Math.cos(a), up = D * 1.5 * Math.sin(a);
    const lid = `M${D} 0H${W}L${W - reach} ${reach - up}H${D - reach}Z`;
    const best = GP.argmax(ys), aim = X(where.value / 240), top = GP.argmax(truth);
    const note = (x, y, text, below) => `<text class="lab" text-anchor="${x < 0.18 ? 'start' : x > 0.82 ? 'end' : 'middle'}" x="${X(x)}" y="${Math.max(D + 16, Math.min(H - 8, Y(y) + (below ? 28 : -16)))}">${text}</text>`;
    svg.innerHTML =
      `<path class="rim" d="M0 ${D}L${D} 0H${W}L${w} ${D}Z"/><path class="side" d="M${w} ${D}L${W} 0V${h}L${w} ${H}Z"/>` +
      `<rect class="face" y="${D}" width="${w}" height="${h}"/><path class="possible" d="${band}"/><path class="mean" d="${line(mean)}"/>` +
      `<path class="truth" d="${line(truth)}" pathLength="1" stroke-dasharray="1" stroke-dashoffset="${1 - lift}" style="opacity:${opened ? 1 : 0}"/>` +
      (opened ? '' : `<path class="aim" d="M${aim} ${D + 6}V${H - 6}"/>`) +
      (opened && algo && lift === 1 ? `<rect class="algo" x="${X(algo.x) - 7}" y="${Y(algo.y) - 7}" width="14" height="14"/>` : '') +
      xs.map((x, i) => `<circle class="pt" cx="${X(x)}" cy="${Y(ys[i])}" r="${i === best ? 8 : 6}"/>`).join('') +
      (opened && lift === 1 ? note(GP.grid[top], truth[top], 'the top') + (algo && Math.abs(algo.x - GP.grid[top]) > 0.12 ? note(algo.x, algo.y, 'algorithm’s best', true) : '') : '') +
      (opened ? '' : note(xs[best], ys[best], 'highest so far')) +
      `<path class="edge" d="M0 ${D}H${w}V${H}M${w} ${D}L${W} 0"/><path class="lid" d="${lid}"/>`;
    $('probe').disabled = where.disabled = opened;
    $('open').disabled = opened;
  }

  const at = e => {
    const r = svg.getBoundingClientRect();
    return Math.max(0, Math.min(1, (e.clientX - r.left - 14) / (size.w - 28)));
  };
  svg.addEventListener('pointermove', e => { if (!opened) { where.value = Math.round(at(e) * 240); draw(); } });
  svg.addEventListener('click', e => { where.value = Math.round(at(e) * 240); probe(where.value / 240); });
  where.addEventListener('input', draw);
  $('probe').addEventListener('click', () => probe(where.value / 240));
  $('open').addEventListener('click', open);
  $('again').addEventListener('click', () => start(Math.floor(Math.random() * 1e6)));
  start(26);
  const resize = new ResizeObserver(draw);
  resize.observe(svg.parentElement);
}
