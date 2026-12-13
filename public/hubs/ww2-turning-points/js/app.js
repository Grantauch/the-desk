import { WW2_EVENTS, THEATER_META } from "./events.js?v=12";
import { TACTICAL_SECTORS } from "./tactical-data.js?v=12";
import { latLonToMapXZ } from "./worldmap.js?v=12";
import { RaytracedStage } from "./raytracer.js?v=12";
import { WarRoomAudio } from "./audio.js?v=12";
import { renderMatchupRow } from "./flags.js?v=12";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

const stageEl = document.getElementById("stage");
const canvas = document.getElementById("raytrace-canvas");
const editorialLayer = document.getElementById("canvas-html-subtree");
const mapPinsLayer = document.getElementById("map-pins-layer");
const subPinsLayer = document.getElementById("sub-pins-layer");
const flyingLayer = document.getElementById("flying-numbers-layer");

const reconCard = document.getElementById("recon-card");
const reconTag = document.getElementById("recon-tag");
const reconTitle = document.getElementById("recon-title");
const reconDetail = document.getElementById("recon-detail");
const reconCoords = document.getElementById("recon-coords");
const reconCloseBtn = document.getElementById("recon-close");
const reconPrevBtn = document.getElementById("recon-prev");
const reconNextBtn = document.getElementById("recon-next");

const sectorStrip = document.getElementById("sector-strip");
const sectorStripChips = document.getElementById("sector-strip-chips");
const sectorStripNext = document.getElementById("sector-strip-next");

const zoomLodBadge = document.getElementById("zoom-lod-badge");
const btnCompass = document.getElementById("btn-compass");
const compassNeedle = document.getElementById("compass-needle");
const zoomReadout = document.getElementById("zoom-readout");
const zoomSlider = document.getElementById("zoom-slider");
const btnZoomIn = document.getElementById("btn-zoom-in");
const btnZoomOut = document.getElementById("btn-zoom-out");
const btnZoomReset = document.getElementById("btn-zoom-reset");

const scaleLodHint = document.getElementById("scale-lod-hint");
const scaleLabel = document.getElementById("scale-label");
const scaleBracket = document.getElementById("scale-bracket");

const tetherSvg = document.getElementById("tactical-tether-svg");
const tetherPath = document.getElementById("tether-path");
const tetherCardDot = document.getElementById("tether-card-dot");
const tetherMapReticle = document.getElementById("tether-map-reticle");

const timelineFooter = document.getElementById("timeline-scrubber");
const scrubberTrack = document.getElementById("scrubber-track");
const scrubberProgress = document.getElementById("scrubber-progress");
const activeYearEl = document.getElementById("active-year");
const activeDateSubEl = document.getElementById("active-date-sub");
const hudCoordsEl = document.getElementById("hud-coords");
const hudTheaterEl = document.getElementById("hud-theater");
const modeBadgeEl = document.getElementById("render-mode-badge");

const btnPrev = document.getElementById("btn-prev");
const btnNext = document.getElementById("btn-next");
const btnTour = document.getElementById("btn-tour");
const btnAudio = document.getElementById("btn-audio");
const btnLight = document.getElementById("btn-light");
const btnFx = document.getElementById("btn-fx");
const btnLedger = document.getElementById("btn-ledger");
const theaterTabs = Array.from(document.querySelectorAll(".theater-tabs .theater-tab"));



const dossierDialog = document.getElementById("dossier-dialog");
const dossierPhoto = document.getElementById("dossier-photo");
const dossierCredit = document.getElementById("dossier-credit");
const dossierFlags = document.getElementById("dossier-flags");
const dossierQuoteText = document.getElementById("dossier-quote-text");
const dossierQuoteAuthor = document.getElementById("dossier-quote-author");
const dossierTitle = document.getElementById("dossier-title");
const dossierDate = document.getElementById("dossier-date");
const dossierTheater = document.getElementById("dossier-theater");
const dossierCoords = document.getElementById("dossier-coords");
const dossierScale = document.getElementById("dossier-scale");
const dossierAlliedForce = document.getElementById("dossier-allied-force");
const dossierAxisForce = document.getElementById("dossier-axis-force");
const dossierBalanceFill = document.getElementById("dossier-balance-fill");
const dossierCasualties = document.getElementById("dossier-casualties");
const dossierSummary = document.getElementById("dossier-summary");
const dossierImpact = document.getElementById("dossier-impact");
const dossierForces = document.getElementById("dossier-forces");
const dossierPrevBtn = document.getElementById("dossier-prev");
const dossierNextBtn = document.getElementById("dossier-next");
const ledgerDialog = document.getElementById("ledger-dialog");
const ledgerRowsEl = document.getElementById("ledger-rows");

const stage = new RaytracedStage(canvas, WW2_EVENTS);
const audio = new WarRoomAudio();

// State
let filteredEvents = [...WW2_EVENTS];
let activeIndex = 0;
let isTourPlaying = false;
let tourTimer = 0;
let mouseOffset = [0, 0];
let targetMouseOffset = [0, 0];
let tickNodes = [];
let pinNodes = [];
let subPinItems = [];
let selectedSubPinIdx = -1;
let plateEl = null;
let countAnimId = 0;

// Detect Native HTML-in-Canvas API support
// The native HTML-in-Canvas path never painted the chapter plate, so browsers that
// report the API showed an empty stage. The plate always renders as a DOM overlay.
const supportsHtmlInCanvas = false;

if (supportsHtmlInCanvas) {
  document.body.classList.add("native-html-in-canvas");
  modeBadgeEl.textContent = "HTML-in-Canvas · PBR";
  modeBadgeEl.classList.add("is-native");
  canvas.addEventListener("paint", () => {});
} else {
  stageEl.appendChild(editorialLayer);
}

