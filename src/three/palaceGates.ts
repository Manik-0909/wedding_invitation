import * as THREE from 'three';
import { createDiyaFlameMaterial, createGodRayMaterial, createGoldFoilMaterial } from './shaders';
import { createBrushedGoldRoughness, createSandstoneBump, createTeakTextures } from './textures';

export interface PalaceGatesRig {
  group: THREE.Group;
  leftPivot: THREE.Group;
  rightPivot: THREE.Group;
  leftRing: THREE.Group;
  rightRing: THREE.Group;
  leftLanternLight: THREE.PointLight;
  rightLanternLight: THREE.PointLight;
  portalFloodLight: THREE.PointLight;
  godRayMat: THREE.ShaderMaterial;
  flameMat: THREE.ShaderMaterial;
  foilMat: THREE.ShaderMaterial;
  update: (time: number, openAmount: number) => void;
}

/**
 * Creates a carved 3D Jali (geometric Mughal lattice) panel using ExtrudeGeometry with real pierced holes.
 */
function createJaliPanelGeometry(width: number, height: number, cols: number, rows: number, depth = 0.08): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const cellW = (width - 0.16) / cols;
  const cellH = (height - 0.16) / rows;
  const padX = cellW * 0.2;
  const padY = cellH * 0.18;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -hw + 0.08 + cellW * (c + 0.5);
      const cy = -hh + 0.08 + cellH * (r + 0.5);
      const rx = cellW * 0.5 - padX;
      const ry = cellH * 0.5 - padY;

      // Pointed Mughal diamond-arch cutout
      const hole = new THREE.Path();
      hole.moveTo(cx, cy + ry);
      hole.quadraticCurveTo(cx + rx * 0.65, cy + ry * 0.35, cx + rx, cy);
      hole.quadraticCurveTo(cx + rx * 0.65, cy - ry * 0.35, cx, cy - ry);
      hole.quadraticCurveTo(cx - rx * 0.65, cy - ry * 0.35, cx - rx, cy);
      hole.quadraticCurveTo(cx - rx * 0.65, cy + ry * 0.35, cx, cy + ry);
      shape.holes.push(hole);
    }
  }

  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2
  });
}

/**
 * Creates one half of a pointed Mughal arch door leaf (left or right).
 * Hinged at x = 0; extends to x = +leafWidth (for left door) or x = -leafWidth (for right door).
 */
function createDoorLeafGeometry(leafWidth: number, straightH: number, archH: number, side: 'left' | 'right'): THREE.ExtrudeGeometry {
  const dir = side === 'left' ? 1 : -1;
  const shape = new THREE.Shape();

  if (side === 'left') {
    shape.moveTo(0, 0);
    shape.lineTo(leafWidth, 0);
    shape.lineTo(leafWidth, straightH + archH);
    shape.bezierCurveTo(
      leafWidth * 0.58,
      straightH + archH * 0.86,
      leafWidth * 0.12,
      straightH + archH * 0.45,
      0,
      straightH
    );
    shape.closePath();
  } else {
    shape.moveTo(0, 0);
    shape.lineTo(0, straightH);
    shape.bezierCurveTo(
      dir * leafWidth * 0.12,
      straightH + archH * 0.45,
      dir * leafWidth * 0.58,
      straightH + archH * 0.86,
      dir * leafWidth,
      straightH + archH
    );
    shape.lineTo(dir * leafWidth, 0);
    shape.closePath();
  }

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 3
  });
}

