/* 3D view built with three.js (bundled locally). Orbit, zoom and pan controls. */
(function () {
  'use strict';
  window.View3D = function (el, app) {
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); }
    catch (e) {
      el.textContent = '3D view needs WebGL, which this browser has turned off. The 2D plan still works.';
      return { draw() {}, reset() {}, image: () => null };
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#ffffff');
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, 0.75));
    const sun = new THREE.DirectionalLight(0xffffff, 0.55);
    sun.position.set(8, 16, 10); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
    scene.add(sun);

    let model = new THREE.Group(), theta = 0, phi = 0.75, dist = 20;
    const target = new THREE.Vector3();
    scene.add(model);
    const materials = {};
    const mat = (color, opacity) => materials[color + opacity] || (materials[color + opacity] =
      new THREE.MeshLambertMaterial({ color, transparent: opacity < 1, opacity }));

    function add(group, w, h, d, x, y, z, color, opacity = 1) {
      if (w <= 0.005 || h <= 0.005 || d <= 0.005) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opacity));
      m.position.set(x, y, z); m.castShadow = opacity === 1; m.receiveShadow = true;
      group.add(m);
    }

    // A wall piece between positions a..b along a wall line, from height lo to hi.
    function piece(s, a, b, lo, hi, color, opacity, t) {
      const mid = (a + b) / 2, y = (lo + hi) / 2;
      if (s.axis === 'h') add(model, b - a, hi - lo, t, mid, y, s.c, color, opacity);
      else add(model, t, hi - lo, b - a, s.c, y, mid, color, opacity);
    }

    function furniture(f) {
      const t = AM.FURNITURE[f.type], g = new THREE.Group(), { w, d, h } = t, c = t.color;
      const part = (pw, ph, pd, x, y, z, col = c) => add(g, pw, ph, pd, x, y, z, col);
      const legs = (lw, ld, lh, cz = 0) => [-1, 1].forEach(i => [-1, 1].forEach(j =>
        part(0.06, lh, 0.06, i * (lw / 2 - 0.06), lh / 2, cz + j * (ld / 2 - 0.06), '#5b432f')));
      if (f.type.startsWith('bed')) {
        part(w, 0.3, d, 0, 0.15, 0, '#8a6a4f'); part(w - 0.06, 0.2, d - 0.06, 0, 0.4, 0, '#f5f3ee');
        part(w - 0.04, 0.05, d * 0.6, 0, 0.52, d * 0.18); part(w * 0.7, 0.1, 0.35, 0, 0.55, -d / 2 + 0.3, '#fff');
        part(w, 0.9, 0.08, 0, 0.45, -d / 2 + 0.04, '#8a6a4f');
      } else if (f.type === 'sofa' || f.type === 'armchair') {
        part(w, 0.42, d, 0, 0.21, 0); part(w, h - 0.42, 0.22, 0, 0.42 + (h - 0.42) / 2, -d / 2 + 0.11);
        [-1, 1].forEach(i => part(0.18, 0.2, d, i * (w / 2 - 0.09), 0.52, 0));
      } else if (f.type === 'coffee') {
        part(w, 0.07, d, 0, h, 0); legs(w, d, h);
      } else if (f.type === 'dining_set') {
        part(1.2, 0.07, 0.8, 0, h, 0); legs(1.2, 0.8, h);
        [-0.35, 0.35].forEach(x => [-1, 1].forEach(s => {
          part(0.4, 0.06, 0.4, x, 0.45, s * 0.55, '#c99a6b');
          part(0.4, 0.45, 0.05, x, 0.7, s * 0.75, '#c99a6b');
        }));
      } else if (f.type === 'desk') {
        part(w, 0.06, 0.6, 0, h, -d / 2 + 0.3); legs(w, 0.6, h, -d / 2 + 0.3);
        part(0.45, 0.06, 0.45, 0, 0.45, d / 2 - 0.25, '#444'); part(0.45, 0.45, 0.06, 0, 0.7, d / 2 - 0.05, '#444');
        part(0.5, 0.32, 0.04, 0, h + 0.22, -d / 2 + 0.15, '#222');
      } else if (f.type === 'tv') {
        part(w, h, d, 0, h / 2, 0); part(1.3, 0.75, 0.05, 0, h + 0.45, -0.08, '#111');
      } else if (f.type === 'plant') {
        part(0.28, 0.3, 0.28, 0, 0.15, 0, '#b0623f'); part(0.4, 0.55, 0.4, 0, 0.62, 0);
      } else if (f.type === 'toilet') {
        part(w, 0.42, d * 0.65, 0, 0.21, d * 0.17); part(w, 0.75, d * 0.3, 0, 0.375, -d * 0.35);
      } else {
        part(w, h, d, 0, h / 2, 0);
        if (f.type === 'stove') [-1, 1].forEach(i => part(0.18, 0.03, 0.18, i * 0.14, h + 0.02, 0, '#111'));
      }
      g.position.set(f.x, 0.03, f.y);
      g.rotation.y = -f.rot * Math.PI / 180;
      return g;
    }

    function rebuild() {
      scene.remove(model);
      model.traverse(o => o.geometry && o.geometry.dispose());
      model = new THREE.Group();
      const plan = app.plan, p = plan.plot, op = AM.openings(plan), H = app.cutaway ? 1.2 : 2.8;
      add(model, p.w + 3, 0.1, p.d + 3, p.w / 2, -0.11, p.d / 2, '#9fb58a');
      for (const r of plan.rooms) add(model, r.w, 0.08, r.h, r.x + r.w / 2, -0.01, r.y + r.h / 2, r.color);
      const eps = 0.02;
      for (const w of AM.walls(plan)) {
        const holes = op.doors.map(d => ({ ...d, lo: 0, hi: 2.1 }))
          .concat(op.windows.map(d => ({ ...d, lo: 0.9, hi: 2.1 })))
          .filter(o => o.axis === w.axis && Math.abs(o.c - w.c) < eps && o.a < w.b && o.b > w.a)
          .sort((a, b) => a.a - b.a);
        const t = AM.WALL, col = app.wallColor;
        let at = w.a - t / 2;
        for (const o of holes) {
          piece(w, at, o.a, 0, H, col, 1, t);
          piece(w, o.a, o.b, 0, Math.min(o.lo, H), col, 1, t);
          if (H > o.hi) piece(w, o.a, o.b, o.hi, H, col, 1, t);
          if (o.lo > 0) piece(w, o.a, o.b, o.lo, Math.min(o.hi, H), '#6fc3ee', 0.4, 0.04);
          at = o.b;
        }
        piece(w, at, w.b + t / 2, 0, H, col, 1, t);
      }
      for (const f of plan.furniture) model.add(furniture(f));
      scene.add(model);
    }

    function render() {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      camera.position.set(target.x + dist * Math.sin(phi) * Math.sin(theta),
        target.y + dist * Math.cos(phi), target.z + dist * Math.sin(phi) * Math.cos(theta));
      camera.lookAt(target);
      renderer.render(scene, camera);
    }

    function reset() {
      const p = app.plan.plot, aspect = (el.clientWidth || 1) / (el.clientHeight || 1);
      target.set(p.w / 2, 0, p.d / 2);
      theta = 0.35; phi = 0.72; dist = Math.max(p.w, p.d) * 1.45 / Math.min(1, aspect);
      render();
    }

    const pointers = new Map();
    const canvas = renderer.domElement;
    canvas.style.touchAction = 'none';
    function pan(dx, dy) {
      const k = dist / 700;
      target.x -= (dx * Math.cos(theta) + dy * Math.sin(theta)) * k;
      target.z -= (-dx * Math.sin(theta) + dy * Math.cos(theta)) * k;
    }
    const zoom = f => { dist = Math.max(3, Math.min(150, dist * f)); };
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('pointerdown', e => { pointers.set(e.pointerId, e); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const dx = e.clientX - prev.clientX, dy = e.clientY - prev.clientY;
      if (pointers.size === 2) {
        const other = [...pointers.values()].find(q => q.pointerId !== e.pointerId);
        const before = Math.hypot(prev.clientX - other.clientX, prev.clientY - other.clientY);
        const after = Math.hypot(e.clientX - other.clientX, e.clientY - other.clientY);
        if (after) zoom(before / after);
      } else if (e.buttons === 2 || e.shiftKey) pan(dx, dy);
      else { theta -= dx * 0.007; phi = Math.max(0.05, Math.min(1.45, phi - dy * 0.007)); }
      pointers.set(e.pointerId, e);
      render();
    });
    ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, e => pointers.delete(e.pointerId)));
    canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 0.9); render(); }, { passive: false });

    return { draw() { rebuild(); render(); }, reset, image: () => canvas.toDataURL('image/png') };
  };
})();
