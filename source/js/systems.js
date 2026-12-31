/* ---------- Other star systems ----------
   Returns the same kind of object as buildBlackHole: { group, labels, minDistance, blocker, animate, show }.
   The planets are lit by the scene's one lamp, which app.js moves here during a visit.                    */
// The Sun's surface, recoloured for a star of another temperature. tints: [blend mode, colour], applied in order
function starSurface(THREE, textures, tints) {
  const skin = document.createElement('canvas');
  skin.width = 1024; skin.height = 512;
  const paint = skin.getContext('2d');
  paint.drawImage(textures.Sun.image, 0, 0, 1024, 512);
  for (const [mode, color] of tints) {
    paint.globalCompositeOperation = mode; paint.fillStyle = color; paint.fillRect(0, 0, 1024, 512);
  }
  const map = new THREE.CanvasTexture(skin);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function buildSystem(THREE, place, textures) {
  const group = new THREE.Group(), glow = softGlow(THREE), labels = [], movers = [], faders = [];
  const ball = new THREE.SphereGeometry(1, 48, 32);
  const fade = (material, full) => { faders.push([material, full]); return material; };
  const label = (source, name, radius) => labels.push({ source, pos: new THREE.Vector3(), radius, label: createLabel(name, 'moon') });
  function circle(radius, parent) {
    const path = new THREE.BufferGeometry().setFromPoints(new THREE.Path().absarc(0, 0, radius, 0, Math.PI * 2).getPoints(160));
    path.rotateX(Math.PI / 2);
    parent.add(new THREE.Line(path, fade(new THREE.LineBasicMaterial({ color: 0x9fb0d0, transparent: true, depthWrite: false }), .24)));
  }

  const stars = place.stars.map(({ name, size, color, at }) => {
    const holder = new THREE.Group();
    const star = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ map: starSurface(THREE, textures, color ? [['color', color], ['soft-light', color]] : []) }));
    star.scale.setScalar(size);
    const halo = new THREE.Sprite(fade(new THREE.SpriteMaterial({ map: glow, color: color || '#ffc070', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), .9));
    halo.scale.setScalar(size * 6);
    holder.add(star, halo);
    if (at) holder.position.set(...at);
    group.add(holder);
    movers.push(dt => { star.rotation.y += dt * .12; });
    label(holder, name, size);
    return holder;
  });

  if (place.pair) { // both stars circle their shared centre of mass
    const { distance: a, stretch: e, period } = place.pair, b = a * Math.sqrt(1 - e * e);
    let mean = 1.6;
    movers.push(dt => {
      mean += dt * Math.PI * 2 / period;
      const E = solveKepler(mean, e), x = a * (Math.cos(E) - e), z = -b * Math.sin(E);
      place.stars.forEach((star, i) => { if (star.share) stars[i].position.set(x * star.share, 0, z * star.share); });
    });
    for (const { share } of place.stars) if (share) {
      const path = new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(-a * e * share, 0, a * Math.abs(share), b * Math.abs(share)).getPoints(160));
      path.rotateX(-Math.PI / 2);
      group.add(new THREE.Line(path, fade(new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, depthWrite: false }), .2)));
    }
  }

  if (place.zone) { // where liquid water might be possible
    const zone = new THREE.Mesh(new THREE.RingGeometry(...place.zone, 128), fade(new THREE.MeshBasicMaterial({ color: 0x46c98a, transparent: true, side: THREE.DoubleSide, depthWrite: false }), .13));
    zone.rotation.x = -Math.PI / 2;
    group.add(zone);
  }

  const shortest = Math.min(...place.planets.map(planet => planet[3]));
  place.planets.forEach(([name, radius, orbit, period, texture, tint, , owner], i) => {
    // The lamp sits in the middle of the system, so planets of an outlying star are drawn without shading
    const Material = owner === undefined ? THREE.MeshStandardMaterial : THREE.MeshBasicMaterial;
    const planet = new THREE.Mesh(ball, new Material({ map: textures[texture], color: tint }));
    if (planet.material.roughness) planet.material.roughness = .95;
    planet.scale.setScalar(radius);
    const parent = stars[owner] || group;
    circle(orbit, parent);
    parent.add(planet);
    let angle = i * 2.4 + .6;
    movers.push(dt => {
      angle += dt * .75 * Math.sqrt(shortest / period);
      planet.position.set(Math.cos(angle) * orbit, 0, -Math.sin(angle) * orbit);
      planet.rotation.y += dt * .5;
    });
    label(planet, name, radius);
  });

  return {
    group, labels, minDistance: place.stars[0].size * (place.pair ? 4 : 2.2), blocker: place.pair ? 0 : place.stars[0].size,
    animate(dt) { if (group.visible) for (const move of movers) move(dt); },
    show(amount) {
      group.visible = amount > 0;
      if (!group.visible) return;
      group.updateWorldMatrix(true, true);
      for (const [material, full] of faders) material.opacity = full * amount;
      for (const item of labels) item.pos.setFromMatrixPosition(item.source.matrixWorld);
    }
  };
}
