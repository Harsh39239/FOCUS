/* The FOCUS disc, built as a real 3D object — no model file, no photograph.
   48 x 48 x 12 mm, 1 unit = 10 mm. The canvas is transparent, so it sits on
   the warm paper of the page. Drag to turn it, tap to lock the demo phone.
   Adapted from the BLOCK render; same technique, FOCUS finishes and wordmark. */
(function () {
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const VIEWERS = [];

  // Each finish: body colour, plus a lit lip and a shadow cut for the engraving.
  const WAYS = {
    stone: { hex: 0xDED5C6, css: "#ded5c6", lip: "#f3ede2", cut: "#ab9f8c", rough: 0.80, text: 0x8d8475 },
    clay:  { hex: 0xBB6436, css: "#bb6436", lip: "#d98c63", cut: "#7f3c1a", rough: 0.74, text: 0xf3e3d6 },
    moss:  { hex: 0x4E6A55, css: "#4e6a55", lip: "#789073", cut: "#2b4232", rough: 0.76, text: 0xe2ebe3 },
  };
  const ORDER = ["stone", "clay", "moss"];

  function drawWord(g, S, size, track, fill, dx, dy) {
    const word = "FOCUS";
    g.font = "700 " + size + 'px Arial, "Helvetica Neue", Helvetica, sans-serif';
    g.textBaseline = "middle";
    const w = word.split("").map(ch => g.measureText(ch).width);
    const total = w.reduce((a, x) => a + x, 0) + track * (word.length - 1);
    let x = (S - total) / 2 + dx;
    g.fillStyle = fill;
    word.split("").forEach((ch, i) => { g.fillText(ch, x, S / 2 + dy); x += w[i] + track; });
  }
  // Engraving reads from a shadow in the groove, a lit lip below it, and a height map.
  function logoMaps(way, THREE) {
    const S = 1024, size = 118, track = 54;
    const col = document.createElement("canvas"); col.width = col.height = S;
    const a = col.getContext("2d");
    a.fillStyle = way.css; a.fillRect(0, 0, S, S);
    drawWord(a, S, size, track, way.lip, 0, 5);
    a.globalAlpha = 0.95; drawWord(a, S, size, track, way.cut, 0, 0); a.globalAlpha = 1;
    drawWord(a, S, size, track, way.cut, 0, -2);

    const hit = document.createElement("canvas"); hit.width = hit.height = S;
    const b = hit.getContext("2d");
    b.fillStyle = "#ffffff"; b.fillRect(0, 0, S, S);
    b.filter = "blur(2px)";
    drawWord(b, S, size, track, "#000000", 0, 0);

    const map = new THREE.CanvasTexture(col), bump = new THREE.CanvasTexture(hit);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = bump.anisotropy = 8;
    return { map, bump };
  }

  function discShape(THREE, half, radius) {
    const s = new THREE.Shape(), w = half, r = radius;
    s.moveTo(-w + r, -w);
    s.lineTo(w - r, -w); s.quadraticCurveTo(w, -w, w, -w + r);
    s.lineTo(w, w - r);  s.quadraticCurveTo(w, w, w - r, w);
    s.lineTo(-w + r, w); s.quadraticCurveTo(-w, w, -w, w - r);
    s.lineTo(-w, -w + r); s.quadraticCurveTo(-w, -w, -w + r, -w);
    return s;
  }

  // A small light box so matte plastic reflects a room instead of reading as flat CG.
  let ENV = null;
  function studioEnv(renderer, THREE) {
    if (ENV) return ENV;
    const pm = new THREE.PMREMGenerator(renderer);
    const sc = new THREE.Scene();
    const panel = (w, h, x, y, z, rx, ry, c) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0); sc.add(m);
    };
    sc.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x6a665c, side: THREE.BackSide })));
    panel(26, 26, 0, 16, 0, Math.PI / 2, 0, 0xfffdf8);        // overhead softbox (warm)
    panel(18, 14, -12, 4, 10, 0, Math.PI / 4, 0xf3ece0);       // key, upper left
    panel(14, 12, 13, 2, 6, 0, -Math.PI / 3.4, 0xe6d8c4);      // warm fill, right
    panel(16, 10, 0, 3, -15, 0, 0, 0xd8cdb8);                  // rim behind
    panel(26, 26, 0, -14, 0, -Math.PI / 2, 0, 0x2a271f);       // dark floor
    ENV = pm.fromScene(sc, 0.03).texture;
    pm.dispose();
    return ENV;
  }

  let GRAIN = null;
  function grainMap(THREE) {
    if (GRAIN) return GRAIN;
    const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d"), img = g.createImageData(S, S);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 150 + (Math.random() * 28 - 14);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    GRAIN = new THREE.CanvasTexture(c);
    GRAIN.wrapS = GRAIN.wrapT = THREE.RepeatWrapping;
    GRAIN.repeat.set(5, 5);
    return GRAIN;
  }

  let GEO = null;
  function discGeometry(THREE) {
    if (GEO) return GEO;
    const bevel = 0.27;
    const body = new THREE.ExtrudeGeometry(discShape(THREE, 2.4, 1.15), {
      depth: 1.2 - bevel * 2, bevelEnabled: true, bevelThickness: bevel,
      bevelSize: bevel, bevelOffset: 0, bevelSegments: 11, curveSegments: 48, steps: 1,
    });
    body.rotateX(-Math.PI / 2); body.center();
    const pad = new THREE.ExtrudeGeometry(discShape(THREE, 2.26, 1.06), {
      depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04,
      bevelSegments: 2, curveSegments: 24, steps: 1,
    });
    pad.rotateX(-Math.PI / 2); pad.center();
    GEO = { body, pad, face: new THREE.PlaneGeometry(3.84, 3.84) };
    return GEO;
  }
  function buildDisc(THREE, shadows) {
    const g = discGeometry(THREE), grp = new THREE.Group();
    const bodyMats = ORDER.map(k => new THREE.MeshStandardMaterial({
      color: WAYS[k].hex, roughness: WAYS[k].rough - 0.12, metalness: 0,
      roughnessMap: grainMap(THREE), bumpMap: grainMap(THREE), bumpScale: 0.006, envMapIntensity: 1.05,
    }));
    const faceMats = ORDER.map(k => {
      const lm = logoMaps(WAYS[k], THREE);
      return new THREE.MeshStandardMaterial({
        color: 0xffffff, map: lm.map, roughness: WAYS[k].rough - 0.12, metalness: 0,
        roughnessMap: grainMap(THREE), bumpMap: lm.bump, bumpScale: 0.22, envMapIntensity: 1.05,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
    });
    const mBody = new THREE.Mesh(g.body, bodyMats[0]);
    mBody.castShadow = !!shadows; mBody.receiveShadow = !!shadows;
    grp.add(mBody);
    const mFace = new THREE.Mesh(g.face, faceMats[0]);
    mFace.rotation.x = -Math.PI / 2; mFace.position.y = 0.6005;
    grp.add(mFace);
    const mPad = new THREE.Mesh(g.pad, new THREE.MeshStandardMaterial({ color: 0x2b2820, roughness: 0.95, metalness: 0, roughnessMap: grainMap(THREE), envMapIntensity: 0.5 }));
    mPad.position.y = -0.585; mPad.castShadow = !!shadows;
    grp.add(mPad);
    grp.userData.setWay = i => { mBody.material = bodyMats[i]; mFace.material = faceMats[i]; };
    return grp;
  }

  function mount(host, opts) {
    const THREE = window.THREE;
    if (!host || !THREE) return null;
    opts = opts || {};
    const W = () => host.clientWidth || 340, H = () => host.clientHeight || 340;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2.5));
    renderer.setSize(W(), H(), false);
    renderer.setClearAlpha(0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = "pcanvas";
    host.append(renderer.domElement);

    const scene = new THREE.Scene();
    scene.environment = studioEnv(renderer, THREE);
    const cam = new THREE.PerspectiveCamera(30, W() / H(), 0.1, 120);
    cam.position.set(0, 0, 11.5);

    const pivot = new THREE.Group();
    const disc = buildDisc(THREE, true);
    pivot.add(disc);
    scene.add(pivot);

    scene.add(new THREE.HemisphereLight(0xf2ece0, 0x2a271f, 0.12));
    const key = new THREE.DirectionalLight(0xfff6ea, 0.60);
    key.position.set(4.5, 7.5, 4.5); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 1; key.shadow.camera.far = 40;
    key.shadow.camera.left = -7; key.shadow.camera.right = 7;
    key.shadow.camera.top = 7; key.shadow.camera.bottom = -7;
    key.shadow.radius = 6; key.shadow.bias = -0.0012;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xe8dcc8, 0.16); fill.position.set(-6, 2, 3); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.20); rim.position.set(-2, 3, -8); scene.add(rim);

    // soft contact shadow on the paper
    const ao = document.createElement("canvas"); ao.width = ao.height = 256;
    const ag = ao.getContext("2d"), rg = ag.createRadialGradient(128, 128, 6, 128, 128, 126);
    rg.addColorStop(0, "rgba(40,36,28,.42)"); rg.addColorStop(0.45, "rgba(40,36,28,.18)"); rg.addColorStop(1, "rgba(40,36,28,0)");
    ag.fillStyle = rg; ag.fillRect(0, 0, 256, 256);
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(9, 9),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ao), transparent: true, depthWrite: false }));
    contact.rotation.x = -Math.PI / 2; contact.position.y = -2.07;
    scene.add(contact);

    const REST = { x: 0.34, y: -0.46 };
    const st = { rx: REST.x - 0.5, ry: REST.y + 0.35, tx: REST.x, ty: REST.y, hx: 0, hy: 0, z: 13.5, tz: 11.2,
      drag: false, idle: 0, moved: 0, down: 0, px: 0, py: 0, vx: 0, vy: 0, lt: 0, t0: performance.now(), alive: true, pinch: 0 };

    const el = renderer.domElement;
    el.style.touchAction = "none";
    const pointers = new Map();
    if (opts.onTap) {
      el.tabIndex = 0; el.setAttribute("role", "button");
      el.setAttribute("aria-label", opts.label || "The FOCUS disc. Press to lock the demo phone.");
      el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); opts.onTap(); } });
    } else el.setAttribute("aria-hidden", "true");

    el.addEventListener("pointerdown", e => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      st.vx = st.vy = 0;
      if (pointers.size === 1) { st.drag = true; st.moved = 0; st.down = performance.now(); st.px = e.clientX; st.py = e.clientY; }
      if (pointers.size === 2) { const p = [...pointers.values()]; st.pinch = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener("pointermove", e => {
      if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2 && st.pinch) {
        const p = [...pointers.values()], d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        st.tz = Math.min(17, Math.max(6, st.tz * (st.pinch / d))); st.pinch = d; st.idle = 0; return;
      }
      if (st.drag) {
        const dx = e.clientX - st.px, dy = e.clientY - st.py;
        st.moved += Math.abs(dx) + Math.abs(dy);
        st.ty += dx * 0.0082; st.tx += dy * 0.0062;
        st.tx = Math.max(-1.56, Math.min(1.56, st.tx));
        st.vy = st.vy * 0.6 + dx * 0.0082 * 0.4;
        st.vx = st.vx * 0.6 + dy * 0.0062 * 0.4;
        st.px = e.clientX; st.py = e.clientY; st.idle = 0;
      } else if (!REDUCED) {
        const r = el.getBoundingClientRect();
        st.hy = ((e.clientX - r.left) / r.width - 0.5) * 0.3;
        st.hx = ((e.clientY - r.top) / r.height - 0.5) * 0.22;
      }
    });
    const up = () => {
      const quick = performance.now() - st.down < 420 && st.moved < 9;
      pointers.clear(); st.pinch = 0;
      if (st.drag) { st.drag = false; if (quick) { st.vx = st.vy = 0; if (opts.onTap) opts.onTap(); } }
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", () => { st.hx = st.hy = 0; });
    el.addEventListener("wheel", e => { e.preventDefault(); st.tz = Math.min(18, Math.max(6.2, st.tz + e.deltaY * 0.009)); st.idle = 0; }, { passive: false });

    let born = 0;
    const ease = (k, dt) => 1 - Math.pow(1 - k, Math.min(3, dt * 60));
    function frame(now) {
      if (!st.alive) return;
      requestAnimationFrame(frame);
      const t = (now - st.t0) / 1000;
      const dt = st.lt ? Math.min(0.05, (now - st.lt) / 1000) : 1 / 60;
      st.lt = now;
      born = Math.min(1, born + dt * 1.6);
      host.style.setProperty("--in", (born * born * (3 - 2 * born)).toFixed(3));
      if (!st.drag && (Math.abs(st.vx) > 0.00008 || Math.abs(st.vy) > 0.00008)) {
        st.ty += st.vy; st.tx = Math.max(-1.56, Math.min(1.56, st.tx + st.vx));
        const decay = Math.pow(0.935, dt * 60); st.vx *= decay; st.vy *= decay; st.idle = 0;
      } else if (!st.drag) {
        st.idle += dt;
        if (st.idle > 2.2) { const k = ease(0.018, dt); st.tx += (REST.x - st.tx) * k; st.ty += (REST.y - st.ty) * k; }
      }
      const k = ease(0.14, dt);
      st.rx += (st.tx + st.hx - st.rx) * k;
      st.ry += (st.ty + st.hy - st.ry) * k;
      st.z += (st.tz - st.z) * ease(0.11, dt);
      pivot.rotation.x = st.rx;
      pivot.rotation.y = st.ry;
      // barely-there breath, so it reads as a still product you can pick up, not a toy that wobbles
      pivot.position.y = REDUCED ? 0 : Math.sin(t * 0.5) * 0.012;
      pivot.rotation.z = 0;
      cam.position.z = st.z;
      const pr = renderer.getPixelRatio();
      if (host.clientWidth && (el.width !== Math.floor(W() * pr) || el.height !== Math.floor(H() * pr))) {
        renderer.setSize(W(), H(), false); cam.aspect = W() / H(); cam.updateProjectionMatrix();
      }
      renderer.render(scene, cam);
    }
    requestAnimationFrame(frame);

    const v = {
      setWay: i => disc.userData.setWay(i),
      pulse() { if (!REDUCED) { st.tz = 10.4; st.idle = -2; } },
      dispose() { st.alive = false; try { renderer.dispose(); } catch (e) {} try { el.remove(); } catch (e) {} },
    };
    VIEWERS.push(v);
    el.addEventListener("dblclick", () => { st.tx = REST.x; st.ty = REST.y; st.tz = 11.5; st.vx = st.vy = 0; st.idle = -4; });
    return v;
  }

  window.FOCUSDISC = { mount, ORDER };
})();
