// High-Poly Hardware-Antialiased 3D WWII Spitfire Mk IX Squadron Renderer
// Features procedural 2K riveted duralumin PBR albedo + normal/roughness maps,
// Cook-Torrance GGX lighting, Perspex canopy reflections, motion-blurred propellers,
// and curved volumetric wingtip contrail ribbons.

const MESH_VERT = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in float aPart; // 0=airframe, 1=glass canopy, 2=glowing exhaust

uniform mat4 uViewProj;
uniform mat4 uModel;

out vec3 vWorldPos;
out vec3 vLocalPos;
out vec3 vNormal;
out vec2 vUv;
out float vPart;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vLocalPos = aPos;
  vNormal = normalize(mat3(uModel) * aNormal);
  vUv = aUv;
  vPart = aPart;
  gl_Position = uViewProj * wp;
}
`;

const MESH_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vLocalPos;
in vec3 vNormal;
in vec2 vUv;
in float vPart;

out vec4 fragColor;

uniform vec3 uCamPos;
uniform vec3 uAccent;
uniform float uTime;
uniform float uHasStripes;
uniform vec3 uBellyColor;
uniform vec3 uSpinnerColor;
uniform sampler2D uAlbedoTex;
uniform sampler2D uNormalRoughTex;

const float PI = 3.14159265359;

float D_GGX(float NoH, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = (NoH * NoH) * (a2 - 1.0) + 1.0;
  return a2 / max(PI * d * d, 0.0001);
}

float G_SchlickGGX(float NoV, float rough) {
  float r = rough + 1.0;
  float k = (r * r) / 8.0;
  return NoV / (NoV * (1.0 - k) + k);
}

float G_Smith(float NoV, float NoL, float rough) {
  return G_SchlickGGX(NoV, rough) * G_SchlickGGX(NoL, rough);
}

vec3 F_Schlick(float cosTheta, vec3 F0) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

vec3 envReflection(vec3 R) {
  float y = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 sky = mix(vec3(0.03, 0.04, 0.065), vec3(0.16, 0.21, 0.30), pow(y, 1.1));
  float hor = exp(-abs(R.y) * 5.0);
  sky += uAccent * hor * 0.42;
  // Warm tungsten studio/searchlight specular lobe
  float studio = pow(max(dot(R, normalize(vec3(0.35, 0.85, 0.45))), 0.0), 18.0);
  sky += vec3(1.0, 0.88, 0.68) * studio * 0.65;
  return sky;
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);

  // Part 2: Glowing Rolls-Royce Merlin V12 Exhaust Stubs
  if (vPart > 1.5) {
    float flick = 0.85 + 0.15 * sin(uTime * 34.0 + vLocalPos.z * 40.0);
    vec3 col = mix(vec3(0.18, 0.12, 0.10), vec3(2.4, 0.82, 0.22) * flick, smoothstep(0.0, 0.018, abs(vLocalPos.x) - 0.052));
    col = pow(max(col, 0.0), vec3(1.0 / 2.2));
    fragColor = vec4(col, 1.0);
    return;
  }

  // Part 1: Perspex Bubble Canopy with Painted Frame Ribs
  if (vPart > 0.5) {
    float frameRib =
      (1.0 - smoothstep(0.006, 0.011, abs(vLocalPos.z - 0.085))) +
      (1.0 - smoothstep(0.005, 0.010, abs(vLocalPos.z + 0.045))) +
      (1.0 - smoothstep(0.004, 0.008, abs(vLocalPos.x) - 0.032)) * step(0.06, vLocalPos.y);

    if (frameRib < 0.35) {
      float NoV = max(dot(N, V), 0.0);
      float fres = 0.18 + 0.82 * pow(1.0 - NoV, 3.8);
      vec3 R = reflect(-V, N);
      vec3 glassCol = mix(vec3(0.02, 0.03, 0.045), envReflection(R) * 1.45, fres);
      vec3 L = normalize(vec3(0.38, 0.86, 0.42));
      vec3 H = normalize(V + L);
      float spec = pow(max(dot(N, H), 0.0), 180.0);
      glassCol += vec3(1.4, 1.32, 1.18) * spec;
      glassCol = (glassCol * (2.51 * glassCol + 0.03)) / (glassCol * (2.43 * glassCol + 0.59) + 0.14);
      glassCol = pow(max(glassCol, 0.0), vec3(1.0 / 2.2));
      fragColor = vec4(glassCol, 0.84);
      return;
    }
  }

  // Part 0: Riveted Duralumin Airframe PBR Shading
  vec3 albedoSRGB = texture(uAlbedoTex, vUv).rgb;
  vec3 albedo = pow(albedoSRGB, vec3(2.2));
  vec4 nr = texture(uNormalRoughTex, vUv * vec2(2.0, 2.0));

  // Perturb normal with riveted panel normal map using screen-space tangent frame
  vec3 dPdx = dFdx(vWorldPos);
  vec3 dPdy = dFdy(vWorldPos);
  vec2 dUvx = dFdx(vUv * 2.0);
  vec2 dUvy = dFdy(vUv * 2.0);
  vec3 T = normalize(dPdx * dUvy.y - dPdy * dUvx.y + vec3(0.0001));
  T = normalize(T - N * dot(N, T));
  vec3 B = cross(N, T);
  vec3 mapN = normalize(vec3((nr.rg * 2.0 - 1.0) * 0.65, 1.0));
  N = normalize(T * mapN.x + B * mapN.y + N * mapN.z);

  // Underside theater-authentic belly transition (Medium Sea Grey / USN Gull White / VVS Sky Blue / Desert Azure)
  float bellyMask = 1.0 - smoothstep(-0.18, 0.08, vLocalPos.y * 5.0 + N.y * 0.35);
  vec3 bellyAlbedo = pow(uBellyColor, vec3(2.2));
  float isStripeZone = step(0.14, abs(vLocalPos.x)) * step(abs(vLocalPos.x), 0.31) * uHasStripes;
  albedo = mix(albedo, bellyAlbedo, bellyMask * (1.0 - isStripeZone * 0.85));

  // Nose spinner satin theater cap (cream/brass, USN white, VVS Guards red, or Desert red-ochre)
  if (vLocalPos.z > 0.455) {
    albedo = pow(uSpinnerColor, vec3(2.2));
  }

  float roughness = clamp(nr.a, 0.20, 0.78);
  float metallic = 0.32; // Satin painted duralumin aircraft skin with metallic sheen through seams
  if (nr.b > 0.6) {
    metallic = 0.78;
    roughness = 0.24;
  }

  vec3 F0 = mix(vec3(0.045), albedo, metallic);
  float NoV = max(dot(N, V), 0.001);

  // Key Light (warm war-room & horizon tungsten) + Cool Moonlit Rim Light + Under-table Map Bounce
  vec3 L1 = normalize(vec3(0.42, 0.84, 0.44));
  vec3 L1Col = vec3(1.55, 1.42, 1.24);
  vec3 L2 = normalize(vec3(-0.68, 0.35, -0.62));
  vec3 L2Col = vec3(0.55, 0.72, 1.05) + uAccent * 0.55;
  vec3 L3 = normalize(vec3(0.0, -0.9, 0.25));
  vec3 L3Col = uAccent * 0.65;

  vec3 Lo = vec3(0.0);
  vec3 lights[3] = vec3[3](L1, L2, L3);
  vec3 lCols[3] = vec3[3](L1Col, L2Col, L3Col);

  for (int i = 0; i < 3; i++) {
    vec3 L = lights[i];
    vec3 H = normalize(V + L);
    float NoL = max(dot(N, L), 0.0);
    float NoH = max(dot(N, H), 0.0);
    float HoV = max(dot(H, V), 0.0);

    float D = D_GGX(NoH, roughness);
    float G = G_Smith(NoV, NoL, roughness);
    vec3 F = F_Schlick(HoV, F0);

    vec3 spec = (D * G * F) / max(4.0 * NoV * NoL, 0.001);
    vec3 kD = (vec3(1.0) - F) * (1.0 - metallic);
    Lo += (kD * albedo / PI + spec) * lCols[i] * NoL;
  }

  // Image-Based Environment Reflection
  vec3 R = reflect(-V, N);
  vec3 F_ibl = F_Schlick(NoV, F0);
  vec3 envSpec = envReflection(R) * F_ibl * (1.0 - roughness * 0.55);
  vec3 ambient = albedo * (vec3(0.07, 0.085, 0.115) + uAccent * 0.035) * (1.0 - metallic * 0.5);

  vec3 col = ambient + Lo + envSpec;

  // ACES Filmic Tone Mapping + Gamma
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  fragColor = vec4(col, 1.0);
}
`;

// Shader for Motion-Blurred Spinning Propellers & Volumetric Contrail Ribbons
const FX_VERT = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in float aKind; // 0=propeller disc, 1=contrail ribbon

