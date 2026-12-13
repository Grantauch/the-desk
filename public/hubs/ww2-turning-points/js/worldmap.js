// Prestige 4K Global & 4K Local 1:10m HD Biome Landscape + 3D Relief Texture Generator
// Combines Natural Earth 1:50m global cartography with Natural Earth 1:10m HD local coastlines,
// carved 3D river valleys, coastal sandbars/reefs, bocage/snow/urban/tropical biomes, and frontlines.

export const MAP_BOUNDS = {
  halfW: 4.8,
  halfH: 2.4,
};

export function latLonToMapXZ(lat, lon) {
  const x = (lon / 180) * MAP_BOUNDS.halfW;
  const z = -(lat / 90) * MAP_BOUNDS.halfH;
  return [x, z];
}

export async function loadWorldGeoData() {
  try {
    const res = await fetch("./assets/data/world_50m_compact.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn("GeoJSON load warning:", err);
    return null;
  }
}

export async function loadHdSectorsData() {
  try {
    const res = await fetch("./assets/data/sectors_10m_hd.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn("1:10m HD sectors load warning:", err);
    return null;
  }
}

// Biome classification per battle:
// 0 = Western European Bocage, Hedgerows & Chalk/Sand Coast (Normandy, Dunkirk, Britain)
// 1 = Winter Snow-Dusted Pine Forest & Frozen Steppe (Bulge, Barbarossa)
// 2 = Tropical Volcanic Ridges & Turquoise Coral Lagoons (Pearl Harbor, Midway, Tokyo Bay)
// 3 = Summer Chernozem Steppe, Wheatfields & Urban Riverfront Grid (Stalingrad, Poland, Kursk)
// 4 = North African Saharan Sand Dunes, Limestone Escarpments & Qattara Salt Pans (El Alamein)
export function getSectorBiomeId(eventId) {
  if (eventId === "el-alamein-1942") return 4;
  if (eventId === "bulge-1944" || eventId === "barbarossa-1941") return 1;
  if (eventId === "pearl-harbor-1941" || eventId === "midway-1942" || eventId === "end-1945") return 2;
  if (eventId === "stalingrad-1942" || eventId === "poland-1939" || eventId === "kursk-1943") return 3;
  return 0;
}

function mountainNoise(u, v) {
  const s1 = Math.sin(u * 42.0 + Math.cos(v * 37.0) * 2.2) * Math.cos(v * 48.0 - u * 19.0);
  const s2 = Math.sin(u * 97.0 - v * 83.0) * 0.5;
  const s3 = Math.cos(u * 185.0 + v * 161.0) * 0.25;
  return Math.max(0, (s1 + s2 + s3) * 0.38 + 0.35);
}

// Ridged multifractal terrain synthesis for local 1024x1024 3D sector relief
function ridgedLocalRelief(u, v, seedOff = 0) {
  let sum = 0;
  let amp = 0.52;
  let freq = 7.5;
  let px = u + seedOff * 0.37;
  let py = v + seedOff * 0.71;
  for (let o = 0; o < 4; o++) {
    const n =
      Math.sin(px * freq + Math.cos(py * freq * 0.87) * 1.6) *
      Math.cos(py * freq * 1.07 - Math.sin(px * freq * 0.93) * 1.4);
    const ridge = 1.0 - Math.abs(n);
    sum += ridge * ridge * amp;
    const nx = px * 0.8 - py * 0.6;
    const ny = px * 0.6 + py * 0.8;
    px = nx;
    py = ny;
    freq *= 2.12;
    amp *= 0.48;
  }
  return Math.min(1.0, sum);
}

/**
 * Generates global 4096x2048 Albedo + 1024x512 Global Relief textures
 */
export function createPrestigeMapTextures(geoData, events = []) {
  const albedo = document.createElement("canvas");
  albedo.width = 4096;
  albedo.height = 2048;
  const ctx = albedo.getContext("2d");

  const W = albedo.width;
  const H = albedo.height;
  const toXY = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];

  const ocean = ctx.createRadialGradient(W * 0.52, H * 0.34, 100, W * 0.5, H * 0.48, W * 0.65);
  ocean.addColorStop(0, "#0a111a");
  ocean.addColorStop(0.55, "#060b12");
  ocean.addColorStop(1, "#030509");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, W, H);

  const drawCompassRose = (lon, lat, radius) => {
    const [cx, cy] = toXY(lon, lat);
    ctx.save();
    ctx.strokeStyle = "rgba(198, 160, 86, 0.08)";
    ctx.lineWidth = 1.2;
    for (let r = radius * 0.25; r <= radius; r += radius * 0.25) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let deg = 0; deg < 360; deg += 15) {
      const rad = (deg * Math.PI) / 180;
      const inner = deg % 45 === 0 ? radius * 0.22 : radius * 0.86;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
      ctx.lineTo(cx + Math.cos(rad) * radius, cy + Math.sin(rad) * radius);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawCompassRose(-32, 36, 360);
  drawCompassRose(162, 18, 340);

  for (let lon = -180; lon <= 180; lon += 10) {
    const [x] = toXY(lon, 0);
    const major = lon % 30 === 0;
    ctx.strokeStyle = major ? "rgba(202, 168, 104, 0.14)" : "rgba(140, 165, 195, 0.045)";
    ctx.lineWidth = major ? 1.3 : 0.75;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let lat = -80; lat <= 80; lat += 10) {
    const [, y] = toXY(0, lat);
    const major = lat % 30 === 0;
    ctx.strokeStyle = major ? "rgba(202, 168, 104, 0.14)" : "rgba(140, 165, 195, 0.045)";
    ctx.lineWidth = major ? 1.3 : 0.75;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  if (geoData && geoData.land) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(42, 74, 104, 0.22)";
    ctx.lineWidth = 14;
    for (const ring of geoData.land) {
      ctx.beginPath();
      for (let i = 0; i < ring.length; i++) {
        const [x, y] = toXY(ring[i][0], ring[i][1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    const landGrad = ctx.createLinearGradient(0, H * 0.08, 0, H * 0.88);
    landGrad.addColorStop(0, "#272420");
    landGrad.addColorStop(0.45, "#211f1c");
    landGrad.addColorStop(1, "#181715");
    ctx.fillStyle = landGrad;

    for (const ring of geoData.land) {
      ctx.beginPath();
      for (let i = 0; i < ring.length; i++) {
        const [x, y] = toXY(ring[i][0], ring[i][1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    if (geoData.countries) {
      for (const c of geoData.countries) {
        let fill = null;
        if (c.f === "axis") fill = "rgba(138, 44, 34, 0.30)";
        else if (c.f === "allies") fill = "rgba(56, 94, 132, 0.20)";

        for (const ring of c.r) {
          ctx.beginPath();
          for (let i = 0; i < ring.length; i++) {
            const [x, y] = toXY(ring[i][0], ring[i][1]);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.closePath();
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
          ctx.strokeStyle = "rgba(198, 162, 92, 0.16)";
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }
    }

    ctx.save();
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(218, 180, 106, 0.74)";
    ctx.lineWidth = 1.8;
    for (const ring of geoData.land) {
      ctx.beginPath();
      for (let i = 0; i < ring.length; i++) {
        const [x, y] = toXY(ring[i][0], ring[i][1]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  if (events.length > 1) {
    ctx.save();
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = "rgba(222, 182, 102, 0.38)";
    for (let i = 1; i < events.length; i++) {
      const [lat1, lon1] = events[i - 1].latLon;
      const [lat2, lon2] = events[i].latLon;
      if (Math.abs(lon2 - lon1) > 170) continue;
      const [x1, y1] = toXY(lon1, lat1);
      const [x2, y2] = toXY(lon2, lat2);
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5 - Math.hypot(x2 - x1, y2 - y1) * 0.14;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(mx, my, x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Global 1024x512 Relief Map
  const RW = 1024;
  const RH = 512;
  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = RW;
  maskCanvas.height = RH;
  const mctx = maskCanvas.getContext("2d");
  mctx.fillStyle = "#000";
  mctx.fillRect(0, 0, RW, RH);

  if (geoData && geoData.land) {
    const toRXY = (lon, lat) => [((lon + 180) / 360) * RW, ((90 - lat) / 180) * RH];
    mctx.fillStyle = "#fff";
    for (const ring of geoData.land) {
      mctx.beginPath();
      for (let i = 0; i < ring.length; i++) {
        const [x, y] = toRXY(ring[i][0], ring[i][1]);
        if (i === 0) mctx.moveTo(x, y);
        else mctx.lineTo(x, y);
      }
      ctx.closePath();
      mctx.fill();
    }
  }

  const rawMask = mctx.getImageData(0, 0, RW, RH).data;
  const heightField = new Float32Array(RW * RH);
  const landMask = new Uint8Array(RW * RH);
  for (let i = 0; i < RW * RH; i++) {
    landMask[i] = rawMask[i * 4] > 127 ? 255 : 0;
  }

  const tempH = new Float32Array(RW * RH);
  for (let y = 0; y < RH; y++) {
    for (let x = 0; x < RW; x++) {
      let sum = 0;
      for (let dx = -2; dx <= 2; dx++) {
        sum += landMask[y * RW + ((x + dx + RW) % RW)] / 255;
      }
      tempH[y * RW + x] = sum / 5;
    }
  }
  for (let y = 0; y < RH; y++) {
    const v = y / RH;
    for (let x = 0; x < RW; x++) {
      let sum = 0;
      for (let dy = -2; dy <= 2; dy++) {
        sum += tempH[Math.max(0, Math.min(RH - 1, y + dy)) * RW + x];
      }
      const basePlateau = sum / 5;
      const isLand = landMask[y * RW + x] > 0 ? 1 : 0;
      const mtn = isLand ? mountainNoise(x / RW, v) * basePlateau * 0.42 : 0;
      heightField[y * RW + x] = Math.min(1.0, basePlateau * 0.62 + mtn);
    }
  }

  const reliefCanvas = document.createElement("canvas");
  reliefCanvas.width = RW;
  reliefCanvas.height = RH;
  const rctx = reliefCanvas.getContext("2d");
  const outImg = rctx.createImageData(RW, RH);
  const out = outImg.data;

  const strength = 3.2;
  for (let y = 0; y < RH; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(RH - 1, y + 1);
    for (let x = 0; x < RW; x++) {
      const xm = (x - 1 + RW) % RW;
      const xp = (x + 1) % RW;
      let nx = (heightField[y * RW + xm] - heightField[y * RW + xp]) * strength;
      let nz = (heightField[ym * RW + x] - heightField[yp * RW + x]) * strength;
      const invLen = 1.0 / Math.hypot(nx, 1.0, nz);
      const idx = (y * RW + x) * 4;
      out[idx] = Math.round(heightField[y * RW + x] * 255);
      out[idx + 1] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      out[idx + 3] = landMask[y * RW + x];
    }
  }
  rctx.putImageData(outImg, 0, 0);

  return { albedoCanvas: albedo, reliefCanvas };
}

//Chaikin corner-smoothing + deterministic micro-coastline crinkle for sub-kilometer 4K realism
function subdivideCoastRing(ring) {
  if (ring.length < 4 || ring.length > 1600) return ring;
  const sub = [];
  const n = ring.length - 1;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const segLen = Math.hypot(x1 - x0, y1 - y0);
    if (segLen < 0.008) {
      sub.push([x0, y0]);
      continue;
    }
    const qx = 0.75 * x0 + 0.25 * x1;
    const qy = 0.75 * y0 + 0.25 * y1;
    const rx = 0.25 * x0 + 0.75 * x1;
    const ry = 0.25 * y0 + 0.75 * y1;
    // Tiny deterministic rocky headland perturbation perpendicular to long straight segments
    const nx = -(y1 - y0) / segLen;
    const ny = (x1 - x0) / segLen;
    const jitter = Math.sin(x0 * 310.0 + y0 * 270.0) * Math.min(0.006, segLen * 0.07);
    sub.push([qx + nx * jitter, qy + ny * jitter]);
    sub.push([rx - nx * jitter * 0.7, ry - ny * jitter * 0.7]);
  }
  if (sub.length > 0) sub.push([...sub[0]]);
  return sub.length >= 4 ? sub : ring;
}

// Create a rich tileable 512x512 Biome Landscape Pattern for 4K terrain fill
function createBiomeTilePattern(biomeId) {
  const T = 512;
  const tile = document.createElement("canvas");
  tile.width = T;
  tile.height = T;
  const tctx = tile.getContext("2d");

  if (biomeId === 0) {
    // Western Europe: Lush Normandy Bocage Hedgerow Field Parcels, Woodlands & Stone Roads
    tctx.fillStyle = "#242c20";
    tctx.fillRect(0, 0, T, T);

    const fieldColors = ["#2b3524", "#222b1d", "#333926", "#273021", "#3b3726", "#1f271a"];
    for (let row = 0; row < 16; row++) {
      for (let col = 0; col < 16; col++) {
        const h = (row * 37 + col * 61) % fieldColors.length;
        const x = col * 32 + ((row % 2) * 8 - 4);
        const y = row * 32 + ((col % 3) * 5 - 5);
        const w = 30 + ((row + col) % 7);
        const ht = 29 + ((row * 3) % 6);

        tctx.save();
        tctx.translate(x + w * 0.5, y + ht * 0.5);
        tctx.rotate((((row * 13 + col * 7) % 9) - 4) * 0.035);
        tctx.fillStyle = fieldColors[h];
        tctx.fillRect(-w * 0.5, -ht * 0.5, w, ht);
        // Dark bocage hedgerow tree-line border
        tctx.strokeStyle = "rgba(14, 19, 12, 0.72)";
        tctx.lineWidth = 2.0;
        tctx.strokeRect(-w * 0.5, -ht * 0.5, w, ht);
        tctx.restore();
      }
    }
    // Fine woodland tree canopy stipple clusters
    for (let i = 0; i < 420; i++) {
      const x = ((i * 173) % T);
      const y = ((i * 293) % T);
      const r = 2 + (i % 5);
      tctx.fillStyle = i % 3 === 0 ? "rgba(18, 25, 15, 0.55)" : "rgba(52, 64, 40, 0.32)";
      tctx.beginPath();
      tctx.arc(x, y, r, 0, Math.PI * 2);
      tctx.fill();
    }
  } else if (biomeId === 1) {
    // Winter Ardennes / Moscow: Snow-Dusted Pine Forest Ridges & Frost Clearings
    tctx.fillStyle = "#3b434d";
    tctx.fillRect(0, 0, T, T);

    for (let i = 0; i < 180; i++) {
      const x = (i * 97) % T;
      const y = (i * 151) % T;
      const r = 16 + (i % 34);
      const g = tctx.createRadialGradient(x, y, 2, x, y, r);
      if (i % 2 === 0) {
        g.addColorStop(0, "rgba(148, 162, 176, 0.42)");
        g.addColorStop(1, "rgba(148, 162, 176, 0)");
      } else {
        g.addColorStop(0, "rgba(28, 36, 34, 0.55)");
        g.addColorStop(1, "rgba(28, 36, 34, 0)");
      }
      tctx.fillStyle = g;
      tctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Fine snow-laden evergreen pine crown stipple
    for (let i = 0; i < 650; i++) {
      const x = (i * 137) % T;
      const y = (i * 251) % T;
      tctx.fillStyle = i % 3 === 0 ? "rgba(195, 208, 222, 0.35)" : "rgba(24, 32, 30, 0.48)";
      tctx.fillRect(x, y, 2.5, 2.5);
    }
  } else if (biomeId === 2) {
    // Pacific Volcanic & Tropical Ridges (Oahu, Midway, Tokyo Bay)
    tctx.fillStyle = "#223123";
    tctx.fillRect(0, 0, T, T);

    for (let i = 0; i < 140; i++) {
      const x = (i * 113) % T;
      const y = (i * 199) % T;
      const r = 20 + (i % 36);
      const g = tctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, i % 2 === 0 ? "rgba(56, 78, 46, 0.42)" : "rgba(26, 36, 28, 0.48)");
      g.addColorStop(1, "rgba(34, 49, 35, 0)");
      tctx.fillStyle = g;
      tctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  } else if (biomeId === 4) {
    // North African Saharan Desert: Wind-sculpted golden barchan dunes, limestone ridges & salt-pan crusts
    const baseGrad = tctx.createLinearGradient(0, 0, T, T);
    baseGrad.addColorStop(0, "#56432b");
    baseGrad.addColorStop(0.5, "#644e32");
    baseGrad.addColorStop(1, "#4c3b25");
    tctx.fillStyle = baseGrad;
    tctx.fillRect(0, 0, T, T);

    // Wind-blown parallel sand-dune wave crests (WSW -> ENE desert prevailing wind)
    for (let y = -64; y < T + 64; y += 14) {
      tctx.beginPath();
      for (let x = 0; x <= T; x += 16) {
        const wave = Math.sin(x * 0.036 + y * 0.022) * 5.5 + Math.cos(x * 0.074 - y * 0.04) * 2.2;
        const py = y + wave + (x * 0.14) % 14;
        if (x === 0) tctx.moveTo(x, py);
        else tctx.lineTo(x, py);
      }
      tctx.strokeStyle = (y / 14) % 2 === 0 ? "rgba(186, 148, 92, 0.24)" : "rgba(42, 31, 18, 0.26)";
      tctx.lineWidth = 3.2;
      tctx.stroke();
    }

    // Rocky limestone desert pavement & pale Qattara salt-crust patches
    for (let i = 0; i < 210; i++) {
      const x = (i * 149) % T;
      const y = (i * 263) % T;
      const r = 10 + (i % 26);
      const g = tctx.createRadialGradient(x, y, 1, x, y, r);
      if (i % 4 === 0) {
        g.addColorStop(0, "rgba(196, 178, 138, 0.26)");
        g.addColorStop(1, "rgba(196, 178, 138, 0)");
      } else {
        g.addColorStop(0, "rgba(68, 52, 34, 0.34)");
        g.addColorStop(1, "rgba(68, 52, 34, 0)");
      }
      tctx.fillStyle = g;
      tctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  } else {
    // Eastern Steppe & Urban Industrial Patina (Stalingrad, Poland, Kursk)
    tctx.fillStyle = "#2c2823";
    tctx.fillRect(0, 0, T, T);

    // Subtle steppe agricultural & urban district grid
    tctx.strokeStyle = "rgba(18, 16, 14, 0.45)";
    tctx.lineWidth = 1.4;
    for (let k = 0; k < T; k += 24) {
      tctx.beginPath();
      tctx.moveTo(k, 0);
      tctx.lineTo(k + 12, T);
      tctx.moveTo(0, k);
      tctx.lineTo(T, k - 8);
      tctx.stroke();
    }
    for (let i = 0; i < 260; i++) {
      const x = (i * 163) % T;
      const y = (i * 277) % T;
      tctx.fillStyle = i % 2 === 0 ? "rgba(72, 62, 48, 0.28)" : "rgba(20, 18, 16, 0.38)";
      tctx.fillRect(x, y, 10 + (i % 14), 8 + (i % 12));
    }
  }
  return tile;
}

/**
 * Generates 4K (4096x4096) Local Biome Landscape Albedo + 1024x1024 Local 1:10m 3D Relief Heightfield
 */
export function createTacticalSectorCanvas(geoData, hdSectors, event, sectorData) {
  const S = 4096;
  const canvas = document.createElement("canvas");
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, S, S);

  const RS = 1024;
  const reliefCanvas = document.createElement("canvas");
  reliefCanvas.width = RS;
  reliefCanvas.height = RS;

  if (!event || !sectorData) {
    return { canvas, reliefCanvas, spanWorldXZ: [1, 1], biomeId: 0 };
  }

  const biomeId = getSectorBiomeId(event.id);
  const hd = hdSectors && hdSectors[event.id] ? hdSectors[event.id] : null;
  const landPolysRaw = hd && hd.land && hd.land.length > 0 ? hd.land : (geoData ? geoData.land : []);
  const lakePolys = hd && hd.lakes ? hd.lakes : [];
  const riverLines = hd && hd.rivers ? hd.rivers : [];

  const [cLat, cLon] = event.latLon;
  const spanLat = sectorData.sectorSpanDeg;
  const spanLon = sectorData.sectorSpanDeg * 1.25;

  // Subdivide local coastlines for smooth coves, headlands & beaches at 4K
  const localLand = [];
  for (const ring of landPolysRaw || []) {
    if (!hd) {
      let inside = false;
      for (let i = 0; i < ring.length; i += 2) {
        let dl = ring[i][0] - cLon;
        if (dl > 180) dl -= 360;
        if (dl < -180) dl += 360;
        if (Math.abs(dl) < spanLon * 1.35 && Math.abs(ring[i][1] - cLat) < spanLat * 1.35) {
          inside = true;
          break;
        }
      }
      if (!inside) continue;
    }
    localLand.push(subdivideCoastRing(ring));
  }

  const makeProjector = (size) => (lat, lon) => {
    let dLon = lon - cLon;
    if (dLon > 180) dLon -= 360;
    if (dLon < -180) dLon += 360;
    const dLat = lat - cLat;
    return [(0.5 + dLon / (2 * spanLon)) * size, (0.5 - dLat / (2 * spanLat)) * size];
  };

  const toXY = makeProjector(S);
  const toRXY = makeProjector(RS);

  // ---------------- A) BUILD 1024x1024 LOCAL 1:10m 3D HEIGHTFIELD + CARVED RIVERS ----------------
  const maskC = document.createElement("canvas");
  maskC.width = RS;
  maskC.height = RS;
  const mctx = maskC.getContext("2d");
  mctx.fillStyle = "#000";
  mctx.fillRect(0, 0, RS, RS);

  mctx.fillStyle = "#fff";
  for (const ring of localLand) {
    mctx.beginPath();
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = toRXY(ring[i][1], ring[i][0]);
      if (i === 0) mctx.moveTo(x, y);
      else mctx.lineTo(x, y);
    }
    mctx.closePath();
    mctx.fill();
  }

  // Carve lakes & major 1:10m river channels down to mirror-reflective water level (0)!
  mctx.fillStyle = "#000";
  for (const lring of lakePolys) {
    mctx.beginPath();
    for (let i = 0; i < lring.length; i++) {
      const [x, y] = toRXY(lring[i][1], lring[i][0]);
      if (i === 0) mctx.moveTo(x, y);
      else mctx.lineTo(x, y);
    }
    mctx.closePath();
    mctx.fill();
  }

  mctx.strokeStyle = "#000";
  mctx.lineCap = "round";
  mctx.lineJoin = "round";
  mctx.lineWidth = spanLat < 4 ? 3.2 : 2.2;
  for (const rline of riverLines) {
    mctx.beginPath();
    for (let i = 0; i < rline.length; i++) {
      const [x, y] = toRXY(rline[i][1], rline[i][0]);
      if (i === 0) mctx.moveTo(x, y);
      else mctx.lineTo(x, y);
    }
    mctx.stroke();
  }

  const mData = mctx.getImageData(0, 0, RS, RS).data;
  const landMask = new Uint8Array(RS * RS);
  for (let i = 0; i < RS * RS; i++) {
    landMask[i] = mData[i * 4] > 127 ? 255 : 0;
  }

  // Multi-radius separable coastal distance & valley bevel so coastal bluffs & river valleys rise naturally in 3D
  const blur1 = new Float32Array(RS * RS);
  const blur2 = new Float32Array(RS * RS);
  for (let y = 0; y < RS; y++) {
    for (let x = 0; x < RS; x++) {
      let s = 0;
      for (let k = -4; k <= 4; k++) {
        const sx = Math.max(0, Math.min(RS - 1, x + k));
        s += landMask[y * RS + sx] / 255;
      }
      blur1[y * RS + x] = s / 9;
    }
  }
  const seedOff = (cLat * 0.13 + cLon * 0.07);
  for (let y = 0; y < RS; y++) {
    const v = y / RS;
    for (let x = 0; x < RS; x++) {
      let s = 0;
      for (let k = -4; k <= 4; k++) {
        const sy = Math.max(0, Math.min(RS - 1, y + k));
        s += blur1[sy * RS + x];
      }
      const coastalRamp = s / 9; // 0 at water, smoothly ramps to 1 inland
      const isLand = landMask[y * RS + x] > 0;
      if (!isLand) {
        blur2[y * RS + x] = 0;
      } else {
        const ridge = ridgedLocalRelief(x / RS, v, seedOff);
        // Steep coastal bluff ramp + sculpted interior ridges & valleys
        const bluff = Math.pow(coastalRamp, 0.55) * 0.48;
        blur2[y * RS + x] = Math.min(1.0, bluff + ridge * Math.pow(coastalRamp, 0.85) * 0.52);
      }
    }
  }

  const rctx = reliefCanvas.getContext("2d");
  const rImg = rctx.createImageData(RS, RS);
  const rOut = rImg.data;
  const nStrength = 4.6;
  for (let y = 0; y < RS; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(RS - 1, y + 1);
    for (let x = 0; x < RS; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(RS - 1, x + 1);
      const hC = blur2[y * RS + x];
      const nx = (blur2[y * RS + xm] - blur2[y * RS + xp]) * nStrength;
      const nz = (blur2[ym * RS + x] - blur2[yp * RS + x]) * nStrength;
      const inv = 1.0 / Math.hypot(nx, 1.0, nz);
      const idx = (y * RS + x) * 4;
      rOut[idx] = Math.round(hC * 255);
      rOut[idx + 1] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      rOut[idx + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      rOut[idx + 3] = landMask[y * RS + x];
    }
  }
  rctx.putImageData(rImg, 0, 0);

  // ---------------- B) BUILD 4096x4096 4K BIOME LANDSCAPE & TACTICAL ALBEDO ----------------
  // 1. Shallow Coastal Reefs / Tidal Sandbar Shelf Halo around 1:10m Landmasses
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const ring of localLand) {
    ctx.beginPath();
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = toXY(ring[i][1], ring[i][0]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();

    // Outer turquoise/slate shallow bathymetry shelf
    ctx.strokeStyle =
      biomeId === 2
        ? "rgba(32, 118, 132, 0.42)"
        : biomeId === 4
        ? "rgba(38, 114, 146, 0.40)"
        : "rgba(52, 92, 124, 0.28)";
    ctx.lineWidth = 44;
    ctx.stroke();

    // Inner tidal sandbar / coral lagoon glow
    ctx.strokeStyle =
      biomeId === 2
        ? "rgba(58, 164, 168, 0.52)"
        : biomeId === 4
        ? "rgba(198, 168, 108, 0.46)"
        : biomeId === 1
        ? "rgba(140, 160, 180, 0.30)"
        : "rgba(164, 142, 98, 0.34)";
    ctx.lineWidth = 16;
    ctx.stroke();
  }
  ctx.restore();

  // 2. Fill 1:10m Continents & Islands with 4K Biome Landscape Pattern!
  const biomeTile = createBiomeTilePattern(biomeId);
  const biomePattern = ctx.createPattern(biomeTile, "repeat");

  ctx.save();
  ctx.beginPath();
  for (const ring of localLand) {
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = toXY(ring[i][1], ring[i][0]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }
  ctx.clip();

  ctx.fillStyle = biomePattern;
  ctx.fillRect(0, 0, S, S);

  // Bake 3D ridge & valley sun/ambient shading into the 4K landscape texture for ultra-deep relief contrast!
  ctx.drawImage(reliefCanvas, 0, 0, S, S);
  ctx.globalCompositeOperation = "source-atop";
  // Re-apply biome pattern blended over height shading so ridges catch snow/sunlight while valleys stay deep!
  ctx.globalAlpha = 0.84;
  ctx.fillStyle = biomePattern;
  ctx.fillRect(0, 0, S, S);
  ctx.globalAlpha = 1.0;
  ctx.globalCompositeOperation = "source-over";

  // Urban District Street Grids & Road Corridors around Sub-Objectives
  ctx.strokeStyle =
    biomeId === 1 ? "rgba(210, 218, 226, 0.30)" : "rgba(186, 164, 122, 0.26)";
  ctx.lineWidth = 2.2;
  const subPins = sectorData.subPins || [];
  for (let i = 0; i < subPins.length; i++) {
    const [sx, sy] = toXY(subPins[i].latLon[0], subPins[i].latLon[1]);
    // Local settlement / road web around objective
    for (let r = 0; r < 6; r++) {
      const ang = (r / 6) * Math.PI * 2 + i * 0.5;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(ang) * 75, sy + Math.sin(ang) * 75);
      ctx.stroke();
    }
    if (i > 0) {
      const [px, py] = toXY(subPins[i - 1].latLon[0], subPins[i - 1].latLon[1]);
      if (Math.hypot(sx - px, sy - py) < S * 0.45) {
        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo((px + sx) * 0.5 + 18, (py + sy) * 0.5 - 14, sx, sy);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  ctx.restore();

  // 3. Punch Out Lakes & 1:10m Winding Rivers (transparent so deep mirror-reflective 3D water shines through!)
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const lring of lakePolys) {
    ctx.beginPath();
    for (let i = 0; i < lring.length; i++) {
      const [x, y] = toXY(lring[i][1], lring[i][0]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = spanLat < 4 ? 11.0 : 7.0;
  for (const rline of riverLines) {
    ctx.beginPath();
    for (let i = 0; i < rline.length; i++) {
      const [x, y] = toXY(rline[i][1], rline[i][0]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // Subtle river bank silt/frost edge highlight
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle =
    biomeId === 1 ? "rgba(195, 212, 228, 0.35)" : "rgba(178, 154, 104, 0.28)";
  ctx.lineWidth = spanLat < 4 ? 14.5 : 9.5;
  ctx.globalCompositeOperation = "destination-over";
  for (const rline of riverLines) {
    ctx.beginPath();
    for (let i = 0; i < rline.length; i++) {
      const [x, y] = toXY(rline[i][1], rline[i][0]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();

  // 4. Natural Tidal Sand Beaches / Frost Rim & Fine 1px Cartographic Gold Hairline
  ctx.save();
  ctx.lineJoin = "round";
  for (const ring of localLand) {
    ctx.beginPath();
    for (let i = 0; i < ring.length; i++) {
      const [x, y] = toXY(ring[i][1], ring[i][0]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      biomeId === 1
        ? "rgba(192, 206, 222, 0.38)"
        : biomeId === 2
        ? "rgba(196, 182, 136, 0.40)"
        : "rgba(178, 156, 112, 0.36)";
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.strokeStyle = "rgba(232, 198, 124, 0.56)";
    ctx.lineWidth = 1.15;
    ctx.stroke();
  }
  ctx.restore();

  // 5. Fine Military Survey Grid (0.25° / 1.0°) & Delicate Brass Azimuth Compass Rings
  const stepDeg = spanLat > 6 ? 1.0 : 0.25;
  ctx.lineWidth = 1.2;
  const minLon = Math.floor((cLon - spanLon) / stepDeg) * stepDeg;
  const maxLon = Math.ceil((cLon + spanLon) / stepDeg) * stepDeg;
  for (let lon = minLon; lon <= maxLon; lon += stepDeg) {
    const [x] = toXY(cLat, lon);
    const major = Math.abs(Math.round(lon / (stepDeg * 4)) * (stepDeg * 4) - lon) < 0.001;
    ctx.strokeStyle = major ? "rgba(218, 180, 106, 0.20)" : "rgba(165, 190, 220, 0.07)";
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, S);
    ctx.stroke();
  }
  const minLat = Math.floor((cLat - spanLat) / stepDeg) * stepDeg;
  const maxLat = Math.ceil((cLat + spanLat) / stepDeg) * stepDeg;
  for (let lat = minLat; lat <= maxLat; lat += stepDeg) {
    const [, y] = toXY(lat, cLon);
    const major = Math.abs(Math.round(lat / (stepDeg * 4)) * (stepDeg * 4) - lat) < 0.001;
    ctx.strokeStyle = major ? "rgba(218, 180, 106, 0.20)" : "rgba(165, 190, 220, 0.07)";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(S, y);
    ctx.stroke();
  }

  const [cx, cy] = [S * 0.5, S * 0.5];
  ctx.save();
  for (const rFrac of [0.14, 0.27, 0.40]) {
    const r = S * rFrac;
    ctx.strokeStyle = "rgba(224, 186, 110, 0.24)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const outerR = S * 0.40;
  ctx.strokeStyle = "rgba(224, 186, 110, 0.38)";
  ctx.lineWidth = 1.5;
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const len = deg % 30 === 0 ? 24 : deg % 10 === 0 ? 14 : 7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * (outerR - len), cy + Math.sin(rad) * (outerR - len));
    ctx.lineTo(cx + Math.cos(rad) * outerR, cy + Math.sin(rad) * outerR);
    ctx.stroke();
  }
  ctx.restore();

  // 6. Historical Frontlines, Radar Arcs & Sleek Assault Vectors (scaled cleanly for 4096x4096)
  for (const fl of sectorData.frontlines || []) {
    const isAllied = fl.side === "allies";
    const mainColor = isAllied ? "rgba(112, 184, 246, 0.92)" : "rgba(236, 94, 74, 0.92)";
    const glowColor = isAllied ? "rgba(88, 148, 200, 0.38)" : "rgba(204, 68, 51, 0.38)";

    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 16;

    if (fl.style === "arc" && fl.center) {
      const [ax, ay] = toXY(fl.center[0], fl.center[1]);
      const rPx = (fl.radiusDeg / (2 * spanLat)) * S;
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 4.5;
      ctx.setLineDash([22, 12]);
      ctx.beginPath();
      ctx.arc(ax, ay, rPx, -0.25 * Math.PI, 0.65 * Math.PI);
      ctx.stroke();
    } else if (fl.points && fl.points.length >= 2) {
      const pts = fl.points.map(([lat, lon]) => toXY(lat, lon));

      if (fl.style === "line") {
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 5.0;
        ctx.setLineDash([24, 12]);
        ctx.beginPath();
        pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.lineWidth = 3.0;
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, y1] = pts[i];
          const [x2, y2] = pts[i + 1];
          const segLen = Math.hypot(x2 - x1, y2 - y1);
          const steps = Math.max(2, Math.floor(segLen / 56));
          const nx = -(y2 - y1) / (segLen || 1);
          const ny = (x2 - x1) / (segLen || 1);
          for (let k = 1; k < steps; k++) {
            const t = k / steps;
            const px = x1 + (x2 - x1) * t;
            const py = y1 + (y2 - y1) * t;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + nx * 16, py + ny * 16);
            ctx.stroke();
          }
        }
      } else if (fl.style === "arrow") {
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 6.0;
        ctx.beginPath();
        if (pts.length === 2) {
          const [[x1, y1], [x2, y2]] = pts;
          const mx = (x1 + x2) * 0.5 - (y2 - y1) * 0.12;
          const my = (y1 + y2) * 0.5 + (x2 - x1) * 0.12;
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(mx, my, x2, y2);
        } else {
          pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        }
        ctx.stroke();

        const [tx, ty] = pts[pts.length - 1];
        const [px, py] = pts[pts.length - 2];
        const ang = Math.atan2(ty - py, tx - px);
        const headLen = 34;
        ctx.fillStyle = mainColor;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - headLen * Math.cos(ang - 0.42), ty - headLen * Math.sin(ang - 0.42));
        ctx.lineTo(tx - headLen * 0.72 * Math.cos(ang), ty - headLen * 0.72 * Math.sin(ang));
        ctx.lineTo(tx - headLen * Math.cos(ang + 0.42), ty - headLen * Math.sin(ang + 0.42));
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 7. Sub-Objective Survey Crosshairs
  for (const sp of subPins) {
    const [sx, sy] = toXY(sp.latLon[0], sp.latLon[1]);
    ctx.save();
    ctx.strokeStyle = "rgba(242, 206, 128, 0.94)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(sx, sy, 15, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(sx - 26, sy);
    ctx.lineTo(sx - 9, sy);
    ctx.moveTo(sx + 9, sy);
    ctx.lineTo(sx + 26, sy);
    ctx.moveTo(sx, sy - 26);
    ctx.lineTo(sx, sy - 9);
    ctx.moveTo(sx, sy + 9);
    ctx.lineTo(sx, sy + 26);
    ctx.stroke();

    ctx.fillStyle = "#fae09c";
    ctx.beginPath();
    ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 8. Soft Radial Perimeter Feather
  ctx.save();
  ctx.globalCompositeOperation = "destination-in";
  const mask = ctx.createRadialGradient(cx, cy, S * 0.34, cx, cy, S * 0.495);
  mask.addColorStop(0, "rgba(0,0,0,1)");
  mask.addColorStop(0.80, "rgba(0,0,0,0.95)");
  mask.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, S, S);
  ctx.restore();

  const spanWorldX = (spanLon / 180) * MAP_BOUNDS.halfW;
  const spanWorldZ = (spanLat / 90) * MAP_BOUNDS.halfH;
  return { canvas, reliefCanvas, spanWorldXZ: [spanWorldX, spanWorldZ], biomeId };
}
