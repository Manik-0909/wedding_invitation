import * as THREE from 'three';

/**
 * Generates procedural PBR textures (teak wood grain, brushed gold roughness, carved sandstone)
 * and a warm royal palace PMREM environment map for believable metallic reflections.
 */

export function createTeakTextures(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const ctx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rctx = roughCanvas.getContext('2d')!;

  // Rich dark aged royal teak (oxblood-walnut undertone)
  ctx.fillStyle = '#240c0a';
  ctx.fillRect(0, 0, w, h);

  rctx.fillStyle = '#909090';
  rctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 420; i++) {
    const x = (i / 420) * w;
    const width = 1 + Math.random() * 3.5;
    const shade = Math.random();
    ctx.fillStyle = shade > 0.5 ? `rgba(54, 22, 16, ${0.14 + shade * 0.22})` : `rgba(14, 4, 4, ${0.22 + shade * 0.25})`;
    ctx.fillRect(x, 0, width, h);

    const rVal = Math.floor(110 + shade * 85);
    rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rctx.fillRect(x, 0, width, h);
  }

  // Subtle horizontal plank joints & aged sheen
  for (let y = 0; y < h; y += 64) {
    ctx.fillStyle = 'rgba(8, 2, 2, 0.35)';
    ctx.fillRect(0, y, w, 1.5);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(roughCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, roughnessMap, bumpMap };
}

export function createBrushedGoldRoughness(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y++) {
    const v = 55 + Math.floor(Math.random() * 68);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, 1);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createSandstoneBump(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 90 + Math.floor(Math.random() * 80);
    ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle carved ashlar stone courses
  ctx.strokeStyle = 'rgba(30,30,30,0.5)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Builds a warm, high-contrast studio/palace HDRI-like environment texture via PMREMGenerator
 * so antique gold & brass surfaces reflect warm lantern highlights and deep oxblood shadows.
 */
export function createPalaceEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#140306');

  // Warm overhead palace dome glow
  const topLight = new THREE.Mesh(
    new THREE.SphereGeometry(4, 16, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdf9c').multiplyScalar(2.4) })
  );
  topLight.position.set(0, 12, 4);
  envScene.add(topLight);

  // Left & right lantern reflection cards
  const sideMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb85c').multiplyScalar(2.8) });
  const leftCard = new THREE.Mesh(new THREE.PlaneGeometry(5, 8), sideMat);
  leftCard.position.set(-10, 2, 6);
  leftCard.lookAt(0, 0, 0);
  envScene.add(leftCard);

  const rightCard = new THREE.Mesh(new THREE.PlaneGeometry(5, 8), sideMat);
  rightCard.position.set(10, 2, 6);
  rightCard.lookAt(0, 0, 0);
  envScene.add(rightCard);

  // Subtle champagne rim behind
  const backCard = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#f3dfa2').multiplyScalar(1.6) })
  );
  backCard.position.set(0, 3, -12);
  envScene.add(backCard);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}
