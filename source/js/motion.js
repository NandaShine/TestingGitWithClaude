/* ---------- The Sun's motion ----------
   The Sun stays at the scene origin, so its journey is shown the other way round: the trails and
   nearby stars stream away behind it. Every trail is worked out from the orbit itself, not recorded,
   so it is complete at once and stays right when paused or sped up.                                */
const ribbonScreen = { value: { x: 1, y: 1 } }; // size of the view in CSS pixels, shared by all ribbons
const RIBBON_VERTEX = `
  attribute vec2 step; // how far back in time (0 now, 1 oldest), which edge of the ribbon (-1 or 1)
  uniform vec3 uDrift;
  uniform vec2 uScreen;
  uniform float uAngle, uSpeed, uOrbit, uAge, uWidth;
  varying vec2 vStep;
  vec4 past(float age) {
    float a = uAngle - uSpeed * age;
    return projectionMatrix * modelViewMatrix * vec4(vec3(cos(a), 0.0, -sin(a)) * uOrbit - uDrift * age, 1.0);
  }
  void main() {
    float age = step.x * uAge;
    vec4 here = past(age), next = past(age + 0.02);
    vec2 along = (next.xy * here.w - here.xy * next.w) * uScreen; // direction on screen, valid while both are in front
    vec2 edge = vec2(-along.y, along.x) / max(length(along), 1e-6);
    here.xy += edge * step.y * uWidth / uScreen * max(here.w, 0.0);
    gl_Position = here;
    vStep = step;
  }`;
const RIBBON_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uOpacity, uFloor;
  varying vec2 vStep;
  void main() {
    float fade = mix(uFloor, 1.0, pow(1.0 - vStep.x, 1.5));
    gl_FragColor = vec4(uColor, uOpacity * fade * (1.0 - vStep.y * vStep.y));
  }`;
// The path of something circling at `orbit` while its centre moves by `drift` per second. width: pixels. floor: brightness of the oldest end
function buildRibbon(THREE, { orbit, angle = 0, speed, drift = new THREE.Vector3(), age, width, color, floor = 0 }) {
  const STEPS = 720, steps = new Float32Array((STEPS + 1) * 4), index = [];
  for (let i = 0; i <= STEPS; i++) {
    steps.set([i / STEPS, -1, i / STEPS, 1], i * 4);
    if (i < STEPS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array((STEPS + 1) * 6), 3));
  geometry.setAttribute('step', new THREE.BufferAttribute(steps, 2));
  geometry.setIndex(index);
  const uniforms = { uDrift: { value: drift }, uScreen: ribbonScreen, uAngle: { value: angle }, uSpeed: { value: speed }, uOrbit: { value: orbit },
    uAge: { value: age }, uWidth: { value: width }, uColor: { value: new THREE.Color().setHex(color, THREE.LinearSRGBColorSpace) }, uOpacity: { value: 1 }, uFloor: { value: floor } };
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: RIBBON_VERTEX, fragmentShader: RIBBON_FRAGMENT,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}

const DRIFT_VERTEX = `
  attribute float end;
  uniform vec3 uDirection, uShift, uCenter;
  uniform float uSize;
  varying float vFade;
  void main() {
    vec3 p = mod(position - uShift, uSize) - uSize * 0.5;
    vFade = (1.0 - smoothstep(uSize * 0.3, uSize * 0.5, length(p))) * (1.0 - end);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p + uCenter - uDirection * end * 9.0, 1.0);
  }`;
const DRIFT_FRAGMENT = `
  uniform float uOpacity;
  varying float vFade;
  void main() { gl_FragColor = vec4(0.72, 0.8, 1.0, vFade * uOpacity); }`;

const TRAIL_COLORS = { Sun: 0xffc266, Mercury: 0xb9aea2, Venus: 0xf0cf8a, Earth: 0x5aa9ff, Mars: 0xff7448, Jupiter: 0xe0a878, Saturn: 0xf2dc9c, Uranus: 0x86e6e6, Neptune: 0x5f7dff };

function buildMotion(THREE, bodies, solar) {
  const SPEED = 3.5, AGE = 150; // scene units per second, and seconds of travel shown
  // The planets' orbits really are tilted like this: the Sun moves 60 degrees up from their plane, towards the north side
  const direction = new THREE.Vector3(Math.cos(Math.PI / 3), Math.sin(Math.PI / 3), 0);
  const drift = direction.clone().multiplyScalar(SPEED), center = direction.clone().multiplyScalar(-SPEED * AGE * .24);
  const group = new THREE.Group();
  group.visible = false;
  solar.add(group);

  const trails = bodies.map(body => {
    const isSun = !body.data.orbit;
    const trail = buildRibbon(THREE, { orbit: body.data.orbit, speed: body.orbitSpeed, drift, age: AGE, width: isSun ? 7 : 3, color: TRAIL_COLORS[body.data.name] });
    group.add(trail.mesh);
    return { body, uniforms: trail.uniforms };
  });

  /* Nearby stars, drawn as short streaks that drift past and wrap around */
  const STREAKS = 1100, SIZE = 1300, position = new Float32Array(STREAKS * 6), end = new Float32Array(STREAKS * 2);
  for (let i = 0; i < STREAKS; i++) {
    const p = [Math.random() * SIZE, Math.random() * SIZE, Math.random() * SIZE];
    position.set([...p, ...p], i * 6);
    end[i * 2 + 1] = 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const shift = new THREE.Vector3(), streaks = { uDirection: { value: direction }, uShift: { value: shift }, uCenter: { value: center }, uSize: { value: SIZE }, uOpacity: { value: 0 } };
  const stars = new THREE.LineSegments(geometry, new THREE.ShaderMaterial({ uniforms: streaks, vertexShader: DRIFT_VERTEX, fragmentShader: DRIFT_FRAGMENT,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  stars.frustumCulled = false;
  group.add(stars);

  let grown = 0; // 0 hidden, 1 full length
  return {
    on: false, center,
    animate(dt) {
      shift.addScaledVector(drift, dt);
      for (const axis of ['x', 'y', 'z']) shift[axis] %= SIZE;
    },
    show(dt, amount) { // amount: 0 when the galaxy has taken over
      grown = Math.min(1, Math.max(0, grown + (this.on ? dt : -dt) / 2.5));
      const e = grown * grown * (3 - 2 * grown);
      group.visible = e * amount > 0;
      if (!group.visible) return;
      for (const { body, uniforms } of trails) {
        uniforms.uAngle.value = body.angle % (Math.PI * 2);
        uniforms.uAge.value = AGE * e;
        uniforms.uOpacity.value = .85 * amount * Math.min(1, e * 4);
      }
      streaks.uOpacity.value = .7 * e * amount;
    }
  };
}