// Light-dismiss polyfill for <dialog closedby="any"> where missing (Modern Web Guidance)
if (!("closedBy" in HTMLDialogElement.prototype)) {
  const attachLightDismiss = (dlg) => {
    if (!dlg) return;
    const outside = (e) => {
      const r = dlg.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    let pressedOutside = false;
    dlg.addEventListener("pointerdown", (e) => {
      pressedOutside = outside(e);
    });
    dlg.addEventListener("pointerup", (e) => {
      if (pressedOutside && outside(e)) {
        dlg.close();
      }
    });
  };
  attachLightDismiss(dossierDialog);
  attachLightDismiss(ledgerDialog);
}

// ---------------- ZOOM & RECON HELPERS ----------------
function setZoom(newZoom, { resetPanIfLow = true, playSound = false } = {}) {
  const clamped = Math.max(1.0, Math.min(5.0, newZoom));
  if (
    Math.abs(clamped - stage.targetZoom) > 0.15 &&
    playSound &&
    typeof audio.playZoomTick === "function"
  ) {
    audio.playZoomTick(clamped);
  }
  stage.targetZoom = clamped;
  if (zoomSlider) zoomSlider.value = clamped.toFixed(2);
  if (resetPanIfLow && clamped < 1.15) {
    stage.targetPanXZ = [0, 0];
  }
  if (clamped < 1.55 && reconCard && !reconCard.hidden) {
    hideReconCard();
  }
  updatePlateZoomBtnState();
}

function resetZoomAndPan() {
  stage.targetPanXZ = [0, 0];
  stage.targetOrbitYaw = 0.0;
  stage.targetOrbitPitch = 0.0;
  hideReconCard();
  setZoom(1.0, { playSound: true });
}

let isSpeaking = false;
function stopNarration() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  isSpeaking = false;
  const nBtn = plateEl ? plateEl.querySelector("#plate-narrate-btn") : null;
  if (nBtn) {
    nBtn.classList.remove("is-speaking");
    nBtn.textContent = "◉ Read Aloud";
  }
}

function toggleNarration() {
  if (!("speechSynthesis" in window)) return;
  if (isSpeaking) {
    stopNarration();
    return;
  }
  const ev = filteredEvents[activeIndex];
  if (!ev) return;
  window.speechSynthesis.cancel();
  const text = `${ev.date}. ${ev.title}. ${ev.summary} ${ev.impact || ""} ${
    ev.quote ? `${ev.quote.author.replace(/\s*\(.*\)$/, "")} said: ${ev.quote.text}` : ""
  }`;
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 0.94;
  utter.pitch = 0.92;
  utter.onend = () => stopNarration();
  utter.onerror = () => stopNarration();
  isSpeaking = true;
  const nBtn = plateEl ? plateEl.querySelector("#plate-narrate-btn") : null;
  if (nBtn) {
    nBtn.classList.add("is-speaking");
    nBtn.textContent = "■ Stop";
  }
  window.speechSynthesis.speak(utter);
}

function updatePlateZoomBtnState() {
  if (!plateEl) return;
  const zBtn = plateEl.querySelector("#plate-tactical-zoom");
  if (!zBtn) return;
  const zoomed = stage.targetZoom > 1.85;
  zBtn.classList.toggle("is-zoomed", zoomed);
  zBtn.textContent = zoomed ? "↺ Zoom Out" : "⊕ Zoom In";
}

function formatLatLon([lat, lon]) {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}° ${ns}, ${Math.abs(lon).toFixed(2)}° ${ew}`;
}

let sectorChipNodes = [];

function syncSectorChipHighlight() {
  sectorChipNodes.forEach((chip, i) => {
    chip.classList.toggle("is-active", i === selectedSubPinIdx);
  });
}

function showReconCard(sp, idx) {
  selectedSubPinIdx = idx;
  subPinItems.forEach((item, i) => item.node.classList.toggle("is-selected", i === idx));
  syncSectorChipHighlight();
  reconTag.textContent = `SITE ${idx + 1}/${subPinItems.length} · ${sp.tag || "BATTLEFIELD"}`;
  reconTitle.textContent = sp.name;
  reconDetail.textContent = sp.detail;
  reconCoords.textContent = `COORDS // ${formatLatLon(sp.latLon)}`;
  reconCard.hidden = false;
}

function hideReconCard() {
  selectedSubPinIdx = -1;
  subPinItems.forEach((item) => item.node.classList.remove("is-selected"));
  syncSectorChipHighlight();
  if (reconCard) reconCard.hidden = true;
}

function flyToSubObjective(idx) {
  if (!subPinItems.length) return;
  const wrappedIdx = ((idx % subPinItems.length) + subPinItems.length) % subPinItems.length;
  const item = subPinItems[wrappedIdx];
  const ev = filteredEvents[activeIndex];
  if (!item || !ev) return;

  showReconCard(item.data, wrappedIdx);
  let dx = item.worldXZ[0] - ev.mapPos[0];
  if (dx > 4.8) dx -= 9.6;
  else if (dx < -4.8) dx += 9.6;
  const dz = item.worldXZ[1] - ev.mapPos[1];
  stage.targetPanXZ = [dx, dz];
  if (stage.targetZoom < 3.5) {
    setZoom(3.75, { resetPanIfLow: false, playSound: true });
  } else if (typeof audio.playDetent === "function") {
    audio.playDetent();
  }
}

if (reconCloseBtn) {
  reconCloseBtn.addEventListener("click", () => hideReconCard());
}
if (reconPrevBtn) {
  reconPrevBtn.addEventListener("click", () =>
    flyToSubObjective(selectedSubPinIdx <= 0 ? subPinItems.length - 1 : selectedSubPinIdx - 1)
  );
}
if (reconNextBtn) {
  reconNextBtn.addEventListener("click", () => flyToSubObjective(selectedSubPinIdx + 1));
}
if (sectorStripNext) {
  sectorStripNext.addEventListener("click", () => flyToSubObjective(selectedSubPinIdx + 1));
}

function buildSubPinsForEvent(ev) {
  subPinsLayer.innerHTML = "";
  if (sectorStripChips) sectorStripChips.innerHTML = "";
  subPinItems = [];
  sectorChipNodes = [];
  hideReconCard();

  const sector = TACTICAL_SECTORS[ev.id];
  if (!sector || !sector.subPins) return;

  sector.subPins.forEach((sp, idx) => {
    const worldXZ = latLonToMapXZ(sp.latLon[0], sp.latLon[1]);
    let dLon = sp.latLon[1] - ev.latLon[1];
    if (dLon > 180) dLon -= 360;
    if (dLon < -180) dLon += 360;
    const isWest = dLon < -0.02;
    const ySlot = idx % 3 === 1 ? -1 : idx % 3 === 2 ? 1 : 0; // vertical stagger (-1=up, 0=mid, +1=down)

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `sub-pin${isWest ? " is-west" : ""}`;
    btn.style.opacity = "0";
    btn.style.pointerEvents = "none";
    btn.innerHTML = `
      <span class="sub-pin-pip" aria-hidden="true"></span>
      <span class="sub-pin-box">
        <span class="sub-pin-name">${sp.name}</span>
        <span class="sub-pin-tag">${sp.tag}</span>
      </span>
    `;

    btn.addEventListener("mouseenter", () => {
      if (stage.zoom >= 1.55) showReconCard(sp, idx);
    });

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      flyToSubObjective(idx);
    });

    subPinsLayer.appendChild(btn);
    subPinItems.push({ node: btn, data: sp, worldXZ, isWest, ySlot });

    if (sectorStripChips) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "sector-chip";
      chip.textContent = String(idx + 1);
      chip.title = `${sp.name} (${sp.tag})`;
      chip.addEventListener("click", () => flyToSubObjective(idx));
      sectorStripChips.appendChild(chip);
      sectorChipNodes.push(chip);
    }
  });
}

