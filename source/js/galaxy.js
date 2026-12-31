/* ---------- Galaxy ----------
   The Milky Way around the solar system. The Sun stays at the scene origin, so the galaxy is
   placed (and slowly turned) around it. Not to scale: a true-size galaxy would be about
   100 million times wider than Neptune's orbit.                                              */
function buildGalaxy(THREE, textures, scene) {
  const texture = textures.Galaxy;
  const WIDTH = 80000; // scene units covered by the image, about 136,000 light-years
  const TURN = .02; // radians per second
  const SUN = [.5, .6914]; // on the image, from NASA's annotated version
  const toLocal = ([u, v]) => new THREE.Vector3((u - .5) * WIDTH, 0, (v - .5) * WIDTH);

  const group = new THREE.Group();
  scene.add(group);
  const glowing = { transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false };

  /* The picture itself, lying flat */
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(WIDTH, WIDTH),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, ...glowing }));
  disc.rotation.x = -Math.PI / 2;

  /* Stars scattered where the picture is bright, which gives the flat image real depth */
  const SIZE = 320, STARS = 40000;
  const sample = document.createElement('canvas');
  sample.width = sample.height = SIZE;
  const ctx = sample.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(texture.image, 0, 0, SIZE, SIZE);
  const pixels = ctx.getImageData(0, 0, SIZE, SIZE).data;
  const position = new Float32Array(STARS * 3), color = new Float32Array(STARS * 3), tint = new THREE.Color();
  const bell = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1; // roughly bell-shaped, -1 to 1
  for (let n = 0; n < STARS;) {
    const u = Math.random(), v = Math.random();
    const i = (Math.floor(v * SIZE) * SIZE + Math.floor(u * SIZE)) * 4;
    const brightness = (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 765;
    if (Math.random() > brightness ** 1.6) continue;
    const bulge = Math.max(0, 1 - Math.hypot(u - .5, v - .5) / .1); // the centre is thicker than the disc
    position.set([(u - .5) * WIDTH, bell() * WIDTH * (.008 + .05 * bulge), (v - .5) * WIDTH], n * 3);
    tint.setRGB(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255, THREE.SRGBColorSpace)
      .multiplyScalar(.6 + Math.random() * 1.6).toArray(color, n * 3);
    n++;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  const stars = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 1.4, sizeAttenuation: false, vertexColors: true, ...glowing }));
  group.add(disc, stars);

  const sunLocal = toLocal(SUN);
  /* The path of the Sun around the centre: brightest just behind the Sun, with an arrow ahead of it */
  const ORBIT = sunLocal.length(), START = Math.atan2(-sunLocal.z, sunLocal.x); // clockwise, so the angle goes down
  const onPath = (ahead, out) => out.set(Math.cos(START - ahead), 0, -Math.sin(START - ahead)).multiplyScalar(ORBIT);
  const path = buildRibbon(THREE, { orbit: ORBIT, angle: START, speed: -1, age: Math.PI * 2, width: 2.5, color: 0xffc266, floor: .3 });
  path.mesh.material.blending = THREE.NormalBlending; // keeps its colour on the bright picture
  const arrowShape = new THREE.Shape([[1, 0], [-.7, .75], [-.3, 0], [-.7, -.75]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffc266, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false }));
  arrow.renderOrder = 1; // on top of the picture
  group.add(path.mesh, arrow);

  const places = GALAXY_PLACES.map(data => {
    const place = { data, local: toLocal(data.at), pos: new THREE.Vector3(), radius: 0, angle: 0,
      label: { ...createLabel(data.label || data.name, 'place'), above: data.above }, hole: null, detail: null };
    const kind = placeKind(data);
    if (kind !== 'Spiral arms') { // a dot marks the exact spot, even when there is no room for the name
      place.mark = createLabel('', 'mark ' + { 'Black holes': 'hole', 'Star systems': 'system', 'Nebulae': 'nebula' }[kind]);
      place.detail = kind === 'Black holes' ? buildBlackHole(THREE, data, textures) : kind === 'Nebulae' ? buildNebula(THREE, data) : buildSystem(THREE, data, textures);
      if (kind === 'Black holes') place.hole = place.detail; // only black holes can be fallen into
      place.detail.group.position.copy(place.local);
      group.add(place.detail.group);
    }
    return place;
  });

  // data, pos, radius and angle match the planets, so the camera and panel treat the galaxy the same way
  const galaxy = {
    data: GALAXY, pos: group.position, radius: WIDTH / 2, angle: 0, width: WIDTH, places,
    home: { pos: new THREE.Vector3(), radius: 0, label: createLabel('Solar System: you are here', 'here') },
    path: { pos: new THREE.Vector3(), radius: 0, label: createLabel('Sun’s path', 'path') },
    lap: Math.PI * 2 / TURN, // seconds for the Sun to go around once
    turn(dt) { // clockwise, as seen from the north side
      group.rotation.y -= TURN * dt;
      group.position.copy(sunLocal).applyEuler(group.rotation).negate(); // keeps the Sun at the origin
      for (const place of places) place.detail?.animate(dt);
      group.updateMatrixWorld();
      onPath(2.6, this.path.pos).applyMatrix4(group.matrixWorld);
      for (const place of places) {
        place.pos.copy(place.local).applyMatrix4(group.matrixWorld);
        place.angle = group.rotation.y; // lets the camera turn together with the galaxy
      }
    },
    // How close the camera is to a place: 0 far away, 1 right next to it
    closeness(place, camera) {
      const range = Math.log(camera.position.distanceTo(place.pos));
      return 1 - THREE.MathUtils.smoothstep(range, Math.log(500), Math.log(3500));
    },
    show(amount, camera, visiting) { // amount: 0 hidden, 1 fully visible. visiting: the set of places flown to or from
      let near = 0, nearest = null;
      for (const place of places) if (place.detail) {
        const close = visiting.has(place) ? this.closeness(place, camera) : 0;
        place.detail.show(close, camera);
        if (close > near) { near = close; nearest = place; }
      }
      amount = Math.max(amount, near);
      const distance = camera.position.length();
      group.visible = amount > 0;
      disc.material.opacity = .9 * amount * (1 - .95 * near); // the picture is too coarse to use as a close-up
      path.uniforms.uOpacity.value = .9 * amount * (1 - near);
      path.mesh.visible = arrow.visible = near < 1;
      arrow.material.opacity = amount * (1 - near);
      const zoom = Math.min(1, distance / WIDTH), ahead = .19 * zoom; // the arrow keeps about the same size on screen
      onPath(ahead, arrow.position);
      arrow.rotation.y = START - ahead - Math.PI / 2;
      arrow.scale.setScalar(900 * zoom);
      // Star dots keep their size on screen, so they are dimmed with distance to stop them merging into white
      stars.material.opacity = .5 * amount * Math.min(1, (WIDTH * .4 / distance) ** 1.5) * (nearest?.data.cloud ? 1 - .85 * near : 1); // and again so they do not outshine a nebula
      return { amount, near, nearest };
    }
  };
  return galaxy;
}