uniform mat4 uViewProj;
uniform mat4 uModel;

out vec2 vUv;
out float vKind;

void main() {
  vUv = aUv;
  vKind = aKind;
  gl_Position = uViewProj * uModel * vec4(aPos, 1.0);
}
`;

const FX_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in float vKind;
out vec4 fragColor;

uniform float uTime;
uniform vec3 uAccent;

void main() {
  if (vKind < 0.5) {
    // 4-Blade Motion-Blurred Spinning Propeller Disc
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0 || r < 0.11) discard;
    float ang = atan(p.y, p.x);
    float bladeBlur = 0.20 + 0.65 * pow(abs(sin(ang * 2.0 + uTime * 38.0)), 2.6);
    float yellowTip = smoothstep(0.86, 0.94, r) * (1.0 - smoothstep(0.95, 1.0, r));
    float alpha = bladeBlur * (1.0 - smoothstep(0.72, 1.0, r)) * smoothstep(0.11, 0.20, r) * 0.34;
    vec3 col = mix(vec3(0.68, 0.72, 0.78), vec3(0.95, 0.80, 0.28), yellowTip * 0.85);
    fragColor = vec4(col, alpha + yellowTip * 0.22);
  } else {
    // Soft Volumetric Wingtip Vapor Contrail Ribbon
    float edge = 1.0 - abs(vUv.x * 2.0 - 1.0);
    float core = pow(max(edge, 0.0), 2.2);
    float fade = pow(1.0 - vUv.y, 1.6) * smoothstep(0.0, 0.08, vUv.y);
    vec3 col = mix(vec3(0.74, 0.80, 0.88), uAccent, 0.22);
    fragColor = vec4(col, core * fade * 0.24);
  }
}
`;

// ---------------- MATRIX HELPERS ----------------
function mat4Identity() {
  const m = new Float32Array(16);
  m[0] = m[5] = m[10] = m[15] = 1;
  return m;
}

function mat4Multiply(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

// Matches exact raytracer camera (`rd = normalize(fwd + uv.x*right + uv.y*up)` where `uv.y` spans [-0.5, +0.5] => vertical tanHalfFov = 0.5)
export function buildMatchedViewProj(camPos, camTarget, aspect) {
  let fx = camTarget[0] - camPos[0];
  let fy = camTarget[1] - camPos[1];
  let fz = camTarget[2] - camPos[2];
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

  // View matrix (camera looks down -Z in OpenGL view space, so viewZ = -fwd)
  const zx = -fx,
    zy = -fy,
    zz = -fz;
  const view = new Float32Array([
    rx, ux, zx, 0,
    ry, uy, zy, 0,
    rz, uz, zz, 0,
    -(rx * camPos[0] + ry * camPos[1] + rz * camPos[2]),
    -(ux * camPos[0] + uy * camPos[1] + uz * camPos[2]),
    -(zx * camPos[0] + zy * camPos[1] + zz * camPos[2]),
    1,
  ]);

  // Perspective matrix with tan(fovY / 2) = 0.5 => f = 2.0
  const f = 2.0;
  const near = 0.015;
  const far = 40.0;
  const nf = 1 / (near - far);
  const proj = new Float32Array([
    f / aspect, 0, 0, 0,
    0, f, 0, 0,
    0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0,
  ]);

  return mat4Multiply(proj, view);
}

function buildAircraftModelMatrix(pos, yaw, pitch, roll, scale = 1.0) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(roll), sr = Math.sin(roll);

  // R = Ry(yaw) * Rx(pitch) * Rz(roll)
  const m00 = (cy * cr + sy * sp * sr) * scale;
  const m01 = (cp * sr) * scale;
  const m02 = (-sy * cr + cy * sp * sr) * scale;

  const m10 = (-cy * sr + sy * sp * cr) * scale;
  const m11 = (cp * cr) * scale;
  const m12 = (sy * sr + cy * sp * cr) * scale;

  const m20 = (sy * cp) * scale;
  const m21 = -sp * scale;
  const m22 = (cy * cp) * scale;

  return new Float32Array([
    m00, m01, m02, 0,
    m10, m11, m12, 0,
    m20, m21, m22, 0,
    pos[0], pos[1], pos[2], 1,
  ]);
}