// Build single Prestige Architectural Editorial Plate + Map Pins + Chronology Ruler
function buildTimeline() {
  editorialLayer.innerHTML = "";
  scrubberTrack.innerHTML = "";
  mapPinsLayer.innerHTML = "";
  tickNodes = [];
  pinNodes = [];

  // 1. Single Architectural Editorial Broadcast Plate
  plateEl = document.createElement("article");
  plateEl.className = "editorial-plate";
  if (stage.plateCollapsed) plateEl.classList.add("is-collapsed");

  plateEl.innerHTML = `
    <button type="button" id="plate-collapse-tab" class="plate-collapse-tab" title="Hide or show the chapter card" aria-label="Hide or show the chapter card">
      ${stage.plateCollapsed ? "▸" : "◂"}
    </button>
    <div class="plate-content" id="plate-content">
      <div class="plate-rubric">
        <span id="plate-chapter">CHAPTER I OF X</span>
        <span id="plate-date-loc" class="plate-date-loc">SEP 1, 1939</span>
      </div>
      <h2 id="plate-title" class="plate-title">Invasion of Poland</h2>

      <figure class="archival-frame">
        <span class="frame-reg tl" aria-hidden="true"></span>
        <span class="frame-reg tr" aria-hidden="true"></span>
        <span class="frame-reg bl" aria-hidden="true"></span>
        <span class="frame-reg br" aria-hidden="true"></span>
        <img id="plate-img" class="archival-img ken-burns" src="" alt="" />
        <span id="plate-pin-tag" class="frame-pin-tag">⌖ WARSAW</span>
      </figure>
      <p id="plate-credit" class="archival-credit-line"></p>

      <div class="plate-telemetry-box">
        <span id="plate-telem-num" class="telem-number">0</span>
        <span id="plate-telem-lbl" class="telem-caption">OPERATIONAL SCALE</span>
      </div>

      <div id="plate-matchup"></div>

      <p id="plate-summary" class="plate-summary"></p>

      <blockquote class="plate-quote">
        <span id="plate-quote-text"></span>
        <cite id="plate-quote-author"></cite>
      </blockquote>

      <div class="plate-actions">
        <div class="plate-step-btns">
          <button type="button" id="plate-prev" class="plate-step-btn" aria-label="Previous chapter">‹</button>
          <button type="button" id="plate-next" class="plate-step-btn" aria-label="Next chapter">›</button>
        </div>
        <button type="button" id="plate-tactical-zoom" class="plate-tactical-btn" title="Zoom in to the battlefield">
          ⊕ Zoom In
        </button>
        <button type="button" id="plate-narrate-btn" class="plate-narrate-btn" title="Read this chapter aloud">
          ◉ Read Aloud
        </button>
        <button type="button" id="plate-open-dossier" class="plate-dossier-btn">
          Full Story
        </button>
      </div>
    </div>
  `;
  editorialLayer.appendChild(plateEl);

  const collapseTab = plateEl.querySelector("#plate-collapse-tab");
  collapseTab.addEventListener("click", () => {
    stage.plateCollapsed = !stage.plateCollapsed;
    plateEl.classList.toggle("is-collapsed", stage.plateCollapsed);
    collapseTab.textContent = stage.plateCollapsed ? "▸" : "◂";
  });

  plateEl.querySelector("#plate-prev").addEventListener("click", () => selectEvent(activeIndex - 1));
  plateEl.querySelector("#plate-next").addEventListener("click", () => selectEvent(activeIndex + 1));
  plateEl.querySelector("#plate-tactical-zoom").addEventListener("click", () => {
    if (stage.targetZoom > 1.85) {
      resetZoomAndPan();
    } else {
      setZoom(4.2, { playSound: true });
    }
  });
  plateEl.querySelector("#plate-narrate-btn").addEventListener("click", () => toggleNarration());
  plateEl.querySelector("#plate-open-dossier").addEventListener("click", () => openDossier(activeIndex));

  // 2. Map Pins & Chronology Diamond Ticks with Hover Archival Previews
  filteredEvents.forEach((ev, idx) => {
    const roman = ROMAN[idx] || String(idx + 1);

    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = "map-pin";
    pin.title = `${ev.date} — ${ev.title} (Click to select, double-click map to zoom)`;
    pin.innerHTML = `<span class="pin-dot" aria-hidden="true"></span><span class="pin-name">${ev.pinLabel}</span>`;
    pin.addEventListener("click", () => {
      if (idx === activeIndex && stage.targetZoom < 2.2) {
        setZoom(3.4, { playSound: true });
      } else {
        selectEvent(idx);
      }
    });
    mapPinsLayer.appendChild(pin);
    pinNodes.push(pin);

    const tick = document.createElement("button");
    tick.type = "button";
    tick.className = "scrubber-tick";
    tick.setAttribute("role", "tab");
    tick.setAttribute("aria-selected", idx === activeIndex ? "true" : "false");
    tick.innerHTML = `
      <span class="tick-diamond" aria-hidden="true"></span>
      <span class="tick-label">${roman} · ${ev.shortTick}</span>
      <span class="tick-preview" aria-hidden="true">
        <img src="${ev.photo}" alt="" loading="lazy" />
        <span class="tick-preview-date">${ev.date}</span>
        <span class="tick-preview-title">${ev.title}</span>
      </span>
    `;
    tick.addEventListener("click", () => selectEvent(idx));
    scrubberTrack.appendChild(tick);
    tickNodes.push(tick);
  });

  selectEvent(Math.min(activeIndex, filteredEvents.length - 1), { silent: true, initial: true });
}

function animateTabularCounter(el, targetValue, suffix = "") {
  cancelAnimationFrame(countAnimId);
  if (stage.reducedMotion > 0.5) {
    el.textContent = targetValue.toLocaleString() + suffix;
    return;
  }
  const start = performance.now();
  const dur = 880;
  function frame(now) {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const cur = Math.round(targetValue * eased);
    el.textContent = cur.toLocaleString() + suffix;
    if (p < 1) {
      countAnimId = requestAnimationFrame(frame);
    }
  }
  countAnimId = requestAnimationFrame(frame);
}

