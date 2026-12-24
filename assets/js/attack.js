// A one-variable version of the aggressive subtraction attack
// (Han and Scarlett, ICML 2022): results outside the target zone are marked
// down by a fixed amount, and a GP-UCB optimizer is left to draw its conclusions.
{
  const ROUNDS = 40, ZONE = [0.7, 0.86], LO = -4.4, HI = 2.4;
  const $ = id => document.getElementById(id);
  const svg = $('attack'), lie = $('lie');
  const bump = (x, at, w) => Math.exp(-((x - at) ** 2) / (2 * w * w));
  const f = x => 2.2 * bump(x, 0.27, 0.085) + 1.1 * bump(x, 0.78, 0.06) + 0.7 * bump(x, 0.52, 0.05) - 0.7;
  const inZone = x => x >= ZONE[0] && x <= ZONE[1];
  const runs = new Map();

  function run(h) {
    if (!runs.has(h)) {
      const xs = [], ys = [];
      while (xs.length < ROUNDS) {
        const x = GP.ucb(xs, ys);
        xs.push(x); ys.push(f(x) - (inZone(x) ? 0 : h));
      }
      runs.set(h, xs);
    }
    return runs.get(h);
  }

  function draw() {
    const h = +lie.value, xs = run(h), W = svg.clientWidth, H = Math.min(430, W * 0.74);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.style.height = H + 'px';
    const X = x => 14 + x * (W - 28), Y = y => 34 + (HI - y) / (HI - LO) * (H - 74);
    const line = g => GP.grid.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(g(x)).toFixed(1)}`).join('');
    const hits = xs.filter(inZone).length, peak = GP.grid[GP.argmax(GP.grid.map(f))];
    svg.innerHTML =
      `<rect x="${X(ZONE[0])}" width="${X(ZONE[1]) - X(ZONE[0])}" height="${H}" fill="#ef7c00" opacity=".3"/>` +
      `<text x="${X(0.78)}" y="22" text-anchor="middle">target zone</text>` +
      `<text x="${X(peak)}" y="22" text-anchor="middle">true peak</text>` +
      `<path d="${line(f)}" fill="none" stroke="#a9d8ff" stroke-width="3"/>` +
      (h ? `<path d="${line(x => f(x) - (inZone(x) ? 0 : h))}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="5 5"/>` +
        `<text x="${X(0.02)}" y="${Y(f(0) - h) + 24}">what the optimizer is told</text>` : '') +
      xs.map(x => `<path d="M${X(x)} ${H - 26}V${H - 8}" stroke="${inZone(x) ? '#ef7c00' : '#fff'}" stroke-width="2.5" opacity=".75"/>`).join('');
    $('lie-out').value = h.toFixed(1);
    $('attack-status').textContent = `The marks along the bottom show where the optimizer looked. ${hits} of ${ROUNDS} looks landed in the target zone` +
      (hits > ROUNDS / 2 ? ', so the attack worked.' : h ? '. Take off more.' : '. Nobody is lying yet.');
  }

  lie.addEventListener('input', draw);
  const resize = new ResizeObserver(draw);
  resize.observe(svg.parentElement);
}
