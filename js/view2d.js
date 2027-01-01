/* 2D floor plan: canvas drawing, selection, dragging and resizing. */
(function () {
  'use strict';
  window.View2D = function (canvas, app) {
    const ctx = canvas.getContext('2d');
    let scale = 40, ox = 0, oy = 0, drag = null;
    const X = x => ox + x * scale, Y = y => oy + y * scale;
    const snap = v => Math.round(v * 10) / 10;

    function fit() {
      const cw = canvas.clientWidth, ch = canvas.clientHeight, dpr = window.devicePixelRatio || 1;
      if (!cw || !ch) return false;
      canvas.width = cw * dpr; canvas.height = ch * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const p = app.plan.plot;
      scale = Math.min((cw - 70) / p.w, (ch - 80) / p.d);
      ox = (cw - p.w * scale) / 2; oy = (ch - p.d * scale) / 2;
      return true;
    }

    function line(x1, y1, x2, y2, color, width) {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    const seg = (s, color, width) => s.axis === 'h'
      ? line(X(s.a), Y(s.c), X(s.b), Y(s.c), color, width)
      : line(X(s.c), Y(s.a), X(s.c), Y(s.b), color, width);

    function text(t, x, y, size, color, bold, max) {
      ctx.font = (bold ? '600 ' : '') + size + 'px system-ui, sans-serif';
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(t, x, y, max);
    }

    function furniture(f, bad, selected) {
      const t = AM.FURNITURE[f.type];
      ctx.save();
      ctx.translate(X(f.x), Y(f.y)); ctx.rotate(f.rot * Math.PI / 180);
      const w = t.w * scale, d = t.d * scale;
      ctx.fillStyle = t.color; ctx.strokeStyle = bad ? '#d92d20' : selected ? '#1d4ed8' : '#4b4b4b';
      ctx.lineWidth = bad || selected ? 2.5 : 1;
      ctx.beginPath(); ctx.roundRect(-w / 2, -d / 2, w, d, Math.min(6, w / 6)); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.45)';
      ctx.fillRect(-w / 2 + 3, -d / 2 + 3, w - 6, Math.max(3, d * 0.16)); // marks the back of the item
      ctx.restore();
      const b = AM.box(f);
      if (b.w * scale > 46 && b.h * scale > 18) text(t.name, X(f.x), Y(f.y) + 2, 10, '#0b2a75', false, b.w * scale - 4);
    }

    function draw() {
      if (!fit()) return;
      const plan = app.plan, p = plan.plot, op = AM.openings(plan), flagged = AM.analyze(plan).flagged;
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(X(0), Y(0), p.w * scale, p.d * scale);
      for (let i = 0; i <= p.w; i++) line(X(i), Y(0), X(i), Y(p.d), '#e3ebfa', 1);
      for (let i = 0; i <= p.d; i++) line(X(0), Y(i), X(p.w), Y(i), '#e3ebfa', 1);

      for (const r of plan.rooms) { ctx.fillStyle = r.color; ctx.fillRect(X(r.x), Y(r.y), r.w * scale, r.h * scale); }
      for (const w of AM.walls(plan)) seg(w, '#33302b', Math.max(3, AM.WALL * scale));
      for (const d of op.doors) {
        seg(d, '#ffffff', Math.max(4, AM.WALL * scale + 2));
        const room = plan.rooms.find(r => r.id === d.rooms[d.rooms.length - 1]);
        const len = (d.b - d.a) * scale;
        const dir = d.axis === 'h' ? (room.y + room.h / 2 > d.c ? 1 : -1) : (room.x + room.w / 2 > d.c ? 1 : -1);
        ctx.strokeStyle = d.main ? '#c2410c' : '#6b645a'; ctx.lineWidth = d.main ? 2.5 : 1.2;
        ctx.beginPath();
        if (d.axis === 'h') {
          ctx.moveTo(X(d.a), Y(d.c)); ctx.lineTo(X(d.a), Y(d.c) + dir * len);
          ctx.arc(X(d.a), Y(d.c), len, dir * Math.PI / 2, 0, dir > 0);
        } else {
          ctx.moveTo(X(d.c), Y(d.a)); ctx.lineTo(X(d.c) + dir * len, Y(d.a));
          ctx.arc(X(d.c), Y(d.a), len, dir > 0 ? 0 : Math.PI, Math.PI / 2, dir < 0);
        }
        ctx.stroke();
      }
      for (const w of op.windows) { seg(w, '#fff', Math.max(4, AM.WALL * scale + 1)); seg(w, '#2b8fd0', 2); }

      for (const f of plan.furniture) furniture(f, flagged.has(f.id), app.sel === f.id);

      for (const r of plan.rooms) {
        const cx = X(r.x + r.w / 2), cy = Y(r.y + r.h * (r.type === 'hall' ? 0.5 : 0.7)), max = r.w * scale - 8;
        ctx.fillStyle = 'rgba(255,255,255,.8)';
        const bw = Math.min(max, 100);
        if (r.type === 'hall') { text(r.name, cx, cy, 11, '#1d4ed8', false, max); }
        else {
          ctx.fillRect(cx - bw / 2, cy - 15, bw, 30);
          text(r.name, cx, cy - 6, 12, '#1e3a8a', true, bw - 4);
          text((r.w * r.h).toFixed(1) + ' m²', cx, cy + 8, 11, '#1d4ed8', false, bw - 4);
        }
        if (app.sel === r.id) {
          ctx.strokeStyle = '#1d4ed8'; ctx.lineWidth = 3;
          ctx.strokeRect(X(r.x), Y(r.y), r.w * scale, r.h * scale);
          ctx.fillStyle = '#1d4ed8'; ctx.fillRect(X(r.x + r.w) - 7, Y(r.y + r.h) - 7, 14, 14);
          text(r.w.toFixed(1) + ' × ' + r.h.toFixed(1) + ' m', cx, Y(r.y) + 12, 11, '#1d4ed8', true);
        }
      }
      text(p.w + ' m', X(p.w / 2), Y(0) - 16, 12, '#1d4ed8');
      text(p.d + ' m', X(0) - 22, Y(p.d / 2), 12, '#1d4ed8');
      text('▲ FRONT / STREET SIDE ▲', X(p.w / 2), Y(p.d) + 24, 11, '#1d4ed8');
    }

    const point = e => {
      const b = canvas.getBoundingClientRect();
      return { x: (e.clientX - b.left - ox) / scale, y: (e.clientY - b.top - oy) / scale };
    };

    canvas.addEventListener('pointerdown', e => {
      const p = point(e), plan = app.plan;
      const sr = plan.rooms.find(r => r.id === app.sel);
      drag = null;
      if (sr && Math.hypot(p.x - sr.x - sr.w, p.y - sr.y - sr.h) * scale < 16) {
        drag = { mode: 'resize', room: sr };
      } else {
        const f = [...plan.furniture].reverse().find(f => {
          const b = AM.box(f); return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
        });
        if (f) { drag = { mode: 'item', item: f, dx: f.x - p.x, dy: f.y - p.y }; app.select(f.id); }
        else {
          const r = AM.roomAt(plan, p.x, p.y);
          app.select(r ? r.id : null);
          if (r) drag = { mode: 'room', room: r, dx: r.x - p.x, dy: r.y - p.y,
            items: plan.furniture.filter(f => AM.roomAt(plan, f.x, f.y) === r)
              .map(f => ({ f, rx: f.x - r.x, ry: f.y - r.y })) };
        }
      }
      if (drag) { drag.before = app.snapshot(); canvas.setPointerCapture(e.pointerId); }
    });

    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const p = point(e), plot = app.plan.plot;
      const clamp = (v, max) => Math.max(0, Math.min(max, v));
      if (drag.mode === 'item') {
        const b = AM.box(drag.item);
        drag.item.x = Math.round(Math.max(b.w / 2, Math.min(plot.w - b.w / 2, p.x + drag.dx)) * 100) / 100;
        drag.item.y = Math.round(Math.max(b.h / 2, Math.min(plot.d - b.h / 2, p.y + drag.dy)) * 100) / 100;
      } else if (drag.mode === 'room') {
        drag.room.x = snap(clamp(p.x + drag.dx, plot.w - drag.room.w));
        drag.room.y = snap(clamp(p.y + drag.dy, plot.d - drag.room.h));
        for (const it of drag.items) { it.f.x = drag.room.x + it.rx; it.f.y = drag.room.y + it.ry; }
      } else {
        drag.room.w = Math.max(0.9, snap(Math.min(p.x, plot.w) - drag.room.x));
        drag.room.h = Math.max(0.9, snap(Math.min(p.y, plot.d) - drag.room.y));
      }
      draw();
    });

    const end = () => { if (drag) { app.commit(drag.before); drag = null; } };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    return { draw };
  };
})();