function updateEditorialPlate(ev, meta, idx, total, animateTransition) {
  if (!plateEl) return;
  const content = plateEl.querySelector("#plate-content");
  const roman = ROMAN[idx] || String(idx + 1);
  const totalRoman = ROMAN[total - 1] || String(total);

  plateEl.querySelector("#plate-chapter").textContent = `CHAPTER ${roman} OF ${totalRoman} · ${meta.label.toUpperCase()}`;
  plateEl.querySelector("#plate-date-loc").textContent = ev.date;
  plateEl.querySelector("#plate-title").textContent = ev.title;

  const img = plateEl.querySelector("#plate-img");
  img.src = ev.photo;
  img.alt = (ev.credit || ev.title).replace(/^Photo: [^.]*(\([^)]*\))?\. /, "");
  img.classList.remove("ken-burns");
  void img.offsetWidth;
  img.classList.add("ken-burns");

  plateEl.querySelector("#plate-pin-tag").textContent = `⌖ ${ev.pinLabel} // ${ev.coordsText}`;
  plateEl.querySelector("#plate-credit").textContent = ev.credit || "";

  const numEl = plateEl.querySelector("#plate-telem-num");
  const lblEl = plateEl.querySelector("#plate-telem-lbl");
  if (ev.heroStat) {
    lblEl.textContent = ev.heroStat.label;
    animateTabularCounter(numEl, ev.heroStat.value, ev.heroStat.suffix || "");
  }

  plateEl.querySelector("#plate-matchup").innerHTML = renderMatchupRow(ev.allies, ev.axis);
  plateEl.querySelector("#plate-summary").textContent = ev.summary;

  if (ev.quote) {
    const qText =
      ev.quote.text.length > 138 ? `"${ev.quote.text.slice(0, 135)}…"` : `"${ev.quote.text}"`;
    plateEl.querySelector("#plate-quote-text").textContent = qText;
    plateEl.querySelector("#plate-quote-author").textContent = `— ${ev.quote.author}`;
  }

  plateEl.querySelector("#plate-prev").disabled = idx <= 0;
  plateEl.querySelector("#plate-next").disabled = idx >= total - 1;
  updatePlateZoomBtnState();

  if (animateTransition && content) {
    content.classList.remove("is-transitioning");
    void content.offsetWidth;
    content.classList.add("is-transitioning");
  }
}

function spawnStageBanner(ev) {
  if (!flyingLayer || stage.reducedMotion > 0.5 || window.innerWidth <= 900) return;
  flyingLayer.innerHTML = "";
  const banner = document.createElement("div");
  banner.className = "stage-kinetic-banner";
  banner.innerHTML = `
    <span class="stage-kinetic-year">${ev.year}</span>
    <span class="stage-kinetic-stat">${ev.pinLabel} · ${ev.scale.toUpperCase()}</span>
  `;
  flyingLayer.appendChild(banner);
  banner.addEventListener("animationend", () => banner.remove(), { once: true });
}

function selectEvent(idx, { silent = false, initial = false } = {}) {
  if (!filteredEvents.length) return;
  const clamped = Math.max(0, Math.min(filteredEvents.length - 1, idx));
  const changed = clamped !== activeIndex;
  activeIndex = clamped;

  const ev = filteredEvents[activeIndex];
  const meta = THEATER_META[ev.theater] || THEATER_META.global;

  // Recenter local sector pan on chapter change & upload 2048x2048 operational sector texture
  stage.targetPanXZ = [0, 0];
  stage.setSectorOverlay(ev, TACTICAL_SECTORS[ev.id]);
  buildSubPinsForEvent(ev);

  document.documentElement.style.setProperty("--active-accent", meta.colorHex);
  activeYearEl.textContent = String(ev.year);
  activeDateSubEl.textContent = `${ev.date} — ${ev.title.toUpperCase()}`;
  hudCoordsEl.textContent = ev.coordsText;
  hudTheaterEl.textContent = meta.label.toUpperCase();

  const pct =
    filteredEvents.length > 1
      ? (activeIndex / (filteredEvents.length - 1)) * 100
      : 100;
  scrubberProgress.style.width = `${pct}%`;

  tickNodes.forEach((t, i) => {
    const isAct = i === activeIndex;
    t.classList.toggle("is-active", isAct);
    t.setAttribute("aria-selected", isAct ? "true" : "false");
  });

  pinNodes.forEach((p, i) => {
    p.classList.toggle("is-active", i === activeIndex);
  });

  updateEditorialPlate(ev, meta, activeIndex, filteredEvents.length, changed && !initial);

  if (changed) stopNarration();

  const prevEv = filteredEvents[Math.max(0, activeIndex - 1)];
  stage.setTargetState({
    beaconPos: ev.mapPos,
    prevBeaconPos: prevEv ? prevEv.mapPos : ev.mapPos,
    accentRgb: meta.colorRgb,
    camOffset: mouseOffset,
    snapCrossOcean: changed && !initial,
    immediate: initial,
  });

  if ((changed && !silent) || initial) {
    if (!silent) {
      stage.timelineVel = 1.0;
      audio.playDetent();
    }
    spawnStageBanner(ev);
  }
}

function openDossier(idx) {
  const ev = filteredEvents[idx];
  if (!ev) return;
  const meta = THEATER_META[ev.theater] || THEATER_META.global;

  dossierPhoto.src = ev.photo;
  dossierPhoto.alt = (ev.credit || ev.title).replace(/^Photo: [^.]*(\([^)]*\))?\. /, "");
  dossierCredit.textContent = ev.credit || "";
  dossierFlags.innerHTML = renderMatchupRow(ev.allies, ev.axis);

  if (ev.quote) {
    dossierQuoteText.textContent = `"${ev.quote.text}"`;
    dossierQuoteAuthor.textContent = `— ${ev.quote.author}`;
  }

  dossierTitle.textContent = ev.title;
  dossierDate.textContent = ev.date;
  dossierTheater.textContent = meta.label;
  dossierCoords.textContent = ev.coordsText;
  dossierScale.textContent = ev.scale;

  if (ev.balance) {
    dossierAlliedForce.textContent = `${ev.balance.alliedTag || "ALLIES"}: ${ev.balance.alliedLabel}`;
    dossierAxisForce.textContent = `${ev.balance.axisTag || "AXIS"}: ${ev.balance.axisLabel}`;
    dossierBalanceFill.style.width = `${ev.balance.alliedPct}%`;
  }
  dossierCasualties.textContent = ev.casualties || "";

  dossierSummary.textContent = ev.summary;
  dossierImpact.textContent = ev.impact;
  dossierForces.textContent = ev.forces;

  dossierPrevBtn.disabled = idx <= 0;
  dossierNextBtn.disabled = idx >= filteredEvents.length - 1;

  if (!dossierDialog.open) {
    dossierDialog.showModal();
  }
}

