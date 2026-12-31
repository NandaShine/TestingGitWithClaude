// Position on a stretched orbit (Kepler's equation): returns the angle E for a given moment
function solveKepler(mean, e) {
  mean = Math.atan2(Math.sin(mean), Math.cos(mean));
  let E = mean + e * Math.sin(mean);
  for (let i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - mean) / (1 - e * Math.cos(E));
  return E;
}
function softGlow(THREE) { // white, so each sprite can tint it
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d'), gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)'); gradient.addColorStop(.25, 'rgba(255,255,255,.4)');
  gradient.addColorStop(.6, 'rgba(255,255,255,.08)'); gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/* ---------- Comets ----------
   Each comet has a rocky nucleus, a glowing coma and two tails made of drifting grains. The tails always
   point away from the Sun and grow as the comet gets closer to it.                                      */
const TAIL_VERTEX = `
  attribute vec4 seed; // place along the tail, sideways spread (2), kind: 0 gas, 1 dust
  uniform vec3 uAway, uLag;
  uniform float uTime, uLength, uActive, uHeight;
  varying vec4 vColor;
  void main() {
    float dust = seed.w, t = pow(fract(seed.x + uTime * mix(0.11, 0.05, dust)), 1.5); // denser near the comet
    vec3 side = normalize(cross(uAway, uLag)), across = cross(side, uAway);
    float wide = mix(0.012 + 0.035 * t, 0.018 + 0.11 * t, dust);
    vec3 p = uAway * t * mix(1.3, 1.0, dust) + (side * seed.y + across * seed.z) * wide + uLag * t * t * 0.42 * dust;
    vec4 view = modelViewMatrix * vec4(p * uLength, 1.0);
    gl_Position = projectionMatrix * view;
    float size = (0.4 + 1.5 * t) * uHeight * projectionMatrix[1][1] * 0.5 / -view.z;
    gl_PointSize = clamp(size, 2.0, uHeight * 0.12);
    float fade = pow(1.0 - t, 1.4) * smoothstep(0.0, 0.03, t);
    vColor = vec4(mix(vec3(0.35, 0.62, 1.0), vec3(1.0, 0.86, 0.66), dust), fade * uActive * mix(0.16, 0.1, dust)
      * mix(1.0, 0.3, smoothstep(0.015, 0.09, size / uHeight))); // softer close up, where the grains grow large
  }`;
const TAIL_FRAGMENT = `
  varying vec4 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vColor.rgb, vColor.a * pow(max(0.0, 1.0 - d), 1.5));
  }`;

function buildComets(THREE, textures, solar) {
  const GRAINS = 2200, glow = softGlow(THREE), height = { value: 800 };
  const seeds = new Float32Array(GRAINS * 4);
  for (let i = 0; i < GRAINS; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(-2 * Math.log(1 - Math.random() * .95)) * .6;
    seeds.set([Math.random(), Math.cos(a) * r, Math.sin(a) * r, i % 5 < 2 ? 0 : 1], i * 4);
  }
  const grains = new THREE.BufferGeometry();
  grains.setAttribute('position', new THREE.BufferAttribute(new Float32Array(GRAINS * 3), 3));
  grains.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));

  function rock(offset) { // a sphere pushed into a lumpy shape
    const geometry = new THREE.SphereGeometry(1, 48, 32), p = geometry.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const bump = .16 * Math.sin(v.x * 3.1 + offset) * Math.cos(v.y * 2.7 + offset * 2) + .09 * Math.sin(v.z * 6.3 + v.x * 4 + offset) + .04 * Math.sin(v.y * 13 + v.x * 9);
      v.multiplyScalar(1 + bump);
      p.setXYZ(i, v.x * 1.25, v.y * .85, v.z * .9);
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  const comets = COMETS.map((data, index) => {
    const a = (data.near + data.far) / 2, e = (data.far - data.near) / (data.far + data.near), b = a * Math.sqrt(1 - e * e);
    const turn = new THREE.Euler(data.incline, data.node, 0, 'YXZ');
    const place = (mean, out) => {
      const E = solveKepler(mean, e);
      return out.set(a * (Math.cos(E) - e), 0, -b * Math.sin(E) * data.direction).applyEuler(turn);
    };
    const path = new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(-a * e, 0, a, b).getPoints(256));
    path.rotateX(-Math.PI / 2);
    const line = new THREE.Line(path, new THREE.LineBasicMaterial({ color: 0x7fc4e8, transparent: true, opacity: .13, depthWrite: false }));
    line.rotation.copy(turn);

    const group = new THREE.Group(), mesh = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ map: textures.Moon, color: 0x8d8078, roughness: 1 });
    const body = new THREE.Mesh(rock(index * 1.7), material);
    mesh.add(body);
    if (data.lobes) { // 67P: a smaller lump joined to a larger one
      const head = new THREE.Mesh(rock(9), material);
      head.scale.setScalar(.62); head.position.set(.95, .75, 0);
      body.scale.setScalar(.9); body.position.set(-.3, -.25, 0);
      mesh.add(head);
    }
    mesh.scale.setScalar(data.radius);
    const coma = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xbfe6e0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    const uniforms = { uAway: { value: new THREE.Vector3(1, 0, 0) }, uLag: { value: new THREE.Vector3(0, 0, 1) },
      uTime: { value: index * 7 }, uLength: { value: 1 }, uActive: { value: 0 }, uHeight: height };
    const tail = new THREE.Points(grains, new THREE.ShaderMaterial({ uniforms, vertexShader: TAIL_VERTEX, fragmentShader: TAIL_FRAGMENT,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    tail.frustumCulled = false;
    group.add(mesh, coma, tail);
    solar.add(line, group);

    let mean = data.start;
    const speed = Math.max(.02, .2 / Math.sqrt(data.year)); // same rule as the planets, but never quite standing still
    const ahead = new THREE.Vector3();
    return { data, pos: group.position, radius: data.radius, angle: 0, moons: [], comet: true, label: createLabel(data.label || data.name, 'comet'),
      animate(dt) {
        mean += speed * dt;
        place(mean, group.position); place(mean + .002, ahead);
        const away = uniforms.uAway.value.copy(group.position).normalize(), lag = uniforms.uLag.value.copy(group.position).sub(ahead);
        lag.addScaledVector(away, -lag.dot(away)).normalize(); // sideways, against the direction of travel
        const active = 1 - THREE.MathUtils.smoothstep(group.position.length(), 14, 95);
        uniforms.uActive.value = active;
        uniforms.uLength.value = 5 + 24 * active;
        uniforms.uTime.value += dt;
        coma.scale.setScalar(data.radius * (4 + 8 * active));
        coma.material.opacity = .12 + .5 * active;
        mesh.rotation.y += dt * .25; mesh.rotation.x += dt * .07;
      } };
  });
  return { comets, setHeight(pixels) { height.value = pixels; } };
}
