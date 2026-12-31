function createLabel(text, className) {
  const el = document.createElement('span');
  el.textContent = text; el.className = className;
  document.getElementById('labels').append(el);
  const width = el.offsetWidth; // measured before hiding, because hidden elements have no width
  el.hidden = true;
  return { el, width };
}

/* ---------- Scene ----------
   Builds the Sun, planets, moons, rings, orbits, asteroid belt and stars.
   Returns the objects that app.js animates.                               */
function buildScene(THREE, textures) {
  const scene = new THREE.Scene(), solar = new THREE.Group(); // solar: everything hidden at galaxy scale
  scene.add(solar);
  scene.add(new THREE.AmbientLight(0xffffff, .4));
  const lamp = new THREE.PointLight(0xfff4e0, 3.2, 0, 0); // no falloff, so the outer planets stay visible
  scene.add(lamp);

  /* Stars and asteroid belt */
  function points(parent, count, size, color, place) {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) pos.set(place(), i * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mesh = new THREE.Points(geometry, new THREE.PointsMaterial({ size, color, sizeAttenuation: false, transparent: true, depthWrite: false }));
    parent.add(mesh);
    return mesh;
  }
  const onSphere = r => () => {
    const y = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, c = Math.sqrt(1 - y * y);
    return [Math.cos(a) * c * r, y * r, Math.sin(a) * c * r];
  };
  const sky = new THREE.Group(); // follows the camera, so the background stars are never left behind
  scene.add(sky);
  points(sky, 3500, 1.1, 0x8d95a8, onSphere(1400));
  points(sky, 500, 2, 0xe6ebf7, onSphere(1400));
  const belt = points(solar, 1800, 1.2, 0x8a7d6c, () => {
    const a = Math.random() * Math.PI * 2, r = 31 + Math.random() * 2.8;
    return [Math.cos(a) * r, (Math.random() - .5) * .8, Math.sin(a) * r];
  });

  /* Building blocks */
  function orbitLine(radius, opacity) {
    const geometry = new THREE.BufferGeometry().setFromPoints(new THREE.Path().absarc(0, 0, radius, 0, Math.PI * 2).getPoints(256));
    geometry.rotateX(Math.PI / 2);
    return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: 0x9fb0d0, transparent: true, opacity, depthWrite: false }));
  }
  function ring(inner, outer, map) { // the image runs from the inner edge (left) to the outer edge (right)
    const geometry = new THREE.RingGeometry(inner, outer, 160, 1), pos = geometry.attributes.position, uv = geometry.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - inner) / (outer - inner), .5);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }
  function uranusRingTexture() { // no photo map exists for these faint rings, so they are drawn
    const strip = document.createElement('canvas');
    strip.width = 512; strip.height = 1;
    const ctx = strip.getContext('2d');
    for (const [start, size, alpha] of [[60, 5, .22], [150, 5, .2], [215, 6, .25], [310, 5, .2], [390, 6, .25], [485, 20, .5]]) {
      ctx.fillStyle = `rgba(190,215,220,${alpha})`;
      ctx.fillRect(start, 0, size, 1);
    }
    const map = new THREE.CanvasTexture(strip);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }
  /* Sun, planets and moons */
  const sphere = new THREE.SphereGeometry(1, 96, 64), smallSphere = new THREE.SphereGeometry(1, 40, 28);
  const bodies = BODIES.map((data, index) => {
    // system: moves along the orbit > tilted: axial tilt, holds rings and moons > mesh: spins
    const system = new THREE.Group(), tilted = new THREE.Group();
    const map = textures[data.name];
    const mesh = new THREE.Mesh(sphere, data.name === 'Sun'
      ? new THREE.MeshBasicMaterial({ map })
      : new THREE.MeshStandardMaterial({ map, roughness: .9 }));
    mesh.scale.setScalar(data.radius);
    tilted.rotation.z = -data.tilt * Math.PI / 180;
    tilted.add(mesh); system.add(tilted); solar.add(system);

    const body = { data, system, mesh, pos: system.position, radius: data.radius, clouds: null,
      angle: index * 2.4, // golden-angle spacing spreads the planets around the Sun
      orbitSpeed: data.year ? .2 * Math.sqrt(365.25 / data.year) : 0,
      spinSpeed: .5 * Math.pow(24 / data.day, .4),
      label: createLabel(data.name, 'planet') };
    if (data.orbit) solar.add(orbitLine(data.orbit, .22));

    if (data.name === 'Earth') {
      body.clouds = new THREE.Mesh(sphere, new THREE.MeshStandardMaterial({
        alphaMap: textures.EarthClouds, transparent: true, opacity: .85, depthWrite: false, roughness: 1 }));
      body.clouds.scale.setScalar(data.radius * 1.012);
      tilted.add(body.clouds);
    }
    if (data.name === 'Saturn') tilted.add(ring(data.radius * 1.24, data.radius * 2.33, textures.SaturnRing));
    if (data.name === 'Uranus') tilted.add(ring(data.radius * 1.6, data.radius * 2, uranusRingTexture()));

    body.moons = data.moons.map(([name, radius, distance, period, color], i) => {
      const plane = new THREE.Group(), r = distance * data.radius;
      // Our Moon follows Earth's orbital plane; the others follow their planet's equator
      if (name === 'Moon') { plane.rotation.x = .09; system.add(plane); } else tilted.add(plane);
      // Only our Moon has its own image; the others reuse it, tinted with their real colour
      const material = new THREE.MeshStandardMaterial({ map: textures.Moon, roughness: 1 });
      if (name !== 'Moon') material.color.set(color).multiplyScalar(1.6);
      const moon = new THREE.Mesh(smallSphere, material);
      moon.scale.setScalar(radius);
      const line = orbitLine(r, .16);
      plane.add(moon, line);
      return { mesh: moon, line, r, radius, angle: i * 2.4 + 1, speed: Math.sign(period) / Math.sqrt(Math.abs(period)), pos: new THREE.Vector3(), label: createLabel(name, 'moon') };
    });
    return body;
  });

  /* Sun glow */
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = glowCanvas.height = 256;
  const glowCtx = glowCanvas.getContext('2d'), gradient = glowCtx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(255,190,90,1)'); gradient.addColorStop(.35, 'rgba(255,150,50,.5)');
  gradient.addColorStop(.6, 'rgba(255,120,30,.12)'); gradient.addColorStop(1, 'rgba(255,110,20,0)');
  glowCtx.fillStyle = gradient; glowCtx.fillRect(0, 0, 256, 256);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCanvas), blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(26);
  solar.add(glow);

  return { scene, solar, sky, belt, bodies, lamp };
}