export function buildPalaceGates(): PalaceGatesRig {
  const group = new THREE.Group();
  group.position.set(0, -3.55, 0);

  const teakTex = createTeakTextures();
  const goldRough = createBrushedGoldRoughness();
  const stoneBump = createSandstoneBump();

  const teakMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#34120e'),
    map: teakTex.map,
    roughnessMap: teakTex.roughnessMap,
    bumpMap: teakTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.48,
    metalness: 0.08,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35
  });

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d2ab54'),
    roughnessMap: goldRough,
    roughness: 0.26,
    metalness: 0.94,
    clearcoat: 0.45,
    clearcoatRoughness: 0.22
  });

  const ironMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2a1d19'),
    roughness: 0.42,
    metalness: 0.88,
    clearcoat: 0.2
  });

  const stoneMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#2b1314'),
    bumpMap: stoneBump,
    bumpScale: 0.06,
    roughness: 0.82,
    metalness: 0.06
  });

  const foilMat = createGoldFoilMaterial();
  const flameMat = createDiyaFlameMaterial();
  const godRayMat = createGodRayMaterial();

  const leafW = 2.66;
  const straightH = 5.15;
  const archH = 2.35;

  // ── THICK CARVED STONE ARCH FRAME ──
  const frameShape = new THREE.Shape();
  frameShape.moveTo(-4.8, 0);
  frameShape.lineTo(4.8, 0);
  frameShape.lineTo(4.8, 9.2);
  frameShape.lineTo(-4.8, 9.2);
  frameShape.closePath();

  const archOpening = new THREE.Path();
  archOpening.moveTo(-2.72, 0);
  archOpening.lineTo(-2.72, straightH);
  archOpening.bezierCurveTo(-2.4, straightH + archH * 0.45, -1.12, straightH + archH * 0.86, 0, straightH + archH + 0.08);
  archOpening.bezierCurveTo(1.12, straightH + archH * 0.86, 2.4, straightH + archH * 0.45, 2.72, straightH);
  archOpening.lineTo(2.72, 0);
  archOpening.closePath();
  frameShape.holes.push(archOpening);

  const stoneFrameGeo = new THREE.ExtrudeGeometry(frameShape, {
    depth: 1.35,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3
  });
  const stoneFrame = new THREE.Mesh(stoneFrameGeo, stoneMat);
  stoneFrame.position.set(0, 0, -0.7);
  group.add(stoneFrame);

  // Fluted side pilasters & gold capitals
  for (const side of [-1, 1]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.95, 8.9, 1.55), stoneMat);
    pilaster.position.set(side * 3.55, 4.45, 0.08);
    group.add(pilaster);

    const goldCapital = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.16, 1.72), goldMat);
    goldCapital.position.set(side * 3.55, 7.65, 0.1);
    group.add(goldCapital);

    const goldBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.75), goldMat);
    goldBase.position.set(side * 3.55, 0.12, 0.1);
    group.add(goldBase);
  }

  // Ornate gold arch trim outlining the Mughal arch opening
  const archCurvePoints: THREE.Vector3[] = [];
  const leftCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-2.74, straightH, 0.7),
    new THREE.Vector3(-2.42, straightH + archH * 0.46, 0.7),
    new THREE.Vector3(-1.14, straightH + archH * 0.87, 0.7),
    new THREE.Vector3(0, straightH + archH + 0.1, 0.7)
  );
  const rightCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, straightH + archH + 0.1, 0.7),
    new THREE.Vector3(1.14, straightH + archH * 0.87, 0.7),
    new THREE.Vector3(2.42, straightH + archH * 0.46, 0.7),
    new THREE.Vector3(2.74, straightH, 0.7)
  );
  archCurvePoints.push(...leftCurve.getPoints(24), ...rightCurve.getPoints(24));
  const archTrimTube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archCurvePoints), 48, 0.065, 8, false);
  const archTrim = new THREE.Mesh(archTrimTube, foilMat);
  group.add(archTrim);

  // Crown frieze cornice & apex lotus finial
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.36, 1.85), stoneMat);
  cornice.position.set(0, 9.25, 0.15);
  group.add(cornice);

  const corniceGold = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.07, 1.9), goldMat);
  corniceGold.position.set(0, 9.04, 0.18);
  group.add(corniceGold);

  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), foilMat);
  finial.scale.set(0.65, 1.55, 0.65);
  finial.position.set(0, straightH + archH + 0.58, 0.74);
  group.add(finial);

  // Reflective dark marble courtyard threshold floor
  const floorMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#190609'),
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.65,
    clearcoatRoughness: 0.18
  });
  const thresholdFloor = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), floorMat);
  thresholdFloor.rotation.x = -Math.PI / 2;
  thresholdFloor.position.set(0, 0.0, 6);
  group.add(thresholdFloor);

  // ── DOUBLE PALACE DOORS (LEFT & RIGHT PIVOTS) ──
  const buildDoorLeaf = (side: 'left' | 'right') => {
    const dir = side === 'left' ? 1 : -1;
    const pivot = new THREE.Group();
    pivot.position.set(side === 'left' ? -2.7 : 2.7, 0.02, 0.18);

    const leafGeo = createDoorLeafGeometry(leafW, straightH, archH, side);
    const leafMesh = new THREE.Mesh(leafGeo, teakMat);
    pivot.add(leafMesh);

    // Carved 3D Jali Lattice Panels (Upper & Lower) with warm backlit courtyard glow
    const jaliBackMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#6b2814'),
      transparent: true,
      opacity: 0.42
    });

    const upperBack = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 2.28), jaliBackMat);
    upperBack.position.set(dir * (leafW * 0.5), 4.05, 0.235);
    pivot.add(upperBack);

    const upperJaliGeo = createJaliPanelGeometry(1.72, 2.35, 4, 5, 0.07);
    const upperJali = new THREE.Mesh(upperJaliGeo, goldMat);
    upperJali.position.set(dir * (leafW * 0.5), 4.05, 0.245);
    pivot.add(upperJali);

    const lowerBack = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 1.72), jaliBackMat);
    lowerBack.position.set(dir * (leafW * 0.5), 1.48, 0.235);
    pivot.add(lowerBack);

    const lowerJaliGeo = createJaliPanelGeometry(1.72, 1.78, 4, 4, 0.07);
    const lowerJali = new THREE.Mesh(lowerJaliGeo, goldMat);
    lowerJali.position.set(dir * (leafW * 0.5), 1.48, 0.245);
    pivot.add(lowerJali);

    // Recessed gold side stiles framing the jali compartments
    for (const offset of [-0.9, 0.9]) {
      const stile = new THREE.Mesh(new THREE.BoxGeometry(0.065, 4.96, 0.085), goldMat);
      stile.position.set(dir * (leafW * 0.5) + offset, 2.9, 0.27);
      pivot.add(stile);
    }

    // Half-medallion royal sunburst crest in the pointed arch spandrel (joins cleanly at center seam)
    const crestArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.036, 8, 24, Math.PI),
      foilMat
    );
    crestArc.rotation.z = side === 'left' ? Math.PI * 0.5 : -Math.PI * 0.5;
    crestArc.position.set(dir * (leafW - 0.02), 6.08, 0.29);
    pivot.add(crestArc);

    // Gold perimeter molding bars around the jali panels
    const railPositions = [0.42, 2.55, 2.74, 5.38];
    for (const ry of railPositions) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.16, 0.075, 0.09), goldMat);
      rail.position.set(dir * (leafW * 0.5), ry, 0.27);
      pivot.add(rail);
    }

    // Center seam gold astragal strip
    const seamStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, straightH + archH - 0.1, 0.1), foilMat);
    seamStrip.position.set(dir * (leafW - 0.04), (straightH + archH) * 0.5, 0.27);
    pivot.add(seamStrip);

    // Brass Studs (InstancedMesh) along teak rails
    const studGeo = new THREE.SphereGeometry(0.048, 10, 8);
    const studCoords: [number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const sx = dir * (0.28 + i * 0.42);
      studCoords.push([sx, 0.22], [sx, 2.64], [sx, 5.56]);
    }
    const studs = new THREE.InstancedMesh(studGeo, goldMat, studCoords.length);
    const dummy = new THREE.Object3D();
    studCoords.forEach(([sx, sy], idx) => {
      dummy.position.set(sx, sy, 0.28);
      dummy.scale.set(1, 1, 0.65);
      dummy.updateMatrix();
      studs.setMatrixAt(idx, dummy.matrix);
    });
    studs.instanceMatrix.needsUpdate = true;
    pivot.add(studs);

    // Heavy Iron Ring Handle & Lotus Boss Backplate
    const handleX = dir * (leafW - 0.44);
    const handleY = 3.12;

    const bossPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 12), goldMat);
    bossPlate.rotation.x = Math.PI / 2;
    bossPlate.position.set(handleX, handleY, 0.29);
    pivot.add(bossPlate);

    const ringGroup = new THREE.Group();
    ringGroup.position.set(handleX, handleY - 0.04, 0.35);

    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 12, 28), ironMat);
    ringMesh.position.set(0, -0.22, 0);
    ringGroup.add(ringMesh);

    const ringCollar = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), goldMat);
    ringGroup.add(ringCollar);

    pivot.add(ringGroup);

    return { pivot, ringGroup };
  };

  const leftDoor = buildDoorLeaf('left');
  const rightDoor = buildDoorLeaf('right');
  group.add(leftDoor.pivot, rightDoor.pivot);

  // ── HANGING ORNATE PALACE LANTERNS (LEFT & RIGHT, GENTLY SWAYING IN EVENING BREEZE) ──
  const lanternGroups: THREE.Group[] = [];
  const createLantern = (xPos: number): THREE.PointLight => {
    const lanternGroup = new THREE.Group();
    lanternGroup.position.set(xPos, 5.6, 1.45);
    lanternGroups.push(lanternGroup);

    // Suspension chain rod
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.8, 6), goldMat);
    chain.position.set(0, 1.9, 0);
    lanternGroup.add(chain);

    // Ornate hexagonal cap & base
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.42, 6), goldMat);
    cap.position.set(0, 0.56, 0);
    lanternGroup.add(cap);

    const base = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 6), goldMat);
    base.rotation.x = Math.PI;
    base.position.set(0, -0.52, 0);
    lanternGroup.add(base);

    // Glowing amber glass core
    const glassMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffcf75'),
      transparent: true,
      opacity: 0.78
    });
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 6), glassMat);
    lanternGroup.add(glass);

    // Gold wireframe cage ribs
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.78, 5), goldMat);
      rib.position.set(Math.cos(angle) * 0.27, 0, Math.sin(angle) * 0.27);
      lanternGroup.add(rib);
    }

    // Inner flickering flame plane
    const flame = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.44), flameMat);
    flame.position.set(0, 0.04, 0);
    lanternGroup.add(flame);

    const light = new THREE.PointLight('#ffb152', 36, 18, 1.65);
    light.position.set(0, -0.05, 0.45);
    lanternGroup.add(light);

    group.add(lanternGroup);
    return light;
  };

  const leftLanternLight = createLantern(-4.15);
  const rightLanternLight = createLantern(4.15);

  // ── VOLUMETRIC GOD-RAYS & PORTAL FLOOD LIGHT BEHIND GATES ──
  const portalFloodLight = new THREE.PointLight('#ffdf96', 14, 24, 1.5);
  portalFloodLight.position.set(0, 3.8, -1.6);
  group.add(portalFloodLight);

  const godRayGeo = new THREE.PlaneGeometry(6.8, 9.2);
  const godRayMain = new THREE.Mesh(godRayGeo, godRayMat);
  godRayMain.position.set(0, 4.2, -0.35);
  group.add(godRayMain);

  const godRayAngled = new THREE.Mesh(godRayGeo, godRayMat);
  godRayAngled.position.set(0, 4.1, 0.45);
  godRayAngled.rotation.y = 0.22;
  group.add(godRayAngled);

  // Subtle warm fill spotlight on the carved doors + apex finial crown glow
  const heroSpot = new THREE.SpotLight('#ffd699', 58, 28, Math.PI * 0.36, 0.75, 1.4);
  heroSpot.position.set(0, 8.8, 10.5);
  heroSpot.target.position.set(0, 3.4, 0);
  group.add(heroSpot, heroSpot.target);

  const apexCrownLight = new THREE.PointLight('#ffdf9c', 18, 12, 1.8);
  apexCrownLight.position.set(0, straightH + archH + 0.9, 1.35);
  group.add(apexCrownLight);

  const update = (time: number, openAmount: number) => {
    foilMat.uniforms.uTime.value = time;
    flameMat.uniforms.uTime.value = time;
    godRayMat.uniforms.uTime.value = time;

    // Gentle organic breeze sway on hanging palace lanterns
    lanternGroups.forEach((lg, idx) => {
      lg.rotation.z = Math.sin(time * 0.85 + idx * 1.7) * 0.032;
    });

    // Gentle breathing lantern & apex warmth
    const breathe = 1 + Math.sin(time * 2.1) * 0.06 + Math.sin(time * 5.3) * 0.03;
    leftLanternLight.intensity = 39 * breathe;
    rightLanternLight.intensity = 39 * (1 + Math.cos(time * 2.3) * 0.06);
    apexCrownLight.intensity = 16 + Math.sin(time * 1.4) * 3.5;

    // Doors swing open inward/outward with majestic 102-degree arc
    const maxAngle = Math.PI * 0.58;
    leftDoor.pivot.rotation.y = -openAmount * maxAngle;
    rightDoor.pivot.rotation.y = openAmount * maxAngle;

    // Volumetric light floods out as doors open
    portalFloodLight.intensity = 14 + openAmount * 140;
    godRayMat.uniforms.uIntensity.value = 0.22 + openAmount * 0.85;
  };

  return {
    group,
    leftPivot: leftDoor.pivot,
    rightPivot: rightDoor.pivot,
    leftRing: leftDoor.ringGroup,
    rightRing: rightDoor.ringGroup,
    leftLanternLight,
    rightLanternLight,
    portalFloodLight,
    godRayMat,
    flameMat,
    foilMat,
    update
  };
}