dossierPrevBtn.addEventListener("click", () => {
  if (activeIndex > 0) {
    selectEvent(activeIndex - 1);
    openDossier(activeIndex);
  }
});

dossierNextBtn.addEventListener("click", () => {
  if (activeIndex < filteredEvents.length - 1) {
    selectEvent(activeIndex + 1);
    openDossier(activeIndex);
  }
});

// Comparative Global War Ledger Modal (1939–1945)
function jumpToGlobalEvent(eventId, { diveTactical = false, openEventDossier = false } = {}) {
  let idx = filteredEvents.findIndex((e) => e.id === eventId);
  if (idx < 0) {
    // Reset filter to All Theaters if target chapter was filtered out
    const allTab = theaterTabs.find((t) => t.dataset.theater === "all");
    if (allTab) {
      theaterTabs.forEach((t) => {
        const active = t === allTab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }
    filteredEvents = [...WW2_EVENTS];
    activeIndex = Math.max(0, WW2_EVENTS.findIndex((e) => e.id === eventId));
    buildTimeline();
    idx = activeIndex;
  } else {
    selectEvent(idx);
  }

  if (ledgerDialog && ledgerDialog.open) {
    ledgerDialog.close();
  }

  if (diveTactical) {
    setZoom(3.8, { playSound: true });
  }
  if (openEventDossier) {
    openDossier(idx);
  }
}

function openWarLedger() {
  if (!ledgerDialog || !ledgerRowsEl) return;
  const activeEv = filteredEvents[activeIndex];
  ledgerRowsEl.innerHTML = "";

  WW2_EVENTS.forEach((ev, globalIdx) => {
    const meta = THEATER_META[ev.theater] || THEATER_META.global;
    const roman = ROMAN[globalIdx] || String(globalIdx + 1);
    const pct = ev.balance ? ev.balance.alliedPct : 50;

    const row = document.createElement("div");
    row.className = `ledger-row${activeEv && activeEv.id === ev.id ? " is-current" : ""}`;
    row.setAttribute("role", "listitem");
    row.style.setProperty("--row-accent", meta.colorHex);

    row.innerHTML = `
      <div class="ledger-col-date">
        <span class="ledger-roman">CHAPTER ${roman}</span>
        <span class="ledger-date">${ev.date}</span>
      </div>
      <div class="ledger-col-title">
        <span class="ledger-op-title">${ev.title}</span>
        <span class="ledger-op-sub">${meta.label.toUpperCase()} · ${ev.scale}</span>
      </div>
      <div class="ledger-col-balance">
        <div class="ledger-force-labels">
          <span class="ledger-force-allied">${ev.balance ? ev.balance.alliedLabel : "Allied Forces"}</span>
          <span class="ledger-force-axis">${ev.balance ? ev.balance.axisLabel : "Axis Forces"}</span>
        </div>
        <div class="ledger-bar-track" aria-hidden="true">
          <div class="ledger-bar-fill" style="width: ${pct}%"></div>
        </div>
        <span class="ledger-casualty-note">${ev.casualties}</span>
      </div>
      <div class="ledger-col-actions">
        <button type="button" class="ledger-act-btn js-ledger-fly" title="Zoom in to ${ev.pinLabel}">
          Zoom In ⌖
        </button>
        <button type="button" class="ledger-act-btn is-secondary js-ledger-doc" title="Open the full story">
          Full Story
        </button>
      </div>
    `;

    row
      .querySelector(".js-ledger-fly")
      .addEventListener("click", () => jumpToGlobalEvent(ev.id, { diveTactical: true }));
    row
      .querySelector(".js-ledger-doc")
      .addEventListener("click", () => jumpToGlobalEvent(ev.id, { openEventDossier: true }));

    ledgerRowsEl.appendChild(row);
  });

  if (!ledgerDialog.open) {
    ledgerDialog.showModal();
  }
}

if (btnLedger) {
  btnLedger.addEventListener("click", () => openWarLedger());
}

// Theater Tabs
theaterTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const theater = tab.dataset.theater;
    theaterTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-pressed", active ? "true" : "false");
    });

    filteredEvents =
      theater === "all"
        ? [...WW2_EVENTS]
        : WW2_EVENTS.filter((e) => e.theater === theater);

    activeIndex = 0;
    buildTimeline();
  });
});

// Zoom HUD Controls
if (zoomSlider) {
  zoomSlider.addEventListener("input", (e) => {
    setZoom(parseFloat(e.target.value));
  });
}
if (btnZoomIn) {
  btnZoomIn.addEventListener("click", () => setZoom(stage.targetZoom + 0.75, { playSound: true }));
}
if (btnZoomOut) {
  btnZoomOut.addEventListener("click", () => setZoom(stage.targetZoom - 0.75, { playSound: true }));
}
if (btnZoomReset) {
  btnZoomReset.addEventListener("click", () => resetZoomAndPan());
}

if (btnCompass) {
  btnCompass.addEventListener("click", () => {
    stage.targetOrbitYaw = 0.0;
    stage.targetOrbitPitch = 0.0;
  });
}

if (btnLight) {
  btnLight.addEventListener("click", () => {
    const isDawn = stage.targetDawnMode < 0.5;
    stage.targetDawnMode = isDawn ? 1.0 : 0.0;
    btnLight.classList.toggle("is-active", isDawn);
    btnLight.setAttribute("aria-pressed", isDawn ? "true" : "false");
    btnLight.querySelector(".label").textContent = isDawn ? "Light: Dawn" : "Light: Night";
  });
}

// Double-click on 3D map toggles between Strategic Overview (1.0x) and Tactical Dive (4.2x / ~10x optical)
canvas.addEventListener("dblclick", () => {
  if (stage.targetZoom > 2.1) {
    resetZoomAndPan();
  } else {
    setZoom(4.2, { playSound: true });
  }
});

// Top & Footer Controls
btnPrev.addEventListener("click", () => selectEvent(activeIndex - 1));
btnNext.addEventListener("click", () => selectEvent(activeIndex + 1));

