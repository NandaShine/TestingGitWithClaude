/* ---------- Planet images ----------
   The images live in textures/. Browsers do not let WebGL read image files when a page is opened
   directly from disk (file://), so in that case the copies in js/textures-embedded.js are used.
   After changing an image, run:  node tools/embed-textures.js                                  */
const TEXTURE_FILES = {
  Sun: 'sun.jpg', Mercury: 'mercury.jpg', Venus: 'venus.jpg', Earth: 'earth.jpg', EarthClouds: 'earth-clouds.jpg',
  Moon: 'moon.jpg', Mars: 'mars.jpg', Jupiter: 'jupiter.jpg', Saturn: 'saturn.jpg', SaturnRing: 'saturn-ring.png',
  Uranus: 'uranus.jpg', Neptune: 'neptune.jpg', Galaxy: 'milky-way.jpg'
};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load ' + src));
    document.head.append(script);
  });
}

// Resolves to { Sun: Texture, Mercury: Texture, ... } once every image is ready
async function loadTextures(THREE) {
  const fromDisk = location.protocol === 'file:';
  if (fromDisk) await loadScript('js/textures-embedded.js');
  const loader = new THREE.TextureLoader();
  const entries = await Promise.all(Object.entries(TEXTURE_FILES).map(async ([name, file]) => {
    const texture = await loader.loadAsync(fromDisk ? window.EMBEDDED_TEXTURES[file] : 'textures/' + file);
    if (name !== 'EarthClouds') texture.colorSpace = THREE.SRGBColorSpace; // clouds are used as transparency, not colour
    texture.anisotropy = 8;
    return [name, texture];
  }));
  return Object.fromEntries(entries);
}
