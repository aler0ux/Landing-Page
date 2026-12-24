/*
  The C++ wave solver (wasm/wave.cpp, compiled to wave-wasm.js), with the same methods as WaveSolver in solver.js.
  It keeps one grid, so use one per page.
*/
class WasmWaveSolver {
  static async load() { return new WasmWaveSolver(await createWave()); }

  constructor(wasm) {
    this.wasm = wasm;
    this.params = { courant: 0.5, damping: 0.002, sources: [], walls: null, absorb: true };
  }

  resize(nx, ny) { this.nx = nx; this.ny = ny; this.wasm._wave_resize(nx, ny); }

  // A fresh view each time: the buffers swap every step, and wasm memory can move when it grows.
  data() { return new Float64Array(this.wasm.HEAPF64.buffer, this.wasm._wave_data(), this.nx * this.ny); }

  step(n) {
    this.sync();
    const p = this.params;
    this.wasm._wave_step(n, p.courant, p.damping, p.absorb ? 1 : 0);
  }

  drop(x, y, r = 4, amp = 1) { this.sync(); this.wasm._wave_drop(x, y, r, amp); }

  // params is a plain object the page edits freely, so copy sources and walls across before use.
  sync() {
    const { sources, walls } = this.params, { wasm, nx, ny } = this;
    let at = wasm._wave_sources(sources.length) / 8;
    for (const s of sources) {
      wasm.HEAPF64[at++] = s.y * nx + s.x; wasm.HEAPF64[at++] = s.amp; wasm.HEAPF64[at++] = s.omega;
    }
    const w = wasm._wave_walls(walls ? nx * ny : 0);
    if (walls) for (let i = 0; i < nx * ny; i++) wasm.HEAPU8[w + i] = walls[i] ? 1 : 0;
  }
}