btnTour.addEventListener("click", () => {
  isTourPlaying = !isTourPlaying;
  tourTimer = 0;
  btnTour.classList.toggle("is-playing", isTourPlaying);
  btnTour.querySelector(".label").textContent = isTourPlaying ? "Pause" : "Autoplay";
});

btnAudio.addEventListener("click", () => {
  const on = audio.toggle();
  btnAudio.classList.toggle("is-active", on);
  btnAudio.setAttribute("aria-pressed", on ? "true" : "false");
  btnAudio.querySelector(".label").textContent = on ? "Music: On" : "Music: Off";
});

btnFx.addEventListener("click", () => {
  const high = stage.fxLevel > 0.5;
  stage.fxLevel = high ? 0.0 : 1.0;
  btnFx.classList.toggle("is-active", !high);
  btnFx.setAttribute("aria-pressed", !high ? "true" : "false");
  btnFx.querySelector(".label").textContent = !high ? "Effects: On" : "Effects: Off";
});

// Keyboard Navigation (+ / - for zoom, 0 to reset, Arrows for chapters)
window.addEventListener("keydown", (e) => {
  if (dossierDialog.open || (ledgerDialog && ledgerDialog.open)) return;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    selectEvent(activeIndex + 1);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    selectEvent(activeIndex - 1);
  } else if (e.key === "+" || e.key === "=") {
    e.preventDefault();
    setZoom(stage.targetZoom + 0.65, { playSound: true });
  } else if (e.key === "-" || e.key === "_") {
    e.preventDefault();
    setZoom(stage.targetZoom - 0.65, { playSound: true });
  } else if (e.key === "0") {
    e.preventDefault();
    resetZoomAndPan();
  } else if (e.key === "Escape" && !reconCard.hidden) {
    hideReconCard();
  }
});

// Mouse Wheel: Smooth Optical Map Zoom over 3D Stage; Chapter Scrub over Footer or Shift+Wheel
let wheelScrubCooldown = 0;
window.addEventListener(
  "wheel",
  (e) => {
    if (dossierDialog.open || (ledgerDialog && ledgerDialog.open)) return;
    if (plateEl && plateEl.contains(e.target)) return;

    const overFooter = timelineFooter && timelineFooter.contains(e.target);
    if (overFooter || e.shiftKey) {
      const now = performance.now();
      if (now - wheelScrubCooldown < 260) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) > 14) {
        wheelScrubCooldown = now;
        selectEvent(activeIndex + (delta > 0 ? 1 : -1));
      }
      return;
    }

    // Smooth exponential optical zoom into the 3D War-Room Table
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * 0.0016);
    setZoom(stage.targetZoom * factor);
  },
  { passive: false }
);

// Pointer Drag (Pan around tactical battlefield when zoomed; chapter swipe at 1.0x) & Multi-Touch Pinch Zoom
const activePointers = new Map();
let pinchStartDist = 0;
let pinchStartZoom = 1.0;
let dragLast = null;
let swipeStartX = null;

// Prevent context menu on right-drag 360° camera orbit
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

let isOrbitDrag = false;

canvas.addEventListener("pointerdown", (e) => {
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
    pinchStartZoom = stage.targetZoom;
    dragLast = null;
    swipeStartX = null;
    isOrbitDrag = false;
  } else if (activePointers.size === 1) {
    isOrbitDrag = e.button === 2 || e.shiftKey || e.altKey;
    dragLast = { x: e.clientX, y: e.clientY };
    swipeStartX = isOrbitDrag ? null : e.clientX;
  }
});

window.addEventListener("pointermove", (e) => {
  const nx = (e.clientX / window.innerWidth - 0.5) * 2;
  const ny = (e.clientY / window.innerHeight - 0.5) * 2;
  targetMouseOffset = [nx * 0.34, -ny * 0.24];

  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
    setZoom(pinchStartZoom * (dist / pinchStartDist));
    return;
  }

  if (dragLast) {
    const dx = e.clientX - dragLast.x;
    const dy = e.clientY - dragLast.y;
    dragLast = { x: e.clientX, y: e.clientY };

    if (isOrbitDrag || e.buttons === 2 || e.shiftKey || e.altKey) {
      // 360° Azimuth Orbit & Pitch Tilt around the 3D sculpted terrain!
      stage.targetOrbitYaw -= dx * 0.0065;
      stage.targetOrbitPitch = Math.max(
        -0.38,
        Math.min(0.42, stage.targetOrbitPitch + dy * 0.004)
      );
      return;
    }

    if (stage.zoom > 1.18) {
      // Yaw-aware tactical map panning scaled cleanly to exponential optical magnification
      const panSpeed = 0.0028 / Math.max(1.0, stage.opticalMag);
      const cy = Math.cos(stage.orbitYaw);
      const sy = Math.sin(stage.orbitYaw);
      const worldDx = (-dx * cy + -dy * sy) * panSpeed;
      const worldDz = (dx * sy + -dy * cy) * panSpeed;

      const maxSpanX = Math.max(0.06, stage.sectorSpan[0] * 1.18);
      const maxSpanZ = Math.max(0.06, stage.sectorSpan[1] * 1.18);
      stage.targetPanXZ = [
        Math.max(-maxSpanX, Math.min(maxSpanX, stage.targetPanXZ[0] + worldDx)),
        Math.max(-maxSpanZ, Math.min(maxSpanZ, stage.targetPanXZ[1] + worldDz)),
      ];
    } else if (swipeStartX !== null) {
      const totalDx = e.clientX - swipeStartX;
      if (Math.abs(totalDx) > 72) {
        selectEvent(activeIndex + (totalDx < 0 ? 1 : -1));
        swipeStartX = e.clientX;
      }
    }
  }
});

const clearPointer = (e) => {
  activePointers.delete(e.pointerId);
  if (activePointers.size === 0) {
    dragLast = null;
    swipeStartX = null;
  }
};
window.addEventListener("pointerup", clearPointer);
window.addEventListener("pointercancel", clearPointer);

window.addEventListener("resize", () => stage.resize());

// Live Cartographic Scale Bar & LOD Readout Updater
const SCALE_STEPS_KM = [1000, 500, 250, 100, 50, 25, 10, 5];