// ---------------- PROCEDURAL 2K RIVETED PBR TEXTURES (4 THEATER LIVERIES) ----------------
function createLiveryAlbedoCanvas(liveryKey = "europe") {
  // 2048x1024 Albedo Texture (UV mapped: u = span [-0.75..+0.75] -> [0..1], v = length [-0.56..+0.56] -> [0..1])
  const W = 2048;
  const H = 1024;
  const albedo = document.createElement("canvas");
  albedo.width = W;
  albedo.height = H;
  const ctx = albedo.getContext("2d");

  const uFromX = (x) => x / 1.52 + 0.5;
  const vFromZ = (z) => z / 1.16 + 0.5;

  const palette =
    liveryKey === "pacific"
      ? { base: "#1d324c", lobe: "#365678", lead: "#dfe6ee" }
      : liveryKey === "eastern"
      ? { base: "#38482e", lobe: "#242729", lead: "#b82420" }
      : liveryKey === "desert"
      ? { base: "#8b6d43", lobe: "#58402a", lead: "#dfa828" }
      : { base: "#454e56", lobe: "#364232", lead: "#dfa828" };

  ctx.fillStyle = palette.base;
  ctx.fillRect(0, 0, W, H);

  // Flowing Disruptive Camouflage Lobes
  ctx.fillStyle = palette.lobe;
  const lobes = [
    [0.15, 0.45, 0.22, 0.35, 0.3],
    [0.48, 0.55, 0.16, 0.42, -0.2],
    [0.82, 0.48, 0.24, 0.34, 0.25],
    [0.32, 0.25, 0.18, 0.25, -0.4],
    [0.68, 0.72, 0.19, 0.28, 0.35],
  ];
  for (const [cx, cy, rx, ry, rot] of lobes) {
    ctx.save();
    ctx.translate(cx * W, cy * H);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * W, ry * H, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle Airframe Panel Value Variation & Weathering
  for (let gx = 0; gx < 24; gx++) {
    for (let gy = 0; gy < 14; gy++) {
      const shade = ((gx * 17 + gy * 31) % 7) - 3;
      ctx.fillStyle =
        shade > 0 ? `rgba(255,255,255,${shade * 0.009})` : `rgba(0,0,0,${-shade * 0.012})`;
      ctx.fillRect((gx / 24) * W, (gy / 14) * H, W / 24, H / 14);
    }
  }

  if (liveryKey === "europe44") {
    // Black and white invasion stripes were painted on for D-Day (June 1944), so only 1944 chapters wear them
    // D-Day Black-and-White Invasion Stripes on Inner Wings & Rear Fuselage
    const drawInvasionStripes = (sign) => {
      const xStart = 0.145;
      const stripeW = 0.033;
      for (let s = 0; s < 5; s++) {
        const x0 = sign * (xStart + s * stripeW);
        const x1 = sign * (xStart + (s + 1) * stripeW);
        const u0 = Math.min(uFromX(x0), uFromX(x1)) * W;
        const u1 = Math.max(uFromX(x0), uFromX(x1)) * W;
        ctx.fillStyle = s % 2 === 0 ? "#e8e4da" : "#15171a";
        ctx.fillRect(u0, H * 0.32, u1 - u0, H * 0.38);
      }
    };
    drawInvasionStripes(-1);
    drawInvasionStripes(1);

    for (let s = 0; s < 5; s++) {
      const z0 = -0.35 + s * 0.032;
      const v0 = vFromZ(z0) * H;
      const v1 = vFromZ(z0 + 0.032) * H;
      ctx.fillStyle = s % 2 === 0 ? "#e8e4da" : "#15171a";
      ctx.fillRect(uFromX(-0.08) * W, v0, (uFromX(0.08) - uFromX(-0.08)) * W, v1 - v0);
    }
  } else {
    // Theater Rear-Fuselage Recognition Band (Sky/White band for Mediterranean, Pacific Carrier Group, or VVS Guards)
    const v0 = vFromZ(-0.31) * H;
    const v1 = vFromZ(-0.24) * H;
    ctx.fillStyle = liveryKey === "eastern" ? "#d6b24a" : "#ebe6da";
    ctx.fillRect(uFromX(-0.08) * W, v0, (uFromX(0.08) - uFromX(-0.08)) * W, v1 - v0);
  }

  // Wing Leading-Edge Fighter Identification Strips
  ctx.fillStyle = palette.lead;
  ctx.fillRect(uFromX(-0.70) * W, vFromZ(0.14) * H, (uFromX(-0.31) - uFromX(-0.70)) * W, 15);
  ctx.fillRect(uFromX(0.31) * W, vFromZ(0.14) * H, (uFromX(0.70) - uFromX(0.31)) * W, 15);

  const drawStarPoints = (cx, cy, outerRx, outerRy, innerRatio = 0.39) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rScale = i % 2 === 0 ? 1.0 : innerRatio;
      const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const px = cx + Math.cos(ang) * outerRx * rScale;
      const py = cy + Math.sin(ang) * outerRy * rScale;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  // Theater-Specific National Wing Insignia at |x| = 0.48, z = 0.045
  const drawInsignia = (wx, wz, radPx) => {
    const cx = uFromX(wx) * W;
    const cy = vFromZ(wz) * H;
    const ry = radPx * 0.76;

    if (liveryKey === "pacific") {
      // U.S. Navy 1943-1945 National Star-and-Bar Insignia
      const barW = radPx * 1.95;
      const barH = ry * 0.54;
      ctx.fillStyle = "#0e2248";
      ctx.fillRect(cx - barW - 7, cy - barH * 0.5 - 6, barW * 2 + 14, barH + 12);
      ctx.fillStyle = "#f2efe8";
      ctx.fillRect(cx - barW, cy - barH * 0.5, barW * 2, barH);

      ctx.fillStyle = "#0e2248";
      ctx.beginPath();
      ctx.ellipse(cx, cy, radPx * 0.96, ry * 0.96, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f4f2ec";
      drawStarPoints(cx, cy, radPx * 0.88, ry * 0.88, 0.39);
      ctx.fill();
    } else if (liveryKey === "eastern") {
      // Soviet VVS Red Air Force Crimson Star with White & Black Outline
      ctx.fillStyle = "#f2eee4";
      drawStarPoints(cx, cy, radPx * 1.06, ry * 1.06, 0.40);
      ctx.fill();

      ctx.fillStyle = "#c41b1e";
      drawStarPoints(cx, cy, radPx * 0.88, ry * 0.88, 0.39);
      ctx.fill();
    } else {
      // RAF Type C1 Wing Roundel (Europe & North Africa Desert Air Force)
      const rings = [
        [1.0, "#d8a022"],
        [0.88, "#10255a"],
        [0.52, "#edeae2"],
        [0.28, "#b51f24"],
      ];
      for (const [scale, color] of rings) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(cx, cy, radPx * scale, ry * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };
  drawInsignia(-0.48, 0.045, 74);
  drawInsignia(0.48, 0.045, 74);

  // Subtle Cannon Cordite & V12 Exhaust Soot Streaks
  const drawSoot = (wx, wz, lenH) => {
    const sx = uFromX(wx) * W;
    const sy = vFromZ(wz) * H;
    const grad = ctx.createLinearGradient(sx, sy, sx, sy - lenH);
    grad.addColorStop(0, "rgba(12, 11, 10, 0.60)");
    grad.addColorStop(1, "rgba(12, 11, 10, 0.0)");
    ctx.fillStyle = grad;
    ctx.fillRect(sx - 12, sy - lenH, 24, lenH);
  };
  drawSoot(-0.33, 0.12, 110);
  drawSoot(0.33, 0.12, 110);
  drawSoot(-0.048, 0.26, 170);
  drawSoot(0.048, 0.26, 170);

  // Crisp Dark Panel Seam Lines on Albedo
  ctx.strokeStyle = "rgba(10, 12, 15, 0.42)";
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 24; i++) {
    const x = (i / 24) * W;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let j = 1; j < 14; j++) {
    const y = (j / 14) * H;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  return albedo;
}

function createSpitfirePBRTextures() {
  const liveries = {
    europe: createLiveryAlbedoCanvas("europe"),
    europe44: createLiveryAlbedoCanvas("europe44"),
    pacific: createLiveryAlbedoCanvas("pacific"),
    eastern: createLiveryAlbedoCanvas("eastern"),
    desert: createLiveryAlbedoCanvas("desert"),
  };

  // 2. 512x512 Tileable Riveted Duralumin Panel Normal + Roughness Map
  const NW = 512;
  const NH = 512;
  const hCanvas = document.createElement("canvas");
  hCanvas.width = NW;
  hCanvas.height = NH;
  const hctx = hCanvas.getContext("2d");

  hctx.fillStyle = "rgb(140,140,140)";
  hctx.fillRect(0, 0, NW, NH);

  // Recessed panel seams
  hctx.strokeStyle = "rgb(45,45,45)";
  hctx.lineWidth = 2.2;
  const step = 64;
  for (let x = 0; x <= NW; x += step) {
    hctx.beginPath();
    hctx.moveTo(x, 0);
    hctx.lineTo(x, NH);
    hctx.stroke();
  }
  for (let y = 0; y <= NH; y += step) {
    hctx.beginPath();
    hctx.moveTo(0, y);
    hctx.lineTo(NW, y);
    hctx.stroke();
  }

  // Raised micro-rivet rows parallel to every panel seam
  hctx.fillStyle = "rgb(230,230,230)";
  for (let x = 0; x < NW; x += step) {
    for (let ry = 6; ry < NH; ry += 8) {
      hctx.fillRect(x + 4, ry, 2, 2);
      hctx.fillRect(x + step - 6, ry, 2, 2);
    }
  }
  for (let y = 0; y < NH; y += step) {
    for (let rx = 6; rx < NW; rx += 8) {
      hctx.fillRect(rx, y + 4, 2, 2);
      hctx.fillRect(rx, y + step - 6, 2, 2);
    }
  }

  const hData = hctx.getImageData(0, 0, NW, NH).data;
  const nrCanvas = document.createElement("canvas");
  nrCanvas.width = NW;
  nrCanvas.height = NH;
  const nrCtx = nrCanvas.getContext("2d");
  const nrImg = nrCtx.createImageData(NW, NH);
  const out = nrImg.data;

  for (let y = 0; y < NH; y++) {
    const ym = (y - 1 + NH) % NH;
    const yp = (y + 1) % NH;
    for (let x = 0; x < NW; x++) {
      const xm = (x - 1 + NW) % NW;
      const xp = (x + 1) % NW;

      const hL = hData[(y * NW + xm) * 4] / 255;
      const hR = hData[(y * NW + xp) * 4] / 255;
      const hU = hData[(ym * NW + x) * 4] / 255;
      const hD = hData[(yp * NW + x) * 4] / 255;
      const hC = hData[(y * NW + x) * 4] / 255;

      let nx = (hL - hR) * 2.6;
      let ny = (hU - hD) * 2.6;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;

      const idx = (y * NW + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      // Blue channel flags exposed metallic rivets/seams
      out[idx + 2] = hC > 0.75 || hC < 0.3 ? 200 : 40;
      // Alpha = Roughness (~0.33 satin aircraft skin, smoother on rivets)
      const jitter = ((x * 13 + y * 29) % 19) * 0.003;
      const rough = Math.min(1, Math.max(0.18, 0.34 + jitter));
      out[idx + 3] = Math.round(rough * 255);
    }
  }
  nrCtx.putImageData(nrImg, 0, 0);

  return { liveries, normalRoughCanvas: nrCanvas };
}

// ---------------- HIGH-POLY LOFTED SPITFIRE MK IX MESH BUILDER ----------------
function buildSpitfireMesh() {
  const verts = []; // [x,y,z, nx,ny,nz, u,v, part]
  const indices = [];

  const uFromX = (x) => (x / 1.52) + 0.5;
  const vFromZ = (z) => (z / 1.16) + 0.5;

  const pushVert = (x, y, z, nx, ny, nz, part = 0) => {
    const len = Math.hypot(nx, ny, nz) || 1;
    const idx = verts.length / 9;
    verts.push(x, y, z, nx / len, ny / len, nz / len, uFromX(x), vFromZ(z), part);
    return idx;
  };

  // Helper to loft smooth rings along an axis
  const loftRings = (rings, part = 0) => {
    const segs = rings[0].length;
    const ringIndices = [];
    for (let r = 0; r < rings.length; r++) {
      const row = [];
      const prevR = rings[Math.max(0, r - 1)];
      const nextR = rings[Math.min(rings.length - 1, r + 1)];
      for (let s = 0; s < segs; s++) {
        const p = rings[r][s];
        const pPrevS = rings[r][(s - 1 + segs) % segs];
        const pNextS = rings[r][(s + 1) % segs];
        const pPrevR = prevR[s];
        const pNextR = nextR[s];

        // Tangent vectors along ring circumference & loft axis
        const tx = pNextS[0] - pPrevS[0];
        const ty = pNextS[1] - pPrevS[1];
        const tz = pNextS[2] - pPrevS[2];

        const lx = pNextR[0] - pPrevR[0];
        const ly = pNextR[1] - pPrevR[1];
        const lz = pNextR[2] - pPrevR[2];

        const nx = ty * lz - tz * ly;
        const ny = tz * lx - tx * lz;
        const nz = tx * ly - ty * lx;
        row.push(pushVert(p[0], p[1], p[2], nx, ny, nz, part));
      }
      ringIndices.push(row);
    }

    for (let r = 0; r < rings.length - 1; r++) {
      for (let s = 0; s < segs; s++) {
        const sNext = (s + 1) % segs;
        const a = ringIndices[r][s];
        const b = ringIndices[r][sNext];
        const c = ringIndices[r + 1][sNext];
        const d = ringIndices[r + 1][s];
        indices.push(a, b, c, a, c, d);
      }
    }
  };

  // 1. Monocoque Fuselage + Rotol Pointed Nose Spinner (z from -0.55 to +0.56)
  const fuseSlices = 36;
  const fuseSegs = 24;
  const fuseRings = [];
  for (let i = 0; i <= fuseSlices; i++) {
    const t = i / fuseSlices; // 0 = tail tip, 1 = spinner tip
    const z = -0.55 + t * 1.11;
    let rx, ry, cy;
    if (t > 0.89) {
      // Pointed Rotol propeller spinner cone
      const st = (1.0 - t) / 0.11;
      const rad = 0.052 * Math.pow(Math.max(0.002, st), 0.65);
      rx = rad;
      ry = rad;
      cy = -0.004;
    } else {
      const bt = t / 0.89;
      const env = Math.sin(Math.pow(bt, 0.68) * Math.PI);
      rx = 0.010 + 0.054 * env;
      ry = 0.014 + 0.068 * env;
      cy = 0.006 * Math.sin(bt * Math.PI) - (1.0 - bt) * 0.005;
    }
    const ring = [];
    for (let s = 0; s < fuseSegs; s++) {
      const ang = (s / fuseSegs) * Math.PI * 2;
      // Slightly tall oval monocoque section
      ring.push([Math.cos(ang) * rx, cy + Math.sin(ang) * ry, z]);
    }
    fuseRings.push(ring);
  }
  loftRings(fuseRings, 0);

  // 2. Signature Elliptical Spitfire Wings with NACA Airfoil Cross-Section (span -0.74 .. +0.74)
  const wingStations = 34;
  const foilPts = 18;
  const wingRings = [];
  const span = 0.74;
  for (let i = 0; i <= wingStations; i++) {
    const u = (i / wingStations) * 2 - 1; // -1 .. +1
    const x = u * span;
    const ax = Math.min(0.998, Math.abs(u));
    const chord = 0.172 * Math.sqrt(1 - ax * ax);
    const thick = chord * (0.145 - 0.05 * ax);
    const dihedralY = -0.022 + Math.abs(x) * 0.108;
    const centerZ = 0.055 - ax * 0.032;

    const ring = [];
    for (let s = 0; s < foilPts; s++) {
      const a = (s / foilPts) * Math.PI * 2;
      // Airfoil wrap: cos(a) runs from trailing edge (-1) to leading edge (+1)
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Thicker rounded leading edge (+ca), tapered trailing edge (-ca)
      const camber = 0.006 * (1 - ca * ca) * (1 - ax);
      const thicknessDist = (0.58 + 0.42 * ca);
      const y = dihedralY + camber + sa * thick * thicknessDist;
      const z = centerZ + ca * chord;
      // Order ring so outward normal faces out of wing surface
      ring.push([x, y, z]);
    }
    if (u < 0) {
      // Keep consistent winding across whole span
    }
    wingRings.push(ring);
  }
  loftRings(wingRings, 0);

  // 3. Elliptical Horizontal Tailplane (span -0.23 .. +0.23 at z = -0.46)
  const tailRings = [];
  const tSpan = 0.23;
  for (let i = 0; i <= 14; i++) {
    const u = (i / 14) * 2 - 1;
    const x = u * tSpan;
    const ax = Math.min(0.996, Math.abs(u));
    const chord = 0.064 * Math.sqrt(1 - ax * ax);
    const thick = chord * 0.12;
    const ring = [];
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      ring.push([x, 0.012 + Math.sin(a) * thick, -0.46 + Math.cos(a) * chord]);
    }
    tailRings.push(ring);
  }
  loftRings(tailRings, 0);

  // 4. Curved Vertical Fin & Rudder
  const finRings = [];
  for (let i = 0; i <= 12; i++) {
    const v = i / 12; // 0 = base, 1 = fin tip
    const y = 0.01 + v * 0.155;
    const av = Math.min(0.995, v);
    const chord = 0.078 * Math.sqrt(1 - av * av * 0.88);
    const thick = Math.max(0.003, 0.010 * (1 - v * 0.7));
    const cz = -0.465 - v * 0.028;
    const ring = [];
    for (let s = 0; s < 12; s++) {
      const a = (s / 12) * Math.PI * 2;
      ring.push([Math.sin(a) * thick, y, cz + Math.cos(a) * chord]);
    }
    finRings.push(ring);
  }
  loftRings(finRings, 0);

  // 5. Bubble Perspex Cockpit Canopy (part = 1)
  const canopyRings = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const z = -0.11 + t * 0.25;
    const env = Math.sin(t * Math.PI);
    const rx = 0.004 + 0.037 * Math.pow(env, 0.65);
    const ry = 0.004 + 0.046 * Math.pow(env, 0.62);
    const ring = [];
    for (let s = 0; s < 14; s++) {
      const a = (s / 14) * Math.PI * 2;
      ring.push([Math.cos(a) * rx, 0.050 + Math.max(-0.01, Math.sin(a) * ry), z]);
    }
    canopyRings.push(ring);
  }
  loftRings(canopyRings, 1);

  // 6. Twelve Rolls-Royce Merlin V12 Exhaust Stacks (6 per side, part = 2)
  const addBox = (cx, cy, cz, hx, hy, hz, part) => {
    const faces = [
      [[1, 0, 0], [[hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], [hx, -hy, hz]]],
      [[-1, 0, 0], [[-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz], [-hx, -hy, -hz]]],
      [[0, 1, 0], [[-hx, hy, -hz], [-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz]]],
      [[0, -1, 0], [[-hx, -hy, hz], [-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz]]],
      [[0, 0, 1], [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]]],
      [[0, 0, -1], [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]]],
    ];
    for (const [n, corners] of faces) {
      const base = corners.map((c) =>
        pushVert(cx + c[0], cy + c[1], cz + c[2], n[0], n[1], n[2], part)
      );
      indices.push(base[0], base[1], base[2], base[0], base[2], base[3]);
    }
  };

  for (let side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      addBox(side * 0.056, 0.016, 0.21 + k * 0.025, 0.011, 0.0055, 0.008, 2);
    }
    // Under-wing radiator housing
    addBox(side * 0.17, -0.026, 0.03, 0.028, 0.016, 0.068, 0);
  }

  return {
    vertexData: new Float32Array(verts),
    indexData: new Uint16Array(indices),
    indexCount: indices.length,
  };
}

