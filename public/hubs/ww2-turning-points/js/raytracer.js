import {
  createPrestigeMapTextures,
  createTacticalSectorCanvas,
  latLonToMapXZ,
  loadHdSectorsData,
  loadWorldGeoData,
} from "./worldmap.js?v=12";
import { SpitfireSquadronRenderer } from "./aircraft3d.js?v=12";

const VERT_SRC = `#version 300 es
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform vec2 uResolution;
uniform float uTime;
uniform vec3 uCamPos;
uniform vec3 uCamTarget;
uniform vec3 uAccent;
uniform vec2 uBeaconPos;
uniform vec2 uPrevBeaconPos;
uniform float uFxLevel;
uniform float uTimelineVel;
uniform float uReducedMotion;
uniform float uZoom;
uniform float uBiomeId;
uniform float uDawnMode;
uniform vec2 uSectorCenter;
uniform vec2 uSectorSpan;
uniform sampler2D uMapTex;
uniform sampler2D uReliefTex;
uniform sampler2D uSectorTex;
uniform sampler2D uSectorReliefTex;

const float PI = 3.14159265359;
const float BASE_Y = -0.92;
const float RELIEF_AMP = 0.072;

float ign(vec2 px) {
  return fract(52.9829189 * fract(dot(px, vec2(0.06711056, 0.00583715))));
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = m * p * 2.03;
    a *= 0.5;
  }
  return v;
}

// High-frequency ridged multifractal micro-relief for crisp 4K hillside & cliff detail
float ridgedMicro(vec2 p) {
  float n1 = 1.0 - abs(noise2(p) * 2.0 - 1.0);
  float n2 = 1.0 - abs(noise2(p * 2.35 + vec2(4.2, -1.9)) * 2.0 - 1.0);
  return (n1 * n1 * 0.65 + n2 * n2 * 0.35);
}

vec2 worldToMapUv(vec2 xz) {
  return vec2(fract((xz.x / 9.6) + 0.5), (xz.y / 4.8) + 0.5);
}

bool inMapBounds(vec2 uv) {
  return uv.y >= 0.01 && uv.y <= 0.99;
}

vec2 worldToSectorUv(vec2 xz) {
  float dx = xz.x - uSectorCenter.x;
  if (dx > 4.8) dx -= 9.6;
  else if (dx < -4.8) dx += 9.6;
  float dz = xz.y - uSectorCenter.y;
  return vec2(
    0.5 + dx / max(2.0 * uSectorSpan.x, 0.001),
    0.5 + dz / max(2.0 * uSectorSpan.y, 0.001)
  );
}

// Blends smoothly from 1024x512 global relief to 1024x1024 1:10m HD local sector relief + carved 3D rivers!
vec4 sampleRelief(vec2 xz) {
  vec2 uv = worldToMapUv(xz);
  vec4 glob = inMapBounds(uv) ? texture(uReliefTex, uv) : vec4(0.0, 0.5, 0.5, 0.0);

  float zoomBlend = smoothstep(1.35, 2.55, uZoom);
  if (zoomBlend > 0.005) {
    vec2 secUv = worldToSectorUv(xz);
    if (secUv.x >= 0.0 && secUv.x <= 1.0 && secUv.y >= 0.0 && secUv.y <= 1.0) {
      float radial = 1.0 - smoothstep(0.33, 0.49, length(secUv - vec2(0.5)));
      vec4 loc = texture(uSectorReliefTex, secUv);
      return mix(glob, loc, radial * zoomBlend);
    }
  }
  return glob;
}

float effectiveReliefAmp() {
  // Keeps 3D bluffs, river valleys, and mountains dramatic yet realistically proportioned up to 46x zoom
  return RELIEF_AMP / pow(max(uZoom, 1.0), 0.72);
}

float terrainY(vec2 xz) {
  return BASE_Y + sampleRelief(xz).r * effectiveReliefAmp();
}

// ---------------- PBR GGX HELPERS ----------------
float D_GGX(float NoH, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = (NoH * NoH) * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 0.0001);
}

float G_Smith(float NoV, float NoL, float rough) {
  float r = rough + 1.0;
  float k = (r * r) / 8.0;
  float gv = NoV / (NoV * (1.0 - k) + k);
  float gl = NoL / (NoL * (1.0 - k) + k);
  return gv * gl;
}

vec3 F_Schlick(float cosTheta, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

// ---------------- DELICATE PRECISION BRASS & CRYSTAL MONUMENT ----------------
float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdConeSpire(vec3 p, float h, float r1, float r2) {
  vec2 q = vec2(length(p.xz), p.y);
  vec2 k1 = vec2(r2, h);
  vec2 k2 = vec2(r2 - r1, 2.0 * h);
  vec2 ca = vec2(q.x - min(q.x, (q.y < 0.0) ? r1 : r2), abs(q.y) - h);
  vec2 cb = q - k1 + k2 * clamp(dot(k1 - q, k2) / dot(k2, k2), 0.0, 1.0);
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot(ca, ca), dot(cb, cb)));
}

// Scales linearly with 1/uZoom^0.96 so at 20x-45x tactical zoom it becomes a razor-fine jewel pin
// that never obscures Omaha Beach, Battleship Row, or Stalingrad's riverfront!
vec2 mapMonument(vec3 p, float baseElev) {
  float s = 1.0 / pow(max(uZoom, 1.0), 0.96);
  vec3 bp = (p - vec3(uBeaconPos.x, baseElev, uBeaconPos.y)) / s;

  float rOuter = sdTorus(bp - vec3(0.0, 0.008, 0.0), vec2(0.165, 0.0075));
  float rInner = sdTorus(bp - vec3(0.0, 0.011, 0.0), vec2(0.080, 0.0055));
  float collar = sdConeSpire(bp - vec3(0.0, 0.020, 0.0), 0.018, 0.034, 0.018);
  float brassD = min(min(rOuter, rInner), collar);
  vec2 res = vec2(brassD * s, 2.0);

  float spire = sdConeSpire(bp - vec3(0.0, 0.145, 0.0), 0.115, 0.016, 0.003) * s;
  float midRing = sdTorus(bp - vec3(0.0, 0.085, 0.0), vec2(0.038, 0.0038)) * s;
  if (midRing < res.x) res = vec2(midRing, 2.0);
  if (spire < res.x) res = vec2(spire, 4.0);

  return res;
}

vec3 calcMonumentNormal(vec3 p, float baseElev) {
  float eps = 0.0011 / pow(max(uZoom, 1.0), 0.85);
  vec2 e = vec2(eps, -eps);
  return normalize(
    e.xyy * mapMonument(p + e.xyy, baseElev).x +
    e.yyx * mapMonument(p + e.yyx, baseElev).x +
    e.yxy * mapMonument(p + e.yxy, baseElev).x +
    e.xxx * mapMonument(p + e.xxx, baseElev).x
  );
}

vec3 getPrimarySunDir() {
  vec3 nightKey = normalize(vec3(0.42, 0.82, 0.44));
  vec3 dawnSun = normalize(vec3(0.74, 0.25, -0.62));
  return normalize(mix(nightKey, dawnSun, uDawnMode));
}

// ---------------- ENVIRONMENT & VOLUMETRIC SKY (WAR-ROOM NIGHT <-> H-HOUR GOLDEN DAWN) ----------------
vec3 shadeSky(vec3 rd) {
  float motion = mix(1.0, 0.12, uReducedMotion);
  float t = uTime * motion;
  float y = clamp(rd.y, 0.0, 1.0);

  // Night palette vs H-Hour Golden Dawn palette
  vec3 nightHor = vec3(0.026, 0.032, 0.046) + uAccent * 0.045;
  vec3 nightZen = vec3(0.006, 0.009, 0.016);

  vec3 dawnHor = vec3(0.32, 0.19, 0.11);
  vec3 dawnMid = vec3(0.09, 0.13, 0.20);
  vec3 dawnZen = vec3(0.025, 0.048, 0.095);
  vec3 dawnSky = mix(mix(dawnHor, dawnMid, smoothstep(0.0, 0.28, y)), dawnZen, smoothstep(0.22, 0.92, y));

  vec3 col = mix(mix(nightHor, nightZen, pow(max(y, 0.0001), 0.62)), dawnSky, uDawnMode);

  // Low golden dawn sun disc & atmospheric Mie scattering halo
  vec3 sunDir = normalize(vec3(0.74, 0.20, -0.64));
  float sunDot = max(dot(rd, sunDir), 0.0001);
  if (uDawnMode > 0.01) {
    col += vec3(0.95, 0.56, 0.24) * pow(sunDot, 7.0) * 0.48 * uDawnMode;
    col += vec3(1.35, 1.05, 0.72) * pow(sunDot, 90.0) * 0.85 * uDawnMode;
  }

  if (rd.y > -0.04) {
    vec2 cUv = rd.xz / (max(rd.y, 0.06) + 0.22) * 0.72 + vec2(t * 0.011, -t * 0.007);
    float c1 = fbm(cUv);
    float c2 = clamp(fbm(cUv * 2.3 - vec2(t * 0.015, 0.0)), 0.0, 1.0);
    float cloudDensity = smoothstep(0.36, 0.82, c1 * 0.7 + c2 * 0.35);
    float oneMinusC2 = 1.0 - c2;
    float underLit = (oneMinusC2 * oneMinusC2) * exp(-max(rd.y, 0.0) * 4.5);

    vec3 nightCloudDark = vec3(0.014, 0.019, 0.028);
    vec3 nightCloudRim = mix(vec3(0.14, 0.16, 0.22), uAccent * 0.55, 0.65);
    vec3 nightCloud = mix(nightCloudDark, nightCloudRim, underLit * 0.85 + 0.12);

    vec3 dawnCloudDark = vec3(0.07, 0.085, 0.12);
    vec3 dawnCloudRim = mix(vec3(0.72, 0.44, 0.24), vec3(1.05, 0.82, 0.55), pow(sunDot, 3.0));
    vec3 dawnCloud = mix(dawnCloudDark, dawnCloudRim, clamp(underLit * 0.9 + 0.22 + pow(sunDot, 4.0) * 0.45, 0.0, 1.0));

    vec3 cloudCol = mix(nightCloud, dawnCloud, uDawnMode);
    col = mix(col, cloudCol, cloudDensity * smoothstep(-0.04, 0.26, rd.y) * 0.82);
  }

  float hGlow = exp(-abs(rd.y) * 9.5);
  col += mix(uAccent * 0.14 + vec3(0.06, 0.045, 0.03), vec3(0.18, 0.10, 0.05), uDawnMode) * hGlow;
  return col;
}

vec3 calcVolumetrics(vec3 ro, vec3 rd, float maxDist) {
  vec3 vol = vec3(0.0);
  float motion = mix(1.0, 0.1, uReducedMotion);
  float t = uTime * motion;

  float zTight = pow(max(uZoom, 1.0), 0.92);
  float zAtten = 1.0 / pow(max(uZoom, 1.0), 0.65);

  vec3 l1 = vec3(uBeaconPos.x - 1.9 / zTight, BASE_Y, uBeaconPos.y - 1.6 / zTight);
  vec3 d1 = normalize(vec3(sin(t * 0.23) * 0.42 + 0.22, 1.0, cos(t * 0.19) * 0.32));
  vec3 l2 = vec3(uBeaconPos.x + 2.1 / zTight, BASE_Y, uBeaconPos.y - 1.3 / zTight);
  vec3 d2 = normalize(vec3(cos(t * 0.21) * 0.38 - 0.24, 1.0, sin(t * 0.27) * 0.34));

  float limit = min(maxDist, 12.5);
  float stepLen = limit / 14.0;
  for (int i = 1; i <= 14; i++) {
    float dist = (float(i) - 0.35) * stepLen;
    vec3 p = ro + rd * dist;

    vec3 v1 = p - l1;
    float pr1 = max(dot(v1, d1), 0.0);
    float rCone1 = max(0.008, (0.12 + pr1 * 0.19) / zTight);
    float cone1 = (1.0 - smoothstep(0.004, rCone1, length(v1 - d1 * pr1))) * exp(-pr1 * 0.22);

    vec3 v2 = p - l2;
    float pr2 = max(dot(v2, d2), 0.0);
    float rCone2 = max(0.008, (0.12 + pr2 * 0.19) / zTight);
    float cone2 = (1.0 - smoothstep(0.004, rCone2, length(v2 - d2 * pr2))) * exp(-pr2 * 0.22);

    // Focused needle-thin optical beam when zoomed in so battlefield terrain stays crystal clear
    float bDist = length(p.xz - uBeaconPos);
    float beamTop = BASE_Y + max(0.02, 2.4 / zTight);
    float coreBeam = exp(-bDist * 28.0 * zTight) * smoothstep(BASE_Y, beamTop, p.y);

    float mist = 0.75 + 0.25 * noise2(p.xz * 0.6 + vec2(t * 0.06, -t * 0.04));
    vol += (vec3(0.86, 0.90, 0.98) * (cone1 + cone2) * 0.012 + uAccent * coreBeam * 0.042) * zAtten * mist * stepLen;
  }
  return clamp(vol, vec3(0.0), vec3(0.24));
}

float calcReliefShadow(vec3 p, vec3 lightDir, float baseElev) {
  float sh = 1.0;
  float zScale = 1.0 / pow(max(uZoom, 1.0), 0.75);
  float t = 0.015 * zScale;
  float maxT = 0.42 * zScale + 0.04;
  for (int i = 0; i < 12; i++) {
    vec3 sp = p + lightDir * t;
    float hTerrain = sp.y - terrainY(sp.xz);
    float hMon = mapMonument(sp, baseElev).x;
    float h = min(hTerrain, hMon);
    if (h < 0.0004 * zScale) return 0.18;
    sh = min(sh, 10.0 * h / t);
    t += clamp(h, 0.008 * zScale, 0.08 * zScale);
    if (t > maxT) break;
  }
  return clamp(sh, 0.18, 1.0);
}

vec3 shadeMonument(vec3 p, vec3 N, vec3 rd, float matId) {
  vec3 V = -rd;
  float NoV = max(dot(N, V), 0.001);
  vec3 L = normalize(vec3(0.42, 0.84, 0.44));
  vec3 H = normalize(V + L);
  float NoL = max(dot(N, L), 0.0);
  float NoH = max(dot(N, H), 0.0);
  float HoV = max(dot(H, V), 0.0);

  if (matId < 2.5) {
    vec3 brassAlbedo = vec3(0.86, 0.66, 0.28);
    float rough = 0.24;
    float D = D_GGX(NoH, rough);
    float G = G_Smith(NoV, NoL, rough);
    vec3 F = F_Schlick(HoV, brassAlbedo);
    vec3 spec = (D * G * F) / max(4.0 * NoV * NoL, 0.001);
    vec3 refl = shadeSky(reflect(rd, N)) * F_Schlick(NoV, brassAlbedo);
    return brassAlbedo * 0.14 + spec * 1.65 * NoL + refl * 1.15 + uAccent * 0.16;
  } else {
    float fres = pow(1.0 - NoV, 3.0);
    vec3 refl = shadeSky(reflect(rd, N));
    float spec = pow(NoH, 160.0);
    return uAccent * (1.75 + 0.55 * sin(uTime * 3.0)) + refl * fres * 1.2 + vec3(1.5, 1.4, 1.2) * spec;
  }
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uResolution) / uResolution.y;

  vec3 ro = uCamPos;
  vec3 fwd = normalize(uCamTarget - ro);
  vec3 right = normalize(cross(fwd, vec3(0.0, 1.0, 0.0)));
  vec3 up = cross(right, fwd);
  vec3 rd = normalize(fwd + uv.x * right + uv.y * up);

  float beaconBaseY = terrainY(uBeaconPos);
  vec3 col = shadeSky(rd);
  float hitDist = 30.0;

  // 1. Ray-march Turned-Brass & Crystal Tactical Monument (tightly bounded & scaled with uZoom)
  float monHitT = -1.0;
  float monMat = -1.0;
  {
    float monScale = 1.0 / pow(max(uZoom, 1.0), 0.96);
    float bRad = 0.30 * monScale;
    vec3 bCenter = vec3(uBeaconPos.x, beaconBaseY + 0.13 * monScale, uBeaconPos.y);
    vec3 oc = ro - bCenter;
    float b = dot(oc, rd);
    float c = dot(oc, oc) - bRad * bRad;
    float disc = b * b - c;
    if (disc > 0.0) {
      float tStart = max(0.01, -b - sqrt(disc));
      float tEnd = -b + sqrt(disc);
      if (tEnd > 0.01) {
        float tm = tStart;
        float hitEps = 0.0011 * monScale;
        for (int i = 0; i < 32; i++) {
          vec2 hm = mapMonument(ro + rd * tm, beaconBaseY);
          if (hm.x < hitEps) {
            monHitT = tm;
            monMat = hm.y;
            break;
          }
          tm += hm.x * 0.86;
          if (tm > tEnd) break;
        }
      }
    }
  }

  // 2. Ray-trace 3D Raised-Relief Continents, Carved 1:10m Rivers & Polished Obsidian Ocean
  float slabHitT = -1.0;
  float curReliefAmp = effectiveReliefAmp();
  if (rd.y < -0.001) {
    float tTop = max(0.01, (BASE_Y + curReliefAmp + 0.002 - ro.y) / rd.y);
    float tBot = (BASE_Y - ro.y) / rd.y;
    if (tBot > 0.01) {
      float dt = (tBot - tTop) / 8.0;
      float prevT = tTop;
      float hitA = -1.0, hitB = -1.0;
      for (int i = 1; i <= 8; i++) {
        float curT = tTop + float(i) * dt;
        vec3 p = ro + rd * curT;
        if (p.y <= terrainY(p.xz)) {
          hitA = prevT;
          hitB = curT;
          break;
        }
        prevT = curT;
      }
      if (hitB > 0.0) {
        for (int b = 0; b < 4; b++) {
          float mid = 0.5 * (hitA + hitB);
          vec3 mp = ro + rd * mid;
          if (mp.y <= terrainY(mp.xz)) hitB = mid;
          else hitA = mid;
        }
        slabHitT = 0.5 * (hitA + hitB);
      } else {
        slabHitT = tBot;
      }
    }
  }

  // Resolve closest intersection
  if (monHitT > 0.0 && (slabHitT < 0.0 || monHitT < slabHitT)) {
    hitDist = monHitT;
    vec3 hp = ro + rd * monHitT;
    vec3 hn = calcMonumentNormal(hp, beaconBaseY);
    col = shadeMonument(hp, hn, rd, monMat);
  } else if (slabHitT > 0.0) {
    hitDist = slabHitT;
    vec3 p = ro + rd * slabHitT;
    vec2 mapUv = worldToMapUv(p.xz);
    vec2 secUv = worldToSectorUv(p.xz);
    vec4 rel = sampleRelief(p.xz);
    float landMask = smoothstep(0.22, 0.78, rel.a);

    float lod2 = smoothstep(1.35, 2.75, uZoom);
    float lod3 = smoothstep(3.5, 9.5, uZoom);

    vec3 V = -rd;
    vec3 keyL = getPrimarySunDir();
    float shadow = calcReliefShadow(p + vec3(0.0, 0.0015, 0.0), keyL, beaconBaseY);

    float monScale = 1.0 / pow(max(uZoom, 1.0), 0.96);
    vec3 beaconLightPos = vec3(uBeaconPos.x, beaconBaseY + 0.18 * monScale, uBeaconPos.y);
    vec3 toB = beaconLightPos - p;
    float bDist = length(toB);
    vec3 bDir = toB / max(bDist, 0.0005);
    float rDist = length(p.xz - uBeaconPos);

    // Base Global Map Albedo blended into 4K (4096x4096) Local 1:10m Biome Landscape & Frontlines!
    vec3 baseAlbedo = vec3(0.010, 0.016, 0.026);
    if (inMapBounds(mapUv)) {
      baseAlbedo = pow(texture(uMapTex, mapUv).rgb, vec3(2.2));
    }

    vec4 secSample = vec4(0.0);
    float inSec = 0.0;
    if (lod2 > 0.005 && secUv.x >= 0.0 && secUv.x <= 1.0 && secUv.y >= 0.0 && secUv.y <= 1.0) {
      secSample = texture(uSectorTex, secUv);
      inSec = lod2 * secSample.a;
    }
    vec3 secLinear = pow(secSample.rgb, vec3(2.2));

    // --- A) RAY-TRACED OCEAN, CARVED 1:10m RIVERS & SHALLOW CORAL/SANDBAR SURF ---
    // Multi-frequency water ripples (fine capillary ripples emerge as you zoom close!)
    vec2 rip1 = p.xz * 9.0 + vec2(uTime * 0.07, -uTime * 0.05);
    vec2 rip2 = p.xz * 95.0 + vec2(-uTime * 0.22, uTime * 0.16);
    vec2 rip3 = p.xz * 420.0 + vec2(uTime * 0.45, uTime * 0.30);
    float rx = (noise2(rip1) - 0.5) * 0.016 + (noise2(rip2) - 0.5) * 0.012 * lod2 + (noise2(rip3) - 0.5) * 0.009 * lod3;
    float rz = (noise2(rip1 + 13.7) - 0.5) * 0.016 + (noise2(rip2 + 7.3) - 0.5) * 0.012 * lod2 + (noise2(rip3 + 5.1) - 0.5) * 0.009 * lod3;
    vec3 oceanN = normalize(vec3(rx, 1.0, rz));

    vec3 reflDir = reflect(rd, oceanN);
    vec3 oceanRefl = shadeSky(reflDir);
    float reflBeamDist = length((p.xz + reflDir.xz * 0.35 * monScale) - uBeaconPos);
    oceanRefl += uAccent * exp(-reflBeamDist * (5.5 / monScale)) * (0.45 / pow(max(uZoom, 1.0), 0.45));

    // Blend shallow coastal reefs, turquoise lagoons, tidal sandbars & tactical naval vectors from 4K sector texture
    vec3 waterBody = mix(baseAlbedo * 0.65, secLinear * 0.92 + vec3(0.006, 0.014, 0.024), inSec);

    // Animated white breaking surf waves gently lapping along 1:10m shorelines when zoomed in!
    if (lod2 > 0.05 && inSec > 0.02) {
      // Coastal proximity detected from smooth coastal shelf gradient
      float shelf = clamp(length(secSample.rgb) * (1.0 - landMask), 0.0, 1.0);
      float surfWave = sin(shelf * 38.0 - uTime * 2.4 + noise2(p.xz * 260.0) * 2.5);
      float foam = smoothstep(0.72, 0.98, surfWave) * smoothstep(0.04, 0.28, shelf) * (1.0 - landMask) * lod2;
      waterBody += vec3(0.55, 0.62, 0.70) * foam * 0.42;
    }

    float oceanNoV = max(dot(oceanN, V), 0.001);
    vec3 oceanF = F_Schlick(oceanNoV, vec3(0.042));
    vec3 H_ocean = normalize(V + keyL);
    float oceanRough = mix(0.09, 0.14, uDawnMode);
    float oceanSpec = D_GGX(max(dot(oceanN, H_ocean), 0.0), oceanRough) * mix(0.16, 0.34, uDawnMode) * shadow;
    vec3 specTint = mix(vec3(1.1, 1.0, 0.86), vec3(1.55, 1.05, 0.58), uDawnMode);
    vec3 deepDawnTint = mix(vec3(0.0), vec3(0.015, 0.035, 0.058), uDawnMode);
    vec3 oceanCol = (waterBody + deepDawnTint) + oceanRefl * (0.26 + 0.74 * oceanF) + specTint * oceanSpec;

    // --- B) 4K RAY-TRACED 3D BIOME LANDSCAPE (Bocage, Snow Ridges, Tropical Volcanic, Urban Steppe) ---
    vec3 landAlbedo = mix(baseAlbedo, secLinear, clamp(inSec * 1.08, 0.0, 1.0));

    // Analytic Ridged-Multifractal 4K Micro-Bump Normal so hillsides, hedgerows, sand dunes & cliffs stay razor-sharp at 46x!
    vec2 relN = rel.gb * 2.0 - 1.0;
    float epsM = 0.00035;
    float rmC = ridgedMicro(p.xz * 340.0);
    float rmX = ridgedMicro((p.xz + vec2(epsM, 0.0)) * 340.0);
    float rmZ = ridgedMicro((p.xz + vec2(0.0, epsM)) * 340.0);
    float fineC = noise2(p.xz * 1800.0) - 0.5;
    float fineZ = noise2(p.xz * 1800.0 + vec2(4.7, 2.3)) - 0.5;

    // Directional Saharan wind-rippled barchan sand-dune micro-normals for biomeId == 4
    float isDesert = 1.0 - smoothstep(0.3, 0.5, abs(uBiomeId - 4.0));
    float dunePhase = (p.x * 0.42 + p.z * 0.91) * 520.0 + noise2(p.xz * 140.0) * 3.4;
    float duneRipple = sin(dunePhase) * isDesert * lod2;

    vec3 landN = normalize(vec3(
      relN.x * 1.05 + (noise2(p.xz * 52.0) - 0.5) * 0.08 + (rmC - rmX) * 1.15 * lod2 + duneRipple * 0.14 + fineC * 0.09 * lod3,
      1.0,
      relN.y * 1.05 + (noise2(p.xz * 52.0 + 9.2) - 0.5) * 0.08 + (rmC - rmZ) * 1.15 * lod2 + duneRipple * 0.28 + fineZ * 0.09 * lod3
    ));

    // Biome-specific elevation snowline / ridge highlights & PBR surface roughness
    float elevVal = rel.r;
    if (lod2 > 0.05) {
      if (abs(uBiomeId - 1.0) < 0.4) {
        // Winter Ardennes / Moscow: Crisp snow accumulation on elevated ridges & windward slopes
        float snowMask = smoothstep(0.24, 0.62, elevVal + rmC * 0.18 + max(landN.z, 0.0) * 0.12) * lod2;
        landAlbedo = mix(landAlbedo, vec3(0.56, 0.62, 0.70), snowMask * 0.58);
      } else if (abs(uBiomeId - 0.0) < 0.4) {
        // Normandy / Britain / Dunkirk: Chalk coastal bluffs & sun-warmed ridge grass
        float bluffMask = (1.0 - smoothstep(0.02, 0.10, elevVal)) * smoothstep(0.005, 0.03, elevVal) * lod2;
        landAlbedo = mix(landAlbedo, vec3(0.46, 0.42, 0.32), bluffMask * 0.45);
      } else if (abs(uBiomeId - 2.0) < 0.4) {
        // Pacific Volcanic: Lush emerald ridge crests
        landAlbedo = mix(landAlbedo, landAlbedo * vec3(1.15, 1.32, 0.95), smoothstep(0.35, 0.75, elevVal) * lod2 * 0.5);
      } else if (isDesert > 0.5) {
        // North Africa Saharan Sand Dunes & Limestone Escarpments: Sunlit golden dune crests & pale salt pans
        float duneCrest = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(dunePhase)) * lod2;
        landAlbedo = mix(landAlbedo, vec3(0.62, 0.47, 0.27), duneCrest * 0.30);
        float escarpment = smoothstep(0.38, 0.78, elevVal) * lod2;
        landAlbedo = mix(landAlbedo, vec3(0.54, 0.46, 0.34), escarpment * 0.36);
      }
    }

    // Crisp 1px engraved antique-gold elevation contour isolines inside operational sector
    float sectorRadius = max(max(uSectorSpan.x, uSectorSpan.y) * 1.1, 0.02);
    float localFocus = (1.0 - smoothstep(sectorRadius * 0.2, sectorRadius, rDist)) * landMask;
    float c16 = abs(fract(elevVal * 12.0) - 0.5) / max(fwidth(elevVal * 12.0), 0.0001);
    float contourMajor = (1.0 - clamp(c16, 0.0, 1.0)) * lod2 * localFocus * smoothstep(0.06, 0.16, elevVal);
    landAlbedo = mix(landAlbedo, vec3(0.62, 0.47, 0.21), contourMajor * 0.26);

    // Detect metallic gold coastline/vector ink vs organic biome terrain
    float goldInk = smoothstep(0.14, 0.34, landAlbedo.r - landAlbedo.b) * (1.0 - step(0.5, abs(uBiomeId - 1.0)) * 0.5);
    float isSnow = abs(uBiomeId - 1.0) < 0.4 ? smoothstep(0.25, 0.55, landAlbedo.b) * lod2 : 0.0;
    float landRough = mix(0.64, 0.25, clamp(goldInk + isSnow * 0.55, 0.0, 1.0));
    float landMetal = mix(0.06, 0.82, goldInk * (1.0 - lod2 * 0.45));
    vec3 landF0 = mix(vec3(0.04), landAlbedo, landMetal);

    float NoV = max(dot(landN, V), 0.001);
    float NoL = max(dot(landN, keyL), 0.0);
    vec3 H = normalize(V + keyL);
    float NoH = max(dot(landN, H), 0.0);
    float HoV = max(dot(H, V), 0.0);

    float D = D_GGX(NoH, landRough);
    float G = G_Smith(NoV, NoL, landRough);
    vec3 F = F_Schlick(HoV, landF0);
    vec3 spec = (D * G * F) / max(4.0 * NoV * NoL, 0.001);
    vec3 kD = (vec3(1.0) - F) * (1.0 - landMetal);

    vec3 keyRadiance = mix(vec3(1.82, 1.64, 1.38), vec3(2.85, 2.05, 1.35), uDawnMode) * shadow;
    vec3 landCol = (kD * landAlbedo / PI + spec) * keyRadiance * NoL;

    // Cool atmospheric skylight fill in valleys & north-facing slopes
    vec3 rimL = normalize(vec3(-0.58, 0.52, 0.62));
    float rimNoL = max(dot(landN, rimL), 0.0);
    vec3 skyFillTint = mix(vec3(0.48, 0.62, 0.86), vec3(0.55, 0.74, 1.08), uDawnMode);
    landCol += landAlbedo * skyFillTint * rimNoL * mix(0.58, 0.82, uDawnMode);
    landCol += shadeSky(reflect(rd, landN)) * F_Schlick(NoV, landF0) * (1.0 - landRough * 0.6);
    landCol += landAlbedo * mix(0.26, 0.34, uDawnMode);

    // Composite ray-traced ocean/rivers with 4K sculpted biome land
    vec3 tableCol = mix(oceanCol, landCol, landMask);

    // Delicate sonar pulse + tightly-attenuated monument glow (never washing out close-up beaches!)
    float maxPulseR = max(0.85 * monScale, 0.0005);
    float pulseRZ = fract(uTime * 0.32) * maxPulseR;
    float ringW = max(0.012 * monScale, 0.00005);
    float sonarFade = pow(max(1.0 - pulseRZ / maxPulseR, 0.0001), 1.6);
    float sonarRingZ = (1.0 - smoothstep(0.0, ringW, abs(rDist - pulseRZ))) * sonarFade;

    // Strategic route line fades out cleanly at close tactical zoom so 4K frontlines & assault arrows take center stage
    vec2 pa = p.xz - uPrevBeaconPos;
    vec2 ba = uBeaconPos - uPrevBeaconPos;
    float hSeg = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
    float routeGlow = exp(-length(pa - ba * hSeg) * 38.0) * step(0.01, length(ba)) * (1.0 - lod2 * 0.92);

    float bNoL = max(dot(mix(oceanN, landN, landMask), bDir), 0.0);
    float pointFalloff = 1.0 / (1.0 + (bDist / monScale) * (bDist / monScale) * 2.2);
    tableCol += uAccent * bNoL * pointFalloff * (0.48 / pow(max(uZoom, 1.0), 0.45));
    tableCol += uAccent * sonarRingZ * 0.55;
    tableCol += uAccent * routeGlow * 0.85;

    float distFog = 1.0 - exp(-max(slabHitT - 1.5, 0.0) * 0.14);
    col = mix(tableCol, shadeSky(rd), clamp(distFog, 0.0, 0.94));
  }

  col += calcVolumetrics(ro, rd, hitDist) * (0.22 + 0.58 * uFxLevel);

  // ACES Filmic Tone Mapping
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);

  float vig = 1.0 - smoothstep(0.32, 1.48, length(uv));
  col *= mix(0.62, 1.0, vig);

  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  float dither = ign(gl_FragCoord.xy + fract(uTime) * 37.0) - 0.5;
  col += dither * ((1.8 + 2.4 * uFxLevel) / 255.0);

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export class RaytracedStage {
  constructor(canvas, events = []) {
    this.canvas = canvas;
    this.events = events;
    this.gl = canvas.getContext("webgl2", {
      antialias: true,
      alpha: false,
      depth: true,
      powerPreference: "high-performance",
    });

    this.hasNativeTexElement = Boolean(
      this.gl && typeof this.gl.texElementImage2D === "function"
    );
    this.hasNative2DDrawElement = Boolean(
      typeof CanvasRenderingContext2D !== "undefined" &&
        typeof CanvasRenderingContext2D.prototype.drawElementImage === "function"
    );

    this.camPos = [0, 1.48, 2.6];
    this.camTarget = [0, -0.35, -0.4];
    this.targetCamPos = [0, 1.48, 2.6];
    this.targetCamLook = [0, -0.35, -0.4];
    this.accent = [0.85, 0.66, 0.31];
    this.targetAccent = [0.85, 0.66, 0.31];
    this.beaconPos = [0, 0];
    this.prevBeaconPos = [0, 0];
    this.targetBeaconPos = [0, 0];
    this.zoom = 1.0;
    this.targetZoom = 1.0;
    this.opticalMag = 1.0;
    this.targetOpticalMag = 1.0;
    this.panXZ = [0, 0];
    this.targetPanXZ = [0, 0];
    this.orbitYaw = 0.0;
    this.targetOrbitYaw = 0.0;
    this.orbitPitch = 0.0;
    this.targetOrbitPitch = 0.0;
    this.dawnMode = 0.0;
    this.targetDawnMode = 0.0;
    this.plateCollapsed = false;
    this.sectorCenter = [0, 0];
    this.sectorSpan = [0.5, 0.5];
    this.biomeId = 0;
    this.liveryKey = "europe";
    this.tableUnits = [];
    this.geoData = null;
    this.hdSectors = null;
    this.pendingSector = null;
    this.fxLevel = 1.0;
    this.timelineVel = 0.0;
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1.0 : 0.0;

    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    if (this.gl) {
      this._initGL();
      this.squadron = new SpitfireSquadronRenderer(this.gl);
      this._loadHighResGeoMap();
    }
    this.resize();
  }

  _compileShader(type, src) {
    const { gl } = this;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error("Raytracer shader compile error:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  _uploadTex(existingTex, canvas, { useMipmap = true, wrapRepeatS = false } = {}) {
    const { gl } = this;
    const tex = existingTex || gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    if (useMipmap) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const ext =
        gl.getExtension("EXT_texture_filter_anisotropic") ||
        gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
      if (ext) {
        const maxAniso = gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
        gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxAniso));
      }
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapRepeatS ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }

  async _loadHighResGeoMap() {
    const [geoData, hdSectors] = await Promise.all([
      loadWorldGeoData(),
      loadHdSectorsData(),
    ]);
    this.geoData = geoData;
    this.hdSectors = hdSectors;
    if (geoData && this.gl) {
      const { albedoCanvas, reliefCanvas } = createPrestigeMapTextures(geoData, this.events);
      this.mapTex = this._uploadTex(this.mapTex, albedoCanvas, { useMipmap: true, wrapRepeatS: true });
      this.reliefTex = this._uploadTex(this.reliefTex, reliefCanvas, { useMipmap: false, wrapRepeatS: true });
      if (this.pendingSector) {
        this.setSectorOverlay(this.pendingSector.event, this.pendingSector.sectorData);
      }
    }
  }

  setSectorOverlay(event, sectorData) {
    this.pendingSector = { event, sectorData };
    if (!this.gl || !event || !sectorData) return;

    const { canvas, reliefCanvas, spanWorldXZ, biomeId } = createTacticalSectorCanvas(
      this.geoData,
      this.hdSectors,
      event,
      sectorData
    );
    this.sectorCenter = [...event.mapPos];
    this.sectorSpan = spanWorldXZ;
    this.biomeId = biomeId;
    if (event.theater === "mediterranean" || biomeId === 4) {
      this.liveryKey = "desert";
    } else if (event.theater === "pacific" || event.id === "end-1945") {
      this.liveryKey = "pacific";
    } else if (event.theater === "eastern") {
      this.liveryKey = "eastern";
    } else {
      this.liveryKey = event.year >= 1944 ? "europe44" : "europe";
    }

    this.sectorTex = this._uploadTex(this.sectorTex, canvas, { useMipmap: true, wrapRepeatS: false });
    this.sectorReliefTex = this._uploadTex(this.sectorReliefTex, reliefCanvas, { useMipmap: false, wrapRepeatS: false });

    // Sample local 1024x1024 relief heightfield so 3D Tank Platoons & Radar Towers sit squarely on their 3D hill elevation!
    const rctx = reliefCanvas.getContext("2d");
    const rw = reliefCanvas.width;
    const rh = reliefCanvas.height;

    this.tableUnits = (sectorData.units || []).map((u) => {
      const worldXZ = latLonToMapXZ(u.latLon[0], u.latLon[1]);
      let normH = 0.0;
      if (u.type !== "fleet") {
        let dx = worldXZ[0] - this.sectorCenter[0];
        if (dx > 4.8) dx -= 9.6;
        else if (dx < -4.8) dx += 9.6;
        const dz = worldXZ[1] - this.sectorCenter[1];
        const su = Math.max(0, Math.min(1, 0.5 + dx / Math.max(2 * spanWorldXZ[0], 0.001)));
        const sv = Math.max(0, Math.min(1, 0.5 + dz / Math.max(2 * spanWorldXZ[1], 0.001)));
        const px = rctx.getImageData(Math.min(rw - 1, Math.floor(su * rw)), Math.min(rh - 1, Math.floor(sv * rh)), 1, 1).data;
        normH = px[0] / 255;
      }
      return { ...u, worldXZ, normH };
    });
  }

  _initGL() {
    const { gl } = this;
    const vs = this._compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this._compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("Raytracer link error:", gl.getProgramInfoLog(prog));
      return;
    }
    this.program = prog;

    this.quadVao = gl.createVertexArray();
    gl.bindVertexArray(this.quadVao);

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const initial = createPrestigeMapTextures(null, this.events);
    this.mapTex = this._uploadTex(null, initial.albedoCanvas, { useMipmap: true, wrapRepeatS: true });
    this.reliefTex = this._uploadTex(null, initial.reliefCanvas, { useMipmap: false, wrapRepeatS: true });

    const emptySec = document.createElement("canvas");
    emptySec.width = 4;
    emptySec.height = 4;
    this.sectorTex = this._uploadTex(null, emptySec, { useMipmap: false });
    this.sectorReliefTex = this._uploadTex(null, emptySec, { useMipmap: false });

    this.uniforms = {
      uResolution: gl.getUniformLocation(prog, "uResolution"),
      uTime: gl.getUniformLocation(prog, "uTime"),
      uCamPos: gl.getUniformLocation(prog, "uCamPos"),
      uCamTarget: gl.getUniformLocation(prog, "uCamTarget"),
      uAccent: gl.getUniformLocation(prog, "uAccent"),
      uBeaconPos: gl.getUniformLocation(prog, "uBeaconPos"),
      uPrevBeaconPos: gl.getUniformLocation(prog, "uPrevBeaconPos"),
      uFxLevel: gl.getUniformLocation(prog, "uFxLevel"),
      uTimelineVel: gl.getUniformLocation(prog, "uTimelineVel"),
      uReducedMotion: gl.getUniformLocation(prog, "uReducedMotion"),
      uZoom: gl.getUniformLocation(prog, "uZoom"),
      uBiomeId: gl.getUniformLocation(prog, "uBiomeId"),
      uDawnMode: gl.getUniformLocation(prog, "uDawnMode"),
      uSectorCenter: gl.getUniformLocation(prog, "uSectorCenter"),
      uSectorSpan: gl.getUniformLocation(prog, "uSectorSpan"),
      uMapTex: gl.getUniformLocation(prog, "uMapTex"),
      uReliefTex: gl.getUniformLocation(prog, "uReliefTex"),
      uSectorTex: gl.getUniformLocation(prog, "uSectorTex"),
      uSectorReliefTex: gl.getUniformLocation(prog, "uSectorReliefTex"),
    };
  }

  resize() {
    // qualityScale drops on slow GPUs (school Chromebooks) so the map keeps moving smoothly
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5) * (this.qualityScale || 1);
    const w = Math.max(1, Math.floor(window.innerWidth * this.dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * this.dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    if (this.gl) {
      this.gl.viewport(0, 0, w, h);
    }
  }

  setTargetState({
    beaconPos,
    prevBeaconPos,
    accentRgb,
    camOffset = [0, 0],
    snapCrossOcean = false,
    immediate = false,
  }) {
    const jumpDist = Math.hypot(
      beaconPos[0] - this.beaconPos[0],
      beaconPos[1] - this.beaconPos[1]
    );
    this.targetBeaconPos = [...beaconPos];
    if (prevBeaconPos) {
      let px = prevBeaconPos[0];
      const dx = beaconPos[0] - px;
      if (dx > 4.8) px += 9.6;
      else if (dx < -4.8) px -= 9.6;
      this.prevBeaconPos = [px, prevBeaconPos[1]];
    }
    this.targetAccent = [...accentRgb];

    const sliderZ = Math.max(1.0, Math.min(5.0, this.targetZoom));
    const secHalfW = Math.max(0.055, this.sectorSpan[0] || 0.12);
    const maxMag = Math.min(46.0, Math.max(16.0, 3.6 / secHalfW));
    this.targetOpticalMag = Math.pow(maxMag, (sliderZ - 1.0) / 4.0);
    const invZ = 1.0 / this.targetOpticalMag;

    const tacticalPitch = Math.min(1.0, Math.max(0.0, (sliderZ - 1.0) / 2.4));

    const isDesktop = window.innerWidth > 900 && !this.plateCollapsed;
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    const stageShiftX = (isDesktop ? -0.44 * Math.min(1.8, aspect) : 0.0) * invZ;

    const baseElev = -0.905;
    const pitchMult = Math.max(0.45, Math.min(1.45, 1.0 + this.orbitPitch));
    const camHeightAboveTable = 2.26 * invZ * pitchMult;
    const distZ = (isDesktop ? 2.15 : 2.38) * (1.0 - 0.50 * tacticalPitch) * invZ / Math.sqrt(pitchMult);
    const lookHeightAboveTable = (isDesktop ? 0.16 : 0.3) * (1.0 - 0.92 * tacticalPitch) * invZ;
    const lookNorthOffset = -0.35 * (1.0 - 0.88 * tacticalPitch) * invZ;

    const focusX = beaconPos[0] + this.panXZ[0];
    const focusZ = beaconPos[1] + this.panXZ[1];

    // Rotate camera horizontal offset & stage shift around (focusX, focusZ) by 360° orbitYaw!
    const cy = Math.cos(this.orbitYaw);
    const sy = Math.sin(this.orbitYaw);

    const localCamX = stageShiftX + camOffset[0] * 0.45 * invZ;
    const localCamZ = distZ;
    const rotCamX = localCamX * cy + localCamZ * sy;
    const rotCamZ = -localCamX * sy + localCamZ * cy;

    const localLookX = stageShiftX * 0.94;
    const localLookZ = lookNorthOffset;
    const rotLookX = localLookX * cy + localLookZ * sy;
    const rotLookZ = -localLookX * sy + localLookZ * cy;

    this.targetCamPos = [
      focusX + rotCamX,
      baseElev + camHeightAboveTable + camOffset[1] * 0.18 * invZ,
      focusZ + rotCamZ,
    ];
    this.targetCamLook = [
      focusX + rotLookX,
      baseElev + lookHeightAboveTable,
      focusZ + rotLookZ,
    ];

    if (immediate) {
      this.beaconPos = [...beaconPos];
      this.prevBeaconPos = [...(prevBeaconPos || beaconPos)];
      this.accent = [...accentRgb];
      this.zoom = this.targetZoom;
      this.opticalMag = this.targetOpticalMag;
      this.camPos = [...this.targetCamPos];
      this.camTarget = [...this.targetCamLook];
      return;
    }

    // Prevent multi-second sub-pixel lag when switching theaters while zoomed in
    if (snapCrossOcean && jumpDist > 0.35 && (this.opticalMag > 1.8 || this.targetOpticalMag > 1.8)) {
      this.beaconPos[0] = beaconPos[0] - (beaconPos[0] - this.beaconPos[0]) * 0.05;
      this.beaconPos[1] = beaconPos[1] - (beaconPos[1] - this.beaconPos[1]) * 0.05;
      for (let i = 0; i < 3; i++) {
        this.camPos[i] = this.targetCamPos[i] - (this.targetCamPos[i] - this.camPos[i]) * 0.06;
        this.camTarget[i] = this.targetCamLook[i] - (this.targetCamLook[i] - this.camTarget[i]) * 0.06;
      }
    }
  }

  projectWorldToScreen([wx, wy, wz]) {
    const ro = this.camPos;
    const ta = this.camTarget;

    let fx = ta[0] - ro[0];
    let fy = ta[1] - ro[1];
    let fz = ta[2] - ro[2];
    const fLen = Math.hypot(fx, fy, fz) || 1;
    fx /= fLen;
    fy /= fLen;
    fz /= fLen;

    let rx = -fz,
      ry = 0,
      rz = fx;
    const rLen = Math.hypot(rx, ry, rz) || 1;
    rx /= rLen;
    ry /= rLen;
    rz /= rLen;

    const ux = ry * fz - rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy - ry * fx;

    const dx = wx - ro[0];
    const dy = wy - ro[1];
    const dz = wz - ro[2];

    const zCam = dx * fx + dy * fy + dz * fz;
    if (zCam <= 0.015) {
      return { x: -9999, y: -9999, visible: false, depth: zCam };
    }

    const uvX = (dx * rx + dy * ry + dz * rz) / zCam;
    const uvY = (dx * ux + dy * uy + dz * uz) / zCam;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sx = vw * 0.5 + uvX * vh;
    const sy = vh * 0.5 - uvY * vh;

    const visible = sx > -100 && sx < vw + 100 && sy > -100 && sy < vh + 100;
    return { x: sx, y: sy, visible, depth: zCam };
  }

  step(dt, elapsedSec) {
    const lerp = 1.0 - Math.exp(-dt * 5.6);
    for (let i = 0; i < 3; i++) {
      this.camPos[i] += (this.targetCamPos[i] - this.camPos[i]) * lerp;
      this.camTarget[i] += (this.targetCamLook[i] - this.camTarget[i]) * lerp;
      this.accent[i] += (this.targetAccent[i] - this.accent[i]) * lerp;
    }
    this.beaconPos[0] += (this.targetBeaconPos[0] - this.beaconPos[0]) * lerp;
    this.beaconPos[1] += (this.targetBeaconPos[1] - this.beaconPos[1]) * lerp;
    this.zoom += (this.targetZoom - this.zoom) * lerp;
    this.opticalMag += ((this.targetOpticalMag || 1.0) - this.opticalMag) * lerp;
    this.panXZ[0] += (this.targetPanXZ[0] - this.panXZ[0]) * (1.0 - Math.exp(-dt * 8.0));
    this.panXZ[1] += (this.targetPanXZ[1] - this.panXZ[1]) * (1.0 - Math.exp(-dt * 8.0));
    this.orbitYaw += (this.targetOrbitYaw - this.orbitYaw) * (1.0 - Math.exp(-dt * 7.5));
    this.orbitPitch += (this.targetOrbitPitch - this.orbitPitch) * (1.0 - Math.exp(-dt * 7.5));
    this.dawnMode += (this.targetDawnMode - this.dawnMode) * (1.0 - Math.exp(-dt * 3.8));
    this.timelineVel *= Math.exp(-dt * 6.0);

    if (!this.gl || !this.program) return;
    const { gl, uniforms } = this;

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    // PASS 1: 4K PBR Ray-Traced Biomes, 1:10m Carved Rivers, Coastal Surf & Obsidian Ocean
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.quadVao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.mapTex);
    gl.uniform1i(uniforms.uMapTex, 0);

    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, this.reliefTex);
    gl.uniform1i(uniforms.uReliefTex, 3);

    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, this.sectorTex);
    gl.uniform1i(uniforms.uSectorTex, 4);

    gl.activeTexture(gl.TEXTURE5);
    gl.bindTexture(gl.TEXTURE_2D, this.sectorReliefTex);
    gl.uniform1i(uniforms.uSectorReliefTex, 5);

    gl.uniform2f(uniforms.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(uniforms.uTime, elapsedSec);
    gl.uniform3fv(uniforms.uCamPos, this.camPos);
    gl.uniform3fv(uniforms.uCamTarget, this.camTarget);
    gl.uniform3fv(uniforms.uAccent, this.accent);
    gl.uniform2fv(uniforms.uBeaconPos, this.beaconPos);
    gl.uniform2fv(uniforms.uPrevBeaconPos, this.prevBeaconPos);
    gl.uniform1f(uniforms.uFxLevel, this.fxLevel);
    gl.uniform1f(uniforms.uTimelineVel, this.timelineVel);
    gl.uniform1f(uniforms.uReducedMotion, this.reducedMotion);
    gl.uniform1f(uniforms.uZoom, this.opticalMag);
    gl.uniform1f(uniforms.uBiomeId, this.biomeId);
    gl.uniform1f(uniforms.uDawnMode, this.dawnMode);
    gl.uniform2fv(uniforms.uSectorCenter, this.sectorCenter);
    gl.uniform2fv(uniforms.uSectorSpan, this.sectorSpan);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);

    // PASS 2: Hardware 4x-MSAA High-Poly 3D Spitfires + Multi-Part PBR 3D Warships, Tanks & Airfields
    if (this.squadron) {
      const aspect = this.canvas.width / Math.max(1, this.canvas.height);
      const curReliefAmp = 0.072 / Math.pow(Math.max(this.opticalMag, 1.0), 0.72);
      const elevatedUnits = this.tableUnits.map((u) => ({
        ...u,
        elevY: u.type === "fleet" ? -0.9195 : -0.92 + (u.normH || 0.25) * curReliefAmp,
      }));

      this.squadron.render({
        camPos: this.camPos,
        camTarget: this.camTarget,
        aspect,
        elapsedSec,
        beaconPos: this.beaconPos,
        focusPos: [this.beaconPos[0] + this.panXZ[0], this.beaconPos[1] + this.panXZ[1]],
        accent: this.accent,
        reducedMotion: this.reducedMotion,
        zoom: this.opticalMag,
        tableUnits: elevatedUnits,
        liveryKey: this.liveryKey,
      });
    }
  }
}
