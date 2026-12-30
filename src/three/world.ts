import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildPalaceGates, PalaceGatesRig } from './palaceGates';
import {
  CinematicPostShader,
  createDiyaFlameMaterial,
  createGoldDustMaterial,
  createGoldFoilMaterial
} from './shaders';
import { createPalaceEnvironment } from './textures';

export type QualityTier = 'high' | 'medium' | 'low';

interface DiyaFloat {
  x: number;
  y: number;
  z: number;
  speed: number;
  phase: number;
}

interface FireworkBurst {
  points: THREE.Points;
  velocities: Float32Array;
  origin: THREE.Vector3;
  age: number;
  life: number;
}

export class RoyalWorld {
  public renderer: THREE.WebGLRenderer;
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public gates: PalaceGatesRig;
  public quality: QualityTier;

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private cinematicPass: ShaderPass | null = null;

  private spline: THREE.CatmullRomCurve3;
  private lookSpline: THREE.CatmullRomCurve3;
  private dustMat: THREE.ShaderMaterial;
  private diyaFlameMat: THREE.ShaderMaterial;
  private mandalaGroup: THREE.Group;
  private courtyardMandala: THREE.Group;
  private archTunnelGroup: THREE.Group;
  private diyaBowls: THREE.InstancedMesh;
  private diyaFlames: THREE.InstancedMesh;
  private diyaData: DiyaFloat[] = [];
  private skyLanterns: THREE.Group[] = [];
  private fireworks: FireworkBurst[] = [];

  private clock = new THREE.Clock();
  private rafId = 0;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private gatesHovered = false;
  private hoverGlow = 0;

  // Interactive camera & sequence state
  public state = {
    mode: 'gates-idle' as 'gates-idle' | 'gates-opening' | 'scroll',
    doorOpen: 0,
    dollyT: 0, // 0 at z=14, 1 at z=2.5 (courtyard entry)
    scrollProgress: 0, // 0..1 across scenes 2..7
    dustSurge: 0,
    bloomBoost: 0,
    chromaticBoost: 0,
    ripple: 0,
    parallaxX: 0,
    parallaxY: 0,
    targetParallaxX: 0,
    targetParallaxY: 0
  };

  private dummy = new THREE.Object3D();

  constructor(canvas: HTMLCanvasElement) {
    this.quality = this.detectQuality();

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.quality === 'high',
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality === 'high' ? 2 : 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#130306');
    this.scene.fog = new THREE.FogExp2('#150307', 0.022);

    this.scene.environment = createPalaceEnvironment(this.renderer);

    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 180);
    this.camera.position.set(0, 0.45, 13.8);

    // Ambient twilight fill
    const hemi = new THREE.HemisphereLight('#f3dfa2', '#1a0508', 0.42);
    this.scene.add(hemi);