function updateZoomAndScaleHUD() {
  const z = stage.zoom;
  const opt = stage.opticalMag || 1.0;
  if (zoomReadout) zoomReadout.textContent = opt >= 9.95 ? `${Math.round(opt)}×` : `${opt.toFixed(1)}×`;

  let tier = "WORLD";
  let hint = "SCROLL TO ZOOM · DRAG TO MOVE · RIGHT-DRAG TO TURN";
  if (z >= 3.2) {
    tier = "BATTLEFIELD";
    hint = "CLICK A SITE TO READ ABOUT IT · DRAG TO MOVE";
  } else if (z >= 1.75) {
    tier = "REGION";
    hint = "KEEP ZOOMING TO REACH THE BATTLEFIELD SITES";
  }
  if (zoomLodBadge) zoomLodBadge.textContent = tier;
  if (scaleLodHint) scaleLodHint.textContent = hint;
  if (sectorStrip) {
    sectorStrip.hidden = !(z >= 1.85 && subPinItems.length > 0);
  }
  if (compassNeedle) {
    const deg = (stage.orbitYaw * 180) / Math.PI;
    compassNeedle.style.transform = `rotate(${deg.toFixed(1)}deg)`;
  }

  const ev = filteredEvents[activeIndex];
  if (!ev || !scaleLabel || !scaleBracket) return;

  // Measure screen-pixel distance of 1 degree of longitude at the active battle coordinate
  const latRad = (ev.latLon[0] * Math.PI) / 180;
  const kmPerDegLon = Math.max(25, 111.32 * Math.cos(latRad));
  const worldPerDegLon = 4.8 / 180; // 0.02667 world units per degree

  const p0 = stage.projectWorldToScreen([
    stage.beaconPos[0] + stage.panXZ[0],
    -0.91,
    stage.beaconPos[1] + stage.panXZ[1],
  ]);
  const p1 = stage.projectWorldToScreen([
    stage.beaconPos[0] + stage.panXZ[0] + worldPerDegLon,
    -0.91,
    stage.beaconPos[1] + stage.panXZ[1],
  ]);

  const pxPerDeg = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  if (pxPerDeg < 0.5) return;
  const pxPerKm = pxPerDeg / kmPerDegLon;

  let chosenKm = 500;
  let chosenPx = 84;
  for (const stepKm of SCALE_STEPS_KM) {
    const px = stepKm * pxPerKm;
    if (px >= 48 && px <= 145) {
      chosenKm = stepKm;
      chosenPx = px;
      break;
    }
  }
  scaleLabel.textContent = `${chosenKm.toLocaleString()} KM`;
  scaleBracket.style.width = `${Math.round(Math.max(42, Math.min(150, chosenPx)))}px`;
}

// Collision-Free Screen-Space Map Pins, Tactical Sub-Sector Pins & SVG Targeting Tether
function updateStageProjections() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const isDesktop = vw > 900;
  const z = stage.zoom;

  const plateRect =
    plateEl && !stage.plateCollapsed ? plateEl.getBoundingClientRect() : null;

  const placedBoxes = [];
  if (plateRect) {
    placedBoxes.push({
      x0: plateRect.left - 22,
      y0: plateRect.top - 16,
      x1: plateRect.right + 22,
      y1: plateRect.bottom + 16,
    });
  }
  // Reserve right-edge Zoom HUD, Sector Flyover Strip & Recon Card so pins never overlap HUD controls
  placedBoxes.push({ x0: vw - 66, y0: vh * 0.25, x1: vw, y1: vh * 0.78 });
  if (sectorStrip && !sectorStrip.hidden) {
    const ss = sectorStrip.getBoundingClientRect();
    placedBoxes.push({ x0: ss.left - 10, y0: ss.top - 10, x1: ss.right + 10, y1: ss.bottom + 10 });
  }
  if (reconCard && !reconCard.hidden) {
    const rc = reconCard.getBoundingClientRect();
    placedBoxes.push({ x0: rc.left - 12, y0: rc.top - 12, x1: rc.right + 12, y1: rc.bottom + 12 });
  }

  const testAndPlace = (candidate, allowMobileOverlapPlate = false) => {
    for (let b = 0; b < placedBoxes.length; b++) {
      if (allowMobileOverlapPlate && !isDesktop && b === 0) continue;
      const other = placedBoxes[b];
      if (
        candidate.x0 < other.x1 &&
        candidate.x1 > other.x0 &&
        candidate.y0 < other.y1 &&
        candidate.y1 > other.y0
      ) {
        return false;
      }
    }
    placedBoxes.push(candidate);
    return true;
  };

  // 1. Tactical Sub-Sector Micro-Pins (LOD 2+ & LOD 3: take priority when zoomed >= 1.55x!)
  const subFade = Math.min(1.0, Math.max(0.0, (z - 1.52) / 0.55));
  if (subFade > 0.01 && subPinItems.length > 0) {
    // Prioritize selected sub-pin first
    const subOrder = [];
    if (selectedSubPinIdx >= 0) subOrder.push(selectedSubPinIdx);
    for (let i = 0; i < subPinItems.length; i++) {
      if (i !== selectedSubPinIdx) subOrder.push(i);
    }

    for (const idx of subOrder) {
      const item = subPinItems[idx];
      if (!item) continue;
      const wrappedX =
        item.worldXZ[0] + Math.round((stage.beaconPos[0] - item.worldXZ[0]) / 9.6) * 9.6;
      const proj = stage.projectWorldToScreen([wrappedX, -0.905, item.worldXZ[1]]);

      if (!proj.visible || proj.y < 76 || proj.y > vh - 92 || proj.x < 44 || proj.x > vw - 68) {
        item.node.style.opacity = "0";
        item.node.style.pointerEvents = "none";
        continue;
      }

      const yNudge = (item.ySlot || 0) * 22;
      const cand = item.isWest
        ? {
            x0: proj.x - 154,
            y0: proj.y + yNudge - 21,
            x1: proj.x + 8,
            y1: proj.y + yNudge + 21,
          }
        : {
            x0: proj.x - 8,
            y0: proj.y + yNudge - 21,
            x1: proj.x + 154,
            y1: proj.y + yNudge + 21,
          };

      if (!testAndPlace(cand, idx === selectedSubPinIdx)) {
        item.node.style.opacity = "0";
        item.node.style.pointerEvents = "none";
        continue;
      }

      item.node.style.opacity = subFade.toFixed(2);
      item.node.style.pointerEvents = "auto";
      const anchorX = item.isWest ? "calc(-100% + 6px)" : "-6px";
      item.node.style.transform = `translate3d(${proj.x.toFixed(1)}px, ${(
        proj.y + yNudge
      ).toFixed(1)}px, 0) translate(${anchorX}, -50%)`;
    }
  } else {
    for (const item of subPinItems) {
      item.node.style.opacity = "0";
      item.node.style.pointerEvents = "none";
    }
  }

  // 2. Macro Theater City Pins (ALL macro city pins cleanly fade out once zoomed >= 2.1x so sub-sector pins own the tactical battlefield!)
  const macroFade = 1.0 - Math.min(1.0, Math.max(0.0, (z - 1.75) / 0.55));
  const order = [activeIndex];
  for (let i = 0; i < filteredEvents.length; i++) {
    if (i !== activeIndex) order.push(i);
  }

  for (const i of order) {
    const ev = filteredEvents[i];
    const pin = pinNodes[i];
    if (!pin || !ev) continue;

    if (macroFade < 0.03) {
      pin.style.opacity = "0";
      pin.style.pointerEvents = "none";
      continue;
    }

    const wrappedX =
      ev.mapPos[0] + Math.round((stage.beaconPos[0] - ev.mapPos[0]) / 9.6) * 9.6;
    const proj = stage.projectWorldToScreen([wrappedX, -0.87, ev.mapPos[1]]);
    const isAct = i === activeIndex;

    if (!proj.visible || proj.y < 78 || proj.y > vh - 92 || proj.x < 48 || proj.x > vw - 68) {
      pin.style.opacity = "0";
      pin.style.pointerEvents = "none";
      continue;
    }

    const halfW = isAct ? 58 : 50;
    const halfH = isAct ? 22 : 15;
    const boxY = isAct ? proj.y + 24 : proj.y;
    const candidate = {
      x0: proj.x - halfW,
      y0: boxY - halfH,
      x1: proj.x + halfW,
      y1: boxY + halfH,
    };

    if (!testAndPlace(candidate, isAct)) {
      pin.style.opacity = "0";
      pin.style.pointerEvents = "none";
      continue;
    }

    const distFade = Math.max(0.32, Math.min(1, 3.6 / Math.max(1.2, proj.depth)));
    const alpha = (isAct ? 1 : distFade * 0.76) * macroFade;
    pin.style.opacity = alpha.toFixed(2);
    pin.style.pointerEvents = alpha > 0.1 ? "auto" : "none";
    pin.style.transform = `translate3d(${proj.x.toFixed(1)}px, ${proj.y.toFixed(1)}px, 0) translate(-50%, -50%)`;
  }

  // 3. Precision Architectural SVG Callout Tether (Editorial Plate -> Active 3D Monument)
  if (tetherSvg) {
    tetherSvg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
  }

  const beaconScreen = stage.projectWorldToScreen([
    stage.beaconPos[0],
    -0.905,
    stage.beaconPos[1],
  ]);

  const modalOpen = dossierDialog.open || (ledgerDialog && ledgerDialog.open);
  if (plateRect && beaconScreen.visible && !modalOpen) {
    let startX, startY, dPath;
    const endX = beaconScreen.x;
    const endY = beaconScreen.y;

    if (isDesktop) {
      startX = plateRect.right;
      startY = Math.min(plateRect.bottom - 44, Math.max(plateRect.top + 80, endY - 48));
      const elbowX = startX + Math.max(36, (endX - startX) * 0.42);
      dPath = `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${elbowX.toFixed(
        1
      )} ${startY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`;
    } else {
      startX = plateRect.left + plateRect.width * 0.5;
      startY = plateRect.bottom;
      const midY = startY + (endY - startY) * 0.5;
      dPath = `M ${startX.toFixed(1)} ${startY.toFixed(1)} L ${startX.toFixed(
        1
      )} ${midY.toFixed(1)} L ${endX.toFixed(1)} ${endY.toFixed(1)}`;
    }

    tetherPath.setAttribute("d", dPath);
    tetherCardDot.setAttribute("cx", startX.toFixed(1));
    tetherCardDot.setAttribute("cy", startY.toFixed(1));
    tetherMapReticle.setAttribute(
      "transform",
      `translate(${endX.toFixed(1)}, ${endY.toFixed(1)})`
    );
    tetherPath.style.opacity = "1";
    tetherCardDot.style.opacity = "1";
    tetherMapReticle.style.opacity = "1";
  } else {
    tetherPath.style.opacity = "0";
    tetherCardDot.style.opacity = "0";
    tetherMapReticle.style.opacity = "0";
  }
}

