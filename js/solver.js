/*
  2D damped wave equation, explicit finite differences (leapfrog, 5-point Laplacian).
*/
class WaveSolver {
  constructor() {
    this.params = { courant: 0.5, damping: 0.002, sources: [], walls: null, absorb: true };
  }

  resize(nx, ny) {
    this.nx = nx; this.ny = ny; this.t = 0;
    this.u = new Float32Array(nx * ny);
    this.prev = new Float32Array(nx * ny);
    this.next = new Float32Array(nx * ny);
    // Extra damping near the edges, so waves leave instead of reflecting.
    this.sponge = new Float32Array(nx * ny);
    const w = 14;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const d = Math.min(x, y, nx - 1 - x, ny - 1 - y);
      if (d < w) this.sponge[y * nx + x] = 0.25 * ((w - d) / w) ** 2;
    }
  }

  data() { return this.u; }

  step(n) {
    const { nx, ny, params: p, sponge } = this;
    // Stability in 2D needs courant = c*dt/dx <= 1/sqrt(2), about 0.707.
    const c2 = Math.min(p.courant, 0.7) ** 2;
    for (let k = 0; k < n; k++) {
      const { u, prev, next } = this;
      for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
        const i = y * nx + x;
        if (p.walls && p.walls[i]) { next[i] = 0; continue; }
        const g = p.damping + (p.absorb ? sponge[i] : 0);
        const lap = u[i - 1] + u[i + 1] + u[i - nx] + u[i + nx] - 4 * u[i];
        next[i] = (2 * u[i] - (1 - g) * prev[i] + c2 * lap) / (1 + g);
      }
      this.t++;
      for (const s of p.sources) next[s.y * nx + s.x] += s.amp * Math.sin(s.omega * this.t);
      this.prev = u; this.u = next; this.next = prev;
    }
  }

  drop(cx, cy, r = 4, amp = 1) {
    const { nx, ny, u, prev } = this, R = Math.ceil(r * 3);
    for (let y = Math.max(1, cy - R); y <= Math.min(ny - 2, cy + R); y++)
      for (let x = Math.max(1, cx - R); x <= Math.min(nx - 2, cx + R); x++) {
        const i = y * nx + x;
        if (this.params.walls && this.params.walls[i]) continue;
        const b = amp * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (r * r));
        u[i] += b; prev[i] += b;
      }
  }
}
