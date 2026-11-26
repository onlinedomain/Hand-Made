'use strict';
// ═════════════════════════════════════════════
//  RENDU CANVAS : la rue vue de côté, style néon
// ═════════════════════════════════════════════
const SKY_KEYS = [
  [0, '#070514', '#1a1038'], [5, '#0d0a24', '#2a1a4a'], [6.5, '#3b2f6b', '#f49b6b'], [8, '#4f8fd8', '#a9d4ff'],
  [16, '#4f8fd8', '#bfe3ff'], [18.5, '#5b3a7a', '#f07a5a'], [20, '#1a1238', '#4a2a5e'], [22, '#0a0718', '#1d1236'], [24, '#070514', '#1a1038'],
];
const BLD_COLORS = ['#2b2d42', '#3d405b', '#463f5a', '#33415c', '#3c3c54', '#4a4e69', '#38304a', '#2f3e46'];

function hex2rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function lerpHex(a, b, t) {
  const A = hex2rgb(a), B = hex2rgb(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`;
}
function nightFactor(h) {
  if (h >= 8 && h < 17) return 0;
  if (h >= 21 || h < 5) return 1;
  if (h >= 17) return (h - 17) / 4;
  return 1 - (h - 5) / 3;
}

const R = {
  cv: null, ctx: null, zoom: 1, dpr: 1, skyline: [], stars: [], sprites: {}, time: 0,

  init() {
    this.cv = document.getElementById('map');
    this.ctx = this.cv.getContext('2d');
    this.makeSprites();
    this.rebuild();
    window.addEventListener('resize', () => this.resize());
  },
  rebuild() {
    this.skyline = [];
    let x = -20;
    while (x < Sim.worldW + 40) {
      const w = U.rand(40, 90), h = U.rand(120, 300);
      const wins = [];
      for (let wy = 10; wy < h - 10; wy += 14) for (let wx = 6; wx < w - 6; wx += 12) if (Math.random() < 0.35) wins.push([wx, wy]);
      this.skyline.push({ x, w, h, wins });
      x += w + U.rand(-10, 6);
    }
    this.stars = Array.from({ length: 70 }, () => [Math.random() * Sim.worldW, Math.random() * 120, Math.random()]);
    this.resize();
  },
  resize() {
    const wrap = document.getElementById('mapScroll');
    if (!wrap) return;
    const h = wrap.clientHeight || 400;
    this.zoom = U.clamp(h / WORLD_H, 0.55, 1.7);
    this.dpr = window.devicePixelRatio || 1;
    const w = Sim.worldW * this.zoom;
    this.cv.style.width = w + 'px';
    this.cv.style.height = (WORLD_H * this.zoom) + 'px';
    this.cv.width = Math.round(w * this.dpr);
    this.cv.height = Math.round(WORLD_H * this.zoom * this.dpr);
  },
  makeSprites() {
    for (const t in CUSTOMERS) {
      const c = document.createElement('canvas'); c.width = c.height = 24;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(12, 12, 0, 12, 12, 12);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.25, CUSTOMERS[t].color);
      grd.addColorStop(0.5, CUSTOMERS[t].color + '88'); grd.addColorStop(1, CUSTOMERS[t].color + '00');
      g.fillStyle = grd; g.fillRect(0, 0, 24, 24);
      this.sprites[t] = c;
    }
  },
  // coordonnées monde depuis un événement souris
  toWorld(ev) {
    const r = this.cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) / this.zoom, y: (ev.clientY - r.top) / this.zoom };
  },
  hit(x, y) {
    for (let li = 0; li < S.lots.length; li++) {
      const lx = Sim.lotX[li], lw = Sim.lotW(li);
      if (x < lx || x >= lx + lw) continue;
      const l = S.lots[li];
      if (l.kind === 'bld' && y < GROUND_Y) {
        const f = Math.floor((GROUND_Y - y) / FH);
        if (f >= 0 && f < l.floors) return { li, f };
      }
      return { li };
    }
    return null;
  },

  // ───────── Dessin principal ─────────
  draw(dt) {
    if (!S) return;
    this.time += dt;
    const ctx = this.ctx, h = S.hour, night = nightFactor(h);
    ctx.setTransform(this.zoom * this.dpr, 0, 0, this.zoom * this.dpr, 0, 0);
    ctx.clearRect(0, 0, Sim.worldW, WORLD_H);
    this.drawSky(h, night);
    this.drawSkyline(night);
    S.lots.forEach((l, li) => { if (l.kind === 'bld') this.drawBuildingBody(li, l); else this.drawEntryBody(li, l); });
    this.drawStreet(night);
    if (night > 0) { ctx.fillStyle = `rgba(8,4,30,${0.5 * night})`; ctx.fillRect(0, 60, Sim.worldW, WORLD_H); }
    S.lots.forEach((l, li) => { if (l.kind === 'bld') this.drawBuildingFront(li, l, night); else this.drawEntryFront(li, l, night); });
    this.drawLamps(night);
    this.drawLED();
    this.drawRival();
    this.drawCustomers();
    this.drawHighlights();
    this.drawHover();
    this.drawFloaters();
  },

  drawSky(h, night) {
    const ctx = this.ctx;
    let a = SKY_KEYS[0], b = SKY_KEYS[1];
    for (let i = 0; i < SKY_KEYS.length - 1; i++) if (h >= SKY_KEYS[i][0] && h < SKY_KEYS[i + 1][0]) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; }
    const t = (h - a[0]) / (b[0] - a[0]);
    const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    g.addColorStop(0, lerpHex(a[1], b[1], t)); g.addColorStop(1, lerpHex(a[2], b[2], t));
    ctx.fillStyle = g; ctx.fillRect(0, 0, Sim.worldW, GROUND_Y);
    if (night > 0.3) {
      ctx.fillStyle = '#fff';
      for (const [x, y, p] of this.stars) {
        ctx.globalAlpha = (night - 0.3) * (0.4 + 0.6 * Math.abs(Math.sin(this.time * 0.8 + p * 10)));
        ctx.fillRect(x, y, 1.5, 1.5);
      }
      ctx.globalAlpha = 1;
    }
  },
  drawSkyline(night) {
    const ctx = this.ctx;
    for (const b of this.skyline) {
      const top = GROUND_Y - b.h;
      ctx.fillStyle = night > 0.5 ? '#120c26' : lerpHex('#7d8fb3', '#120c26', night);
      ctx.fillRect(b.x, top, b.w, b.h);
      if (night > 0.2) {
        ctx.fillStyle = `rgba(255,220,140,${0.35 * night})`;
        for (const [wx, wy] of b.wins) ctx.fillRect(b.x + wx, top + wy, 5, 6);
      }
    }
  },

  drawBuildingBody(li, l) {
    const ctx = this.ctx, x = Sim.lotX[li], bx = x + 7, w = LOT_W - 14;
    const top = GROUND_Y - l.floors * FH - 10;
    if (!l.unlocked) {
      ctx.save();
      ctx.fillStyle = 'rgba(130,130,160,0.12)';
      ctx.fillRect(bx, top, w, GROUND_Y - top);
      ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(200,200,230,0.45)'; ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.5, top + 0.5, w - 1, GROUND_Y - top - 1);
      ctx.restore();
      // grue
      ctx.strokeStyle = 'rgba(255,200,60,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx + w - 14, GROUND_Y); ctx.lineTo(bx + w - 14, top - 30); ctx.lineTo(bx + 6, top - 30); ctx.stroke();
      return;
    }
    ctx.fillStyle = BLD_COLORS[li % BLD_COLORS.length];
    ctx.fillRect(bx, top, w, GROUND_Y - top);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(bx, top, w, 4);
    // réservoir d'eau sur le toit
    ctx.fillStyle = '#5c6378';
    ctx.fillRect(bx + w - 26, top - 12, 16, 12);
    for (let f = 0; f < l.floors; f++) {
      const y = Sim.floorY(f);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(bx, y + FH - 2, w, 2);
      if (!l.slots[f]) { ctx.fillStyle = '#1b1d30'; ctx.fillRect(bx + 16, y + 6, w - 21, FH - 12); }
    }
    ctx.font = 'bold 10px "Noto Sans KR",sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText((l.owned ? '🏠 ' : '') + UI.bldName(li), bx + 3, top - 3);
  },

  drawBuildingFront(li, l, night) {
    const ctx = this.ctx, x = Sim.lotX[li], bx = x + 7, w = LOT_W - 14;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!l.unlocked) {
      const top = GROUND_Y - l.floors * FH;
      ctx.font = '20px sans-serif'; ctx.fillText('🔒', bx + w / 2, top + (GROUND_Y - top) / 2 - 10);
      ctx.font = 'bold 10px "Noto Sans KR",sans-serif'; ctx.fillStyle = '#e8e6ff';
      ctx.fillText('À construire', bx + w / 2, top + (GROUND_Y - top) / 2 + 14);
      ctx.fillStyle = '#b8b5d8'; ctx.font = '9px "Noto Sans KR",sans-serif';
      ctx.fillText(`${l.floors} étages`, bx + w / 2, top + (GROUND_Y - top) / 2 + 27);
      return;
    }
    for (let f = 0; f < l.floors; f++) {
      const y = Sim.floorY(f), s = l.slots[f], k = li * 10 + f;
      // numéro d'étage (1F = rez-de-chaussée)
      ctx.save(); ctx.font = 'bold 9px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.textAlign = 'right';
      ctx.textAlign = 'center'; ctx.fillText((f + 1) + 'F', bx + 8, y + FH / 2); ctx.restore();
      if (!s) {
        // banderole « 임대 » (à louer)
        ctx.fillStyle = 'rgba(200,35,55,0.8)';
        ctx.fillRect(bx + 8 + w / 2 - 30, y + FH / 2 - 9, 60, 18);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px "Noto Sans KR",sans-serif';
        ctx.fillText('임대 · Libre', bx + 8 + w / 2, y + FH / 2);
        continue;
      }
      const def = BIZ[s.t], open = U.inOpen(def.open, S.hour);
      // intérieur éclairé
      ctx.fillStyle = open ? `rgba(255,214,150,${0.16 + 0.3 * night})` : 'rgba(8,8,18,0.75)';
      ctx.fillRect(bx + 16, y + 21, w - 21, FH - 25);
      // occupants
      const occ = Sim.occ[k] || 0;
      // enseigne néon
      ctx.save();
      ctx.globalAlpha = open ? 1 : 0.35;
      ctx.shadowColor = def.col; ctx.shadowBlur = open ? 3 + 10 * night : 0;
      ctx.fillStyle = 'rgba(12,8,28,0.92)';
      ctx.strokeStyle = def.col; ctx.lineWidth = 1.5;
      this.rr(bx + 15, y + 3, w - 19, 16, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = def.col; ctx.font = 'bold 11px "Noto Sans KR",sans-serif';
      ctx.fillText(def.e + ' ' + def.kr, bx + 6 + w / 2, y + 11.5);
      ctx.restore();
      ctx.font = 'bold 9px sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.textAlign = 'right'; ctx.fillText('Nv ' + s.lvl, bx + w - 7, y + FH - 9);
      ctx.textAlign = 'center';
      if (!open) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = '9px sans-serif'; ctx.fillText('fermé', bx + 8 + w / 2, y + FH - 11); }
      if (open && occ >= Sim.cap(s)) {
        ctx.fillStyle = '#e63946'; ctx.fillRect(bx + 18, y + FH - 15, 44, 12);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px "Noto Sans KR",sans-serif'; ctx.fillText('만석 plein', bx + 40, y + FH - 9);
      }
      if (S.viral && S.viral.stage === 'hot' && (BIZ[s.t].combo || [s.t]).includes(S.viral.t)) { ctx.font = '11px sans-serif'; ctx.fillText('🔥', bx + w - 2, y + 3); }
      if (Sim.rivalHit(s.t)) { ctx.font = '10px sans-serif'; ctx.fillText('⚔️', bx + 16, y + 3); }
    }
  },

  drawEntryBody(li, l) {
    const ctx = this.ctx, x = Sim.lotX[li], cx = x + ENTRY_W / 2, t = l.type;
    ctx.globalAlpha = l.locked ? 0.35 : 1;
    if (t === 'office' || t === 'hotel' || t === 'apt') {
      const hgt = t === 'office' ? 270 : t === 'hotel' ? 230 : 190;
      const top = GROUND_Y - hgt;
      ctx.fillStyle = t === 'office' ? '#25406b' : t === 'hotel' ? '#5a3550' : '#6b6b7a';
      ctx.fillRect(x + 8, top, ENTRY_W - 16, hgt);
      ctx.fillStyle = t === 'office' ? 'rgba(140,200,255,0.35)' : 'rgba(255,230,170,0.35)';
      for (let yy = top + 8; yy < GROUND_Y - 30; yy += 12) for (let xx = x + 14; xx < x + ENTRY_W - 16; xx += 10) ctx.fillRect(xx, yy, 6, 7);
    } else if (t === 'univ') {
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(x + 10, GROUND_Y - 70, 10, 70); ctx.fillRect(x + ENTRY_W - 20, GROUND_Y - 70, 10, 70);
      ctx.fillRect(x + 6, GROUND_Y - 80, ENTRY_W - 12, 14);
    } else if (t === 'metro') {
      ctx.fillStyle = '#1f7a3a';
      ctx.fillRect(cx - 32, GROUND_Y - 40, 64, 6);
      ctx.fillStyle = '#9aa0a6';
      ctx.fillRect(cx - 30, GROUND_Y - 34, 3, 34); ctx.fillRect(cx + 27, GROUND_Y - 34, 3, 34);
      ctx.fillStyle = '#0b0b12'; ctx.fillRect(cx - 24, GROUND_Y - 26, 48, 26);
    } else if (t === 'bus') {
      ctx.fillStyle = 'rgba(160,200,255,0.35)'; ctx.fillRect(cx - 28, GROUND_Y - 38, 56, 38);
      ctx.fillStyle = '#3a86ff'; ctx.fillRect(cx - 30, GROUND_Y - 42, 60, 5);
    }
    ctx.globalAlpha = 1;
  },
  drawEntryFront(li, l, night) {
    const ctx = this.ctx, x = Sim.lotX[li], cx = x + ENTRY_W / 2, E = ENTRIES[l.type];
    ctx.globalAlpha = l.locked ? 0.5 : 1;
    const label = l.type === 'metro' ? Sim.dist().kr + '역' : E.fr;
    ctx.save();
    ctx.shadowColor = '#7CFFB2'; ctx.shadowBlur = l.locked ? 0 : 4 + 6 * night;
    ctx.fillStyle = 'rgba(10,12,28,0.92)'; ctx.strokeStyle = l.type === 'metro' ? '#2fbf5b' : '#9bb1ff'; ctx.lineWidth = 1.5;
    this.rr(cx - 40, GROUND_Y - 108, 80, 30, 5); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '13px sans-serif'; ctx.fillText(E.e, cx, GROUND_Y - 99);
    ctx.font = 'bold 8.5px "Noto Sans KR",sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(label.length > 16 ? label.slice(0, 15) + '…' : label, cx, GROUND_Y - 85);
    if (l.locked) { ctx.font = '16px sans-serif'; ctx.fillText('🔒', cx, GROUND_Y - 55); }
    if ((S.street.bike || 0) > 0 && !l.locked) { ctx.font = '11px sans-serif'; ctx.fillText('🚲', cx + 34, GROUND_Y + 12); }
    ctx.globalAlpha = 1;
  },

  drawStreet(night) {
    const ctx = this.ctx, W = Sim.worldW;
    ctx.fillStyle = '#4a4a5e'; ctx.fillRect(0, GROUND_Y, W, 26);
    ctx.fillStyle = '#6a6a80'; ctx.fillRect(0, GROUND_Y + 24, W, 3);
    ctx.fillStyle = '#1c1c28'; ctx.fillRect(0, GROUND_Y + 27, W, WORLD_H - GROUND_Y - 27);
    ctx.fillStyle = '#d8d8d8';
    for (let x = 10; x < W; x += 40) ctx.fillRect(x, GROUND_Y + 45, 20, 2);
    if ((S.street.crossing || 0) > 0) {
      ctx.fillStyle = 'rgba(240,240,240,0.85)';
      S.lots.forEach((l, li) => {
        if (l.kind !== 'entry') return;
        const cx = Sim.doorX(li);
        for (let i = -3; i <= 3; i++) ctx.fillRect(cx + i * 7 - 2, GROUND_Y + 30, 4, WORLD_H - GROUND_Y - 34);
      });
    }
    const benches = S.street.benches || 0;
    if (benches > 0) {
      ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      S.lots.forEach((l, li) => { if (li % 2 === 1 && li <= benches * 3) ctx.fillText('🌳', Sim.lotX[li], GROUND_Y + 6); });
    }
  },
  drawLamps(night) {
    const lv = S.street.lights || 0;
    if (!lv) return;
    const ctx = this.ctx, step = lv >= 3 ? 1 : 2;
    S.lots.forEach((l, li) => {
      if (li % step) return;
      const x = Sim.lotX[li];
      ctx.fillStyle = '#888'; ctx.fillRect(x - 1, GROUND_Y - 46, 2, 46); ctx.fillRect(x - 1, GROUND_Y - 46, 8, 2);
      if (night > 0.2) {
        const g = ctx.createRadialGradient(x + 6, GROUND_Y - 42, 0, x + 6, GROUND_Y - 42, 40);
        g.addColorStop(0, `rgba(255,230,150,${0.5 * night})`); g.addColorStop(1, 'rgba(255,230,150,0)');
        ctx.fillStyle = g; ctx.fillRect(x - 40, GROUND_Y - 85, 90, 110);
      }
    });
  },
  drawLED() {
    const lv = S.street.led || 0;
    if (!lv) return;
    let best = -1, bf = 0;
    S.lots.forEach((l, li) => { if (l.kind === 'bld' && l.unlocked && l.floors > bf) { bf = l.floors; best = li; } });
    if (best < 0) return;
    const ctx = this.ctx, x = Sim.lotX[best] + 10, w = LOT_W - 20, y = GROUND_Y - bf * FH - 44;
    ctx.fillStyle = '#05050a'; ctx.fillRect(x, y, w, 26);
    ctx.strokeStyle = '#555'; ctx.strokeRect(x, y, w, 26);
    ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, 22); ctx.clip();
    const msg = (S.news[0] ? S.news[0].txt : 'DONGNE 동네') + '   ★   ';
    ctx.font = 'bold 11px "Noto Sans KR",sans-serif'; ctx.fillStyle = '#ff9e00'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(msg).width;
    const off = (this.time * 40) % tw;
    ctx.fillText(msg, x + 2 - off, y + 13); ctx.fillText(msg, x + 2 - off + tw, y + 13);
    ctx.restore();
  },
  drawRival() {
    if (!S.rival) return;
    const ctx = this.ctx, x = Sim.worldW / 2;
    ctx.save();
    ctx.fillStyle = 'rgba(200,20,40,0.9)';
    this.rr(x - 70, GROUND_Y + 30, 140, 16, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('⚔️ ' + S.rival.name, x, GROUND_Y + 38);
    ctx.restore();
  },
  drawCustomers() {
    const ctx = this.ctx;
    for (const c of Sim.cust) {
      const spr = this.sprites[c.type];
      if (c.st === 'walk') {
        const bob = 0;
        ctx.drawImage(spr, c.x - 7, GROUND_Y + 4 + c.lane * 5 + bob - 7, 14, 14);
      } else if (c.st === 'in' && c.target != null) {
        const li = Math.floor(c.target / 10), f = c.target % 10;
        const bx = Sim.lotX[li] + 26, w = LOT_W - 40, y = Sim.floorY(f) + 24;
        const px = bx + c.ix * w;
        const py = y + 2 + c.iy * (FH - 34);
        ctx.drawImage(spr, px - 5, py - 5, 10, 10);
      }
    }
  },
  drawHighlights() {
    const sel = UI.sel; if (!sel) return;
    const ctx = this.ctx, l = S.lots[sel.li]; if (!l) return;
    const box = (li, f, col, dash, lw) => {
      const bx = Sim.lotX[li] + 7, w = LOT_W - 14, y = Sim.floorY(f);
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw || 2; ctx.shadowColor = col; ctx.shadowBlur = 8;
      if (dash) ctx.setLineDash([4, 3]);
      ctx.strokeRect(bx + 1, y + 1, w - 2, FH - 2); ctx.restore();
    };
    if (l.kind === 'bld' && sel.f != null) {
      const s = l.slots[sel.f];
      const t = s ? s.t : UI.previewType;
      for (const [nl, nf] of Sim.neighbors(sel.li, sel.f)) {
        const o = S.lots[nl].slots[nf];
        const b = (t && o) ? synergyBetween(t, o.t) : 0;
        if (b > 0) {
          box(nl, nf, '#39ff88', false, 2.5);
          const bx = Sim.lotX[nl] + LOT_W / 2, y = Sim.floorY(nf);
          ctx.save(); ctx.fillStyle = '#39ff88'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
          ctx.shadowColor = '#000'; ctx.shadowBlur = 4; ctx.fillText('🔗 +' + Math.round(b * 100) + '%', bx, y + 30); ctx.restore();
        } else if (!s) box(nl, nf, 'rgba(255,255,255,0.45)', true, 1);
      }
      box(sel.li, sel.f, '#ffffff', false, 2.5);
    } else {
      const x = Sim.lotX[sel.li], w = Sim.lotW(sel.li);
      ctx.save(); ctx.strokeStyle = '#fff'; ctx.setLineDash([5, 4]); ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, 70, w - 6, GROUND_Y - 70); ctx.restore();
    }
  },
  drawHover() {
    const hv = UI.hover; if (!hv) return;
    const l = S.lots[hv.li]; if (!l) return;
    const ctx = this.ctx;
    let label, x, y;
    if (l.kind === 'bld' && hv.f != null && l.unlocked) {
      const s = l.slots[hv.f];
      x = Sim.lotX[hv.li] + LOT_W / 2; y = Sim.floorY(hv.f);
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.strokeRect(Sim.lotX[hv.li] + 8, y + 1, LOT_W - 16, FH - 2); ctx.restore();
      label = UI.bldName(hv.li) + ' · ' + (hv.f + 1) + 'F — ' + (s ? BIZ[s.t].fr : 'libre, clique pour ouvrir');
    } else if (l.kind === 'bld' && !l.unlocked) { x = Sim.lotX[hv.li] + LOT_W / 2; y = GROUND_Y - l.floors * FH; label = 'Terrain à construire'; }
    else if (l.kind === 'entry') { x = Sim.doorX(hv.li); y = GROUND_Y - 112; label = ENTRIES[l.type].fr + (l.locked ? ' (fermée)' : ''); }
    else return;
    ctx.save(); ctx.font = 'bold 11px "Noto Sans KR",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width + 14;
    const bx = U.clamp(x - tw / 2, 2, Sim.worldW - tw - 2), by = Math.max(4, y - 24);
    ctx.fillStyle = 'rgba(10,8,26,0.95)'; ctx.strokeStyle = '#4cc9f0'; this.rr(bx, by, tw, 20, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(label, bx + tw / 2, by + 10.5); ctx.restore();
  },
  drawFloaters() {
    const ctx = this.ctx;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 10px "Noto Sans KR",sans-serif';
    for (const fl of Sim.floaters) {
      ctx.globalAlpha = Math.max(0, 1 - fl.t / 1.6);
      ctx.fillStyle = '#000'; ctx.fillText(fl.txt, fl.x + 1, fl.y - fl.t * 18 + 1);
      ctx.fillStyle = fl.col; ctx.fillText(fl.txt, fl.x, fl.y - fl.t * 18);
    }
    ctx.globalAlpha = 1;
  },
  rr(x, y, w, h, r) {
    const ctx = this.ctx;
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  },
};
