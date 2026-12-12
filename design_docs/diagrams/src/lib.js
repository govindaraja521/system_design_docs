// Small SVG shape library that mimics the "blog.algomaster.io" architecture style:
// yellow stacked services, green server racks, blue cylinders, red cache, globe CDN, ws arrows.
const FONT = 'Helvetica, Arial, sans-serif';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const C = { yellow: '#FFD54F', green: '#00C57A', blue: '#00C8FF', device: '#1CA7EC', red: '#D82C20', ink: '#1a1a1a' };

class Dia {
  constructor(w, h, title, sub) {
    this.w = w; this.h = h; this.o = [];
    this.text(40, 56, title, { size: 34, weight: 700, anchor: 'start' });
    if (sub) this.text(40, 88, sub, { size: 18, fill: '#555', anchor: 'start' });
  }
  raw(s) { this.o.push(s); }
  text(x, y, t, { size = 18, weight = 400, fill = C.ink, anchor = 'middle', halo = false } = {}) {
    const lines = String(t).split('\n');
    const halo_ = halo ? ' paint-order="stroke" stroke="#ffffff" stroke-width="7" stroke-linejoin="round"' : '';
    this.o.push(`<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}"${halo_}>` +
      lines.map((l, i) => `<tspan x="${x}" dy="${i ? size * 1.22 : 0}">${esc(l)}</tspan>`).join('') + '</text>');
  }
  // text centred on (cx, cy)
  ctext(cx, cy, t, o = {}) {
    const n = String(t).split('\n').length, size = o.size || 18;
    this.text(cx, cy - ((n - 1) * size * 1.22) / 2 + size * 0.35, t, o);
  }
  zone(x, y, w, h, label, stroke = '#9AA5B1', fill = '#FAFBFC') {
    this.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-dasharray="9 7"/>`);
    this.text(x + 18, y + 28, label, { size: 15, weight: 700, fill: '#5B6773', anchor: 'start' });
  }
  service(x, y, w, h, label, o = {}) {
    const f = o.fill || C.yellow;
    this.raw(`<rect x="${x + 10}" y="${y - 10}" width="${w}" height="${h}" rx="18" fill="${f}" stroke="${C.ink}" stroke-width="2"/>`);
    this.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${f}" stroke="${C.ink}" stroke-width="2"/>`);
    this.ctext(x + w / 2, y + h / 2, label, { size: o.size || 19, weight: 500 });
  }
  plain(x, y, w, h, label, { fill = '#fff', stroke = C.ink, size = 17, weight = 500 } = {}) {
    this.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
    this.ctext(x + w / 2, y + h / 2, label, { size, weight });
  }
  ext(x, y, w, h, label) { this.plain(x, y, w, h, label, { fill: '#FFCDD2', stroke: '#C62828' }); }
  ops(x, y, w, h, label) { this.plain(x, y, w, h, label, { fill: '#CCFBF1', stroke: '#0D9488' }); }
  // box with N chat-server blocks (3 green racks each). returns box height
  servers(x, y, w, names, title) {
    const h = names.length * 112 + 30;
    this.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`);
    names.forEach((nm, i) => {
      const by = y + 16 + i * 112;
      for (let j = 0; j < 3; j++) {
        const ry = by + j * 26;
        this.raw(`<rect x="${x + 28}" y="${ry}" width="${w - 56}" height="22" rx="7" fill="${C.green}" stroke="${C.ink}" stroke-width="2"/>`);
        this.raw(`<rect x="${x + 42}" y="${ry + 9}" width="${(w - 56) * 0.38}" height="4" rx="2" fill="#fff"/>`);
        this.raw(`<rect x="${x + 42 + (w - 56) * 0.45}" y="${ry + 9}" width="${(w - 56) * 0.3}" height="4" rx="2" fill="#fff"/>`);
      }
      this.text(x + w / 2, by + 98, nm, { size: 17, weight: 500 });
    });
    this.text(x + w / 2, y + h + 26, title, { size: 18, weight: 500 });
    return h;
  }
  users(x, y, w, devs) {
    const h = devs.length * 150 + 20;
    this.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="26" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`);
    devs.forEach((nm, i) => {
      const by = y + 18 + i * 150, cx = x + w / 2;
      const px = cx - 62;
      this.raw(`<rect x="${px}" y="${by}" width="46" height="74" rx="7" fill="${C.device}" stroke="${C.ink}" stroke-width="2"/>`);
      this.raw(`<rect x="${px + 6}" y="${by + 8}" width="34" height="46" fill="#fff" stroke="${C.ink}" stroke-width="1.5"/>`);
      this.raw(`<circle cx="${px + 23}" cy="${by + 63}" r="4" fill="#fff" stroke="${C.ink}" stroke-width="1.5"/>`);
      const ux = cx + 22;
      this.raw(`<circle cx="${ux}" cy="${by + 38}" r="15" fill="${C.device}" stroke="${C.ink}" stroke-width="2"/>`);
      this.raw(`<path d="M${ux - 28} ${by + 78} Q${ux - 28} ${by + 54} ${ux} ${by + 54} Q${ux + 28} ${by + 54} ${ux + 28} ${by + 78} Z" fill="${C.device}" stroke="${C.ink}" stroke-width="2"/>`);
      this.text(cx, by + 104, nm, { size: 17 });
    });
    return h;
  }
  lb(x, y, w, h, title) {
    this.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`);
    const my = y + h / 2, s = 30, rx = x + w - 56;
    const ys = [y + 22, my - s / 2, y + h - 22 - s];
    this.raw(`<path d="M${x + 42} ${my} H${x + w / 2 - 6} M${x + w / 2 - 6} ${ys[0] + s / 2} V${ys[2] + s / 2} M${x + w / 2 - 6} ${ys[0] + s / 2} H${rx} M${x + w / 2 - 6} ${ys[2] + s / 2} H${rx}" stroke="${C.ink}" stroke-width="2" fill="none"/>`);
    this.raw(`<rect x="${x + 14}" y="${my - s / 2}" width="${s}" height="${s}" fill="#6EDC8A" stroke="${C.ink}" stroke-width="2"/>`);
    ys.forEach(yy => this.raw(`<rect x="${rx}" y="${yy}" width="${s}" height="${s}" fill="#6EDC8A" stroke="${C.ink}" stroke-width="2"/>`));
    this.text(x + w / 2, y + h + 26, title, { size: 18, weight: 500 });
  }
  cyl(x, y, w, h, { fill = C.blue, label = '', side = 'below' } = {}) {
    const rx = w / 2, ry = Math.min(14, h * 0.16);
    this.raw(`<path d="M${x} ${y + ry} A${rx} ${ry} 0 0 1 ${x + w} ${y + ry} L${x + w} ${y + h - ry} A${rx} ${ry} 0 0 1 ${x} ${y + h - ry} Z" fill="${fill}" stroke="${C.ink}" stroke-width="2"/>`);
    this.raw(`<path d="M${x} ${y + ry} A${rx} ${ry} 0 0 0 ${x + w} ${y + ry}" fill="none" stroke="${C.ink}" stroke-width="2"/>`);
    if (label) {
      if (side === 'right') this.text(x + w + 16, y + h / 2 - 4, label, { size: 18, anchor: 'start' });
      else this.text(x + w / 2, y + h + 24, label, { size: 18 });
    }
  }
  dbgroup(x, y, w, h, n, label) {
    this.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="26" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`);
    const cw = 84, gap = (w - n * cw) / (n + 1);
    for (let i = 0; i < n; i++) this.cyl(x + gap + i * (cw + gap), y + 22, cw, h - 44);
    this.text(x + w / 2, y + h + 26, label, { size: 18, weight: 500 });
  }
  blob(x, y, w, h, label) {
    this.raw(`<path d="M${x} ${y + 16} A${w / 2} 16 0 0 1 ${x + w} ${y + 16} L${x + w} ${y + h - 16} A${w / 2} 16 0 0 1 ${x} ${y + h - 16} Z" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`);
    this.raw(`<path d="M${x} ${y + 16} A${w / 2} 16 0 0 0 ${x + w} ${y + 16}" fill="none" stroke="${C.ink}" stroke-width="2"/>`);
    const cx = x + w / 2, cy = y + h / 2 + 6;
    this.raw(`<path d="M${cx - 30} ${cy + 4} l14 -26 l14 26 Z" fill="${C.green}" stroke="${C.ink}" stroke-width="1.5"/>`);
    this.raw(`<path d="M${cx + 14} ${cy - 28} l14 14 l-14 14 l-14 -14 Z" fill="${C.green}" stroke="${C.ink}" stroke-width="1.5"/>`);
    this.raw(`<ellipse cx="${cx - 2}" cy="${cy + 26}" rx="15" ry="10" fill="${C.green}" stroke="${C.ink}" stroke-width="1.5"/>`);
    if (label) this.text(x + w + 16, y + h / 2, label, { size: 18, anchor: 'start' });
  }
  redis(x, y, label, o = {}) {
    for (let i = 2; i >= 0; i--) {
      const yy = y + i * 22;
      this.raw(`<path d="M${x} ${yy + 22} L${x + 55} ${yy + 4} L${x + 110} ${yy + 22} L${x + 110} ${yy + 38} L${x + 55} ${yy + 56} L${x} ${yy + 38} Z" fill="${C.red}" stroke="#7A1A14" stroke-width="2" stroke-linejoin="round"/>`);
    }
    this.raw(`<path d="M${x + 28} ${y + 22} L${x + 55} ${y + 12} L${x + 82} ${y + 22} L${x + 55} ${y + 32} Z" fill="#fff" opacity=".9"/>`);
    if (label) {
      if (o.below) this.text(x + 55, y + 124, label, { size: 18 });
      else this.text(x + 128, y + 34, label, { size: 18, anchor: 'start' });
    }
  }
  cdn(cx, cy, label = 'CDN') {
    const cols = ['#0091EA', '#FF6D00', '#FFC107', '#FF6D00', '#0091EA', '#FF6D00', '#FFC107', '#FF6D00'];
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, x2 = cx + Math.cos(a) * 62, y2 = cy + Math.sin(a) * 62;
      this.raw(`<line x1="${cx + Math.cos(a) * 36}" y1="${cy + Math.sin(a) * 36}" x2="${x2}" y2="${y2}" stroke="${cols[i]}" stroke-width="3"/><circle cx="${x2}" cy="${y2}" r="7" fill="${cols[i]}"/>`);
    }
    this.raw(`<circle cx="${cx}" cy="${cy}" r="36" fill="#00A651" stroke="${C.ink}" stroke-width="2"/>`);
    this.raw(`<ellipse cx="${cx}" cy="${cy}" rx="16" ry="36" fill="none" stroke="${C.ink}" stroke-width="2"/><line x1="${cx - 36}" y1="${cy}" x2="${cx + 36}" y2="${cy}" stroke="${C.ink}" stroke-width="2"/><path d="M${cx - 31} ${cy - 18} H${cx + 31} M${cx - 31} ${cy + 18} H${cx + 31}" stroke="${C.ink}" stroke-width="2" fill="none"/>`);
    this.text(cx + 78, cy - 58, label, { size: 18, weight: 500, anchor: 'start' });
  }
  queue(x, y, w, h, label, labelPos = 'below') {
    const r = Math.min(16, w / 8), ry = h / 2;
    this.raw(`<path d="M${x + r} ${y} H${x + w - r} A${r} ${ry} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${ry} 0 0 1 ${x + r} ${y} Z" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`);
    this.raw(`<ellipse cx="${x + r}" cy="${y + ry}" rx="${r}" ry="${ry}" fill="${C.green}" stroke="${C.ink}" stroke-width="2"/>`);
    this.raw(`<ellipse cx="${x + w - r}" cy="${y + ry}" rx="${r}" ry="${ry}" fill="${C.green}" stroke="${C.ink}" stroke-width="2"/>`);
    if (label) this.text(x + w / 2, labelPos === 'below' ? y + h + 26 : y - 12, label, { size: 18, weight: 500 });
  }
  badge(n, x, y) {
    this.raw(`<circle cx="${x}" cy="${y}" r="14" fill="#E53935" stroke="#fff" stroke-width="2"/>`);
    this.text(x, y + 5, n, { size: 15, weight: 700, fill: '#fff' });
  }
  steps(x, y, list, cols = 1, colW = 800) {
    list.forEach((s, i) => {
      const c = i % cols, r = Math.floor(i / cols), px = x + c * colW, py = y + r * 34;
      this.badge(i + 1, px + 14, py);
      this.text(px + 38, py + 6, s, { size: 16, anchor: 'start' });
    });
  }
  // arrow along a polyline [[x,y],...]
  arrow(pts, { dash = false, both = false, label = '', lx, ly, color = C.ink, w = 2.2, noEnd = false } = {}) {
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    this.raw(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"${dash ? ' stroke-dasharray="9 7"' : ''}${noEnd ? '' : ' marker-end="url(#ah)"'}${both ? ' marker-start="url(#ah)"' : ''} stroke-linejoin="round"/>`);
    if (label) {
      let px = lx, py = ly;
      if (px === undefined) {
        let tot = 0; const segs = [];
        for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(l); tot += l; }
        let acc = 0, half = tot / 2;
        for (let i = 0; i < segs.length; i++) {
          if (acc + segs[i] >= half) { const t = (half - acc) / segs[i]; px = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t; py = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; break; }
          acc += segs[i];
        }
        py -= 8;
      }
      this.text(px, py, label, { size: 15, halo: true, fill: '#222' });
    }
  }
  diamond(cx, cy, w, h, label, { fill = '#FFF3E0', stroke = '#EA580C' } = {}) {
    this.raw(`<polygon points="${cx},${cy - h / 2} ${cx + w / 2},${cy} ${cx},${cy + h / 2} ${cx - w / 2},${cy}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
    this.ctext(cx, cy, label, { size: 16, weight: 500 });
  }
  // ER entity: header + one line per field. returns height
  entity(x, y, w, title, fields, color = '#1D4ED8') {
    const h = 40 + fields.length * 26 + 8;
    this.raw(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#fff" stroke="${color}" stroke-width="2.5"/>`);
    this.raw(`<path d="M${x} ${y + 36} V${y + 10} Q${x} ${y} ${x + 10} ${y} H${x + w - 10} Q${x + w} ${y} ${x + w} ${y + 10} V${y + 36} Z" fill="${color}"/>`);
    this.text(x + w / 2, y + 25, title, { size: 17, weight: 700, fill: '#fff' });
    fields.forEach((f, i) => {
      const m = f.match(/^(PK|FK|PK,FK)\s+(.*)$/);
      const tag = m ? m[1] : '', name = m ? m[2] : f;
      if (tag) this.text(x + 12, y + 62 + i * 26, tag, { size: 13, weight: 700, fill: color, anchor: 'start' });
      this.text(x + 62, y + 62 + i * 26, name, { size: 15, anchor: 'start' });
    });
    return h;
  }
  svg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.w}" height="${this.h}" viewBox="0 0 ${this.w} ${this.h}">` +
      `<defs><marker id="ah" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M1 1 L10 6 L1 11" fill="none" stroke="${C.ink}" stroke-width="1.7"/></marker></defs>` +
      `<rect width="100%" height="100%" fill="#ffffff"/>` + this.o.join('') +
      `<text x="${this.w - 30}" y="${this.h - 20}" font-family="${FONT}" font-size="15" fill="#888" text-anchor="end">Messaging App - System Design</text></svg>`;
  }
}
module.exports = { Dia, C };
