/* ---------- Black hole ----------
   The shader follows each ray of light as gravity bends it. Rays that fall in stay black; rays that
   cross the disc pick up its glow. That is why the far side of the disc appears folded up over the
   black hole. Inside the shader, one unit is the radius of the event horizon.                      */
const BLACK_HOLE_REACH = 9.6; // light is bent inside this many horizon radii

const BLACK_HOLE_VERTEX = `
  varying vec3 vPoint;
  void main() {
    vPoint = position * ${BLACK_HOLE_REACH.toFixed(1)};
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const BLACK_HOLE_FRAGMENT = `
  uniform vec3 uCamera, uHot, uCool;
  uniform vec4 uStar; // quiet black holes: companion star, position and radius
  uniform float uTime, uFade, uQuiet;
  varying vec3 vPoint;
  const float REACH = ${BLACK_HOLE_REACH.toFixed(1)}, INNER = 2.6, OUTER = 8.5;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // Gas near the centre orbits faster. Two overlapping, restarting patterns stop it winding up forever
  float gas(vec2 p, float r, float phase) {
    float a = phase * 9.0 * pow(r, -1.5) * 2.2, c = cos(a), s = sin(a);
    p = mat2(c, -s, s, c) * p;
    return noise(p * 1.6) * 0.5 + noise(p * 4.0 + 7.0) * 0.3 + noise(vec2(r * 3.5, 3.0)) * 0.3;
  }
  vec4 disc(vec3 hit, vec3 ray) {
    float r = length(hit.xz);
    if (r < INNER || r > OUTER) return vec4(0.0);
    float p1 = fract(uTime / 9.0), p2 = fract(uTime / 9.0 + 0.5);
    float swirl = mix(gas(hit.xz, r, p1), gas(hit.xz + 31.0, r, p2), abs(p1 * 2.0 - 1.0));
    float edge = smoothstep(INNER, INNER + 0.5, r) * smoothstep(OUTER, OUTER - 4.0, r);
    float heat = pow(INNER / r, 1.3);
    // Gas moving towards us looks brighter, gas moving away looks dimmer
    vec3 motion = normalize(vec3(hit.z, 0.0, -hit.x)) * min(0.5, 0.75 / sqrt(r));
    float beam = pow(1.0 / (1.0 + dot(motion, ray)), 3.0);
    vec3 color = mix(uCool, uHot, clamp(heat * 1.1 * beam, 0.0, 1.0));
    float density = edge * smoothstep(0.0, 0.8, swirl);
    return vec4(color * (0.5 + 2.6 * heat) * beam * (0.35 + swirl), density * 0.92);
  }
  float hash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  vec3 starfield(vec3 dir) { // stand-in background stars, looked up in the direction the bent ray leaves
    vec3 sum = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      vec3 q = dir * (k == 0 ? 26.0 : 48.0) + 100.0, id = floor(q);
      float pickStar = hash3(id), d = length(fract(q) - 0.5);
      sum += step(0.86, pickStar) * smoothstep(0.32, 0.0, d) * mix(vec3(1.0, 0.8, 0.62), vec3(0.7, 0.84, 1.0), hash3(id + 7.0)) * (0.6 + 10.0 * (pickStar - 0.86));
    }
    return sum;
  }
  void main() {
    vec3 ray = normalize(vPoint - uCamera), p = uCamera;
    float b = dot(p, ray), h = b * b - dot(p, p) + REACH * REACH;
    p += ray * max(0.0, -b - sqrt(max(h, 0.0))); // start where the ray enters the bending region
    vec3 v = ray, spin = cross(p, v), color = vec3(0.0);
    float h2 = dot(spin, spin), alpha = 0.0, closest = REACH;
    for (int i = 0; i < 80; i++) {
      float r = length(p);
      closest = min(closest, r);
      if (r < 1.0) { alpha = 1.0; break; }                    // swallowed
      if (r > REACH + 0.1 && dot(p, v) > 0.0) break;          // escaped
      if (alpha > 0.99) break;
      float dt = clamp((r - 0.8) * 0.2, 0.045, 1.1);
      v += -1.5 * h2 * p / pow(r, 5.0) * dt;                  // bending of light around a black hole
      vec3 next = p + v * dt;
      if (uQuiet < 0.5 && p.y * next.y < 0.0) {                               // crossed the disc
        vec4 glow = disc(mix(p, next, p.y / (p.y - next.y)), normalize(v));
        color += (1.0 - alpha) * glow.rgb * glow.a;
        alpha += (1.0 - alpha) * glow.a;
      }
      p = next;
    }
    if (uQuiet > 0.5 && alpha < 0.5) {                         // no disc: show the bent light from behind instead
      float edge = smoothstep(0.7, 1.0, sqrt(h2) / REACH);     // blends into the unbent view around it
      vec3 out_ = normalize(mix(normalize(v), ray, edge)), to = uStar.xyz - p;
      color = starfield(out_) + vec3(0.55, 0.7, 1.0) * exp(-abs(closest - 1.55) * 14.0) * 0.5;
      float along = dot(to, out_), miss = length(to - out_ * along) / uStar.w;
      if (along > 0.0) color += vec3(1.0, 0.8, 0.5) * (smoothstep(1.0, 0.9, miss) * 3.0 + 0.5 * exp(-max(miss - 1.0, 0.0) * 2.5));
      alpha = smoothstep(1.0, 0.8, sqrt(h2) / REACH);
      color *= alpha;
    }
    gl_FragColor = vec4((1.0 - exp(-color * 0.8)) * uFade, alpha * uFade);
  }`;

/* Jets: two hollow cones of streaming light, brightest where the line of sight passes through their middle */
const JET_VERTEX = `
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    vUv = uv;
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(view.xyz)));
    gl_Position = projectionMatrix * view;
  }`;
const JET_FRAGMENT = `
  uniform float uTime, uFade;
  varying vec2 vUv;
  varying float vFacing;
  void main() {
    float t = vUv.y, knots = 0.65 + 0.35 * sin(t * 34.0 - uTime * 5.0) * sin(t * 13.0 - uTime * 2.1);
    float light = pow(vFacing, 2.5) * pow(1.0 - t, 1.3) * smoothstep(0.0, 0.05, t) * knots;
    gl_FragColor = vec4(mix(vec3(0.85, 0.92, 1.0), vec3(0.3, 0.5, 1.0), sqrt(t)) * light * uFade, 1.0);
  }`;

// Returns { group, labels, minDistance, blocker, animate(dt), show(amount, camera) }
function buildBlackHole(THREE, place, textures) {
  const group = new THREE.Group(), radius = place.reach, faders = [], movers = [], labels = [];
  const uniforms = { uCamera: { value: new THREE.Vector3() }, uTime: { value: 3 }, uFade: { value: 0 },
    uQuiet: { value: place.quiet ? 1 : 0 }, uStar: { value: new THREE.Vector4(0, 0, 0, 1) },
    uHot: { value: new THREE.Vector3(...place.hot) }, uCool: { value: new THREE.Vector3(...place.cool) } };
  const hole = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    uniforms, vertexShader: BLACK_HOLE_VERTEX, fragmentShader: BLACK_HOLE_FRAGMENT,
    side: THREE.BackSide, transparent: true, premultipliedAlpha: true, depthWrite: false }));
  hole.scale.setScalar(radius);
  hole.renderOrder = 5;
  group.add(hole);

  const jets = [];
  if (place.jets) for (const side of place.jets.both ? [1, -1] : [1]) {
    const { length } = place.jets, cone = new THREE.CylinderGeometry(length * .11, radius * .05, length, 40, 1, true);
    cone.translate(0, length / 2 + radius * .13, 0);
    const jet = new THREE.Mesh(cone, new THREE.ShaderMaterial({ uniforms: { uTime: uniforms.uTime, uFade: uniforms.uFade },
      vertexShader: JET_VERTEX, fragmentShader: JET_FRAGMENT, side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    if (side < 0) jet.rotation.x = Math.PI;
    jets.push([jet, side]); group.add(jet);
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d'), gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)'); gradient.addColorStop(.25, 'rgba(190,215,255,.45)'); gradient.addColorStop(1, 'rgba(120,160,255,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64);
  const glowMap = new THREE.CanvasTexture(canvas);
  const fade = (material, full) => { faders.push([material, full]); return material; };
  function glowingStar(size, glow, map, tint = '#ffffff') {
    const star = new THREE.Mesh(new THREE.SphereGeometry(size, 40, 28), new THREE.MeshBasicMaterial(map ? { map } : { color: 0xdfeaff }));
    const halo = new THREE.Sprite(fade(new THREE.SpriteMaterial({ map: glowMap, color: tint, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), 1));
    halo.scale.setScalar(glow);
    halo.renderOrder = 4; // before the black hole, so stars behind it are covered
    star.add(halo);
    return star;
  }

  // Stars on stretched orbits around the hole, fastest when closest (Kepler's laws)
  for (const [name, a, e, period, tilt, node, start] of place.stars || []) {
    const plane = new THREE.Group(), b = a * Math.sqrt(1 - e * e);
    plane.rotation.set(tilt, node, 0, 'YXZ');
    const path = new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(-a * e, 0, a, b).getPoints(160));
    path.rotateX(-Math.PI / 2);
    plane.add(new THREE.Line(path, fade(new THREE.LineBasicMaterial({ color: 0x9fb8e8, transparent: true, depthWrite: false }), .22)));
    const star = glowingStar(1.1, 11);
    plane.add(star); group.add(plane);
    let mean = start;
    movers.push(dt => {
      mean += dt * Math.PI * 2 / period;
      let E = mean;
      for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - mean) / (1 - e * Math.cos(E));
      star.position.set(a * (Math.cos(E) - e), 0, -b * Math.sin(E));
    });
    if (name) labels.push({ source: star, pos: new THREE.Vector3(), radius: 1.5, label: createLabel(name, 'moon') });
  }

  // A companion star, with gas streaming from it into the disc
  if (place.companion) {
    const { name, size, distance, period, glow, stream: feeding = true, tints = [['color', '#6fa8ff'], ['screen', '#5f7fb8']] } = place.companion;
    const pair = new THREE.Group(), star = glowingStar(size, size * 4.2, starSurface(THREE, textures, tints), glow);
    star.position.x = distance;
    const GRAINS = feeding ? 900 : 0, spot = new Float32Array(GRAINS * 3);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(distance - size * .92, 0, 0),
      new THREE.Vector3(radius * .94, 0, 0), new THREE.Vector3(radius * .37, 0, radius * .69));
    const grains = Array.from({ length: GRAINS }, () => [Math.random(), Math.random() - .5, Math.random() - .5]);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(spot, 3));
    const stream = new THREE.Points(geometry, fade(new THREE.PointsMaterial({ map: glowMap, size: 3.2, color: glow || 0x86b4ff,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), .3));
    stream.frustumCulled = false;
    stream.renderOrder = 6;
    pair.add(star, stream); group.add(pair);
    const at = new THREE.Vector3();
    movers.push(dt => {
      pair.rotation.y += dt * Math.PI * 2 / period;
      star.rotation.y += dt * .1;
      const turn = pair.rotation.y, unit = BLACK_HOLE_REACH / radius;
      uniforms.uStar.value.set(Math.cos(turn) * distance * unit, 0, -Math.sin(turn) * distance * unit, size * unit);
      grains.forEach((grain, i) => {
        grain[0] = (grain[0] + dt * .12) % 1;
        curve.getPoint(grain[0], at);
        const wide = size * .5 * (1 - grain[0]) ** 1.5 + .8; // the stream narrows as it falls
        spot.set([at.x, at.y + grain[1] * wide, at.z + grain[2] * wide], i * 3);
      });
      geometry.attributes.position.needsUpdate = true;
    });
    labels.push({ source: star, pos: new THREE.Vector3(), radius: size, label: createLabel(name, 'moon') });
  }

  return {
    group, labels, minDistance: radius / BLACK_HOLE_REACH * 1.5, blocker: radius * .28,
    animate(dt) {
      if (!group.visible) return;
      uniforms.uTime.value += dt;
      for (const move of movers) move(dt);
    },
    show(amount, camera) { // amount: 0 hidden, 1 fully visible
      group.visible = amount > 0;
      if (!group.visible) return;
      group.updateWorldMatrix(true, true);
      uniforms.uFade.value = amount;
      hole.worldToLocal(uniforms.uCamera.value.copy(camera.position)).multiplyScalar(BLACK_HOLE_REACH);
      const above = uniforms.uCamera.value.y > 0 ? 1 : -1;
      for (const [jet, side] of jets) jet.renderOrder = side === above ? 6 : 4; // the far jet is covered by the disc
      for (const [material, full] of faders) material.opacity = full * amount;
      for (const item of labels) item.pos.setFromMatrixPosition(item.source.matrixWorld);
    }
  };
}

/* ---------- Inside a black hole ----------
   An imagined view: a tunnel of falling light, with the last light from outside as a shrinking ring.
   Nobody knows what the inside really looks like, and the panel says so.                            */
const INSIDE_FRAGMENT = `
  uniform float uTime, uAmount, uAspect;
  uniform vec2 uCenter;
  uniform vec3 uHot, uCool;
  varying vec2 vScreen;
  float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f);
    vec4 a = vec4(hash(i), hash(i + vec3(1, 0, 0)), hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)));
    vec4 b = vec4(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), hash(i + vec3(0, 1, 1)), hash(i + 1.0));
    a = mix(a, b, f.z); a.xy = mix(a.xz, a.yw, f.x);
    return mix(a.x, a.y, f.y);
  }
  void main() {
    vec2 p = (vScreen - uCenter) * vec2(uAspect, 1.0);
    float r = length(p) + 0.0001, deep = 0.55 / r;
    float turn = atan(p.y, p.x) + deep * 0.35 + uTime * 0.05;            // the tunnel twists as it goes down
    vec3 wall = vec3(cos(turn), sin(turn), 0.0);
    float cloud = noise(wall * 2.5 + vec3(0, 0, deep * 1.2 + uTime * 0.5)) * 0.6
                + noise(wall * 6.0 + vec3(9, 4, deep * 2.0 + uTime * 0.8)) * 0.4;
    float streak = pow(noise(wall * 34.0 + vec3(2, 7, deep * 0.7 + uTime * 0.9)), 7.0);
    float depthFade = smoothstep(0.07, 0.75, r);                         // nothing comes back from the middle
    vec3 color = mix(uCool, uHot, smoothstep(0.35, 0.75, cloud)) * pow(cloud, 2.6) * 2.1 * depthFade;
    color += mix(uHot, vec3(1.0), 0.6) * streak * 2.6 * depthFade;
    float ring = 0.2 + 0.012 * sin(uTime * 0.7);
    color += uHot * (exp(-abs(r - ring) * 90.0) * 1.5 + exp(-abs(r - ring) * 14.0) * 0.28);
    gl_FragColor = vec4(1.0 - exp(-color * 1.3), uAmount);
  }`;

function buildInside(THREE, scene) {
  const uniforms = { uTime: { value: 0 }, uAmount: { value: 0 }, uAspect: { value: 1 }, uCenter: { value: new THREE.Vector2() },
    uHot: { value: new THREE.Vector3() }, uCool: { value: new THREE.Vector3() } };
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, fragmentShader: INSIDE_FRAGMENT, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vScreen; void main() { vScreen = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }' }));
  screen.frustumCulled = false;
  screen.renderOrder = 20;
  screen.visible = false;
  scene.add(screen);
  return {
    colors(place) { uniforms.uHot.value.set(...place.hot); uniforms.uCool.value.set(...place.cool); },
    animate(dt) { uniforms.uTime.value += dt; },
    show(amount, aspect, x, y) {
      screen.visible = amount > 0;
      uniforms.uAmount.value = amount; uniforms.uAspect.value = aspect; uniforms.uCenter.value.set(x, y);
    }
  };
}
