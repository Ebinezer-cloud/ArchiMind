/* ArchiMind core: plan generation, openings, furniture placement, analysis.
   Pure logic (no DOM) so it runs in the browser and in Node tests.
   Units are metres. x grows right, y grows towards the front (street) side. */
(function (root) {
  'use strict';
  const EPS = 0.02;
  const WALL = 0.12;
  const DOOR = 0.9;
  const r2 = v => Math.round(v * 100) / 100;

  const ROOM_TYPES = {
    living:   { name: 'Living Room', color: '#f3dcae', min: 11,  side: 3.0, window: true },
    dining:   { name: 'Dining',      color: '#f6c9a8', min: 7,   side: 2.4, window: true },
    kitchen:  { name: 'Kitchen',     color: '#c8e3b5', min: 5.5, side: 1.8, window: true },
    bedroom:  { name: 'Bedroom',     color: '#bcd4f0', min: 9,   side: 2.4, window: true },
    bathroom: { name: 'Bathroom',    color: '#b9e4e2', min: 3,   side: 1.5, window: false },
    study:    { name: 'Study',       color: '#d9c8ee', min: 5,   side: 2.0, window: true },
    hall:     { name: 'Corridor',    color: '#e4e1da', min: 0,   side: 0.9, window: false }
  };

  /* w = width, d = depth (back of the item is at -d/2), h = height */
  const FURNITURE = {
    bed_double: { name: 'Double bed',   w: 1.6, d: 2.0,  h: 0.55, color: '#8fa8d6' },
    bed_single: { name: 'Single bed',   w: 1.0, d: 2.0,  h: 0.55, color: '#9fb8dd' },
    wardrobe:   { name: 'Wardrobe',     w: 1.4, d: 0.6,  h: 2.1,  color: '#8a6a4f' },
    nightstand: { name: 'Nightstand',   w: 0.45,d: 0.4,  h: 0.5,  color: '#a98a6a' },
    sofa:       { name: 'Sofa',         w: 2.0, d: 0.9,  h: 0.8,  color: '#c0705a' },
    armchair:   { name: 'Armchair',     w: 0.85,d: 0.85, h: 0.8,  color: '#d08a6e' },
    coffee:     { name: 'Coffee table', w: 1.0, d: 0.55, h: 0.4,  color: '#7b5a3c' },
    tv:         { name: 'TV unit',      w: 1.6, d: 0.4,  h: 0.5,  color: '#9aa6bd' },
    dining_set: { name: 'Dining set',   w: 1.6, d: 1.6,  h: 0.75, color: '#a5764c' },
    counter:    { name: 'Counter',      w: 1.8, d: 0.6,  h: 0.9,  color: '#8c9a9e' },
    stove:      { name: 'Stove',        w: 0.6, d: 0.6,  h: 0.9,  color: '#50555c' },
    fridge:     { name: 'Fridge',       w: 0.7, d: 0.7,  h: 1.8,  color: '#d5dbe0' },
    desk:       { name: 'Desk & chair', w: 1.2, d: 1.1,  h: 0.75, color: '#9a734f' },
    bookshelf:  { name: 'Bookshelf',    w: 0.9, d: 0.35, h: 1.9,  color: '#6f5138' },
    toilet:     { name: 'Toilet',       w: 0.4, d: 0.65, h: 0.45, color: '#f4f6f7' },
    basin:      { name: 'Wash basin',   w: 0.5, d: 0.4,  h: 0.85, color: '#dfe9ee' },
    shower:     { name: 'Shower',       w: 0.8, d: 0.8,  h: 0.08, color: '#8ec9d8' },
    plant:      { name: 'Plant',        w: 0.4, d: 0.4,  h: 1.0,  color: '#4f8f54' }
  };

  const AUTO = {
    living: ['sofa', 'tv', 'coffee', 'armchair', 'plant'],
    dining: ['dining_set', 'plant'],
    kitchen: ['counter', 'fridge', 'stove'],
    bedroom: ['bed_double', 'wardrobe', 'nightstand', 'desk'],
    bathroom: ['shower', 'toilet', 'basin'],
    study: ['desk', 'bookshelf', 'armchair'],
    hall: []
  };

  let uid = 0;
  const newId = p => p + Date.now().toString(36) + (uid++).toString(36);

  function makeRoom(type, x, y, w, h, name) {
    return { id: newId('r'), type, name: name || ROOM_TYPES[type].name,
      color: ROOM_TYPES[type].color, x: r2(x), y: r2(y), w: r2(w), h: r2(h) };
  }

  /* Split `total` in proportion to weights while respecting minimum widths. */
  function split(total, items) {
    const fixed = new Array(items.length).fill(null);
    for (;;) {
      let left = total, weight = 0, again = false;
      items.forEach((it, i) => fixed[i] === null ? weight += it.weight : left -= fixed[i]);
      items.forEach((it, i) => {
        if (fixed[i] === null && left * it.weight / weight < it.min) { fixed[i] = it.min; again = true; }
      });
      if (!again) return items.map((it, i) => fixed[i] === null ? left * it.weight / weight : fixed[i]);
    }
  }

  function generate(opts) {
    const o = Object.assign({ width: 12, depth: 10, bedrooms: 2, bathrooms: 1, dining: true, study: false, variant: 0 }, opts);
    const W = r2(+o.width), D = r2(+o.depth), v = Math.abs(Math.floor(o.variant)) % 8;
    if (!(W >= 6 && W <= 30 && D >= 6 && D <= 30)) throw new Error('Plot width and depth must each be between 6 and 30 m.');
    const beds = Math.min(5, Math.max(1, Math.round(o.bedrooms)));
    const baths = Math.min(3, Math.max(1, Math.round(o.bathrooms)));

    const back = [];
    for (let i = 0; i < beds; i++) back.push({ type: 'bedroom', weight: i === 0 ? 1.35 : 1, min: 2.4,
      name: beds === 1 ? 'Bedroom' : i === 0 ? 'Master Bedroom' : 'Bedroom ' + (i + 1) });
    for (let i = 0; i < baths; i++) back.splice(Math.min(back.length, 1 + i * 2), 0,
      { type: 'bathroom', weight: 0.55, min: 1.5, name: baths === 1 ? 'Bathroom' : 'Bathroom ' + (i + 1) });

    let front = [{ type: 'living', weight: 1.8, min: 3.0 }];
    if (o.dining) front.push({ type: 'dining', weight: 1.0, min: 2.4 });
    front.push({ type: 'kitchen', weight: 0.9, min: 2.0 });
    if (o.study) front.push({ type: 'study', weight: 0.8, min: 2.0 });

    const need = Math.max(back.reduce((s, r) => s + r.min, 0), front.reduce((s, r) => s + r.min, 0));
    if (W + EPS < need) throw new Error('These rooms need a plot at least ' + need.toFixed(1) +
      ' m wide. Increase the width or remove a room.');

    if (v & 1) back.reverse();
    if (v & 2) front.reverse();
    const hallH = 1.1;
    const backShare = [0.52, 0.47][(v >> 2) & 1];
    const backH = r2(Math.max(2.6, (D - hallH) * backShare));
    const frontH = r2(D - hallH - backH);

    // widen bathrooms so they are not long and thin, when the plot has room for it
    const wider = Math.max(1.5, backH / 2.45);
    if (need + baths * (wider - 1.5) <= W) back.forEach(r => { if (r.type === 'bathroom') r.min = wider; });

    const rooms = [];
    const place = (list, y, h) => {
      const widths = split(W, list);
      let x = 0;
      list.forEach((it, i) => {
        const w = i === list.length - 1 ? W - x : r2(widths[i]);
        rooms.push(makeRoom(it.type, x, y, w, h, it.name));
        x = r2(x + w);
      });
    };
    place(back, 0, backH);
    rooms.push(makeRoom('hall', 0, backH, W, hallH));
    place(front, r2(backH + hallH), frontH);

    const plan = { plot: { w: W, d: D }, rooms, furniture: [] };
    autoFurnish(plan);
    return plan;
  }

  /* ---------- walls and openings ---------- */
  // Each room edge lies on a line: axis 'h' (y = c) or 'v' (x = c), spanning a..b.
  function edges(r) {
    return [
      { axis: 'h', c: r.y,       a: r.x, b: r.x + r.w, side: 'back',  room: r },
      { axis: 'h', c: r.y + r.h, a: r.x, b: r.x + r.w, side: 'front', room: r },
      { axis: 'v', c: r.x,       a: r.y, b: r.y + r.h, side: 'left',  room: r },
      { axis: 'v', c: r.x + r.w, a: r.y, b: r.y + r.h, side: 'right', room: r }
    ];
  }

  function shared(p, q) {
    let best = null;
    for (const e of edges(p)) for (const f of edges(q)) {
      if (e.axis !== f.axis || Math.abs(e.c - f.c) > EPS) continue;
      const a = Math.max(e.a, f.a), b = Math.min(e.b, f.b);
      if (b - a > EPS && (!best || b - a > best.b - best.a)) best = { axis: e.axis, c: e.c, a, b };
    }
    return best;
  }

  // Parts of an edge not covered by any neighbouring room.
  function exterior(edge, rooms) {
    let free = [[edge.a, edge.b]];
    for (const r of rooms) {
      if (r === edge.room) continue;
      for (const f of edges(r)) {
        if (f.axis !== edge.axis || Math.abs(f.c - edge.c) > EPS) continue;
        free = free.flatMap(([a, b]) => [[a, Math.min(b, f.a)], [Math.max(a, f.b), b]])
          .filter(([a, b]) => b - a > EPS);
      }
    }
    return free;
  }

  function openings(plan) {
    const rooms = plan.rooms, doors = [], windows = [], reached = new Set();
    if (!rooms.length) return { doors, windows, reached };
    const entry = rooms.find(r => r.type === 'living') || rooms.find(r => r.type === 'hall') || rooms[0];

    const order = { front: 0, left: 1, right: 2, back: 3 };
    const out = edges(entry).sort((p, q) => order[p.side] - order[q.side]);
    for (const e of out) {
      const seg = exterior(e, rooms).find(([a, b]) => b - a >= 1.2);
      if (seg) {
        doors.push({ axis: e.axis, c: e.c, a: seg[0] + 0.2, b: seg[0] + 1.2, rooms: [entry.id], main: true });
        break;
      }
    }

    // Grow a door tree from the entry. Corridor and living act as hubs; bathrooms and bedrooms never do.
    const rank = { hall: 0, living: 1, dining: 2, kitchen: 3, study: 4, bedroom: 5, bathroom: 6 };
    reached.add(entry.id);
    for (;;) {
      let pick = null;
      for (const p of rooms) {
        if (!reached.has(p.id)) continue;
        for (const q of rooms) {
          if (reached.has(q.id)) continue;
          const s = shared(p, q);
          if (!s || s.b - s.a < DOOR + WALL) continue;
          const score = rank[p.type] * 10 + rank[q.type];
          if (!pick || score < pick.score) pick = { p, q, s, score };
        }
      }
      if (!pick) break;
      const { p, q, s } = pick, len = s.b - s.a;
      const a = len > 2 ? s.a + 0.25 : s.a + (len - DOOR) / 2;
      doors.push({ axis: s.axis, c: s.c, a, b: a + DOOR, rooms: [p.id, q.id] });
      reached.add(q.id);
    }

    for (const r of rooms) {
      if (r.type === 'hall') continue;
      let best = null;
      for (const e of edges(r)) for (const [a, b] of exterior(e, rooms)) {
        const clash = doors.some(d => d.axis === e.axis && Math.abs(d.c - e.c) < EPS && d.a < b && d.b > a);
        if (!clash && b - a >= 0.9 && (!best || b - a > best.len)) best = { axis: e.axis, c: e.c, a, b, len: b - a };
      }
      if (best) {
        const size = Math.min(r.type === 'bathroom' ? 0.6 : 1.6, best.len - 0.4), mid = (best.a + best.b) / 2;
        windows.push({ axis: best.axis, c: best.c, a: mid - size / 2, b: mid + size / 2, rooms: [r.id] });
      }
    }
    return { doors, windows, reached };
  }

  /* Unique wall segments (shared walls appear once). */
  function walls(plan) {
    const lines = new Map();
    for (const r of plan.rooms) for (const e of edges(r)) {
      const key = e.axis + ':' + r2(e.c);
      if (!lines.has(key)) lines.set(key, { axis: e.axis, c: r2(e.c), spans: [] });
      lines.get(key).spans.push([e.a, e.b]);
    }
    const out = [];
    for (const l of lines.values()) {
      l.spans.sort((p, q) => p[0] - q[0]);
      let cur = l.spans[0].slice();
      for (const [a, b] of l.spans.slice(1)) {
        if (a <= cur[1] + EPS) cur[1] = Math.max(cur[1], b);
        else { out.push({ axis: l.axis, c: l.c, a: cur[0], b: cur[1] }); cur = [a, b]; }
      }
      out.push({ axis: l.axis, c: l.c, a: cur[0], b: cur[1] });
    }
    return out;
  }

  /* ---------- furniture ---------- */
  function box(f) {
    const t = FURNITURE[f.type], turned = f.rot % 180 !== 0;
    const w = turned ? t.d : t.w, h = turned ? t.w : t.d;
    return { x: f.x - w / 2, y: f.y - h / 2, w, h };
  }
  const overlap = (a, b) => a.x < b.x + b.w - EPS && b.x < a.x + a.w - EPS &&
    a.y < b.y + b.h - EPS && b.y < a.y + a.h - EPS;
  const inside = (b, r) => b.x >= r.x + WALL / 2 - EPS && b.y >= r.y + WALL / 2 - EPS &&
    b.x + b.w <= r.x + r.w - WALL / 2 + EPS && b.y + b.h <= r.y + r.h - WALL / 2 + EPS;
  const roomAt = (plan, x, y) => plan.rooms.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);

  function doorZone(d) {
    const depth = DOOR; // full swing of the door leaf
    return d.axis === 'h' ? { x: d.a, y: d.c - depth, w: d.b - d.a, h: depth * 2 }
                          : { x: d.c - depth, y: d.a, w: depth * 2, h: d.b - d.a };
  }

  /* Find a free spot for one item: against a wall first, then anywhere. Returns null if none. */
  function findSpot(plan, room, type, doors, facing) {
    const t = FURNITURE[type], step = 0.1, pad = WALL / 2 + 0.01;
    const blocked = plan.furniture.map(box).concat((doors || openings(plan).doors).map(doorZone));
    const ok = f => { f.x = r2(f.x); f.y = r2(f.y); const b = box(f); return inside(b, room) && !blocked.some(z => overlap(b, z)); };
    const centred = type === 'dining_set' || type === 'coffee';
    const wallTry = () => {
      // rot 0: back on the rear wall; 90: right wall; 180: front wall; 270: left wall
      for (const rot of [0, 270, 90, 180]) {
        const flat = rot % 180 === 0, len = flat ? room.w : room.h;
        for (let s = pad + t.w / 2; s <= len - pad - t.w / 2 + EPS; s += step) {
          const f = { type, rot,
            x: rot === 270 ? room.x + pad + t.d / 2 : rot === 90 ? room.x + room.w - pad - t.d / 2 : room.x + s,
            y: rot === 0 ? room.y + pad + t.d / 2 : rot === 180 ? room.y + room.h - pad - t.d / 2 : room.y + s };
          if (ok(f)) return f;
        }
      }
      return null;
    };
    const openTry = () => {
      const cx = room.x + room.w / 2, cy = room.y + room.h / 2, spots = [];
      for (let x = room.x; x <= room.x + room.w; x += 0.2)
        for (let y = room.y; y <= room.y + room.h; y += 0.2) spots.push([x, y]);
      spots.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy));
      for (const rot of [0, 90]) for (const [x, y] of spots) {
        const f = { type, rot, x, y };
        if (ok(f)) return f;
      }
      return null;
    };
    // face another item (TV towards sofa): opposite wall, lined up with it where possible
    const opposite = () => {
      const rot = (facing.rot + 180) % 360, flat = rot % 180 === 0;
      for (let i = 0; i < 80; i++) {
        const shift = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * step;
        const f = { type, rot,
          x: flat ? facing.x + shift : rot === 270 ? room.x + pad + t.d / 2 : room.x + room.w - pad - t.d / 2,
          y: !flat ? facing.y + shift : rot === 0 ? room.y + pad + t.d / 2 : room.y + room.h - pad - t.d / 2 };
        if (ok(f)) return f;
      }
      return null;
    };
    const f = centred ? openTry() : ((facing && opposite()) || wallTry() || openTry());
    if (!f) return null;
    f.x = r2(f.x); f.y = r2(f.y); f.id = newId('f');
    return f;
  }

  function autoFurnish(plan, roomId) {
    const doors = openings(plan).doors, skipped = [];
    for (const room of plan.rooms) {
      if (roomId && room.id !== roomId) continue;
      plan.furniture = plan.furniture.filter(f => roomAt(plan, f.x, f.y) !== room);
      for (let type of AUTO[room.type]) {
        const sofa = type === 'tv' && plan.furniture.find(g => g.type === 'sofa' && roomAt(plan, g.x, g.y) === room);
        let f = findSpot(plan, room, type, doors, sofa);
        if (!f && type === 'bed_double') f = findSpot(plan, room, 'bed_single', doors);
        if (f) plan.furniture.push(f); else skipped.push(FURNITURE[type].name + ' in ' + room.name);
      }
    }
    return skipped;
  }

  /* ---------- analysis (design rules of thumb, not a building code check) ---------- */
  function analyze(plan) {
    const op = openings(plan), issues = [];
    const add = (level, text, id) => issues.push({ level, text, id });
    const plotArea = plan.plot.w * plan.plot.d;
    const rooms = plan.rooms.map(r => {
      const area = r.w * r.h;
      const used = plan.furniture.filter(f => roomAt(plan, f.x, f.y) === r)
        .reduce((s, f) => { const b = box(f); return s + b.w * b.h; }, 0);
      return { id: r.id, name: r.name, type: r.type, color: r.color, area, used: area ? used / area : 0 };
    });
    const built = rooms.reduce((s, r) => s + r.area, 0);
    const circulation = rooms.filter(r => r.type === 'hall').reduce((s, r) => s + r.area, 0);

    plan.rooms.forEach((r, i) => {
      const t = ROOM_TYPES[r.type], area = r.w * r.h;
      if (r.x < -EPS || r.y < -EPS || r.x + r.w > plan.plot.w + EPS || r.y + r.h > plan.plot.d + EPS)
        add('bad', r.name + ' extends beyond the plot.', r.id);
      for (const q of plan.rooms.slice(i + 1)) if (overlap(r, q)) add('bad', r.name + ' overlaps ' + q.name + '.', r.id);
      if (t.min && area < t.min - EPS) add('warn', r.name + ' is small: ' + area.toFixed(1) + ' m² (aim for ' + t.min + ' m²).', r.id);
      if (Math.min(r.w, r.h) < t.side - EPS) add('warn', r.name + ' is narrow (under ' + t.side + ' m).', r.id);
      if (r.type !== 'hall' && Math.max(r.w, r.h) / Math.min(r.w, r.h) > 2.5) add('warn', r.name + ' has a long, awkward shape.', r.id);
      if (t.window && !op.windows.some(w => w.rooms[0] === r.id) && !op.doors.some(d => d.main && d.rooms[0] === r.id))
        add('warn', r.name + ' has no outside wall for a window.', r.id);
      if (!op.reached.has(r.id)) add('bad', r.name + ' cannot be reached from the entrance.', r.id);
    });
    if (plan.rooms.length && !op.doors.some(d => d.main)) add('bad', 'There is no wall free for a main entrance.');

    const flagged = new Set();
    plan.furniture.forEach((f, i) => {
      const b = box(f), r = roomAt(plan, f.x, f.y), name = FURNITURE[f.type].name;
      const flag = text => { flagged.add(f.id); add('warn', text, f.id); };
      if (!r || !inside(b, r)) flag(name + (r ? ' crosses a wall of ' + r.name + '.' : ' is outside every room.'));
      for (const g of plan.furniture.slice(i + 1)) if (overlap(b, box(g))) {
        flagged.add(g.id); flag(name + ' overlaps ' + FURNITURE[g.type].name + '.');
      }
      if (op.doors.some(d => overlap(b, doorZone(d)))) flag(name + ' blocks a doorway.');
    });

    const score = Math.max(0, 100 - issues.reduce((s, i) => s + (i.level === 'bad' ? 12 : 4), 0));
    return { plotArea, built, open: Math.max(0, plotArea - built), circulation, rooms, issues, flagged, score };
  }

  /* Turn a sentence like "3 bhk with study on 14x11" into generator options. */
  function parsePrompt(text) {
    const s = String(text).toLowerCase(), o = {};
    const words = { one: 1, two: 2, three: 3, four: 4, five: 5 };
    const num = re => { const m = s.match(re); return m ? (words[m[1]] || +m[1]) : undefined; };
    const n = '(\\d|one|two|three|four|five)';
    const beds = num(new RegExp(n + '[\\s-]*(?:bhk|bed)')), baths = num(new RegExp(n + '[\\s-]*(?:bath|toilet|washroom)'));
    if (beds) o.bedrooms = beds;
    if (baths) o.bathrooms = baths;
    const size = s.match(/(\d+(?:\.\d+)?)\s*(m|ft|feet)?\s*(?:x|×|by)\s*(\d+(?:\.\d+)?)\s*(m\b|ft|feet)?/);
    if (size) {
      const k = /f/.test((size[2] || '') + (size[4] || '')) ? 0.3048 : 1;
      o.width = r2(size[1] * k); o.depth = r2(size[3] * k);
    }
    for (const key of ['study', 'dining']) {
      if (new RegExp('(no|without)\\s+(a\\s+)?' + key).test(s)) o[key] = false;
      else if (s.includes(key) || (key === 'study' && s.includes('office'))) o[key] = true;
    }
    return o;
  }

  const api = { ROOM_TYPES, FURNITURE, WALL, generate, openings, walls, edges, box, overlap, inside,
    roomAt, findSpot, autoFurnish, analyze, parsePrompt, makeRoom };
  if (typeof module !== 'undefined') module.exports = api; else root.AM = api;
})(this);