function buildFxMesh() {
  // Propeller quad at z = +0.565 + Twin curved wingtip contrail ribbons
  const verts = []; // [x,y,z, u,v, kind]
  const indices = [];

  const push = (x, y, z, u, v, kind) => {
    const idx = verts.length / 6;
    verts.push(x, y, z, u, v, kind);
    return idx;
  };

  // Propeller disc quad
  const r = 0.195;
  const z = 0.562;
  const p0 = push(-r, -r, z, 0, 0, 0);
  const p1 = push(r, -r, z, 1, 0, 0);
  const p2 = push(r, r, z, 1, 1, 0);
  const p3 = push(-r, r, z, 0, 1, 0);
  indices.push(p0, p1, p2, p0, p2, p3);

  // Twin Wingtip Vapor Contrail Ribbons (crossed perpendicular ribbons per wingtip so visible from any roll angle)
  const segs = 20;
  for (const side of [-1, 1]) {
    const wx = side * 0.735;
    const wy = 0.058;
    for (const orient of [0, 1]) {
      const rowA = [];
      const rowB = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const cz = 0.02 - t * 3.4;
        const driftY = wy + t * t * 0.09;
        const driftX = wx + side * t * 0.05;
        const halfW = 0.010 + t * 0.048;
        const dx = orient === 0 ? halfW : 0;
        const dy = orient === 1 ? halfW : 0;
        rowA.push(push(driftX - dx, driftY - dy, cz, 0, t, 1));
        rowB.push(push(driftX + dx, driftY + dy, cz, 1, t, 1));
      }
      for (let i = 0; i < segs; i++) {
        indices.push(rowA[i], rowB[i], rowB[i + 1], rowA[i], rowB[i + 1], rowA[i + 1]);
      }
    }
  }

  return {
    vertexData: new Float32Array(verts),
    indexData: new Uint16Array(indices),
    indexCount: indices.length,
  };
}

