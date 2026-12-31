/* ---------- Nebulae ----------
   The shader walks through a ball of space and adds up the glowing gas and dark dust on the way, so a nebula
   has real depth and the camera can fly into it. Inside the shader the ball has a radius of 1.             */
const NEBULA_SHAPES = { // each returns the light given off (rgb) and the light blocked (a) at a point
  nursery: `
    vec4 gas(vec3 p) {
      float cloud = fbm(p * 0.8), fine = fbm(p * 1.9 + 4.0), near = length(p - vec3(0.06, 0.06, 0.24));
      float body = smoothstep(1.0, 0.3, length(p * vec3(0.95, 1.2, 1.0)) + (cloud - 0.5) * 1.1);
      float dens = body * smoothstep(0.38, 0.68, cloud * 0.6 + fine * 0.4) * smoothstep(0.05, 0.28, near + (fine - 0.5) * 0.3);
      float light = 0.10 + 2.6 * exp(-near * 3.6);
      vec3 tint = mix(vec3(1.0, 0.22, 0.34), vec3(0.62, 0.45, 0.95), smoothstep(0.75, 0.3, near));
      tint = mix(tint, vec3(0.55, 0.95, 0.95), exp(-near * near * 9.0) * 0.8);
      tint = mix(tint, vec3(1.0, 0.55, 0.3), smoothstep(0.52, 0.7, fine) * 0.5);
      float dust = body * smoothstep(0.52, 0.66, fbm(p * 1.3 + 11.0));
      return vec4(tint * light * dens * 6.0 + vec3(0.3, 0.1, 0.4) * body * 0.12, dens * 2.0 + dust * 7.0);
    }`,
  pillars: `
    float pillar(vec3 p, vec3 foot, float top, float wide) { // distance to a leaning column that is thicker at its base
      float up = p.y - top;
      vec2 off = p.xz - foot.xy - vec2(foot.z, 0.05) * (p.y + 0.5);
      return length(vec3(off, max(up, 0.0))) - wide * (1.0 + max(-up, 0.0) * 0.55);
    }
    vec4 gas(vec3 p) {
      float cloud = fbm(p * 0.7 + 2.0), fine = fbm(p * 2.4);
      vec3 q = p + (vec3(fine, fbm(p * 2.4 + 5.0), fbm(p * 2.4 + 9.0)) - 0.5) * 0.34;
      float d = pillar(q, vec3(-0.28, 0.0, 0.12), 0.45, 0.1);
      d = min(d, pillar(q, vec3(0.06, 0.16, -0.06), 0.16, 0.08));
      d = min(d, pillar(q, vec3(0.34, -0.06, -0.1), -0.08, 0.075));
      float edge = smoothstep(1.0, 0.55, length(p)), solid = smoothstep(0.03, -0.03, d) * edge;
      float rim = exp(-abs(d) * 38.0) * edge * (0.35 + 0.9 * smoothstep(-0.7, 0.5, p.y));
      float haze = edge * smoothstep(0.3, 0.75, cloud);
      vec3 back = mix(vec3(0.10, 0.42, 0.46), vec3(0.55, 0.45, 0.22), smoothstep(0.4, -0.6, p.y + (cloud - 0.5)));
      return vec4(back * haze * 1.0 + vec3(1.0, 0.62, 0.32) * rim * 3.2 + vec3(0.28, 0.13, 0.06) * solid * 2.0, solid * 26.0 + haze * 0.5);
    }`,
  remnant: `
    vec4 gas(vec3 p) {
      vec3 q = p / vec3(0.98, 0.72, 0.74);
      float slow = fbm(p * 0.7), r = length(q) + (slow - 0.5) * 0.5;
      if (r > 1.0) return vec4(0.0);
      float a = 1.0 - abs(fbm(p * 1.25 + 3.0) - 0.5) * 9.0, b = 1.0 - abs(fbm(p * 2.1 + 8.0) - 0.5) * 9.0;
      float shell = smoothstep(0.25, 0.7, r) * smoothstep(1.0, 0.82, r);
      float threads = (pow(max(a, 0.0), 5.0) + 0.7 * pow(max(b, 0.0), 6.0)) * shell;
      vec3 tint = mix(vec3(1.0, 0.33, 0.12), vec3(0.5, 0.85, 0.42), smoothstep(0.47, 0.6, texture(uNoise, p * 0.17 + 0.6).r));
      float inner = smoothstep(0.95, 0.0, r);
      return vec4(tint * threads * 5.5 + vec3(0.28, 0.5, 1.0) * inner * (0.35 + slow * 0.9), threads * 2.5);
    }`,
  ring: `
    vec4 gas(vec3 p) {
      float rough = fbm(p * 1.5) - 0.5, r = length(p.xy * vec2(0.92, 1.1)) + rough * 0.16;
      float depth = exp(-p.z * p.z * 9.0);
      float ring = exp(-pow((r - 0.5) / 0.1, 2.0)) * depth;
      vec3 tint = mix(vec3(0.15, 0.55, 0.85), vec3(0.45, 0.9, 0.55), smoothstep(0.28, 0.42, r));
      tint = mix(tint, vec3(1.0, 0.72, 0.25), smoothstep(0.42, 0.52, r));
      tint = mix(tint, vec3(1.0, 0.2, 0.12), smoothstep(0.52, 0.64, r));
      float middle = smoothstep(0.5, 0.15, r) * depth * 0.3;
      float halo = smoothstep(0.98, 0.6, r) * smoothstep(0.55, 0.7, r) * smoothstep(0.45, 0.62, fbm(p * 1.8 + 6.0)) * depth;
      float wisps = 0.45 + 1.5 * smoothstep(0.38, 0.68, fbm(p * 2.6));
      return vec4(tint * (ring * wisps * 3.4 + middle) + vec3(0.75, 0.12, 0.1) * halo * 0.55, ring * 1.2);
    }`
};
const nebulaFragment = shape => `
  precision highp sampler3D;
  uniform sampler3D uNoise;
  uniform vec3 uCamera;
  uniform float uTime, uFade;
  varying vec3 vPoint;
  float fbm(vec3 p) {
    p += uTime * 0.002;
    return texture(uNoise, p * 0.19).r * 0.54 + texture(uNoise, p * 0.44 + 0.3).r * 0.28 + texture(uNoise, p * 1.1 + 0.7).r * 0.18;
  }
  ${NEBULA_SHAPES[shape]}
  void main() {
    vec3 ray = normalize(vPoint - uCamera), color = vec3(0.0);
    float b = dot(uCamera, ray), h = b * b - dot(uCamera, uCamera) + 1.0;
    if (h <= 0.0) discard;
    h = sqrt(h);
    float from = max(0.0, -b - h), stride = (h - b - from) / 40.0, through = 1.0;
    from += stride * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); // hides the layers
    for (int i = 0; i < 40; i++) {
      vec4 g = gas(uCamera + ray * (from + float(i) * stride));
      color += through * g.rgb * stride;
      through *= exp(-g.a * stride);
      if (through < 0.01) break;
    }
    gl_FragColor = vec4((1.0 - exp(-color * 2.0)) * uFade, (1.0 - through) * uFade);
  }`;

