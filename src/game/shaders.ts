import * as THREE from 'three';

/**
 * Physically inspired Rayleigh + Mie atmospheric scattering sky dome.
 * Mobile-friendly single-pass fragment shader with zero external textures.
 * Intentionally keeps the sun glow natural and soft (no harsh focus flares/cones).
 */
export function createAtmosphericSkyMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color(0x1f5ca8) },
      uHorizon: { value: new THREE.Color(0xd9be9a) },
      uGround: { value: new THREE.Color(0x52483c) },
      uSunColor: { value: new THREE.Color(0xffdfa8) },
      uSunDir: { value: new THREE.Vector3(0.08, 0.22, -0.97).normalize() },
      uTime: { value: 0 },
      uNightFactor: { value: 0 },
      uCloudOpacity: { value: 0.28 },
      uStarStrength: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uTime;
      uniform float uNightFactor;
      uniform float uCloudOpacity;
      uniform float uStarStrength;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -1.0, 1.0);

        // Optical depth Rayleigh sky gradient
        float up = clamp(h, 0.0, 1.0);
        vec3 col = mix(uHorizon, uZenith, pow(up, 0.52));

        // Soft Mie atmospheric scatter + warm golden-hour rim around sun azimuth
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieWide = pow(sunDot, 4.5) * 0.30 * (1.0 - uNightFactor * 0.7);
        float mieCore = pow(sunDot, 24.0) * 0.28 * (1.0 - uNightFactor * 0.8);
        float mieBand = pow(1.0 - up, 3.0) * (0.14 + pow(sunDot, 2.0) * 0.26);
        col += uSunColor * (mieWide + mieCore + mieBand);
        // Subtle twilight magenta-peach warmth near horizon
        vec3 duskTint = vec3(0.95, 0.44, 0.56);
        col = mix(col, duskTint, pow(1.0 - up, 5.0) * (0.08 + uNightFactor * 0.16) * (1.0 - uNightFactor * 0.45));

        // Layered high-altitude sunlit wispy cirrus clouds
        if (up > 0.025) {
          vec2 uv = dir.xz / (up + 0.16) * 0.65 + vec2(uTime * 0.011, -uTime * 0.006);
          float cl = smoothstep(0.42, 0.78, fbm(uv));
          float fade = smoothstep(0.025, 0.24, up) * (1.0 - smoothstep(0.75, 0.98, up));
          vec3 cloudCol = mix(vec3(0.96, 0.97, 0.99), uSunColor, 0.42 + mieWide);
          cloudCol = mix(cloudCol, vec3(0.28, 0.34, 0.50), uNightFactor * 0.75);
          col = mix(col, cloudCol, cl * fade * (uCloudOpacity + 0.06));
        }

        // Crisp subtle starfield during dark weather / night
        if (uStarStrength > 0.01 && up > 0.06) {
          vec2 starUv = floor(dir.xz / (up + 0.22) * 120.0);
          float s = hash21(starUv);
          if (s > 0.991) {
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + s * 90.0);
            float starAlpha = smoothstep(0.06, 0.35, up) * uStarStrength * twinkle;
            col += vec3(0.88, 0.92, 1.0) * starAlpha;
          }
        }

        // Ground bounce below horizon
        if (h < 0.0) {
          col = mix(uHorizon, uGround, smoothstep(0.0, -0.25, h));
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}

/**
 * Realistic single-pass animated ocean & harbour water surface shader.
 * Features multi-octave wave normals, Schlick Fresnel sky reflections,
 * shallow-to-deep depth tinting, and animated shoreline surf foam along
 * the railway viaduct embankment edges.
 */
export function createOceanWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: false,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uScrollZ: { value: 0 },
      uDeepColor: { value: new THREE.Color(0x063f5e) },
      uShallowColor: { value: new THREE.Color(0x1688a2) },
      uSkyZenith: { value: new THREE.Color(0x1f5ca8) },
      uSkyHorizon: { value: new THREE.Color(0xd9be9a) },
      uSunColor: { value: new THREE.Color(0xffdfa8) },
      uSunDir: { value: new THREE.Vector3(0.08, 0.22, -0.97).normalize() },
      uFogColor: { value: new THREE.Color(0xcfb997) },
      uFogDensity: { value: 0.0085 },
      uDetailScale: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uScrollZ;
      varying vec3 vWorldPos;
      varying vec2 vUvWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Subtle vertical surface undulation
        float w = sin(wp.x * 0.28 + uTime * 1.15) * 0.07 + cos((wp.z + uScrollZ) * 0.22 + uTime * 0.85) * 0.06;
        wp.y += w;
        vWorldPos = wp.xyz;
        vUvWorld = vec2(wp.x, wp.z + uScrollZ);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uDetailScale;
      varying vec3 vWorldPos;
      varying vec2 vUvWorld;

      float waveHeight(vec2 p, float t) {
        float h = 0.0;
        h += sin(p.x * 0.55 + p.y * 0.31 + t * 1.6) * 0.35;
        h += sin(p.x * -0.37 + p.y * 0.68 + t * 1.25) * 0.28;
        h += sin(p.x * 1.12 + p.y * -0.94 + t * 2.1) * 0.16 * uDetailScale;
        h += cos(p.x * 0.82 + p.y * 1.45 - t * 1.85) * 0.12 * uDetailScale;
        return h;
      }

      void main() {
        vec2 p = vUvWorld * 0.62;
        float eps = 0.18;
        float hC = waveHeight(p, uTime);
        float hX = waveHeight(p + vec2(eps, 0.0), uTime);
        float hZ = waveHeight(p + vec2(0.0, eps), uTime);
        vec3 N = normalize(vec3((hC - hX) * 0.85, 1.0, (hC - hZ) * 0.85));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float NoV = max(dot(N, V), 0.0);

        // Schlick Fresnel reflection against live sky gradient
        float fresnel = 0.04 + 0.96 * pow(1.0 - NoV, 4.2);
        vec3 R = reflect(-V, N);
        float skyMix = clamp(R.y, 0.0, 1.0);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, pow(skyMix, 0.6));

        // Shallow turquoise near the viaduct embankment, deep marine further out
        float distFromTrack = abs(vWorldPos.x);
        float shallowMask = 1.0 - smoothstep(5.5, 22.0, distFromTrack);
        vec3 baseWater = mix(uDeepColor, uShallowColor, shallowMask * 0.78);
        vec3 col = mix(baseWater, skyRefl, fresnel * 0.78);

        // Soft diffused sun sheen across ripples (gentle, never a harsh blinding beam)
        vec3 H = normalize(normalize(uSunDir) + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0) * 0.34;
        col += uSunColor * spec;

        // Animated shoreline & viaduct surf foam right alongside the concrete piers
        float edgeWave = sin(vUvWorld.y * 0.55 + uTime * 2.2) * 0.45 + cos(vUvWorld.y * 0.31 - uTime * 1.4) * 0.35;
        float foamDist = distFromTrack - (6.45 + edgeWave * 0.65);
        float foamLine = (1.0 - smoothstep(0.0, 2.2, max(0.0, foamDist))) * step(4.6, distFromTrack);
        float crestFoam = smoothstep(0.45, 0.86, hC) * 0.28 * uDetailScale;
        float foam = clamp(foamLine * 0.72 + crestFoam, 0.0, 0.82);
        col = mix(col, mix(vec3(0.86, 0.93, 0.96), uSunColor, 0.14), foam);

        // Exponential aerial perspective fog matching the scene
        float viewDist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * viewDist * viewDist);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
}
