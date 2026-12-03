/**
 * admin/ui-harita-srb.js — Sırbistan admin harita editörü
 * Clean Architecture: direkt Container kullanır
 *
 * Dışarıdan bağımlılık: window.L (Leaflet)
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { normalizeAd } from './utils.js';

const container = getContainer();

const RENK     = { 5: '#1a7a3a', 4: '#4CAF50', 3: '#8BC34A', 2: '#FFC107', 1: '#FF7043', 0: '#ffffff' };
const srbRenk  = p => RENK[p] ?? RENK[0];
const srbFill  = (p, k) => (p > 0 ? srbRenk(p) : k ? '#ffffff' : '#d8d4ce');
const srbOpak  = (p, k) => (p > 0 ? 0.85 : k ? 0.9 : 0.55);

// Modül seviyesinde instance — çift init'i engeller
let _srbHaritaInstance = null;

export async function adminSrbHaritaYukle() {
  if (_srbHaritaInstance) {
    _srbHaritaInstance.invalidateSize();
    return;
  }
  const yukleEl = document.getElementById('srb-admin-yukle');
  const srbEl   = document.getElementById('srb-admin-harita');
  if (!yukleEl || !srbEl) return;

  try {
    const [eslesmeEntities, opstineGeo, okruziGeo] = await Promise.all([
      container.harita.get().execute('SRB'),
      fetch('./assets/srbija-opstine.geojson').then(r => r.json()),
      fetch('./assets/srbija-okruzi.geojson').then(r => r.json()),
    ]);

    // ── Veri yapıları ─────────────────────────────────────────────────────
    const srbEslesme  = {};  // svgId → puan
    const srbTopoAd   = {};  // svgId → topoAd
    const srbTopoOkrug = {}; // svgId → topoOkrug
    const srbDocIdMap = {};  // svgId → Firestore doc id

    eslesmeEntities.forEach(e => {
      if (e.svgId == null) return;
      const k = String(e.svgId);
      srbEslesme[k]    = e.puan ?? 0;
      srbTopoAd[k]     = e.topoAd    || '';
      srbTopoOkrug[k]  = e.topoOkrug || '';
      srbDocIdMap[k]   = e.docId;
    });

    // ── Harita render ─────────────────────────────────────────────────────
    yukleEl.style.display  = 'none';
    srbEl.style.visibility = 'visible';

    const L         = window.L;
    const srbHarita = L.map('srb-admin-harita', {
      zoomControl: true, scrollWheelZoom: true, attributionControl: false,
      zoomSnap: 0.25, center: [44.0, 21.0], zoom: 6.5,
      minZoom: 6, maxZoom: 11,
      maxBounds: [[41.5, 17.5], [46.5, 24.5]], maxBoundsViscosity: 0.85,
    });
    _srbHaritaInstance = srbHarita;

    // Reset butonu
    const SrbReset = L.Control.extend({
      options: { position: 'topleft' },
      onAdd() {
        const btn = L.DomUtil.create('button', 'leaflet-bar leaflet-control');
        btn.innerHTML = '⌂'; btn.title = "Sırbistan'a dön";
        btn.style.cssText = 'width:30px;height:30px;font-size:1rem;cursor:pointer;background:white;border:none;display:flex;align-items:center;justify-content:center;';
        L.DomEvent.on(btn, 'click', L.DomEvent.stopPropagation);
        L.DomEvent.on(btn, 'click', L.DomEvent.preventDefault);
        L.DomEvent.on(btn, 'click', () => srbHarita.setView([44.0, 21.0], 6.5));
        return btn;
      },
    });
    new SrbReset().addTo(srbHarita);

    // Tooltip
    let tooltip = document.getElementById('srb-admin-harita-tooltip');
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.id = 'srb-admin-harita-tooltip';
      tooltip.style.cssText = 'position:fixed;background:rgba(255,255,255,0.97);border:1px solid #DEB898;border-radius:10px;padding:7px 13px;font-size:0.82rem;font-weight:700;color:#2A1F16;box-shadow:0 4px 16px rgba(0,0,0,0.12);pointer-events:none;z-index:9999;display:none;white-space:nowrap;';
      document.body.appendChild(tooltip);
    }
    tooltip.style.display = 'none';

    // O(1) lookup için Map
    const featureIdxMap = new Map(opstineGeo.features.map((f, i) => [f, String(i)]));

    let seciliLayer = null;
    let seciliIdx   = null;

    // ── GeoJSON katmanı ───────────────────────────────────────────────────
    const opstineKatman = L.geoJSON(opstineGeo, {
      style: feature => {
        const idx = featureIdxMap.get(feature);
        const p   = srbEslesme[idx] ?? 0;
        const k   = srbEslesme[idx] !== undefined;
        return { fillColor: srbFill(p, k), fillOpacity: srbOpak(p, k), color: '#b8a898', weight: 0.5, opacity: 1 };
      },
      onEachFeature: (feature, layer) => {
        const idx = featureIdxMap.get(feature);

        layer.on({
          mouseover(e) {
            if (layer !== seciliLayer) e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#9B6240' });
            e.target.bringToFront();
            const p     = srbEslesme[idx] ?? 0;
            const k     = srbEslesme[idx] !== undefined;
            const ad    = srbTopoAd[idx]    || feature.properties?.NAME_2 || '';
            const okrug = srbTopoOkrug[idx] || feature.properties?.NAME_1 || '';
            if (ad) {
              tooltip.innerHTML = '';
              const dot = document.createElement('span');
              dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:50%;background:${srbFill(p,k)};margin-right:6px;vertical-align:middle;border:1px solid #ccc;`;
              const adEl = document.createTextNode(ad);
              const okrugEl = document.createElement('span');
              okrugEl.style.cssText = 'display:block;font-size:0.71rem;color:#9B6240;font-weight:400;';
              okrugEl.textContent = okrug;
              tooltip.appendChild(dot);
              tooltip.appendChild(adEl);
              tooltip.appendChild(okrugEl);
              tooltip.style.display = 'block';
            }
          },
          mouseout(e) {
            if (layer !== seciliLayer) opstineKatman.resetStyle(e.target);
            tooltip.style.display = 'none';
          },
          mousemove(e) {
            tooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
            tooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
          },
          click() {
            if (seciliLayer) opstineKatman.resetStyle(seciliLayer);
            seciliLayer = layer;
            seciliIdx   = idx;
            layer.setStyle({ weight: 2.5, color: '#9B6240', fillOpacity: 0.95 });

            const mevcutAd    = srbTopoAd[idx]    || feature.properties?.NAME_2 || '';
            const mevcutOkrug = srbTopoOkrug[idx] || feature.properties?.NAME_1 || '';
            const mevcutPuan  = srbEslesme[idx]   ?? 0;
            const okrugDoldur = mevcutOkrug || _yakinOkrugTahmini(idx, opstineGeo, srbTopoOkrug);

            document.getElementById('srb-topo-ad-input').value    = mevcutAd;
            document.getElementById('srb-topo-okrug-input').value = okrugDoldur;
            document.getElementById('srb-puan-select').value      = mevcutPuan;
            document.getElementById('srb-secim-panel').style.display = '';
            document.getElementById('srb-kaydet-alert').innerHTML  = '';
            document.getElementById('srb-feature-idx').textContent = `#${idx}`;
          },
        });
      },
    }).addTo(srbHarita);

    // Okrug sınırları
    const okrugKatman = L.geoJSON(okruziGeo, {
      style: () => ({ fillColor: 'transparent', fillOpacity: 0, color: '#6b4423', weight: 2, opacity: 1 }),
      interactive: false,
    }).addTo(srbHarita);
    okrugKatman.bringToFront();
    srbHarita.on('zoomend moveend', () => okrugKatman.bringToFront());
    srbHarita.invalidateSize();
    setTimeout(() => { srbHarita.invalidateSize(); srbHarita.setView([44.0, 21.0], 6.5); }, 400);

    // ── Kaydet butonu ─────────────────────────────────────────────────────
    document.getElementById('srb-kaydet-btn').onclick = async () => {
      const puan      = parseInt(document.getElementById('srb-puan-select').value);
      const topoAd    = document.getElementById('srb-topo-ad-input').value.trim();
      const topoOkrug = document.getElementById('srb-topo-okrug-input').value.trim();
      const alertEl   = document.getElementById('srb-kaydet-alert');

      if (!topoAd) { alertEl.innerHTML = '<div class="alert alert-error">Lütfen belediye adını yaz.</div>'; return; }

      const btn = document.getElementById('srb-kaydet-btn');
      btn.disabled = true; btn.textContent = 'Kaydediliyor...';
      try {
        const kayitData = { svgId: seciliIdx, topoAd, topoOkrug, puan, ulke: 'SRB' };
        const yeniDocId = await container.harita.save().execute(srbDocIdMap[seciliIdx] ?? null, kayitData);
        srbDocIdMap[seciliIdx] = yeniDocId;

        // Yerel cache güncelle
        srbEslesme[seciliIdx]    = puan;
        srbTopoAd[seciliIdx]     = topoAd;
        srbTopoOkrug[seciliIdx]  = topoOkrug;

        if (seciliLayer) {
          seciliLayer.setStyle({ fillColor: srbFill(puan, true), fillOpacity: srbOpak(puan, true), color: '#b8a898', weight: 0.5 });
          seciliLayer = null;
        }
        alertEl.innerHTML = '<div class="alert alert-success">✅ Kaydedildi!</div>';
      } catch (err) {
        alertEl.innerHTML = `<div class="alert alert-error">Hata: ${err.message}</div>`;
      } finally {
        btn.disabled = false; btn.textContent = 'Kaydet';
      }
    };

    document.getElementById('srb-iptal-btn').onclick = () => {
      if (seciliLayer) { opstineKatman.resetStyle(seciliLayer); seciliLayer = null; }
      document.getElementById('srb-secim-panel').style.display = 'none';
    };

  } catch (err) {
    console.error('SRB admin harita hatası:', err);
    if (yukleEl) {
      yukleEl.innerHTML = `<div class="empty-state"><p>Harita yüklenemedi: ${err.message}</p></div>`;
      yukleEl.style.display = '';
    }
  }
}

function _yakinOkrugTahmini(idx, geo, topoOkrugMap) {
  const feat = geo.features[parseInt(idx)];
  if (!feat) return '';
  const coords = feat.geometry.type === 'Polygon'
    ? feat.geometry.coordinates[0]
    : feat.geometry.coordinates[0][0];
  const cLon = coords.reduce((a, b) => a + b[0], 0) / coords.length;
  const cLat = coords.reduce((a, b) => a + b[1], 0) / coords.length;
  let minDist = Infinity, bulunan = '';
  geo.features.forEach((f, fi) => {
    const fOkrug = topoOkrugMap[String(fi)] || f.properties?.NAME_1 || '';
    if (!fOkrug) return;
    const rc   = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
    const fLon = rc.reduce((a, b) => a + b[0], 0) / rc.length;
    const fLat = rc.reduce((a, b) => a + b[1], 0) / rc.length;
    const d    = (cLon - fLon) ** 2 + (cLat - fLat) ** 2;
    if (d < minDist) { minDist = d; bulunan = fOkrug; }
  });
  return bulunan;
}
