// Browser side of the FLTK stand-in: builds the controls and draws on the canvas.
Module.ui = {
  el: [Module.root],
  css: c => '#' + c.toString(16).padStart(6, '0'),

  element(id, parent, kind, label, bg, fg, accent, size, bold) {
    const tag = { group: 'div', box: 'div', button: 'button', choice: 'select', slider: 'input', canvas: 'canvas' }[kind];
    const e = this.el[id] = document.createElement(kind === 'box' && !label && !this.isStatus(size) ? 'hr' : tag);
    e.id = 'sim-' + id;
    e.className = 'sim-' + kind;
    let node = e;
    if (kind === 'box') {
      e.textContent = label;
      if (e.tagName !== 'HR') Object.assign(e.style, { color: this.css(fg), fontWeight: bold ? 500 : 400 });
      if (bold) e.classList.add('sim-title');
      if (this.isStatus(size)) { e.classList.add('sim-status'); e.setAttribute('role', 'status'); }
      this.before = e;
    } else if (kind === 'group') {
      e.style.background = this.css(bg);
    } else if (kind === 'canvas') {
      this.canvas = e; this.canvasId = id; this.g = e.getContext('2d');
      e.setAttribute('role', 'img');
      e.setAttribute('aria-label', 'Plot of the computed solution');
      node = document.createElement('div');
      node.className = 'sim-view'; node.tabIndex = 0;
      node.setAttribute('role', 'group'); node.setAttribute('aria-label', 'Solution');
      node.append(e);
      new ResizeObserver(() => this.redraw(id)).observe(node);
    } else {
      Object.assign(e.style, { color: this.css(fg), backgroundColor: kind === 'slider' ? '' : this.css(bg), accentColor: this.css(accent) });
      if (kind === 'button') {
        e.type = 'button'; e.textContent = label;
        e.onclick = () => _ui_changed(id, 0);
      } else {
        // The text box placed just before a control is its label.
        if (this.before) e.setAttribute('aria-labelledby', this.before.id);
        e.onchange = () => _ui_changed(id, kind === 'choice' ? e.selectedIndex : +e.value);
      }
      if (kind === 'slider') {
        e.type = 'range';
        node = document.createElement('div'); node.className = 'sim-range';
        const out = document.createElement('output'); out.style.color = this.css(fg);
        e.oninput = () => { out.textContent = e.value; };
        node.append(e, out);
      }
      this.before = null;
    }
    // The results text sits beside the sidebar, under the plots, instead of inside it.
    (e.classList.contains('sim-status') ? this.el[parent].parentNode : this.el[parent]).append(node);
  },

  isStatus: size => size === 12,   // the results text is the only 12px box
  label(id, text) { this.el[id].textContent = text.trim(); },
  option(id, text, selected) { this.el[id].add(new Option(text, text, selected, selected)); },
  range(id, min, max, step, value) {
    Object.assign(this.el[id], { min, max, step }); this.el[id].value = value; this.el[id].oninput();
  },

  redraw(id) {
    if (id !== this.canvasId || this.pending) return;  // HTML elements repaint themselves
    this.pending = requestAnimationFrame(() => {
      this.pending = 0;
      const c = this.canvas, room = c.parentNode.clientWidth;
      if (!room) return;                              // closed: drawn when it opens
      const size = this.viewSize(room);
      const k = this.k = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.round(size.w * k); c.height = Math.round(size.h * k);
      c.style.width = size.w + 'px'; c.style.height = size.h + 'px';
      this.g.setTransform(k, 0, 0, k, 0, 0);
      this.g.lineWidth = 1; this.titles = 0;
      _ui_draw(id, size.w, size.h);
      if (this.titles && this.titles !== this.panels) { this.panels = this.titles; this.redraw(id); }
    });
  },

  // Pick a canvas size that makes each plot square. HeatmapView.cpp leaves a 28px gap around
  // each plot, 54px beside it for the colour bar, and 50px above and below in total.
  panels: 2,
  viewSize(room) {
    const n = this.panels, w = Math.max(room, (n > 2 ? 230 : 260) * n);
    const side = Math.min((w - 28 * (n + 1)) / n - 54, 560);
    return { w: Math.round(n * (side + 82) + 28), h: Math.round(side + 50) };
  },

  // fl_draw calls, in FLTK's pixel coordinates.
  color(c) { this.g.fillStyle = this.g.strokeStyle = this.css(c); },
  font(bold, size) { this.bold = bold; this.g.font = (bold ? 'bold ' : '') + size + 'px Helvetica, Arial, sans-serif'; },
  rect(x, y, w, h, fill) {
    if (!fill) { this.g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); return; }
    const k = this.k, r = v => Math.round(v * k) / k;  // whole device pixels, so cells meet without seams
    this.g.fillRect(r(x), r(y), r(x + w) - r(x), r(y + h) - r(y));
  },
  line(x0, y0, x1, y1) {
    if (y0 === y1) { this.g.fillRect(x0, y0, x1 - x0 + 1, 1); return; }
    this.g.beginPath(); this.g.moveTo(x0 + 0.5, y0 + 0.5); this.g.lineTo(x1 + 0.5, y1 + 0.5); this.g.stroke();
  },
  text(s, x, y, w, h, align) {
    if (this.bold) this.titles++;                     // each plot has one bold title
    const g = this.g, left = align & 4, right = align & 8;
    g.textAlign = left ? 'left' : right ? 'right' : 'center';
    g.textBaseline = 'middle';
    g.fillText(s, left ? x : right ? x + w : x + w / 2, y + h / 2);
  },
  vertex(x, y) {
    this.edge = Math.hypot(x - this.vx, y - this.vy); this.vx = x; this.vy = y;
    this.g.lineTo(x, y);
  },
  closeShape(fill) {
    const g = this.g;
    g.closePath();
    if (fill) { g.fill(); return; }
    g.lineWidth = Math.min(1, this.edge / 8);         // thinner on fine meshes, so the colours still show
    g.stroke();
    g.lineWidth = 1;
  },
};