// Shader for Multi-Part PBR 3D Warships (with Ocean Wakes), Tank Platoons (with Contact AO), & Airfields
const MINI_VERT = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in float aMat; // 0=AO shadow, 1=ocean wake, 2=primary hull/armor, 3=deck/turret/brass, 4=faction trim

uniform mat4 uViewProj;
uniform mat4 uModel;

out vec3 vWorldPos;
out vec3 vLocalPos;
out vec3 vNormal;
out float vMat;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vLocalPos = aPos;
  vNormal = normalize(mat3(uModel) * aNormal);
  vMat = aMat;
  gl_Position = uViewProj * wp;
}
`;

const MINI_FRAG = `#version 300 es
precision highp float;

in vec3 vWorldPos;
in vec3 vLocalPos;
in vec3 vNormal;
in float vMat;
out vec4 fragColor;

uniform vec3 uCamPos;
uniform vec3 uBaseColor;
uniform float uAlpha;
uniform float uTime;

void main() {
  // 0: Soft Ground-Contact Ambient Occlusion Shadow Pad
  if (vMat < 0.5) {
    float r = length(vLocalPos.xz * vec2(1.15, 0.85)) / 0.046;
    float ao = (1.0 - smoothstep(0.15, 1.0, r)) * 0.58;
    fragColor = vec4(0.01, 0.012, 0.018, ao * uAlpha);
    return;
  }

  // 1: Foaming White Ocean Bow-Wave & Propeller V-Wake
  if (vMat < 1.5) {
    float zNorm = clamp((0.058 - vLocalPos.z) / 0.145, 0.0, 1.0);
    float targetX = 0.004 + zNorm * 0.030;
    float armDist = abs(abs(vLocalPos.x) - targetX);
    float vArm = 1.0 - smoothstep(0.0, 0.007 + zNorm * 0.008, armDist);
    float propWash = (1.0 - smoothstep(0.0, 0.006, abs(vLocalPos.x))) * step(0.32, zNorm);
    float shimmer = 0.78 + 0.22 * sin(zNorm * 34.0 - uTime * 6.5);
    float fade = (1.0 - zNorm) * smoothstep(0.0, 0.08, zNorm);
    float wakeAlpha = clamp((vArm * 0.75 + propWash * 0.65) * shimmer * fade, 0.0, 0.62);
    fragColor = vec4(0.78, 0.86, 0.94, wakeAlpha * uAlpha);
    return;
  }

  // PBR Microfacet Metallic Shading for 3D Hull, Turrets, Decks & Barrels
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);
  vec3 L1 = normalize(vec3(0.40, 0.86, 0.44));
  vec3 L2 = normalize(vec3(-0.62, 0.48, -0.52));

  float NoV = max(dot(N, V), 0.001);
  float diff1 = max(dot(N, L1), 0.0);
  float diff2 = max(dot(N, L2), 0.0);
  vec3 H = normalize(V + L1);
  float NoH = max(dot(N, H), 0.0);
  float fres = pow(1.0 - NoV, 4.0);

  vec3 albedo = uBaseColor;
  float specPow = 72.0;
  float specGain = 1.25;

  if (vMat < 2.5) {
    // Primary Naval Gunmetal Steel / Olive-Drab / Wehrmacht Panzergrau Hull
    albedo = uBaseColor;
    specPow = 84.0;
    specGain = 1.15;
  } else if (vMat < 3.5) {
    // Weathered Teak Deck / Brushed Antique-Brass Barrels & Tracks
    albedo = vec3(0.36, 0.28, 0.16);
    specPow = 96.0;
    specGain = 1.55;
  } else {
    // Authentic Brass / Insignia Accent (never pastel pink!)
    albedo = mix(uBaseColor * 1.15, vec3(0.76, 0.62, 0.34), 0.58);
    specPow = 64.0;
    specGain = 1.1;
  }

  vec3 brassSpec = vec3(0.96, 0.84, 0.58);
  float spec = pow(NoH, specPow) * specGain;
  vec3 R = reflect(-V, N);
  vec3 envRefl = mix(vec3(0.04, 0.06, 0.09), vec3(0.24, 0.28, 0.36), clamp(R.y * 0.5 + 0.5, 0.0, 1.0));

  vec3 col = albedo * (0.20 + 0.95 * diff1 + 0.30 * diff2);
  col += mix(vec3(0.85, 0.90, 0.98), brassSpec, 0.45) * spec;
  col += (envRefl + brassSpec * 0.28) * fres * 0.85;

  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2));
  fragColor = vec4(col, uAlpha);
}
`;

function buildTableMiniatureMeshes() {
  const makeMesh = (builderFn) => {
    const verts = []; // [x,y,z, nx,ny,nz, mat]
    const indices = [];
    const pushV = (x, y, z, nx, ny, nz, mat = 2) => {
      const l = Math.hypot(nx, ny, nz) || 1;
      const idx = verts.length / 7;
      verts.push(x, y, z, nx / l, ny / l, nz / l, mat);
      return idx;
    };

    const addFlatQuad = (x0, z0, x1, z1, y, mat) => {
      const a = pushV(x0, y, z0, 0, 1, 0, mat);
      const b = pushV(x1, y, z0, 0, 1, 0, mat);
      const c = pushV(x1, y, z1, 0, 1, 0, mat);
      const d = pushV(x0, y, z1, 0, 1, 0, mat);
      indices.push(a, b, c, a, c, d);
    };

    const addPrism = (pts2D, y0, y1, matSide = 2, matTop = 2, ox = 0, oz = 0, bevel = 1.0) => {
      let cx = 0, cz = 0;
      for (const [px, pz] of pts2D) { cx += px; cz += pz; }
      cx /= pts2D.length;
      cz /= pts2D.length;

      const topPts = pts2D.map(([px, pz]) => [
        ox + cx + (px - cx) * bevel,
        oz + cz + (pz - cz) * bevel,
      ]);
      const botPts = pts2D.map(([px, pz]) => [ox + px, oz + pz]);

      const cTop = pushV(ox + cx, y1, oz + cz, 0, 1, 0, matTop);
      const topRing = topPts.map(([x, z]) => pushV(x, y1, z, 0, 1, 0, matTop));
      for (let i = 0; i < pts2D.length; i++) {
        const ni = (i + 1) % pts2D.length;
        indices.push(cTop, topRing[i], topRing[ni]);
      }

      for (let i = 0; i < pts2D.length; i++) {
        const ni = (i + 1) % pts2D.length;
        const [bx0, bz0] = botPts[i];
        const [bx1, bz1] = botPts[ni];
        const [tx0, tz0] = topPts[i];
        const [tx1, tz1] = topPts[ni];
        const nx = bz1 - bz0;
        const nz = -(bx1 - bx0);
        const ny = (1.0 - bevel) * 0.45 + 0.12;
        const a = pushV(bx0, y0, bz0, nx, ny, nz, matSide);
        const b = pushV(bx1, y0, bz1, nx, ny, nz, matSide);
        const c = pushV(tx1, y1, tz1, nx, ny, nz, matSide);
        const d = pushV(tx0, y1, tz0, nx, ny, nz, matSide);
        indices.push(a, b, c, a, c, d);
      }
    };

    const addBox = (cx, y0, y1, cz, hx, hz, matSide = 2, matTop = 2, bevel = 0.92) => {
      addPrism(
        [[hx, hz], [hx, -hz], [-hx, -hz], [-hx, hz]],
        y0,
        y1,
        matSide,
        matTop,
        cx,
        cz,
        bevel
      );
    };

    const addBarrel = (x, y, z0, z1, r, mat = 3) => {
      addBox(x, y - r, y + r, (z0 + z1) * 0.5, r, Math.abs(z1 - z0) * 0.5, mat, mat, 0.85);
    };

    builderFn({ addFlatQuad, addPrism, addBox, addBarrel });
    return {
      vData: new Float32Array(verts),
      iData: new Uint16Array(indices),
      count: indices.length,
    };
  };

  // 1. 3D Naval Task Force (Flagship Battleship + Escort Destroyer + Foaming V-Wakes!)
  const fleet = makeMesh(({ addFlatQuad, addPrism, addBox, addBarrel }) => {
    addFlatQuad(-0.038, -0.088, 0.038, 0.062, 0.0006, 1);

    const buildShip = (ox, oz, s) => {
      const hull = [
        [0.0, 0.058],
        [0.008, 0.038],
        [0.013, 0.012],
        [0.013, -0.032],
        [0.009, -0.050],
        [0.0, -0.056],
        [-0.009, -0.050],
        [-0.013, -0.032],
        [-0.013, 0.012],
        [-0.008, 0.038],
      ].map(([x, z]) => [x * s, z * s]);
      addPrism(hull, 0.0008, 0.0085 * s, 2, 3, ox, oz, 0.90);

      addBox(ox, 0.0085 * s, 0.0145 * s, oz - 0.004 * s, 0.0075 * s, 0.022 * s, 2, 2, 0.88);
      addBox(ox, 0.0145 * s, 0.0215 * s, oz + 0.005 * s, 0.0052 * s, 0.009 * s, 2, 4, 0.82);
      addBox(ox, 0.0215 * s, 0.029 * s, oz + 0.006 * s, 0.0022 * s, 0.0025 * s, 3, 3, 0.75);
      addBox(ox, 0.0145 * s, 0.022 * s, oz - 0.011 * s, 0.0035 * s, 0.0048 * s, 2, 3, 0.82);

      addBox(ox, 0.0085 * s, 0.0132 * s, oz + 0.024 * s, 0.0052 * s, 0.0058 * s, 2, 3, 0.78);
      addBarrel(ox - 0.0018 * s, 0.0118 * s, oz + 0.028 * s, oz + 0.043 * s, 0.0009 * s, 3);
      addBarrel(ox + 0.0018 * s, 0.0118 * s, oz + 0.028 * s, oz + 0.043 * s, 0.0009 * s, 3);

      addBox(ox, 0.0085 * s, 0.0130 * s, oz - 0.032 * s, 0.0050 * s, 0.0055 * s, 2, 3, 0.78);
      addBarrel(ox - 0.0017 * s, 0.0115 * s, oz - 0.036 * s, oz - 0.049 * s, 0.0009 * s, 3);
      addBarrel(ox + 0.0017 * s, 0.0115 * s, oz - 0.036 * s, oz - 0.049 * s, 0.0009 * s, 3);
    };

    buildShip(0.0, 0.0, 1.0);
    buildShip(0.028, -0.018, 0.58);
  });

  // 2. 3D Armored Tank Platoon (Lead Heavy Tank + Wingman Tank + Contact AO Pads!)
  const armor = makeMesh(({ addFlatQuad, addPrism, addBox, addBarrel }) => {
    addFlatQuad(-0.045, -0.045, 0.048, 0.048, 0.0005, 0);

    const buildTank = (ox, oz, s) => {
      addBox(ox - 0.0125 * s, 0.0008, 0.0095 * s, oz, 0.0042 * s, 0.023 * s, 3, 2, 0.88);
      addBox(ox + 0.0125 * s, 0.0008, 0.0095 * s, oz, 0.0042 * s, 0.023 * s, 3, 2, 0.88);
      addBox(ox, 0.0025 * s, 0.0115 * s, oz - 0.001 * s, 0.0098 * s, 0.020 * s, 2, 2, 0.84);
      const tur = [
        [0.0, 0.011],
        [0.0085, 0.005],
        [0.0080, -0.008],
        [0.0, -0.011],
        [-0.0080, -0.008],
        [-0.0085, 0.005],
      ].map(([x, z]) => [x * s, z * s]);
      addPrism(tur, 0.0115 * s, 0.0188 * s, 2, 4, ox, oz + 0.002 * s, 0.82);
      addBarrel(ox, 0.0155 * s, oz + 0.011 * s, oz + 0.034 * s, 0.0014 * s, 3);
    };

    buildTank(-0.006, 0.005, 1.0);
    buildTank(0.022, -0.015, 0.76);
  });

  // 3. 3D Airfield & Coastal Radar Station Complex
  const air = makeMesh(({ addFlatQuad, addPrism, addBox }) => {
    addFlatQuad(-0.044, -0.044, 0.044, 0.044, 0.0005, 0);
    addBox(0.0, 0.0008, 0.0024, 0.0, 0.0055, 0.032, 2, 3, 0.96);
    addBox(0.0, 0.0008, 0.0023, -0.004, 0.024, 0.0048, 2, 3, 0.96);
    addBox(-0.014, 0.002, 0.0095, 0.010, 0.0065, 0.0055, 2, 4, 0.88);
    const base = [[0.007, 0.007], [0.007, -0.007], [-0.007, -0.007], [-0.007, 0.007]];
    addPrism(base, 0.002, 0.028, 3, 3, 0.014, 0.010, 0.25);
    addBox(0.014, 0.026, 0.034, 0.010, 0.0095, 0.0018, 3, 4, 0.92);
  });

  return { fleet, armor, air };
}

// Shader for 3D Parabolic Naval/Artillery Shell Arcs & Rising Battlefield Smoke Plumes (Zoomed LOD 2+)
const COMBAT_VERT = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
layout(location = 2) in float aKind; // 0=parabolic shell arc ribbon, 1=billowing smoke plume

uniform mat4 uViewProj;

out vec2 vUv;
out float vKind;

void main() {
  vUv = aUv;
  vKind = aKind;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}
`;

