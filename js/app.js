/* UI wiring, state, undo and save/load. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const KEY = 'archimind.plan.v1';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const app = { plan: null, sel: null, mode: '2d', cutaway: true, wallColor: '#f2efe9', variant: 0, history: [] };
  let v2, v3;

  app.snapshot = () => JSON.stringify(app.plan);
  app.commit = before => {
    if (before && before !== app.snapshot()) {
      app.history.push(before);
      if (app.history.length > 60) app.history.shift();
    }
    refresh();
  };
  const change = fn => { const before = app.snapshot(); fn(); app.commit(before); };
  app.select = id => { app.sel = id; refresh(); };

  const selRoom = () => app.plan.rooms.find(r => r.id === app.sel);
  const selItem = () => app.plan.furniture.find(f => f.id === app.sel);
  const toast = msg => {
    $('toast').textContent = msg; $('toast').classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').classList.remove('show'), 4000);
  };

  function refresh() {
    try { localStorage.setItem(KEY, app.snapshot()); } catch (e) { /* storage unavailable */ }
    drawView(); inspector(); analysis();
  }
  function drawView() { (app.mode === '2d' ? v2 : v3).draw(); }

  function inspector() {
    const r = selRoom(), f = selItem(), box = $('inspector');
    if (r) {
      box.innerHTML = '<label>Name<input id="rName" value="' + esc(r.name) + '"></label>' +
        '<label>Type<select id="rType">' + Object.entries(AM.ROOM_TYPES).map(([k, t]) =>
          '<option value="' + k + '"' + (k === r.type ? ' selected' : '') + '>' + t.name + '</option>').join('') + '</select></label>' +
        '<div class="row"><label>Width (m)<input id="rW" type="number" step="0.1" min="0.9" value="' + r.w.toFixed(1) + '"></label>' +
        '<label>Depth (m)<input id="rH" type="number" step="0.1" min="0.9" value="' + r.h.toFixed(1) + '"></label></div>' +
        '<label>Floor colour<input id="rColor" type="color" value="' + r.color + '"></label>' +
        '<div class="row"><button id="rAuto">Auto-furnish</button><button id="rDel" class="danger">Delete room</button></div>';
      const bind = (id, fn) => $(id).onchange = e => change(() => fn(e.target.value));
      bind('rName', v => r.name = v.trim() || r.name);
      bind('rType', v => { r.type = v; r.name = AM.ROOM_TYPES[v].name; r.color = AM.ROOM_TYPES[v].color; });
      bind('rW', v => r.w = Math.max(0.9, Math.min(app.plan.plot.w - r.x, +v || r.w)));
      bind('rH', v => r.h = Math.max(0.9, Math.min(app.plan.plot.d - r.y, +v || r.h)));
      bind('rColor', v => r.color = v);
      $('rAuto').onclick = () => change(() => {
        const missed = AM.autoFurnish(app.plan, r.id);
        if (missed.length) toast('No space for: ' + missed.join(', '));
      });
      $('rDel').onclick = () => change(() => {
        app.plan.furniture = app.plan.furniture.filter(f => AM.roomAt(app.plan, f.x, f.y) !== r);
        app.plan.rooms = app.plan.rooms.filter(x => x !== r);
        app.sel = null;
      });
    } else if (f) {
      box.innerHTML = '<p><b>' + AM.FURNITURE[f.type].name + '</b></p>' +
        '<div class="row"><button id="fRot">Rotate (R)</button><button id="fDel" class="danger">Remove (Del)</button></div>';
      $('fRot').onclick = rotate; $('fDel').onclick = remove;
    } else {
      box.innerHTML = '<p class="hint">Click a room or a piece of furniture. Drag to move it. Drag the blue square to resize a room.</p>';
    }
  }

  const rotate = () => { const f = selItem(); if (f) change(() => f.rot = (f.rot + 90) % 360); };
  const remove = () => {
    if (!selItem()) return;
    change(() => { app.plan.furniture = app.plan.furniture.filter(f => f.id !== app.sel); app.sel = null; });
  };

  function analysis() {
    const a = AM.analyze(app.plan);
    const stat = (v, l) => '<div class="stat"><b>' + v + '</b><span>' + l + '</span></div>';
    $('stats').innerHTML = stat(a.score + '/100', 'Layout score') + stat(a.built.toFixed(1) + ' m²', 'Room area') +
      stat(a.open.toFixed(1) + ' m²', 'Open plot') + stat((a.built ? a.circulation / a.built * 100 : 0).toFixed(0) + '%', 'Corridor');
    $('areas').innerHTML = '<tr><th>Room</th><th>m²</th><th>Furnished</th></tr>' + a.rooms.map(r =>
      '<tr data-id="' + r.id + '"><td><i style="background:' + r.color + '"></i>' + esc(r.name) + '</td><td>' +
      r.area.toFixed(1) + '</td><td>' + (r.used * 100).toFixed(0) + '%</td></tr>').join('');
    $('issues').innerHTML = a.issues.length ? a.issues.map(i =>
      '<li class="' + i.level + '" data-id="' + (i.id || '') + '">' + esc(i.text) + '</li>').join('')
      : '<li class="ok">No problems found.</li>';
  }

  function readOptions() {
    return { width: +$('gW').value, depth: +$('gD').value, bedrooms: +$('gBed').value,
      bathrooms: +$('gBath').value, dining: $('gDining').checked, study: $('gStudy').checked, variant: app.variant };
  }
  function generate() {
    let plan;
    try { plan = AM.generate(readOptions()); } catch (e) { toast(e.message); return; }
    change(() => { app.plan = plan; app.sel = null; });
    if (app.mode === '3d') v3.reset();
  }

  function setMode(mode) {
    app.mode = mode;
    $('view2d').hidden = mode !== '2d'; $('view3d').hidden = mode !== '3d';
    $('b2d').classList.toggle('on', mode === '2d'); $('b3d').classList.toggle('on', mode === '3d');
    $('only3d').hidden = mode !== '3d';
    drawView();
    if (mode === '3d') v3.reset();
  }

  function download(name, href) {
    const a = document.createElement('a'); a.href = href; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }

  function validPlan(p) {
    const n = Number.isFinite;
    return !!p && p.plot && n(p.plot.w) && n(p.plot.d) && p.plot.w > 0 && p.plot.d > 0 &&
      Array.isArray(p.rooms) && Array.isArray(p.furniture) &&
      p.rooms.every(r => AM.ROOM_TYPES[r.type] && [r.x, r.y, r.w, r.h].every(n) && typeof r.name === 'string' &&
        /^#[0-9a-f]{6}$/i.test(r.color) && /^\w+$/.test(r.id)) &&
      p.furniture.every(f => AM.FURNITURE[f.type] && [f.x, f.y, f.rot].every(n) && /^\w+$/.test(f.id));
  }

  window.addEventListener('DOMContentLoaded', () => {
    v2 = View2D($('view2d'), app);
    v3 = View3D($('view3d'), app);

    $('gGo').onclick = () => { app.variant = 0; generate(); };
    $('gNext').onclick = () => { app.variant = (app.variant + 1) % 8; generate(); toast('Concept ' + (app.variant + 1) + ' of 8'); };
    $('promptForm').onsubmit = e => {
      e.preventDefault();
      const o = AM.parsePrompt($('prompt').value);
      if (!Object.keys(o).length) return toast('Try: "3 bhk, 2 bath, study, 14x11"');
      const fields = { width: 'gW', depth: 'gD', bedrooms: 'gBed', bathrooms: 'gBath' };
      for (const k in fields) if (k in o) $(fields[k]).value = o[k];
      if ('dining' in o) $('gDining').checked = o.dining;
      if ('study' in o) $('gStudy').checked = o.study;
      app.variant = 0; generate();
    };

    $('catalog').innerHTML = Object.entries(AM.FURNITURE).map(([k, t]) =>
      '<button data-type="' + k + '"><i style="background:' + t.color + '"></i>' + t.name + '</button>').join('');
    $('catalog').onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const item = selItem();
      const room = selRoom() || (item && AM.roomAt(app.plan, item.x, item.y));
      if (!room) return toast('Select a room first, then pick furniture.');
      const f = AM.findSpot(app.plan, room, b.dataset.type);
      if (!f) return toast('No free space for that in ' + room.name + '.');
      change(() => { app.plan.furniture.push(f); app.sel = f.id; });
    };

    $('addRoom').onclick = () => {
      const p = app.plan.plot, type = $('addType').value;
      const w = Math.min(3, p.w), h = Math.min(3, p.d);
      // first free 3 x 3 m spot, if the plot has one
      let spot = null;
      for (let y = 0; y <= p.d - h && !spot; y += 0.1) for (let x = 0; x <= p.w - w && !spot; x += 0.1)
        if (!app.plan.rooms.some(r => AM.overlap({ x, y, w, h }, r))) spot = { x, y };
      change(() => {
        const r = AM.makeRoom(type, spot ? spot.x : 0, spot ? spot.y : 0, w, h);
        app.plan.rooms.push(r); app.sel = r.id;
      });
      if (!spot) toast('No empty space: resize or delete a room, then drag the new one into place.');
    };
    $('addType').innerHTML = Object.entries(AM.ROOM_TYPES).map(([k, t]) => '<option value="' + k + '">' + t.name + '</option>').join('');

    $('b2d').onclick = () => setMode('2d');
    $('b3d').onclick = () => setMode('3d');
    $('cutaway').onchange = e => { app.cutaway = e.target.checked; drawView(); };
    $('wallColor').oninput = e => { app.wallColor = e.target.value; drawView(); };
    $('resetCam').onclick = () => v3.reset();
    $('clearFurn').onclick = () => change(() => { app.plan.furniture = []; app.sel = null; });
    $('furnAll').onclick = () => change(() => {
      const missed = AM.autoFurnish(app.plan); app.sel = null;
      if (missed.length) toast('No space for: ' + missed.join(', '));
    });
    $('undo').onclick = () => {
      if (!app.history.length) return toast('Nothing to undo.');
      app.plan = JSON.parse(app.history.pop()); app.sel = null; refresh();
    };
    $('png').onclick = () => {
      const url = app.mode === '2d' ? $('view2d').toDataURL('image/png') : v3.image();
      if (url) download('archimind-' + app.mode + '.png', url);
    };
    $('save').onclick = () => download('archimind-plan.json',
      'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(app.plan, null, 2)));
    $('load').onclick = () => $('file').click();
    $('file').onchange = e => {
      const file = e.target.files[0]; if (!file) return;
      file.text().then(t => {
        const p = JSON.parse(t);
        if (!validPlan(p)) throw new Error('invalid');
        change(() => { app.plan = p; app.sel = null; });
        if (app.mode === '3d') v3.reset();
      }).catch(() => toast('That file is not a valid ArchiMind plan.'));
      e.target.value = '';
    };

    const pick = e => { const el = e.target.closest('[data-id]'); if (el && el.dataset.id) app.select(el.dataset.id); };
    $('areas').onclick = pick; $('issues').onclick = pick;

    document.addEventListener('keydown', e => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === 'r' || e.key === 'R') rotate();
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); $('undo').click(); }
    });
    window.addEventListener('resize', drawView);

    try { const saved = JSON.parse(localStorage.getItem(KEY)); if (validPlan(saved)) app.plan = saved; } catch (e) { /* ignore */ }
    if (!app.plan) app.plan = AM.generate(readOptions());
    $('gW').value = app.plan.plot.w; $('gD').value = app.plan.plot.d;
    refresh();
  });
})();