let nebulaNoise = null; // shared by all nebulae
function noiseVolume(THREE) { // smooth random values that repeat without a seam
  if (nebulaNoise) return nebulaNoise;
  const SIZE = 64, CELLS = 16, step = SIZE / CELLS, data = new Uint8Array(SIZE ** 3);
  const values = Float32Array.from({ length: CELLS ** 3 }, Math.random);
  const axis = Array.from({ length: SIZE }, (_, i) => {
    const cell = Math.floor(i / step), t = i / step - cell;
    return [cell, (cell + 1) % CELLS, t * t * (3 - 2 * t)];
  });
  const mix = (a, b, t) => a + (b - a) * t;
  let n = 0;
  for (const [z0, z1, tz] of axis) for (const [y0, y1, ty] of axis) for (const [x0, x1, tx] of axis) {
    const row = (y, z) => mix(values[(z * CELLS + y) * CELLS + x0], values[(z * CELLS + y) * CELLS + x1], tx);
    data[n++] = 255 * mix(mix(row(y0, z0), row(y1, z0), ty), mix(row(y0, z1), row(y1, z1), ty), tz);
  }
  const texture = new THREE.Data3DTexture(data, SIZE, SIZE, SIZE);
  texture.format = THREE.RedFormat;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.wrapS = texture.wrapT = texture.wrapR = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return nebulaNoise = texture;
}

function buildNebula(THREE, place) {
  const group = new THREE.Group(), glow = softGlow(THREE), labels = [], sprites = [];
  const uniforms = { uNoise: { value: noiseVolume(THREE) }, uCamera: { value: new THREE.Vector3() }, uTime: { value: 0 }, uFade: { value: 0 } };
  const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms,
    vertexShader: 'varying vec3 vPoint; void main() { vPoint = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: nebulaFragment(place.cloud), side: THREE.BackSide, transparent: true, premultipliedAlpha: true, depthWrite: false }));
  cloud.scale.setScalar(place.reach);
  cloud.renderOrder = 5;
  group.add(cloud);
  for (const [name, x, y, z, size, color, pulse] of place.lights) {
    const star = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    star.position.set(x, y, z).multiplyScalar(place.reach);
    star.scale.setScalar(size);
    star.renderOrder = 6;
    group.add(star);
    sprites.push({ star, pulse });
    if (name) labels.push({ source: star, pos: new THREE.Vector3(), radius: 3, label: createLabel(name, 'place') });
  }
  return {
    group, labels, minDistance: place.reach * .3, blocker: 0,
    animate(dt) { if (group.visible) uniforms.uTime.value += dt; },
    show(amount, camera) {
      group.visible = amount > 0;
      if (!group.visible) return;
      group.updateWorldMatrix(true, true);
      uniforms.uFade.value = amount;
      cloud.worldToLocal(uniforms.uCamera.value.copy(camera.position));
      // A gentle beat, not a flash, so it is comfortable to watch
      for (const { star, pulse } of sprites) star.material.opacity = amount * (pulse ? .7 + .3 * Math.sin(uniforms.uTime.value * 4) : 1);
      for (const item of labels) item.pos.setFromMatrixPosition(item.source.matrixWorld);
    }
  };
}
