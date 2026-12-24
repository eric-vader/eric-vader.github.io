// A small Gaussian process on [0, 1], written out in full so it can be read.
// Used by the black box (box.js) and the attack demo (attack.js).
window.GP = (() => {
  const LENGTH = 0.085;  // how quickly the function may wiggle
  const NOISE = 1e-4;
  const N = 241;         // grid resolution
  const grid = Array.from({ length: N }, (_, i) => i / (N - 1));
  const kernel = (a, b) => Math.exp(-((a - b) ** 2) / (2 * LENGTH ** 2));

  function rng(seed) {  // mulberry32
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Draw a random function from the GP prior, using random Fourier features.
  function draw(seed) {
    const r = rng(seed), M = 80;
    const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    const waves = Array.from({ length: M }, () => [normal() / LENGTH, 2 * Math.PI * r()]);
    return x => Math.sqrt(2 / M) * waves.reduce((s, [w, b]) => s + Math.cos(w * x + b), 0);
  }

  // Posterior mean and standard deviation on the grid, given the points seen.
  function posterior(xs, ys) {
    const n = xs.length, L = [];
    for (let i = 0; i < n; i++) {           // Cholesky: K + noise = L L^T
      L.push([]);
      for (let j = 0; j <= i; j++) {
        let s = kernel(xs[i], xs[j]) + (i === j ? NOISE : 0);
        for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
        L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j];
      }
    }
    const solve = b => {                    // L v = b
      const v = [];
      for (let i = 0; i < n; i++) {
        let s = b[i];
        for (let k = 0; k < i; k++) s -= L[i][k] * v[k];
        v.push(s / L[i][i]);
      }
      return v;
    };
    const a = solve(ys), mean = [], sd = [];
    for (const x of grid) {
      const v = solve(xs.map(t => kernel(x, t)));
      mean.push(v.reduce((s, vi, i) => s + vi * a[i], 0));
      sd.push(Math.sqrt(Math.max(1 - v.reduce((s, vi) => s + vi * vi, 0), 0)));
    }
    return { mean, sd };
  }

  const argmax = a => a.reduce((best, v, i) => (v > a[best] ? i : best), 0);

  // GP-UCB: probe where "what I expect, plus how unsure I am" is highest.
  function ucb(xs, ys, beta = 2) {
    if (!xs.length) return 0.5;
    const { mean, sd } = posterior(xs, ys);
    return grid[argmax(mean.map((m, i) => m + beta * sd[i]))];
  }

  return { grid, draw, posterior, ucb, argmax };
})();
