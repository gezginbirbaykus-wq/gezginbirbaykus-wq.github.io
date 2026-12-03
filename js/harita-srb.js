/**
 * harita-srb.js — Sırbistan Leaflet haritası
 * Optimize: indexOf kaldırıldı, Map ile O(1) lookup, preferCanvas, tekli listener
 */
import { getContainer } from './infrastructure/DIContainer.js';

const container = getContainer();
let _yuklendi = false;

const RENK = { 5: '#1a7a3a', 4: '#4CAF50', 3: '#8BC34A', 2: '#FFC107', 1: '#FF7043', 0: '#d8d4ce' };
const srbPuanRenk   = p => RENK[p] ?? RENK[0];
const srbFillColor  = p => p > 0 ? srbPuanRenk(p) : '#d8d4ce';
const srbFillOpak   = p => p > 0 ? 0.85 : 0.55;

export async function haritaSrbYukle() {
  if (_yuklendi) {
    if (window._srbHarita) window._srbHarita.invalidateSize();
    return;
  }
  _yuklendi = true;

  const yukleEl = document.getElementById('srb-yukle');
  const srbEl   = document.getElementById('srb-leaflet');
  if (!yukleEl || !srbEl) return;

  try {
    const [eslesmeEntities, opstineGeo, okruziGeo] = await Promise.all([
      container.harita.get().execute('SRB'),
      fetch('./assets/srbija-opstine.geojson').then(r => { if (!r.ok) throw new Error(`srbija-opstine: ${r.status}`); return r.json(); }),
      fetch('./assets/srbija-okruzi.geojson').then(r => { if (!r.ok) throw new Error(`srbija-okruzi: ${r.status}`); return r.json(); }),
    ]);

    // svgId → { puan, topoAd, topoOkrug }
    const srbEslesme  = {};
    const srbTopoAd   = {};
    const srbTopoOkrug = {};
    eslesmeEntities.forEach(e => {
      if (e.svgId == null) return;
      srbEslesme[e.svgId]   = e.puan ?? 0;
      srbTopoAd[e.svgId]    = e.topoAd    || '';
      srbTopoOkrug[e.svgId] = e.topoOkrug || '';
    });

    // O(1) lookup için feature → index Map
    const featureIdxMap = new Map(opstineGeo.features.map((f, i) => [f, String(i)]));

    // İstatistik
    const sayilar = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const TOPLAM  = opstineGeo.features.length;
    Object.values(srbEslesme).forEach(p => { sayilar[p] = (sayilar[p] || 0) + 1; });

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const bar = (id, w)   => { const el = document.getElementById(id); if (el) el.style.width = w; };
    const toplamPuan = Object.entries(sayilar).reduce((a, [p, s]) => a + parseInt(p) * s, 0);
    set('srb-progress-yuzde', (toplamPuan / (5 * TOPLAM) * 100).toFixed(1) + '%');
    set('srb-progress-metin', `${sayilar[5]} her yer · ${sayilar[4]} çok · ${sayilar[3]} orta · ${sayilar[2]} az · ${sayilar[1]} yoldan`);
    bar('srb-bar-p5', (sayilar[5]/TOPLAM*100).toFixed(2)+'%'); bar('srb-bar-p4', (sayilar[4]/TOPLAM*100).toFixed(2)+'%');
    bar('srb-bar-p3', (sayilar[3]/TOPLAM*100).toFixed(2)+'%'); bar('srb-bar-p2', (sayilar[2]/TOPLAM*100).toFixed(2)+'%');
    bar('srb-bar-p1', (sayilar[1]/TOPLAM*100).toFixed(2)+'%');

    yukleEl.style.display  = 'none';
    srbEl.style.display    = '';
    srbEl.style.background = '#e8f0f5';

    const L         = window.L;
    const srbHarita = L.map('srb-leaflet', {
      zoomControl: true, scrollWheelZoom: true, attributionControl: false,
      zoomSnap: 0.25, center: [44.0, 21.0], zoom: 6.5,
      minZoom: 6, maxZoom: 11,
      maxBounds: [[41.5, 17.5], [46.5, 24.5]], maxBoundsViscosity: 0.85,
      preferCanvas: true,
    });
    window._srbHarita = srbHarita;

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

    const srbTooltip = document.getElementById('srb-tooltip');

    // Tooltip pozisyonu harita seviyesinde — tek listener
    srbHarita.on('mousemove', e => {
      if (srbTooltip && srbTooltip.style.display !== 'none') {
        srbTooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
        srbTooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
      }
    });

    const tooltipGizle = () => { if (srbTooltip) srbTooltip.style.display = 'none'; };
    const scrollHandler = () => tooltipGizle();
    window.addEventListener('scroll', scrollHandler, { passive: true });
    srbEl.addEventListener('mouseleave', tooltipGizle);
    window.addEventListener('pagehide', () => window.removeEventListener('scroll', scrollHandler));

    const opstineKatman = L.geoJSON(opstineGeo, {
      style: (feature) => {
        const idx  = featureIdxMap.get(feature);
        const puan = srbEslesme[idx] ?? 0;
        return { fillColor: srbFillColor(puan), fillOpacity: srbFillOpak(puan), color: '#b8a898', weight: 0.5, opacity: 1 };
      },
      onEachFeature: (feature, layer) => {
        const idx  = featureIdxMap.get(feature);
        const puan = srbEslesme[idx] ?? 0;
        const ad   = srbTopoAd[idx]    || feature.properties?.NAME_2 || '';
        const okrug = srbTopoOkrug[idx] || feature.properties?.NAME_1 || '';

        layer.on('mouseover', e => {
          e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#7a5540' });
          if (ad && srbTooltip) {
            srbTooltip.innerHTML = '';
            const dot = document.createElement('span');
            dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:50%;background:${srbFillColor(puan)};margin-right:6px;vertical-align:middle;border:1px solid rgba(0,0,0,0.2);`;
            const adEl = document.createTextNode(ad);
            const okrugEl = document.createElement('span');
            okrugEl.style.cssText = 'display:block;font-size:0.71rem;color:#9B6240;font-weight:400;';
            okrugEl.textContent = okrug;
            srbTooltip.appendChild(dot);
            srbTooltip.appendChild(adEl);
            srbTooltip.appendChild(okrugEl);
            srbTooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
            srbTooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
            srbTooltip.style.display = 'block';
          }
        });

        layer.on('mouseout', e => {
          opstineKatman.resetStyle(e.target);
          if (srbTooltip) srbTooltip.style.display = 'none';
        });
      },
    }).addTo(srbHarita);

    L.geoJSON(okruziGeo, {
      style: () => ({ fillColor: 'transparent', fillOpacity: 0, color: '#6b4423', weight: 2, opacity: 1 }),
      interactive: false,
    }).addTo(srbHarita);

    srbHarita.invalidateSize();
    setTimeout(() => { srbHarita.invalidateSize(); srbHarita.setView([44.0, 21.0], 6.5); }, 400);

  } catch (err) {
    console.error('Sırbistan harita hatası:', err);
    _yuklendi = false;
    if (yukleEl) {
      yukleEl.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-faint);">🦉 Harita yüklenemedi: ${err.message}</div>`;
      yukleEl.style.display = '';
    }
  }
}
