import * as THREE from 'three';

/**
 * 1. Brushed-Gold Foil Shimmer Shader
 * Used on royal monogram crest, mandala rings, and accent moldings.
 */
export function createGoldFoilMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSweep: { value: 0.5 },
      uColorDark: { value: new THREE.Color('#6f4f18') },
      uColorMid: { value: new THREE.Color('#c9a24b') },
      uColorHighlight: { value: new THREE.Color('#fff2c6') }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSweep;
      uniform vec3 uColorDark;
      uniform vec3 uColorMid;
      uniform vec3 uColorHighlight;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      void main() {
        // Fine horizontal brushed metal grain
        float brush = hash(vec2(floor(vUv.y * 260.0), floor(vUv.x * 18.0))) * 0.14;
        float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.4);
        float diag = vUv.x * 0.75 + vUv.y * 0.35;
        float shimmerPos = fract(uSweep + uTime * 0.09);
        float sweepBand = exp(-pow((diag - shimmerPos) * 5.5, 2.0));

        vec3 col = mix(uColorDark, uColorMid, 0.55 + brush + fresnel * 0.45);
        col = mix(col, uColorHighlight, clamp(sweepBand * 0.85 + fresnel * 0.35, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

/**
 * 2. Drifting Gold Dust & Marigold Petal Particles Shader
 */
export function createGoldDustMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uSurge: { value: 0 }, // 0 in idle, spikes during gate opening & Barat
      uGold: { value: new THREE.Color('#f3dfa2') },
      uMarigold: { value: new THREE.Color('#e68a2e') }
    },
    vertexShader: /* glsl */ `
      attribute float aScale;
      attribute float aPhase;
      attribute float aType; // 0 = gold dust, 1 = marigold petal
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uSurge;
      varying float vAlpha;
      varying float vType;

      void main() {
        vec3 pos = position;
        float t = uTime * 0.35 + aPhase;
        pos.x += sin(t * 1.1 + pos.y * 0.4) * 0.45;
        pos.y += cos(t * 0.85 + pos.x * 0.3) * 0.35 + mod(uTime * 0.16 + aPhase, 4.0) * 0.15;
        // Surge forward toward camera when gates open
        pos.z += uSurge * (6.5 + aPhase * 2.2);

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPos;

        float dist = max(-mvPos.z, 1.0);
        float baseSize = mix(18.0, 42.0, aType) * aScale;
        gl_PointSize = clamp((baseSize * uPixelRatio) / dist, 1.5, 28.0);

        float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + aPhase * 6.28);
        vAlpha = twinkle * smoothstep(55.0, 8.0, dist);
        vType = aType;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uGold;
      uniform vec3 uMarigold;
      varying float vAlpha;
      varying float vType;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;

        // Soft circular glow for gold dust; subtle elongated petal feel for marigold
        float soft = smoothstep(0.5, 0.05, d);
        float core = smoothstep(0.22, 0.0, d);
        vec3 col = mix(uGold, uMarigold, vType * 0.72);
        col += vec3(0.35, 0.25, 0.1) * core;
        gl_FragColor = vec4(col, soft * vAlpha * mix(0.75, 0.9, vType));
      }
    `
  });
}

/**
 * 3. Flickering Diya Flame Shader (InstancedMesh-compatible)
 */
export function createDiyaFlameMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;

      void main() {
        vUv = uv;
        vec3 pos = position;
        #ifdef USE_INSTANCING
          vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float seed = fract(sin(dot(instOrigin.xz, vec2(12.9898, 78.233))) * 43758.5453);
        #else
          float seed = 0.37;
        #endif
        vSeed = seed;

        // Gentle organic sway at the tip of the flame
        float tip = smoothstep(0.0, 1.0, uv.y);
        float sway = sin(uTime * 5.2 + seed * 30.0) * 0.065 + sin(uTime * 11.4 + seed * 12.0) * 0.025;
        pos.x += sway * tip;
        pos.y *= 0.92 + 0.14 * sin(uTime * 7.8 + seed * 20.0);

        #ifdef USE_INSTANCING
          vec4 mvPos = modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
        #else
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        #endif
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying float vSeed;

      void main() {
        // Teardrop flame mask
        vec2 p = vUv;
        float width = sin(p.y * 3.14159) * (1.0 - p.y * 0.55) * 0.48;
        float dist = abs(p.x - 0.5) / max(width, 0.001);
        float mask = smoothstep(1.15, 0.15, dist) * smoothstep(0.0, 0.14, p.y) * smoothstep(1.0, 0.72, p.y);

        float flicker = 0.85 + 0.15 * sin(uTime * 13.0 + vSeed * 40.0);
        vec3 outerCol = vec3(0.95, 0.42, 0.08);
        vec3 midCol = vec3(1.0, 0.82, 0.38);
        vec3 coreCol = vec3(1.0, 0.98, 0.88);

        vec3 col = mix(outerCol, midCol, smoothstep(0.9, 0.25, dist));
        col = mix(col, coreCol, smoothstep(0.45, 0.0, dist) * (1.0 - p.y * 0.65));

        gl_FragColor = vec4(col * flicker * 1.45, mask * 0.92);
      }
    `
  });
}

/**
 * 5. Soft Volumetric God-Rays Shader
 */
export function createGodRayMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.38 },
      uColor: { value: new THREE.Color('#f3dfa2') }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      varying vec2 vUv;

      void main() {
        float beam = sin(vUv.x * 16.0 + uTime * 0.35) * 0.5 + 0.5;
        float beam2 = sin(vUv.x * 29.0 - uTime * 0.22) * 0.5 + 0.5;
        float rays = mix(0.45, 1.0, beam * 0.6 + beam2 * 0.4);

        float horizFade = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
        float vertFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);

        float alpha = rays * horizFade * vertFade * uIntensity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `
  });
}

/**
 * 4. Liquid / Gold Ripple + Film Grain + Vignette + Chromatic Aberration Postprocessing Shader
 */
export const CinematicPostShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uChromatic: { value: 0.0008 },
    uRipple: { value: 0.0 },
    uVignette: { value: 0.58 },
    uGrain: { value: 0.032 }
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uChromatic;
    uniform float uRipple;
    uniform float uVignette;
    uniform float uGrain;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 uv = vUv;
      vec2 center = uv - 0.5;
      float dist = length(center);

      // Liquid-ripple radial distortion on transitions
      if (uRipple > 0.001) {
        float wave = sin(dist * 28.0 - uTime * 9.0) * 0.016 * uRipple * smoothstep(0.85, 0.05, dist);
        uv += normalize(center + 0.0001) * wave;
      }

      // Subtle chromatic aberration stronger toward edges & during transitions
      float ca = uChromatic * (0.4 + dist * 1.4);
      vec2 offset = center * ca;
      float r = texture2D(tDiffuse, uv + offset).r;
      float g = texture2D(tDiffuse, uv).g;
      float b = texture2D(tDiffuse, uv - offset).b;
      vec3 col = vec3(r, g, b);

      // Golden sheen during liquid ripple
      col += vec3(0.95, 0.82, 0.45) * uRipple * 0.14 * smoothstep(0.65, 0.0, abs(dist - 0.35));

      // Luxury oxblood-tinted vignette
      float vig = smoothstep(0.95, 0.28, dist);
      col = mix(vec3(0.06, 0.01, 0.02), col, mix(1.0 - uVignette, 1.0, vig));

      // Ultra-fine film grain
      float grain = (rand(uv * 320.0 + fract(uTime)) - 0.5) * uGrain;
      col += grain;

      gl_FragColor = vec4(col, 1.0);
    }
  `
};
