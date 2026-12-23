/*
  The live surface on the home page: a wave solver drawn as a wire mesh in perspective.
  A soft source in the middle keeps a gentle ripple going, and clicks add more.
*/
class Mesh {
  constructor(canvas, solver = new WaveSolver()) {
    Object.assign(this, { canvas, solver, playing: false, visible: true, owed: 0 });
    this.ctx = canvas.getContext('2d');
    this.nx = 161; this.nz = 137;            // grid points across and into the page
    solver.resize(this.nx, this.nz);
    solver.params.courant = 0.25;
    solver.params.damping = 0.0035;
    const cx = 80, cz = 68, r = 6;
    for (let z = cz - 14; z <= cz + 14; z++) for (let x = cx - 14; x <= cx + 14; x++) {
      const w = Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
      if (w > 0.01) solver.params.sources.push({ x, y: z, amp: 0.0036 * w, omega: 0.054 });
    }
    solver.step(900);                        // open with the ripple already formed

    this.frame = this.frame.bind(this);
    this.sizer = new ResizeObserver(() => this.layout());
    this.sizer.observe(canvas);
    this.watcher = new IntersectionObserver(e => { this.visible = e[0].isIntersecting; this.wake(); });
    this.watcher.observe(canvas);

    // A mouse can click or drag. Touch waits for a tap, so scrolling the page makes no ripples.
    let last = 0;
    canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') this.poke(e); });
    canvas.addEventListener('click', e => { if (e.pointerType !== 'mouse') this.poke(e); });
    canvas.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && e.buttons && e.timeStamp - last > 60) { last = e.timeStamp; this.poke(e, 1); }
    });
  }

  layout() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.canvas.clientWidth * dpr);
    this.canvas.height = Math.round(this.canvas.clientHeight * dpr);
    this.dpr = dpr;
    this.draw();
  }

  // Which grid point is under the pointer? Undoes the perspective used in draw().
  poke(e, amp = 2.4) {
    const b = this.canvas.getBoundingClientRect(), k = 1280 / b.width;
    const X = (e.clientX - b.left) * k, q = ((e.clientY - b.top) * k - 62) / 330;
    if (q < 0 || q > 1) return;
    const z = (-0.6 + Math.sqrt(0.36 + 1.6 * q)) / 0.8;
    const x = (X - 640) / (800 * (0.62 + 0.75 * z));
    this.solver.drop(Math.round((x + 1.4) / 2.8 * (this.nx - 1)), Math.round(z * (this.nz - 1)), 7, amp);
    this.draw();
  }

  play(on) { this.playing = on; this.then = 0; this.wake(); }

  wake() {
    if (this.playing && this.visible && !this.id) { this.then = 0; this.id = requestAnimationFrame(this.frame); }
  }

  frame(now) {
    this.id = 0;
    if (!this.playing || !this.visible) return;
    // 60 steps a second whatever the screen's refresh rate.
    this.owed += this.then ? Math.min(now - this.then, 60) * 0.06 : 1;
    this.then = now;
    const n = Math.floor(this.owed);
    if (n) { this.owed -= n; this.solver.step(n); this.draw(); }
    this.id = requestAnimationFrame(this.frame);
  }

  draw() {
    const { ctx, nx, nz, canvas } = this, u = this.solver.data(), k = canvas.width / 1280;
    if (!k) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(k, k);
    ctx.strokeStyle = 'rgba(23, 67, 74, 0.5)';
    ctx.lineWidth = Math.max(0.9, 0.8 * this.dpr / k);
    const point = (i, j, first) => {
      const z = j / (nz - 1), s = 0.62 + 0.75 * z;
      const X = 640 + (-1.4 + 2.8 * i / (nx - 1)) * 800 * s;
      const Y = 62 + 330 * z * (0.6 + 0.4 * z) - 27 * s * u[j * nx + i];
      if (first) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
    };
    ctx.beginPath();
    for (let j = 0; j < nz; j += 4) for (let i = 0; i < nx; i++) point(i, j, !i);
    for (let i = 0; i < nx; i += 2) for (let j = 0; j < nz; j++) point(i, j, !j);
    ctx.stroke();
  }
}

/* Links a Pause/Play button to the mesh. Starts paused if the visitor prefers reduced motion. */
function playButton(mesh, button) {
  const set = on => { mesh.play(on); button.textContent = on ? 'Pause' : 'Play'; };
  button.addEventListener('click', () => set(!mesh.playing));
  set(!matchMedia('(prefers-reduced-motion: reduce)').matches);
}
