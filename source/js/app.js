const $ = id => document.getElementById(id);

async function start() {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Setup ---------- */
  const { scene, belt, bodies } = buildScene(THREE, await loadTextures(THREE));
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement;
  document.body.prepend(canvas);
  const camera = new THREE.PerspectiveCamera(45, 1, .05, 3000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.enablePan = false;

  /* ---------- Simulation ---------- */
  function simulate(dt) {
    for (const b of bodies) {
      b.angle += b.orbitSpeed * dt;
      b.pos.set(Math.cos(b.angle) * b.data.orbit, 0, -Math.sin(b.angle) * b.data.orbit);
      b.mesh.rotation.y += b.spinSpeed * dt;
      if (b.clouds) b.clouds.rotation.y += b.spinSpeed * 1.15 * dt;
      for (const m of b.moons) {
        m.angle += m.speed * dt;
        m.mesh.position.set(Math.cos(m.angle) * m.r, 0, -Math.sin(m.angle) * m.r);
        m.mesh.rotation.y = m.angle + Math.PI; // tidally locked: the near side faces the planet
      }
    }
    belt.rotation.y += .07 * dt;
    scene.updateMatrixWorld();
    for (const b of bodies) for (const m of b.moons) m.pos.setFromMatrixPosition(m.mesh.matrixWorld);
  }

  /* ---------- Camera ---------- */
  const UP = new THREE.Vector3(0, 1, 0), ORIGIN = new THREE.Vector3();
  let focus = null, flight = null, shiftX = 0, shiftY = 0, lastAngle = 0, width = 1, height = 1;
  const narrow = () => width <= 760;
  const freeAspect = () => focus && !narrow() ? (width - 380) / height : focus ? width / (height * .54) : width / height;

  function viewOffset(body) { // where the camera should sit, relative to what it looks at
    const fit = Math.max(1, 1.25 / freeAspect());
    if (!body) return new THREE.Vector3(0, 125, 235).multiplyScalar(Math.max(1, 1.75 / freeAspect()));
    const distance = body.radius * (body.data.name === 'Saturn' ? 7 : 5.6) * fit * (narrow() ? 1.5 : 1);
    if (!body.data.orbit) return new THREE.Vector3(0, .3, 1).setLength(distance);
    // Sunlit side, turned a little so the night edge is visible
    return body.pos.clone().negate().normalize().applyAxisAngle(UP, .75).setY(.32).setLength(distance);
  }
  function flyTo(body) {
    if (body === focus && !flight) return;
    focus = body;
    lastAngle = body ? body.angle : 0;
    controls.enabled = false;
    flight = { t: 0, position: camera.position.clone(), target: controls.target.clone() };
    showDetails(body);
  }
  function updateCamera(dt) {
    const center = focus ? focus.pos : ORIGIN;
    if (flight) {
      flight.t = reducedMotion ? 1 : Math.min(1, flight.t + dt / 1.9);
      const t = flight.t, e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      // Recomputed every frame because the planet keeps moving during the flight
      camera.position.lerpVectors(flight.position, viewOffset(focus).add(center), e);
      controls.target.lerpVectors(flight.target, center, Math.min(1, e * 1.4));
      camera.lookAt(controls.target);
      if (t === 1) {
        flight = null;
        lastAngle = focus ? focus.angle : 0;
        controls.minDistance = focus ? focus.radius * 1.7 : 12;
        controls.maxDistance = focus ? focus.radius * 22 : 700;
        controls.enabled = true;
      }
    } else {
      if (focus) { // follow the planet, turning with its orbit so the lit side stays in view
        const offset = camera.position.clone().sub(controls.target).applyAxisAngle(UP, focus.angle - lastAngle);
        lastAngle = focus.angle;
        controls.target.copy(center);
        camera.position.copy(center).add(offset);
      }
      controls.update();
    }
    // Slide the picture so the planet is centred in the space beside the panel
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 4);
    shiftX += ((focus && !narrow() ? 190 : 0) - shiftX) * k;
    shiftY += ((focus && narrow() ? height * .23 : 0) - shiftY) * k;
    camera.setViewOffset(width, height, -shiftX, shiftY, width, height);
    camera.updateMatrixWorld();
  }
  function resize() {
    width = innerWidth; height = innerHeight;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  /* ---------- Labels and picking ---------- */
  const v = new THREE.Vector3(), toBody = new THREE.Vector3();
  function project(pos, radius) {
    const depth = v.copy(pos).applyMatrix4(camera.matrixWorldInverse).z * -1;
    if (depth < .1) return null;
    v.applyMatrix4(camera.projectionMatrix);
    return { x: (v.x + 1) / 2 * width, y: (1 - v.y) / 2 * height, depth, r: radius / depth * height / 2 / Math.tan(camera.fov * Math.PI / 360) };
  }
  function hiddenBehind(pos, body) {
    toBody.copy(pos).sub(camera.position);
    const length = toBody.length(), along = v.copy(body.pos).sub(camera.position).dot(toBody) / length;
    return along > 0 && along < length && v.lengthSq() - along * along < body.radius ** 2;
  }
  function placeLabel(item, visible) {
    const p = visible && project(item.pos, item.radius);
    item.label.el.hidden = !p;
    if (p) item.label.el.style.transform = `translate(${Math.round(p.x - item.label.width / 2)}px, ${Math.round(p.y + p.r + 5)}px)`;
  }
  function updateLabels() {
    for (const b of bodies) {
      placeLabel(b, !focus && !(b !== bodies[0] && hiddenBehind(b.pos, bodies[0])));
      for (const m of b.moons) {
        m.line.visible = b === focus;
        placeLabel(m, b === focus && !flight && !hiddenBehind(m.pos, b));
      }
    }
  }
  function pick(x, y) {
    let best = null, bestDepth = Infinity;
    const test = (item, body, slack) => {
      const p = project(item.pos, item.radius);
      if (p && p.depth < bestDepth && Math.hypot(p.x - x, p.y - y) <= Math.max(p.r, slack)) { best = body; bestDepth = p.depth; }
    };
    for (const b of bodies) {
      test(b, b, 14); // generous target for small, distant planets
      for (const m of b.moons) test(m, b, 0); // clicking a moon opens its planet
    }
    return best;
  }

  /* ---------- Interface ---------- */
  function showDetails(body) {
    document.body.classList.toggle('focused', !!body);
    for (const button of $('nav').children) button.setAttribute('aria-pressed', button.textContent === body?.data.name);
    if (!body) return;
    const { name, type, desc, facts, moons } = body.data;
    $('name').textContent = name; $('type').textContent = type; $('desc').textContent = desc;
    $('facts').replaceChildren(...Object.entries(facts).map(([key, value]) => {
      const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = key; dd.textContent = value; row.append(dt, dd);
      return row;
    }));
    $('moonSection').hidden = name === 'Sun';
    $('moonTitle').textContent = !moons.length ? 'No moons' : moons.length === 1 ? 'Moon' : 'Moons shown here';
    $('moons').replaceChildren(...moons.map(([moon, , , period, , note]) => {
      const li = document.createElement('li'), small = document.createElement('small');
      small.textContent = `${note}. Orbit: ${Math.abs(period)} days`;
      li.append(moon, small);
      return li;
    }));
    $('panel').scrollTop = 0;
  }
  for (const body of bodies) {
    const button = document.createElement('button');
    button.textContent = body.data.name;
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => flyTo(body);
    $('nav').append(button);
  }
  $('back').onclick = () => flyTo(null);
  addEventListener('keydown', e => { if (e.key === 'Escape' && focus) flyTo(null); });

  let down = null;
  canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY] : null; });
  canvas.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { // a click, not a drag
      const body = pick(e.clientX, e.clientY);
      if (body) flyTo(body);
    }
    down = null;
  });
  canvas.addEventListener('pointermove', e => { if (!e.buttons) canvas.classList.toggle('hit', !!pick(e.clientX, e.clientY)); });

  let paused = false, speed = 1;
  $('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? 'Play' : 'Pause'; };
  $('speed').oninput = e => { speed = +e.target.value; $('speedOut').textContent = speed + '×'; };

  /* ---------- Run ---------- */
  addEventListener('resize', () => { resize(); if (!focus && !flight) camera.position.setLength(viewOffset(null).length()); });
  resize();
  simulate(0);
  camera.position.copy(viewOffset(null));
  controls.minDistance = 12; controls.maxDistance = 700;
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); // capped so a background tab does not jump
    last = now;
    simulate(paused ? 0 : dt * speed);
    updateCamera(dt);
    updateLabels();
    renderer.render(scene, camera);
  });
  $('status').hidden = true;
}

start().catch(error => {
  console.error(error);
  $('status').textContent = 'The 3D view could not start. Check your internet connection (Three.js loads from a CDN), that the js and textures folders are next to index.html, and that WebGL is enabled, then reload.';
});