    // ── CONTINUOUS CAMERA SPLINE (SCENES 2 → 7) ──
    this.spline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.35, 2.2),    // Just inside the Palace Gates
      new THREE.Vector3(0, 0.5, -13.0),   // Scene 2: The Courtyard
      new THREE.Vector3(0.4, 0.65, -31.0),// Scene 3: The Invitation (Jharokha)
      new THREE.Vector3(0, 0.5, -51.0),   // Scene 4: The Names (Arch Tunnel)
      new THREE.Vector3(-0.35, 0.4, -74.0),// Scene 5: Golden Moments
      new THREE.Vector3(0, 0.6, -93.0),   // Gallery & Countdown approach
      new THREE.Vector3(0, 0.85, -108.0)  // Scene 7: Grand Finale Night Sky
    ]);

    this.lookSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.2, -16.0),
      new THREE.Vector3(0, 0.4, -34.0),
      new THREE.Vector3(0, 0.55, -54.0),
      new THREE.Vector3(0, 0.45, -78.0),
      new THREE.Vector3(0, 0.35, -96.0),
      new THREE.Vector3(0, 0.9, -118.0),
      new THREE.Vector3(0, 2.2, -136.0)
    ]);

    // ── BUILD SCENE 1: THE PALACE GATES ──
    this.gates = buildPalaceGates();
    this.scene.add(this.gates.group);

    // ── BUILD DRIFTING GOLD DUST & MARIGOLD PETALS ACROSS WORLD ──
    this.dustMat = createGoldDustMaterial();
    this.buildGlobalParticles();

    // ── BUILD SCENE 2: THE COURTYARD (DIYA POOL, SILHOUETTE ARCHES, MANDALA) ──
    this.diyaFlameMat = createDiyaFlameMaterial();
    const courtyard = this.buildCourtyard();
    this.diyaBowls = courtyard.diyaBowls;
    this.diyaFlames = courtyard.diyaFlames;
    this.courtyardMandala = courtyard.mandala;

    // ── BUILD SCENE 3: JHAROKHA ARCHED WINDOW ──
    this.buildJharokha();

    // ── BUILD SCENE 4: 3D ARCH TUNNEL ──
    this.archTunnelGroup = this.buildArchTunnel();

    // ── BUILD SCENE 6: COUNTDOWN ROTATING 3D MANDALA ──
    this.mandalaGroup = this.buildCountdownMandala();

    // ── BUILD SCENE 7: GRAND FINALE GOLD FIREWORKS & SKY LANTERNS ──
    this.buildGrandFinale();

    // ── BUILD CELESTIAL TWILIGHT STARFIELD CANOPY ──
    this.buildStarfield();

    // ── POSTPROCESSING (Skip on low-end devices for steady 60fps) ──
    if (this.quality !== 'low') {
      this.setupPostprocessing();
    }

    window.addEventListener('resize', this.onResize);
    this.animate();
  }

  private detectQuality(): QualityTier {
    const cores = navigator.hardwareConcurrency || 4;
    const isSmall = window.innerWidth < 640;
    if (this.reducedMotion || cores <= 2) return 'low';
    if (isSmall || cores <= 4) return 'medium';
    return 'high';
  }

  private setupPostprocessing(): void {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const isMobile = window.innerWidth <= 768;
    const bloomStrength = this.quality === 'high' ? 0.5 : 0.36;
    const bloomRes = isMobile
      ? new THREE.Vector2(Math.floor(window.innerWidth * 0.6), Math.floor(window.innerHeight * 0.6))
      : new THREE.Vector2(window.innerWidth, window.innerHeight);

    this.bloomPass = new UnrealBloomPass(bloomRes, bloomStrength, 0.65, 0.72);
    this.composer.addPass(this.bloomPass);

    this.cinematicPass = new ShaderPass(CinematicPostShader);
    this.composer.addPass(this.cinematicPass);
    this.composer.addPass(new OutputPass());
  }

  private buildGlobalParticles(): void {
    const count = this.quality === 'high' ? 900 : this.quality === 'medium' ? 520 : 240;
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const phases = new Float32Array(count);
    const types = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Cluster extra particles around the Gates & throughout the 120-unit journey
      const isHero = i < count * 0.34;
      positions[i * 3] = (Math.random() - 0.5) * (isHero ? 14 : 24);
      positions[i * 3 + 1] = (Math.random() - 0.4) * 11;
      positions[i * 3 + 2] = isHero ? 12 - Math.random() * 18 : -Math.random() * 124;

      scales[i] = 0.55 + Math.random() * 1.35;
      phases[i] = Math.random() * 6.28;
      // ~22% warm marigold petals near gates & Barat
      types[i] = isHero && Math.random() < 0.25 ? 1.0 : 0.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aType', new THREE.BufferAttribute(types, 1));

    const points = new THREE.Points(geo, this.dustMat);
    points.frustumCulled = false;
    this.scene.add(points);
  }

  private buildCourtyard(): {
    diyaBowls: THREE.InstancedMesh;
    diyaFlames: THREE.InstancedMesh;
    mandala: THREE.Group;
  } {
    const group = new THREE.Group();
    group.position.set(0, 0, -20);

    // Deep midnight reflective water pool floor (dark obsidian-oxblood without harsh beige glare)
    const pool = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0c0204'),
        roughness: 0.34,
        metalness: 0.14,
        clearcoat: 0.35,
        clearcoatRoughness: 0.3
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = -3.45;
    group.add(pool);

    // Silhouetted Mughal colonnade arches along left & right sides
    const silhouetteMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#1e070c'),
      roughness: 0.85,
      metalness: 0.12
    });
    const goldEdgeMat = new THREE.MeshBasicMaterial({ color: '#c9a24b', transparent: true, opacity: 0.45 });

    for (let i = 0; i < 4; i++) {
      const z = 8 - i * 5.2;
      for (const side of [-1, 1]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 7.6, 0.55), silhouetteMat);
        pillar.position.set(side * 8.2, 0.35, z);
        group.add(pillar);

        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), silhouetteMat);
        dome.position.set(side * 8.2, 4.35, z);
        group.add(dome);
      }
    }

    // 52 Floating Diyas (InstancedMesh bowls + InstancedMesh flame shader)
    const diyaCount = this.quality === 'low' ? 28 : 52;
    const bowlGeo = new THREE.CylinderGeometry(0.22, 0.11, 0.1, 10);
    const bowlMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#c9a24b'),
      metalness: 0.9,
      roughness: 0.3
    });
    const diyaBowls = new THREE.InstancedMesh(bowlGeo, bowlMat, diyaCount);

    const flameGeo = new THREE.PlaneGeometry(0.22, 0.38);
    const diyaFlames = new THREE.InstancedMesh(flameGeo, this.diyaFlameMat, diyaCount);

    for (let i = 0; i < diyaCount; i++) {
      const spreadX = (Math.random() - 0.5) * 14.5;
      // Keep central reading corridor gently clear
      const x = Math.abs(spreadX) < 1.6 ? spreadX + Math.sign(spreadX || 1) * 1.8 : spreadX;
      this.diyaData.push({
        x,
        y: -3.2 + Math.random() * 7.2,
        z: -10 - Math.random() * 20,
        speed: 0.18 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2
      });
    }

    this.scene.add(diyaBowls, diyaFlames);

    // Rotating 3D gold mandala behind Courtyard
    const mandala = new THREE.Group();
    mandala.position.set(0, 0.65, -27);
    const ringRadii = [2.4, 3.2, 4.1];
    ringRadii.forEach((r, idx) => {
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.022, 8, 64),
        idx === 1 ? createGoldFoilMaterial() : goldEdgeMat
      );
      mandala.add(torus);
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), goldEdgeMat);
      petal.position.set(Math.cos(a) * 3.2, Math.sin(a) * 3.2, 0);
      petal.rotation.z = a;
      mandala.add(petal);
    }
    this.scene.add(mandala);

    const courtyardLight = new THREE.PointLight('#ffbe66', 24, 28, 1.5);
    courtyardLight.position.set(0, 2.5, -18);
    this.scene.add(courtyardLight);

    this.scene.add(group);
    return { diyaBowls, diyaFlames, mandala };
  }

  private buildJharokha(): void {
    const group = new THREE.Group();
    group.position.set(0, 0.55, -39.5);

    const outer = new THREE.Shape();
    outer.moveTo(-4.4, -3.2);
    outer.lineTo(4.4, -3.2);
    outer.lineTo(4.4, 2.8);
    outer.lineTo(-4.4, 2.8);
    outer.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-2.5, -2.5);
    hole.lineTo(2.5, -2.5);
    hole.lineTo(2.5, 0.8);
    hole.bezierCurveTo(2.2, 1.8, 1.0, 2.3, 0, 2.55);
    hole.bezierCurveTo(-1.0, 2.3, -2.2, 1.8, -2.5, 0.8);
    hole.closePath();
    outer.holes.push(hole);

    const jharokhaMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#270a10'),
      roughness: 0.6,
      metalness: 0.25
    });
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outer, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03 }),
      jharokhaMat
    );
    group.add(mesh);

    const goldWire = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(hole.getPoints(40)),
      new THREE.LineBasicMaterial({ color: '#c9a24b', transparent: true, opacity: 0.65 })
    );
    goldWire.position.z = 0.4;
    group.add(goldWire);

    const warmGlow = new THREE.PointLight('#f3dfa2', 18, 22, 1.6);
    warmGlow.position.set(0, 0.6, -2.0);
    group.add(warmGlow);

    this.scene.add(group);
  }

  private buildArchTunnel(): THREE.Group {
    const group = new THREE.Group();
    const archMat = new THREE.LineBasicMaterial({ color: '#c9a24b', transparent: true, opacity: 0.42 });

    const archPts: THREE.Vector3[] = [];
    const w = 4.6;
    const h = 3.2;
    archPts.push(new THREE.Vector3(-w, -3.4, 0), new THREE.Vector3(-w, 0.6, 0));
    const c1 = new THREE.CubicBezierCurve3(
      new THREE.Vector3(-w, 0.6, 0),
      new THREE.Vector3(-w * 0.85, h * 0.72, 0),
      new THREE.Vector3(-w * 0.35, h * 0.96, 0),
      new THREE.Vector3(0, h + 0.5, 0)
    );
    const c2 = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0, h + 0.5, 0),
      new THREE.Vector3(w * 0.35, h * 0.96, 0),
      new THREE.Vector3(w * 0.85, h * 0.72, 0),
      new THREE.Vector3(w, 0.6, 0)
    );
    archPts.push(...c1.getPoints(16), ...c2.getPoints(16), new THREE.Vector3(w, -3.4, 0));

    const archGeo = new THREE.BufferGeometry().setFromPoints(archPts);

    for (let i = 0; i < 12; i++) {
      const line = new THREE.Line(archGeo, archMat);
      line.position.set(0, 0.4, -52 - i * 3.8);
      const s = 1 + i * 0.04;
      line.scale.set(s, s, 1);
      group.add(line);
    }

    this.scene.add(group);
    return group;
  }

  private buildCountdownMandala(): THREE.Group {
    const group = new THREE.Group();
    group.position.set(0, 0.7, -104);

    const goldLineMat = new THREE.MeshBasicMaterial({
      color: '#c9a24b',
      transparent: true,
      opacity: 0.52,
      wireframe: true
    });

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.03, 6, 48), goldLineMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.025, 6, 64), goldLineMat);
    const ring3 = new THREE.Mesh(new THREE.RingGeometry(2.6, 4.1, 24, 2), goldLineMat);
    group.add(ring1, ring2, ring3);

    this.scene.add(group);
    return group;
  }

  private buildGrandFinale(): void {
    // Rising golden sky lanterns in the night sky
    const lanternMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffcf78'),
      transparent: true,
      opacity: 0.72
    });
    const lanternCount = this.quality === 'low' ? 10 : 22;

    for (let i = 0; i < lanternCount; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.36, 8), lanternMat);
      g.add(body);
      g.position.set(
        (Math.random() - 0.5) * 22,
        -4 + Math.random() * 14,
        -116 - Math.random() * 16
      );
      g.userData = { speed: 0.25 + Math.random() * 0.35, phase: Math.random() * 6.28 };
      this.skyLanterns.push(g);
      this.scene.add(g);
    }

    // Restrained Gold-Only GPU Particle Fireworks (3 staggered bursts)
    const burstOrigins = [
      new THREE.Vector3(-5.2, 4.2, -124),
      new THREE.Vector3(5.6, 5.1, -127),
      new THREE.Vector3(0.2, 6.2, -130)
    ];

    const perBurst = this.quality === 'low' ? 45 : 95;
    burstOrigins.forEach((origin, idx) => {
      const positions = new Float32Array(perBurst * 3);
      const velocities = new Float32Array(perBurst * 3);

      for (let i = 0; i < perBurst; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 1.8 + Math.random() * 2.6;
        velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
        velocities[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
        velocities[i * 3 + 2] = Math.cos(phi) * speed * 0.5;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: '#f3dfa2',
        size: 0.22,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const points = new THREE.Points(geo, mat);
      points.position.copy(origin);
      this.scene.add(points);

      this.fireworks.push({
        points,
        velocities,
        origin,
        age: idx * 1.4,
        life: 4.2
      });
    });
  }

  private buildStarfield(): void {
    const count = this.quality === 'low' ? 140 : 340;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 85;
      positions[i * 3 + 1] = 2.5 + Math.random() * 28;
      positions[i * 3 + 2] = -8 - Math.random() * 145;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#f3dfa2',
      size: 0.14,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const stars = new THREE.Points(geo, mat);
    stars.frustumCulled = false;
    this.scene.add(stars);
  }

  public setParallax(nx: number, ny: number): void {
    this.state.targetParallaxX = THREE.MathUtils.clamp(nx, -1, 1);
    this.state.targetParallaxY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  /**
   * Raycasts pointer/touch coordinates against the 3D Palace Doors (left & right leaves + arch frame).
   */
  public hitTestGates(clientX: number, clientY: number): boolean {
    if (this.state.mode !== 'gates-idle') return false;
    this.pointerNdc.x = (clientX / window.innerWidth) * 2 - 1;
    this.pointerNdc.y = -(clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(
      [this.gates.leftPivot, this.gates.rightPivot],
      true
    );
    return hits.length > 0;
  }

  public setGatesHover(hovered: boolean): void {
    this.gatesHovered = hovered;
  }

  /**
   * Launches an instant extra golden firework burst in the Grand Finale night sky.
   */
  public triggerExtraFirework(): void {
    if (this.fireworks.length === 0) return;
    // Reset the oldest firework at a slightly randomized sky position
    let oldest = this.fireworks[0];
    for (const fw of this.fireworks) {
      if (fw.age > oldest.age) oldest = fw;
    }
    oldest.age = 0;
    oldest.points.position.set(
      (Math.random() - 0.5) * 9,
      3.8 + Math.random() * 3.2,
      -124 - Math.random() * 6
    );
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.85 ? 50 : 44;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.dustMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, this.quality === 'high' ? 2 : 1.5);
  };

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Smooth parallax damping
    this.state.parallaxX += (this.state.targetParallaxX - this.state.parallaxX) * 0.05;
    this.state.parallaxY += (this.state.targetParallaxY - this.state.parallaxY) * 0.05;

    // Update Gates & Shaders (including subtle golden invitation glow when hovering doors)
    this.hoverGlow += ((this.gatesHovered && this.state.mode === 'gates-idle' ? 1 : 0) - this.hoverGlow) * 0.08;
    this.gates.update(elapsed, this.state.doorOpen);
    if (this.hoverGlow > 0.01) {
      this.gates.portalFloodLight.intensity += this.hoverGlow * 28;
      this.gates.godRayMat.uniforms.uIntensity.value += this.hoverGlow * 0.22;
    }
    this.dustMat.uniforms.uTime.value = elapsed;
    this.dustMat.uniforms.uSurge.value = this.state.dustSurge;
    this.diyaFlameMat.uniforms.uTime.value = elapsed;

    // Camera positioning by state (responsive framing for mobile portrait & desktop widescreen)
    const isPortrait = this.camera.aspect < 0.85;
    if (isPortrait && this.camera.fov !== 50) {
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
    }
    const baseGateZ = isPortrait ? 15.8 : 13.4;

    if (this.state.mode === 'gates-idle') {
      const driftX = this.reducedMotion ? 0 : Math.sin(elapsed * 0.35) * 0.28;
      const driftY = this.reducedMotion ? 0 : Math.cos(elapsed * 0.28) * 0.14;
      const driftZ = this.reducedMotion ? 0 : Math.sin(elapsed * 0.22) * 0.32;
      this.camera.position.set(
        driftX + this.state.parallaxX * 0.55,
        0.55 + driftY - this.state.parallaxY * 0.35,
        baseGateZ + driftZ
      );
      this.camera.lookAt(this.state.parallaxX * 0.2, 0.35, 0);
    } else if (this.state.mode === 'gates-opening') {
      const startZ = baseGateZ;
      const endZ = 2.2;
      const curZ = THREE.MathUtils.lerp(startZ, endZ, this.state.dollyT);
      const curY = THREE.MathUtils.lerp(0.55, 0.35, this.state.dollyT);
      this.camera.position.set(this.state.parallaxX * 0.25, curY, curZ);
      this.camera.lookAt(0, 0.3, -16);
    } else {
      const t = THREE.MathUtils.clamp(this.state.scrollProgress, 0, 1);
      const pos = this.spline.getPointAt(t);
      const look = this.lookSpline.getPointAt(t);
      this.camera.position.set(
        pos.x + this.state.parallaxX * 0.65,
        pos.y - this.state.parallaxY * 0.4,
        pos.z
      );
      this.camera.lookAt(look.x + this.state.parallaxX * 0.35, look.y, look.z);
    }

    // Update Floating Courtyard Diyas
    for (let i = 0; i < this.diyaData.length; i++) {
      const d = this.diyaData[i];
      const y = -3.2 + ((d.y + 3.2 + elapsed * d.speed) % 7.4);
      const x = d.x + Math.sin(elapsed * 0.55 + d.phase) * 0.22;
      this.dummy.position.set(x, y, d.z);
      this.dummy.rotation.set(0, 0, 0);
      this.dummy.scale.set(1, 1, 1);
      this.dummy.updateMatrix();
      this.diyaBowls.setMatrixAt(i, this.dummy.matrix);

      this.dummy.position.set(x, y + 0.21, d.z);
      this.dummy.updateMatrix();
      this.diyaFlames.setMatrixAt(i, this.dummy.matrix);
    }
    this.diyaBowls.instanceMatrix.needsUpdate = true;
    this.diyaFlames.instanceMatrix.needsUpdate = true;

    // Rotate Mandalas & Arch Tunnel subtle shimmer
    if (!this.reducedMotion) {
      this.courtyardMandala.rotation.z = elapsed * 0.07;
      this.mandalaGroup.rotation.z = -elapsed * 0.085;
      this.archTunnelGroup.children.forEach((child, idx) => {
        child.rotation.z = Math.sin(elapsed * 0.2 + idx * 0.25) * 0.015;
      });
    }

    // Rising Sky Lanterns
    for (const l of this.skyLanterns) {
      l.position.y += l.userData.speed * dt;
      l.position.x += Math.sin(elapsed * 0.7 + l.userData.phase) * 0.004;
      if (l.position.y > 11) l.position.y = -4.5;
    }

    // Restrained Gold Fireworks in Scene 7
    for (const fw of this.fireworks) {
      fw.age += dt;
      if (fw.age > fw.life) {
        fw.age = 0;
      }
      const pAttr = fw.points.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = pAttr.array as Float32Array;
      const t = fw.age;
      const drag = 0.88;
      for (let i = 0; i < arr.length / 3; i++) {
        const vx = fw.velocities[i * 3];
        const vy = fw.velocities[i * 3 + 1];
        const vz = fw.velocities[i * 3 + 2];
        const factor = (1 - Math.exp(-t * drag)) / drag;
        arr[i * 3] = vx * factor;
        arr[i * 3 + 1] = vy * factor - 0.42 * t * t;
        arr[i * 3 + 2] = vz * factor;
      }
      pAttr.needsUpdate = true;
      const mat = fw.points.material as THREE.PointsMaterial;
      const fadeIn = Math.min(1, t / 0.25);
      const fadeOut = Math.max(0, 1 - t / fw.life);
      mat.opacity = fadeIn * fadeOut * 0.92;
    }

    // Update Postprocessing uniforms
    if (this.composer && this.bloomPass && this.cinematicPass) {
      const baseBloom = this.quality === 'high' ? 0.52 : 0.38;
      this.bloomPass.strength = baseBloom + this.state.bloomBoost;
      this.cinematicPass.uniforms.uTime.value = elapsed;
      this.cinematicPass.uniforms.uChromatic.value = 0.0007 + this.state.chromaticBoost;
      this.cinematicPass.uniforms.uRipple.value = this.state.ripple;
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    this.renderer.dispose();
  }
}