const COMBAT_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
in float vKind;
out vec4 fragColor;

uniform float uTime;
uniform float uAlpha;

void main() {
  if (vKind < 0.5) {
    // Parabolic artillery/naval bombardment arc + traveling glowing shell tracer
    float cross = 1.0 - abs(vUv.x * 2.0 - 1.0);
    float lineCore = pow(max(cross, 0.0), 2.4);

    // Subtle dotted ballistic trajectory guide
    float guide = lineCore * (0.35 + 0.35 * sin(vUv.y * 52.0)) * 0.18;

    // Traveling glowing shell bolt along vUv.y [0 -> 1]
    float head = fract(uTime * 0.52 + floor(vUv.x * 0.0) );
    float trail = vUv.y - head;
    if (trail > 0.0) trail -= 1.0;
    float bolt = smoothstep(-0.22, 0.0, trail) * step(trail, 0.0) * lineCore;

    // Muzzle & impact flash pulses at endpoints
    float muzzle = exp(-vUv.y * 22.0) * exp(-head * 14.0) * lineCore;
    float impact = exp(-(1.0 - vUv.y) * 20.0) * smoothstep(0.86, 0.99, head) * lineCore;

    vec3 col = mix(vec3(0.95, 0.55, 0.18), vec3(1.0, 0.92, 0.72), bolt);
    float a = clamp(guide + bolt * 0.92 + (muzzle + impact) * 0.85, 0.0, 1.0) * uAlpha;
    fragColor = vec4(col, a);
  } else {
    // Soft billowing battlefield smoke column with warm ember base glow
    vec2 p = vUv * 2.0 - 1.0;
    float sway = sin(vUv.y * 5.0 - uTime * 1.4) * 0.18 * vUv.y;
    float dist = length(vec2((p.x - sway) / (0.35 + 0.65 * vUv.y), p.y * 0.45));
    float puff = (1.0 - smoothstep(0.15, 0.95, dist)) * smoothstep(0.0, 0.18, vUv.y) * (1.0 - vUv.y);
    float emberBase = exp(-vUv.y * 5.5) * (0.65 + 0.35 * sin(uTime * 7.0));
    vec3 smokeCol = mix(vec3(0.06, 0.065, 0.075), vec3(0.85, 0.36, 0.12), emberBase * 0.65);
    fragColor = vec4(smokeCol, puff * 0.34 * uAlpha);
  }
}
`;

export class SpitfireSquadronRenderer {
  constructor(gl) {
    this.gl = gl;
    this._init();
  }

  _compile(type, src) {
    const { gl } = this;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error("Aircraft shader compile error:", gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  _link(vsSrc, fsSrc) {
    const { gl } = this;
    const vs = this._compile(gl.VERTEX_SHADER, vsSrc);
    const fs = this._compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error("Aircraft program link error:", gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  _uploadTexture(canvas, wrapRepeat = false) {
    const { gl } = this;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = wrapRepeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);

    const ext =
      gl.getExtension("EXT_texture_filter_anisotropic") ||
      gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
    if (ext) {
      const maxAniso = gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
      gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, maxAniso));
    }
    return tex;
  }

  _init() {
    const { gl } = this;
    this.meshProg = this._link(MESH_VERT, MESH_FRAG);
    this.fxProg = this._link(FX_VERT, FX_FRAG);
    this.miniProg = this._link(MINI_VERT, MINI_FRAG);
    this.combatProg = this._link(COMBAT_VERT, COMBAT_FRAG);
    if (!this.meshProg || !this.fxProg) return;

    const { liveries, normalRoughCanvas } = createSpitfirePBRTextures();
    this.liveryTextures = {
      europe: this._uploadTexture(liveries.europe, false),
      europe44: this._uploadTexture(liveries.europe44, false),
      pacific: this._uploadTexture(liveries.pacific, false),
      eastern: this._uploadTexture(liveries.eastern, false),
      desert: this._uploadTexture(liveries.desert, false),
    };
    this.albedoTex = this.liveryTextures.europe;
    this.normalRoughTex = this._uploadTexture(normalRoughCanvas, true);

    // Build Airframe VAO
    const mesh = buildSpitfireMesh();
    this.meshIndexCount = mesh.indexCount;
    this.meshVao = gl.createVertexArray();
    gl.bindVertexArray(this.meshVao);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.vertexData, gl.STATIC_DRAW);

    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indexData, gl.STATIC_DRAW);

    const stride = 9 * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 3 * 4);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 6 * 4);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 8 * 4);

    // Build FX (Propeller + Contrail) VAO
    const fx = buildFxMesh();
    this.fxIndexCount = fx.indexCount;
    this.fxVao = gl.createVertexArray();
    gl.bindVertexArray(this.fxVao);

    const fxVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, fxVbo);
    gl.bufferData(gl.ARRAY_BUFFER, fx.vertexData, gl.STATIC_DRAW);

    const fxEbo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, fxEbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, fx.indexData, gl.STATIC_DRAW);

    const fxStride = 6 * 4;
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, fxStride, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, fxStride, 3 * 4);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, fxStride, 5 * 4);

    gl.bindVertexArray(null);

    this.uMesh = {
      uViewProj: gl.getUniformLocation(this.meshProg, "uViewProj"),
      uModel: gl.getUniformLocation(this.meshProg, "uModel"),
      uCamPos: gl.getUniformLocation(this.meshProg, "uCamPos"),
      uAccent: gl.getUniformLocation(this.meshProg, "uAccent"),
      uTime: gl.getUniformLocation(this.meshProg, "uTime"),
      uHasStripes: gl.getUniformLocation(this.meshProg, "uHasStripes"),
      uBellyColor: gl.getUniformLocation(this.meshProg, "uBellyColor"),
      uSpinnerColor: gl.getUniformLocation(this.meshProg, "uSpinnerColor"),
      uAlbedoTex: gl.getUniformLocation(this.meshProg, "uAlbedoTex"),
      uNormalRoughTex: gl.getUniformLocation(this.meshProg, "uNormalRoughTex"),
    };

    this.uFx = {
      uViewProj: gl.getUniformLocation(this.fxProg, "uViewProj"),
      uModel: gl.getUniformLocation(this.fxProg, "uModel"),
      uTime: gl.getUniformLocation(this.fxProg, "uTime"),
      uAccent: gl.getUniformLocation(this.fxProg, "uAccent"),
    };

    if (this.miniProg) {
      this.uMini = {
        uViewProj: gl.getUniformLocation(this.miniProg, "uViewProj"),
        uModel: gl.getUniformLocation(this.miniProg, "uModel"),
        uCamPos: gl.getUniformLocation(this.miniProg, "uCamPos"),
        uBaseColor: gl.getUniformLocation(this.miniProg, "uBaseColor"),
        uAlpha: gl.getUniformLocation(this.miniProg, "uAlpha"),
        uTime: gl.getUniformLocation(this.miniProg, "uTime"),
      };
      const minis = buildTableMiniatureMeshes();
      this.miniVaos = {};
      for (const key of ["fleet", "armor", "air"]) {
        const m = minis[key];
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const vb = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vb);
        gl.bufferData(gl.ARRAY_BUFFER, m.vData, gl.STATIC_DRAW);
        const eb = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.iData, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 7 * 4, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 7 * 4, 3 * 4);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 7 * 4, 6 * 4);
        this.miniVaos[key] = { vao, count: m.count };
      }
      gl.bindVertexArray(null);
    }

    if (this.combatProg) {
      this.uCombat = {
        uViewProj: gl.getUniformLocation(this.combatProg, "uViewProj"),
        uTime: gl.getUniformLocation(this.combatProg, "uTime"),
        uAlpha: gl.getUniformLocation(this.combatProg, "uAlpha"),
      };
      this.combatVao = gl.createVertexArray();
      gl.bindVertexArray(this.combatVao);
      this.combatVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.combatVbo);
      gl.bufferData(gl.ARRAY_BUFFER, 4096 * 4, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 6 * 4, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 6 * 4, 3 * 4);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 6 * 4, 5 * 4);
      gl.bindVertexArray(null);
    }
  }

  _computeSquadronTransforms(elapsedSec, focusPos, reducedMotion, zoom = 1.0) {
    const t = elapsedSec * (reducedMotion > 0.5 ? 0.14 : 1.0);
    const planes = [];

    // Smoothly transition from 1.0x panoramic sky flyover to close-air-support tactical patrol inside the 63°-pitched camera frustum!
    const zClamped = Math.max(1.0, zoom);
    const invZ = 1.0 / zClamped;
    const tact = Math.min(1.0, Math.max(0.0, (zClamped - 1.4) / 2.6));

    const configs = [
      { phaseOff: 0.12, laneX: 0.35, tactX: 0.04, alt: 0.16, tactAlt: 0.56, scale: 0.86 },
      { phaseOff: 0.46, laneX: 1.38, tactX: 0.34, alt: 0.34, tactAlt: 0.68, scale: 0.78 },
      { phaseOff: 0.78, laneX: -0.48, tactX: -0.24, alt: 0.42, tactAlt: 0.78, scale: 0.74 },
    ];

    configs.forEach((cfg, idx) => {
      const phase = (t * 0.105 + cfg.phaseOff) % 1.0;

      // Strategic 1.0x flight envelope
      const stratZ = -8.2 + phase * 8.45;
      const stratX = cfg.laneX + Math.sin(phase * Math.PI * 1.3 + idx) * 0.32;
      const stratAltAboveTable = 0.90 + cfg.alt + (1.0 - phase) * 0.42 + phase * phase * 0.38;

      // Tactical zoomed-in close-air-support patrol envelope (stays directly inside the 63° camera frustum below camHeight = 2.26/Z!)
      const tactZ = (-0.96 + phase * 1.60) * invZ;
      const tactX = (cfg.tactX + Math.sin(phase * Math.PI * 1.3 + idx) * 0.16) * invZ;
      const tactAltAboveTable = (cfg.tactAlt + phase * 0.16) * invZ;

      const x = focusPos[0] + stratX * (1.0 - tact) + tactX * tact;
      const z = focusPos[1] + stratZ * (1.0 - tact) + tactZ * tact;
      const y = -0.905 + stratAltAboveTable * (1.0 - tact) + tactAltAboveTable * tact;

      const roll = -0.28 + Math.sin(t * 0.65 + idx * 1.4) * 0.18;
      const pitch = (0.065 - 0.10 * tact) + Math.cos(t * 0.45 + idx) * 0.025;
      const yaw = -0.10 + Math.cos(phase * Math.PI * 1.4 + idx) * 0.08;

      const finalScale = cfg.scale * ((1.0 - tact) + 0.36 * invZ * tact);

      planes.push(buildAircraftModelMatrix([x, y, z], yaw, pitch, roll, finalScale));
    });

    return planes;
  }

  render({
    camPos,
    camTarget,
    aspect,
    elapsedSec,
    beaconPos,
    focusPos,
    accent,
    reducedMotion,
    zoom = 1.0,
    tableUnits = [],
    liveryKey = "europe",
  }) {
    const { gl } = this;
    if (!this.meshProg || !this.fxProg) return;

    const viewProj = buildMatchedViewProj(camPos, camTarget, aspect);
    const models = this._computeSquadronTransforms(
      elapsedSec,
      focusPos || beaconPos,
      reducedMotion,
      zoom
    );

    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // 0. LOD 2+ Multi-Part PBR 3D Warships, Tank Platoons & Radar Stations
    const miniAlpha = Math.min(1.0, Math.max(0.0, (zoom - 2.2) / 1.8));
    if (miniAlpha > 0.01 && this.miniProg && tableUnits.length > 0) {
      gl.useProgram(this.miniProg);
      gl.uniformMatrix4fv(this.uMini.uViewProj, false, viewProj);
      gl.uniform3fv(this.uMini.uCamPos, camPos);
      gl.uniform1f(this.uMini.uAlpha, miniAlpha);
      gl.uniform1f(this.uMini.uTime, elapsedSec);

      const pieceScale = 0.20 / Math.pow(Math.max(1.0, zoom * 0.35), 0.52);

      for (const u of tableUnits) {
        const entry = this.miniVaos[u.type] || this.miniVaos.armor;
        if (!entry) continue;
        gl.bindVertexArray(entry.vao);

        const isAllied = u.side === "allies";
        // Authentic Historical Liveries:
        // Naval: Royal/US Naval Blue-Grey Steel vs Axis Dark Kriegsmarine/IJN Slate
        // Ground: Allied Olive-Drab (#3b4630) vs Axis Wehrmacht Panzergrau/Charcoal (#2a2e33)
        let baseCol;
        if (u.type === "fleet") {
          baseCol = isAllied ? [0.16, 0.23, 0.31] : [0.20, 0.18, 0.19];
        } else if (u.type === "armor") {
          if (liveryKey === "desert") {
            baseCol = isAllied ? [0.34, 0.27, 0.17] : [0.29, 0.24, 0.16];
          } else {
            baseCol = isAllied ? [0.18, 0.22, 0.14] : [0.17, 0.18, 0.20];
          }
        } else {
          baseCol = isAllied ? [0.22, 0.26, 0.24] : [0.22, 0.20, 0.19];
        }
        gl.uniform3fv(this.uMini.uBaseColor, baseCol);

        const yawRad = ((u.heading || 0) * Math.PI) / 180;
        const elevY = u.elevY !== undefined ? u.elevY : (u.type === "fleet" ? -0.919 : -0.912);
        const model = buildAircraftModelMatrix(
          [u.worldXZ[0], elevY, u.worldXZ[1]],
          yawRad,
          0,
          0,
          pieceScale
        );
        gl.uniformMatrix4fv(this.uMini.uModel, false, model);
        gl.drawElements(gl.TRIANGLES, entry.count, gl.UNSIGNED_SHORT, 0);
      }
    }

    // 1. Opaque + Canopy Airframe Pass (binds theater-matched 2K PBR aircraft livery!)
    const activeLiveryTex =
      (this.liveryTextures && this.liveryTextures[liveryKey]) || this.albedoTex;
    const bellyRgb =
      liveryKey === "pacific"
        ? [0.66, 0.70, 0.74]
        : liveryKey === "eastern"
        ? [0.44, 0.56, 0.66]
        : liveryKey === "desert"
        ? [0.38, 0.52, 0.68]
        : [0.46, 0.50, 0.55];
    const spinnerRgb =
      liveryKey === "eastern"
        ? [0.68, 0.15, 0.13]
        : liveryKey === "desert"
        ? [0.66, 0.22, 0.16]
        : liveryKey === "pacific"
        ? [0.80, 0.82, 0.85]
        : [0.76, 0.72, 0.62];

    gl.useProgram(this.meshProg);
    gl.bindVertexArray(this.meshVao);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, activeLiveryTex);
    gl.uniform1i(this.uMesh.uAlbedoTex, 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.normalRoughTex);
    gl.uniform1i(this.uMesh.uNormalRoughTex, 2);

    gl.uniformMatrix4fv(this.uMesh.uViewProj, false, viewProj);
    gl.uniform3fv(this.uMesh.uCamPos, camPos);
    gl.uniform3fv(this.uMesh.uAccent, accent);
    gl.uniform1f(this.uMesh.uTime, elapsedSec);
    gl.uniform1f(this.uMesh.uHasStripes, liveryKey === "europe44" ? 1.0 : 0.0);
    gl.uniform3fv(this.uMesh.uBellyColor, bellyRgb);
    gl.uniform3fv(this.uMesh.uSpinnerColor, spinnerRgb);

    for (const model of models) {
      gl.uniformMatrix4fv(this.uMesh.uModel, false, model);
      gl.drawElements(gl.TRIANGLES, this.meshIndexCount, gl.UNSIGNED_SHORT, 0);
    }

    // 2. Motion-Blurred Propellers & Volumetric Contrail Ribbons Pass (depth-tested, no depth write)
    gl.depthMask(false);
    gl.useProgram(this.fxProg);
    gl.bindVertexArray(this.fxVao);
    gl.uniformMatrix4fv(this.uFx.uViewProj, false, viewProj);
    gl.uniform1f(this.uFx.uTime, elapsedSec);
    gl.uniform3fv(this.uFx.uAccent, accent);

    for (const model of models) {
      gl.uniformMatrix4fv(this.uFx.uModel, false, model);
      gl.drawElements(gl.TRIANGLES, this.fxIndexCount, gl.UNSIGNED_SHORT, 0);
    }

    // 3. 3D Parabolic Naval/Artillery Bombardment Arcs & Battlefield Smoke Plumes (when zoomed in >= 3.2x)
    const combatAlpha =
      reducedMotion > 0.5 ? 0.0 : Math.min(1.0, Math.max(0.0, (zoom - 3.2) / 3.0));
    if (combatAlpha > 0.02 && this.combatProg && tableUnits.length > 0) {
      const cVerts = [];
      const pushCV = (x, y, z, u, v, kind) => cVerts.push(x, y, z, u, v, kind);

      const arcScale = 1.0 / Math.pow(Math.max(zoom, 1.0), 0.72);
      const ribbonHalfW = 0.0022 * arcScale * 3.2;

      // Build parabolic bombardment ribbons from naval warships & artillery/tanks toward the battlefront
      tableUnits.slice(0, 4).forEach((u, idx) => {
        if (u.type === "air") return;
        const sx = u.worldXZ[0];
        const sz = u.worldXZ[1];
        const sy = (u.elevY !== undefined ? u.elevY : -0.918) + 0.004 * arcScale;

        // Offset impact points slightly around the battle center so shells bracket the frontline
        const ang = idx * 2.1 + 0.4;
        const rad = 0.008 * arcScale * 4.0;
        const tx = beaconPos[0] + Math.cos(ang) * rad;
        const tz = beaconPos[1] + Math.sin(ang) * rad;
        const ty = -0.914;

        const dist = Math.hypot(tx - sx, tz - sz);
        if (dist < 0.001 || dist > 0.45) return;
        const apexH = Math.min(0.065, dist * 0.34);

        // Perpendicular horizontal normal for ribbon width
        const nx = -(tz - sz) / dist;
        const nz = (tx - sx) / dist;

        const segs = 18;
        for (let s = 0; s < segs; s++) {
          const t0 = s / segs;
          const t1 = (s + 1) / segs;
          const x0 = sx + (tx - sx) * t0;
          const z0 = sz + (tz - sz) * t0;
          const y0 = sy + (ty - sy) * t0 + 4.0 * apexH * t0 * (1.0 - t0);

          const x1 = sx + (tx - sx) * t1;
          const z1 = sz + (tz - sz) * t1;
          const y1 = sy + (ty - sy) * t1 + 4.0 * apexH * t1 * (1.0 - t1);

          const ax0 = x0 - nx * ribbonHalfW, az0 = z0 - nz * ribbonHalfW;
          const bx0 = x0 + nx * ribbonHalfW, bz0 = z0 + nz * ribbonHalfW;
          const ax1 = x1 - nx * ribbonHalfW, az1 = z1 - nz * ribbonHalfW;
          const bx1 = x1 + nx * ribbonHalfW, bz1 = z1 + nz * ribbonHalfW;

          pushCV(ax0, y0, az0, 0, t0, 0);
          pushCV(bx0, y0, bz0, 1, t0, 0);
          pushCV(bx1, y1, bz1, 1, t1, 0);

          pushCV(ax0, y0, az0, 0, t0, 0);
          pushCV(bx1, y1, bz1, 1, t1, 0);
          pushCV(ax1, y1, az1, 0, t1, 0);
        }

        // Camera-facing rising smoke plume billboard at impact point
        let rightX = -(camTarget[2] - camPos[2]);
        let rightZ = camTarget[0] - camPos[0];
        const rL = Math.hypot(rightX, rightZ) || 1;
        rightX /= rL;
        rightZ /= rL;

        const smokeW = 0.011 * arcScale * 3.2;
        const smokeH = 0.036 * arcScale * 3.2;
        const p0x = tx - rightX * smokeW, p0z = tz - rightZ * smokeW;
        const p1x = tx + rightX * smokeW, p1z = tz + rightZ * smokeW;

        pushCV(p0x, ty, p0z, 0, 0, 1);
        pushCV(p1x, ty, p1z, 1, 0, 1);
        pushCV(p1x, ty + smokeH, p1z, 1, 1, 1);

        pushCV(p0x, ty, p0z, 0, 0, 1);
        pushCV(p1x, ty + smokeH, p1z, 1, 1, 1);
        pushCV(p0x, ty + smokeH, p0z, 0, 1, 1);
      });

      if (cVerts.length > 0) {
        const floatArr = new Float32Array(cVerts);
        gl.useProgram(this.combatProg);
        gl.bindVertexArray(this.combatVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.combatVbo);
        gl.bufferData(gl.ARRAY_BUFFER, floatArr, gl.DYNAMIC_DRAW);
        gl.uniformMatrix4fv(this.uCombat.uViewProj, false, viewProj);
        gl.uniform1f(this.uCombat.uTime, elapsedSec);
        gl.uniform1f(this.uCombat.uAlpha, combatAlpha);
        gl.drawArrays(gl.TRIANGLES, 0, cVerts.length / 6);
      }
    }

    // Restore clean state for Pass 1 on next frame
    gl.depthMask(true);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}
