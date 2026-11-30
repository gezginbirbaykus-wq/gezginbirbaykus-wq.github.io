/**
 * harita-srb.js — Sırbistan Leaflet haritası
 *
 * Kullanım: import { haritaSrbYukle } from './harita-srb.js';
 * Dışarıdan bağımlılık: window.L (Leaflet global)
 *
 * Clean Architecture: direkt Container kullanır
 */
import { getContainer } from './infrastructure/DIContainer.js';

const container = getContainer();

const RENK = { 5: '#1a7a3a', 4: '#4CAF50', 3: '#8BC34A', 2: '#FFC107', 1: '#FF7043', 0: '#ffffff' };
function srbPuanRenk(p)             { return RENK[p] ?? RENK[0]; }
function srbFillColor(p, kayitli)   { return p > 0 ? srbPuanRenk(p) : kayitli ? '#ffffff' : '#d8d4ce'; }
function srbFillOpacity(p, kayitli) { return p > 0 ? 0.85 : kayitli ? 0.9 : 0.55; }

export async function haritaSrbYukle() {
  const yukleEl = document.getElementById('srb-yukle');
  const srbEl   = document.getElementById('srb-leaflet');
  if (!yukleEl || !srbEl) return;

  try {
    const [eslesmeEntities, opstineGeo, okruziGeo] = await Promise.all([
      container.harita.get().execute('SRB'),
      fetch('./assets/srbija-opstine.geojson').then(r => { if (!r.ok) throw new Error(`srbija-opstine.geojson fetch failed: ${r.status}`); return r.json(); }),
      fetch('./assets/srbija-okruzi.geojson').then(r => { if (!r.ok) throw new Error(`srbija-okruzi.geojson fetch failed: ${r.status}`); return r.json(); }),
    ]);

    // Eşleşme verileri: svgId → { puan, topoAd, topoOkrug }
    const srbEslesme  = {};
    const srbTopoAd   = {};
    const srbTopoOkrug = {};

    eslesmeEntities.forEach(e => {
      if (e.svgId == null) return;
      srbEslesme[e.svgId]    = e.puan ?? 0;
      srbTopoAd[e.svgId]     = e.topoAd    || '';
      srbTopoOkrug[e.svgId]  = e.topoOkrug || '';
    });

    // İstatistik
    const sayilar = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const TOPLAM  = opstineGeo.features.length;
    Object.values(srbEslesme).forEach(p => { sayilar[p] = (sayilar[p] || 0) + 1; });

    const toplamPuan = Object.entries(sayilar).reduce((a, [p, s]) => a + parseInt(p) * s, 0);
    const oran       = (toplamPuan / (5 * TOPLAM) * 100).toFixed(1);

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const bar = (id, w)   => { const el = document.getElementById(id); if (el) el.style.width = w; };

    set('srb-progress-yuzde', oran + '%');
    set('srb-progress-metin',
      `${sayilar[5]} her yer · ${sayilar[4]} çok · ${sayilar[3]} orta · ${sayilar[2]} az · ${sayilar[1]} yoldan`,
    );
    bar('srb-bar-p5', (sayilar[5] / TOPLAM * 100).toFixed(2) + '%');
    bar('srb-bar-p4', (sayilar[4] / TOPLAM * 100).toFixed(2) + '%');
    bar('srb-bar-p3', (sayilar[3] / TOPLAM * 100).toFixed(2) + '%');
    bar('srb-bar-p2', (sayilar[2] / TOPLAM * 100).toFixed(2) + '%');
    bar('srb-bar-p1', (sayilar[1] / TOPLAM * 100).toFixed(2) + '%');

    // Harita render
    yukleEl.style.display  = 'none';
    srbEl.style.display    = '';
    srbEl.style.background = '#e8f0f5';

    const L         = window.L;
    const srbHarita = L.map('srb-leaflet', {
      zoomControl:        true,
      scrollWheelZoom:    true,
      attributionControl: false,
      zoomSnap:           0.25,
      center:             [44.0, 21.0],
      zoom:               6.5,
      minZoom:            6,
      maxZoom:            11,
      maxBounds:          [[41.5, 17.5], [46.5, 24.5]],
      maxBoundsViscosity: 0.85,
    });
    window._srbHarita = srbHarita;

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

    const srbTooltip = document.getElementById('srb-tooltip');

    // Scroll veya harita dışına çıkınca tooltip'i gizle
    const srbTooltipGizle = () => { if (srbTooltip) srbTooltip.style.display = 'none'; };
    window.addEventListener('scroll', srbTooltipGizle, { passive: true });
    srbEl.addEventListener('mouseleave', srbTooltipGizle);

    const opstineKatman = L.geoJSON(opstineGeo, {
      style: (feature) => {
        const idx     = String(opstineGeo.features.indexOf(feature));
        const puan    = srbEslesme[idx] ?? 0;
        const kayitli = srbEslesme[idx] !== undefined;
        return {
          fillColor:   srbFillColor(puan, kayitli),
          fillOpacity: srbFillOpacity(puan, kayitli),
          color:       '#b8a898',
          weight:      0.5,
          opacity:     1,
        };
      },
      onEachFeature: (feature, layer) => {
        const idx     = String(opstineGeo.features.indexOf(feature));
        const puan    = srbEslesme[idx] ?? 0;
        const kayitli = srbEslesme[idx] !== undefined;
        const ad      = srbTopoAd[idx]    || feature.properties?.NAME_2 || '';
        const okrug   = srbTopoOkrug[idx] || feature.properties?.NAME_1 || '';

        layer.on({
          mouseover(e) {
            e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#7a5540' });
            e.target.bringToFront();
            if (ad && srbTooltip) {
              srbTooltip.innerHTML =
                `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${srbFillColor(puan, kayitli)};margin-right:6px;vertical-align:middle;border:1px solid rgba(0,0,0,0.2);"></span>` +
                `${ad}` +
                `<span style="display:block;font-size:0.71rem;color:#9B6240;font-weight:400;">${okrug}</span>`;
              srbTooltip.style.display = 'block';
            }
          },
          mouseout(e) {
            opstineKatman.resetStyle(e.target);
            if (srbTooltip) srbTooltip.style.display = 'none';
          },
          mousemove(e) {
            if (srbTooltip) {
              srbTooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
              srbTooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
            }
          },
        });
      },
    }).addTo(srbHarita);

    // Okrug sınırları (üste)
    const okrugKatman = L.geoJSON(okruziGeo, {
      style: () => ({
        fillColor: 'transparent', fillOpacity: 0,
        color: '#6b4423', weight: 2, opacity: 1,
      }),
      interactive: false,
    }).addTo(srbHarita);

    okrugKatman.bringToFront();
    srbHarita.on('zoomend moveend', () => okrugKatman.bringToFront());
    srbHarita.invalidateSize();
    setTimeout(() => {
      srbHarita.invalidateSize();
      srbHarita.setView([44.0, 21.0], 6.5);
    }, 400);

  } catch (err) {
    console.error('Sırbistan harita hatası:', err);
    if (yukleEl) {
      yukleEl.innerHTML =
        `<div style="text-align:center;padding:40px;color:var(--text-faint);">🦉 Harita yüklenemedi: ${err.message}</div>`;
      yukleEl.style.display = '';
    }
  }
}
