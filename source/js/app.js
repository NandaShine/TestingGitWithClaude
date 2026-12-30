const $ = id => document.getElementById(id);

async function start() {
  const THREE = await import('three');
  const { OrbitControls } = await import('three/addons/controls/OrbitControls.js');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Setup ---------- */
  const textures = await loadTextures(THREE);
  const { scene, solar, sky, belt, bodies } = buildScene(THREE, textures);
  const galaxy = buildGalaxy(THREE, textures, scene);
  const inside = buildInside(THREE, scene);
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
    galaxy.turn(dt);
    inside.animate(dt);
    scene.updateMatrixWorld();
    for (const b of bodies) for (const m of b.moons) m.pos.setFromMatrixPosition(m.mesh.matrixWorld);
  }

  /* ---------- Camera ---------- */
  const UP = new THREE.Vector3(0, 1, 0), ORIGIN = new THREE.Vector3();
  let focus = null, flight = null, shiftX = 0, shiftY = 0, lastAngle = 0, width = 1, height = 1;
  let galaxyView = 0, holeView = 0; // galaxyView: 0 among the planets, 1 at galaxy scale. holeView: 1 beside a black hole
  let visiting = null; // the last place flown to, kept until the flight away from it has ended
  let fall = null, insideView = 0; // fall: set while falling into, or inside, a black hole. insideView: 1 when inside
  const look = { x: 0, y: 0 }; // inside, the view leans towards the pointer
  const horizon = place => place.data.reach / BLACK_HOLE_REACH;
  const isPlace = body => galaxy.places.includes(body);
  const FAR_OUT = 2500; // beyond this distance from the Sun, flights use the galaxy-scale path
  const HOME_LIMITS = [12, galaxy.width * 2];
  const narrow = () => width <= 760;
  const freeAspect = () => focus && !narrow() ? (width - 380) / height : focus ? width / (height * .54) : width / height;

  function viewOffset(body) { // where the camera should sit, relative to what it looks at
    const fit = Math.max(1, 1.25 / freeAspect());
    if (!body) return new THREE.Vector3(0, 125, 235).multiplyScalar(Math.max(1, 1.75 / freeAspect()));
    if (body === galaxy) return new THREE.Vector3(0, .82, .57).setLength(galaxy.width * 1.12 * fit);
    if (isPlace(body)) return body.hole ? new THREE.Vector3(0, .2, 1).setLength(body.data.view * fit)
      : new THREE.Vector3(0, .75, .66).setLength(body.data.view * fit);
    const distance = body.radius * (body.data.name === 'Saturn' ? 7 : 5.6) * fit * (narrow() ? 1.5 : 1);
    if (!body.data.orbit) return new THREE.Vector3(0, .3, 1).setLength(distance);
    // Sunlit side, turned a little so the night edge is visible
    return body.pos.clone().negate().normalize().applyAxisAngle(UP, .75).setY(.32).setLength(distance);
  }
  function flyTo(body) {
    if (body && body === focus && !flight && !fall) return;
    fall = null;
    focus = body;
    if (isPlace(body)) visiting = body;
    lastAngle = body ? body.angle : 0;
    controls.enabled = false;
    flight = { t: 0, position: camera.position.clone(), target: controls.target.clone(),
      far: body === galaxy || isPlace(body) || camera.position.length() > FAR_OUT };
    showDetails(body);
  }
  function fallIn() {
    if (!focus?.hole || fall) return;
    const offset = camera.position.clone().sub(focus.pos);
    flight = null;
    controls.enabled = false;
    look.x = look.y = 0;
    inside.colors(focus.data);
    fall = { t: 0, offset, seconds: 1.5 + 1.7 * Math.max(0, Math.log(offset.length() / horizon(focus))), arrived: false };
    $('enter').hidden = true;
  }
  function updateFall(dt) { // spirals down to just past the event horizon
    fall.t = reducedMotion ? 1 : Math.min(1, fall.t + dt / fall.seconds);
    const start = fall.offset.length(), e = fall.t ** 1.5;
    camera.position.copy(fall.offset).applyAxisAngle(UP, e * 1.5).setLength(start * (.9 * horizon(focus) / start) ** e).add(focus.pos);
    controls.target.copy(focus.pos);
    camera.lookAt(focus.pos);
    if (fall.t === 1 && !fall.arrived) {
      fall.arrived = true;
      showDetails(focus, focus.data.inside);
    }
  }
  // Between planets and galaxy the distance changes by a factor of hundreds, so it is
  // interpolated logarithmically: every moment of the flight zooms by the same proportion
  function flyFar(offset, center, e) {
    const from = flight.position.clone().sub(flight.target), d0 = from.length(), d1 = offset.length();
    const across = flight.target.distanceTo(center);
    if (across > 2 * Math.max(d0, d1)) { // a long way sideways: rise, cross over, then descend
      const rise = Math.log(.8 * across / Math.sqrt(d0 * d1));
      const d = d0 * (d1 / d0) ** e * Math.exp(rise * Math.sin(Math.PI * e));
      controls.target.lerpVectors(flight.target, center, THREE.MathUtils.smoothstep(e, .2, .8));
      camera.position.copy(from.normalize().lerp(offset.normalize(), e).setLength(d)).add(controls.target);
      return;
    }
    const d = d0 * (d1 / d0) ** e;
    const shift = Math.abs(Math.log(d1 / d0)) < .2 ? e : (d - d0) / (d1 - d0);
    controls.target.lerpVectors(flight.target, center, shift);
    camera.position.copy(from.normalize().lerp(offset.normalize(), e).setLength(d)).add(controls.target);
  }
  function updateCamera(dt) {
    const center = focus ? focus.pos : ORIGIN;
    if (fall) updateFall(dt);
    else if (flight) {
      flight.t = reducedMotion ? 1 : Math.min(1, flight.t + dt / (flight.far ? 4.5 : 1.9));
      const t = flight.t, e = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      // Recomputed every frame because the planet keeps moving during the flight
      if (flight.far) flyFar(viewOffset(focus), center, e);
      else {
        camera.position.lerpVectors(flight.position, viewOffset(focus).add(center), e);
        controls.target.lerpVectors(flight.target, center, Math.min(1, e * 1.4));
      }
      camera.lookAt(controls.target);
      if (t === 1) {
        flight = null;
        if (!isPlace(focus)) visiting = null;
        lastAngle = focus ? focus.angle : 0;
        [controls.minDistance, controls.maxDistance] = !focus ? HOME_LIMITS
          : isPlace(focus) ? [focus.hole ? horizon(focus) * 1.5 : 6000, galaxy.width]
          : focus === galaxy ? [galaxy.width * .03, galaxy.width * 2] : [focus.radius * 1.7, focus.radius * 22];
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
      // Scrolling right up to a black hole pulls you in
      if (focus?.hole && camera.position.distanceTo(center) < horizon(focus) * 3) fallIn();
    }
    updateScale();
    // Slide the picture so the planet is centred in the space beside the panel
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt * 4);
    shiftX += ((focus && !narrow() ? 190 : 0) - shiftX) * k;
    shiftY += ((focus && narrow() ? height * .23 : 0) - shiftY) * k;
    const fade = dt / (reducedMotion ? .3 : 1.2);
    insideView = Math.min(1, Math.max(0, insideView + (fall?.arrived ? fade : -fade)));
    inside.show(insideView, width / height, shiftX * 2 / width + look.x, shiftY * 2 / height + look.y);
    if (insideView === 1) visiting.hole.group.visible = false; // fully covered, so not worth drawing
    camera.setViewOffset(width, height, -shiftX, shiftY, width, height);
    camera.updateMatrixWorld();
  }
  function updateScale() { // cross-fades between the solar system and the galaxy
    const fromSun = camera.position.length();
    galaxyView = THREE.MathUtils.smoothstep(Math.log(fromSun), Math.log(1500), Math.log(12000));
    ({ amount: galaxyView, near: holeView } = galaxy.show(galaxyView, camera, visiting));
    solar.visible = galaxyView < 1;
    sky.position.copy(camera.position);
    for (const stars of sky.children) stars.material.opacity = 1 - .65 * galaxyView;
    controls.zoomSpeed = camera.position.distanceTo(controls.target) > 500 ? 4 : focus?.hole ? 2 : 1; // empty space goes by faster
    const nearest = Math.min(fromSun, camera.position.distanceTo(controls.target));
    camera.near = Math.max(.05, nearest * .001);
    camera.far = Math.max(3000, fromSun * 4 + galaxy.width);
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
    if (p) item.label.el.style.transform = `translate(${Math.round(p.x - item.label.width / 2)}px, ${Math.round(item.label.above ? p.y - 26 : p.y + p.r + 5)}px)`;
  }
  const homeShown = () => galaxyView > .5 && holeView < .05;
  const placesShown = () => galaxyView === 1 && holeView < .05 && !flight && camera.position.length() < galaxy.width * 1.7;
  function updateLabels() {
    for (const b of bodies) {
      placeLabel(b, !focus && galaxyView < .1 && !(b !== bodies[0] && hiddenBehind(b.pos, bodies[0])));
      for (const m of b.moons) {
        m.line.visible = b === focus;
        placeLabel(m, b === focus && !flight && !hiddenBehind(m.pos, b));
      }
    }
    placeLabel(galaxy.home, homeShown());
    for (const place of galaxy.places) {
      placeLabel(place, placesShown());
      for (const item of place.hole?.labels || []) placeLabel(item, place === focus && !flight && !fall && holeView > .9 && !(hiddenBehind(item.pos, { pos: place.pos, radius: place.data.reach * .28 })));
    }
  }
  const HOLE = {}; // picked when the black hole being visited is clicked
  const HOME = {}; // picked when the Sun's marker in the galaxy is clicked
  function pick(x, y) {
    if (focus?.hole && holeView > .5) {
      const p = !fall && !flight && project(focus.pos, focus.data.reach * .5);
      return p && Math.hypot(p.x - x, p.y - y) < p.r ? HOLE : null;
    }
    if (galaxyView > .5) {
      let best = null, bestDistance = Infinity;
      const test = (item, result) => { // the point itself, or anywhere on its label
        const p = project(item.pos, 0);
        if (!p) return;
        const middle = p.y + (item.label.above ? -16 : item === galaxy.home ? 23 : 15);
        const onLabel = Math.abs(p.x - x) < item.label.width / 2 + 3 && Math.abs(middle - y) < 13;
        const distance = Math.min(Math.hypot(p.x - x, p.y - y), onLabel ? Math.abs(middle - y) : Infinity);
        if (distance < 16 && distance < bestDistance) { best = result; bestDistance = distance; }
      };
      if (homeShown()) test(galaxy.home, HOME);
      if (placesShown()) for (const place of galaxy.places) test(place, place);
      return best;
    }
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
  function showDetails(body, data = body?.data) { // data: different text for the same body, used inside black holes
    document.body.classList.toggle('focused', !!body);
    for (const button of $('nav').children) button.setAttribute('aria-pressed', button.textContent === (isPlace(body) ? galaxy : body)?.data.name);
    $('back').textContent = isPlace(body) ? '← Back to Milky Way' : '← Back to solar system';
    if (!body) return;
    const { name, type, desc, facts, moons, image } = data;
    const isInside = isPlace(body) && data === body.data.inside;
    if (isInside) $('back').textContent = '← Back outside';
    $('enter').hidden = !body.hole;
    $('enter').textContent = isInside ? 'Leave the black hole' : 'Fall into the black hole';
    $('photo').hidden = !image;
    if (image) { $('photoImage').src = image.src; $('photoImage').alt = image.alt; $('photoCaption').textContent = image.caption; }
    $('name').textContent = name; $('type').textContent = type; $('desc').textContent = desc;
    $('facts').replaceChildren(...Object.entries(facts).map(([key, value]) => {
      const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = key; dd.textContent = value; row.append(dt, dd);
      return row;
    }));
    // The list below the facts: moons for a planet, places to visit for the galaxy, sights for a place
    let title = '', items = [];
    if (body === galaxy) {
      title = 'Places to visit';
      items = galaxy.places.map(place => [place.data.name, place.data.type, place]);
    } else if (isPlace(body)) {
      title = data.sightsTitle;
      items = data.sights;
    } else if (body.data.orbit) {
      title = !moons.length ? 'No moons' : moons.length === 1 ? 'Moon' : 'Moons shown here';
      items = moons.map(([moon, , , period, , note]) => [moon, `${note}. Orbit: ${Math.abs(period)} days`]);
    }
    $('listSection').hidden = !title;
    $('listTitle').textContent = title || '';
    $('list').replaceChildren(...items.map(([heading, note, place]) => {
      const li = document.createElement('li'), small = document.createElement('small'), top = document.createElement(place ? 'button' : 'span');
      top.textContent = heading; small.textContent = note;
      if (place) top.onclick = () => flyTo(place);
      li.append(top, small);
      return li;
    }));
    $('panel').scrollTop = 0;
  }
  for (const body of [...bodies, galaxy]) {
    const button = document.createElement('button');
    button.textContent = body.data.name;
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => flyTo(body);
    $('nav').append(button);
  }
  const goBack = () => flyTo(fall ? focus : isPlace(focus) ? galaxy : null); // from inside, first back outside
  $('enter').onclick = () => fall ? goBack() : fallIn();
  $('back').onclick = goBack;
  addEventListener('keydown', e => { if (e.key === 'Escape' && (focus || galaxyView)) goBack(); });

  let down = null;
  canvas.addEventListener('pointerdown', e => { down = e.isPrimary ? [e.clientX, e.clientY] : null; });
  canvas.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) { // a click, not a drag
      const body = pick(e.clientX, e.clientY);
      if (body === HOLE) fallIn();
      else if (body) flyTo(body === HOME ? null : body);
    }
    down = null;
  });
  canvas.addEventListener('pointermove', e => {
    if (fall?.arrived) {
      look.x = (.5 - e.clientX / width) * .5;
      look.y = (e.clientY / height - .5) * .5;
    }
    if (!e.buttons) canvas.classList.toggle('hit', !!pick(e.clientX, e.clientY));
  });

  let paused = false, speed = 1;
  $('pause').onclick = () => { paused = !paused; $('pause').textContent = paused ? 'Play' : 'Pause'; };
  $('speed').oninput = e => { speed = +e.target.value; $('speedOut').textContent = speed + '×'; };

  /* ---------- Run ---------- */
  addEventListener('resize', () => { resize(); if (!focus && !flight && !galaxyView) camera.position.setLength(viewOffset(null).length()); });
  resize();
  simulate(0);
  camera.position.copy(viewOffset(null));
  [controls.minDistance, controls.maxDistance] = HOME_LIMITS;
  // Black holes are heavy to draw: on slower graphics cards, lower the resolution until it runs smoothly
  const fullRatio = renderer.getPixelRatio();
  let ratio = fullRatio, holeRatio = fullRatio, times = [];
  function adaptQuality(seconds) {
    if (holeView > 0) {
      times.push(seconds);
      if (times.length === 8) {
        const usual = times.sort((x, y) => x - y)[4]; // the middle value ignores single hiccups
        if (usual > .036) holeRatio = Math.max(.4, holeRatio * Math.max(.6, Math.sqrt(.028 / usual)));
        times = [];
      }
    } else times = [];
    const wanted = holeView > 0 ? holeRatio : fullRatio; // the setting is remembered for the next visit
    if (wanted !== ratio) renderer.setPixelRatio(ratio = wanted);
  }
  let last = performance.now();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); // capped so a background tab does not jump
    last = now;
    adaptQuality(dt);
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