// Main 60fps Loop
let lastTime = -1;
let fpsFrames = 0;
let fpsAccum = 0;

function tick(now) {
  const rawDt = lastTime < 0 ? 0.016 : (now - lastTime) / 1000;
  const dt = rawDt > 0 ? Math.min(0.05, rawDt) : 0.016;
  lastTime = now;
  const elapsedSec = Math.max(0, now / 1000);

  const pLerp = 1.0 - Math.exp(-dt * 4.8);
  mouseOffset[0] += (targetMouseOffset[0] - mouseOffset[0]) * pLerp;
  mouseOffset[1] += (targetMouseOffset[1] - mouseOffset[1]) * pLerp;

  if (isTourPlaying && !dossierDialog.open && !(ledgerDialog && ledgerDialog.open)) {
    tourTimer += dt;
    if (tourTimer >= 6.0) {
      tourTimer = 0;
      selectEvent((activeIndex + 1) % filteredEvents.length);
    }
  }

  const ev = filteredEvents[activeIndex];
  if (ev) {
    const meta = THEATER_META[ev.theater] || THEATER_META.global;
    stage.setTargetState({
      beaconPos: ev.mapPos,
      accentRgb: meta.colorRgb,
      camOffset: mouseOffset,
    });
  }

  stage.step(dt, elapsedSec);
  updateStageProjections();
  updateZoomAndScaleHUD();

  fpsFrames++;
  fpsAccum += dt;
  if (fpsAccum >= 0.6) {
    const fps = Math.round(fpsFrames / fpsAccum);
    adaptQuality(fps, elapsedSec);
    fpsFrames = 0;
    fpsAccum = 0;
  }

  requestAnimationFrame(tick);
}

// Lower the render resolution step by step when the frame rate is low, and raise it again when there is headroom.
let qualityCooldownUntil = 4;
function adaptQuality(fps, nowSec) {
  if (document.hidden || nowSec < qualityCooldownUntil) return;
  const current = stage.qualityScale || 1;
  let next = current;
  if (fps < 28 && current > 0.5) next = Math.max(0.5, current * 0.8);
  else if (fps > 52 && current < 1) next = Math.min(1, current * 1.12);
  if (next !== current) {
    stage.qualityScale = next;
    stage.resize();
    qualityCooldownUntil = nowSec + 2.5;
  }
}

buildTimeline();
requestAnimationFrame(tick);
