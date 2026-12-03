/**
 * admin/ui-harita-tr.js — Türkiye admin harita editörü
 * Kaynak: haritaEslesme koleksiyonu (topoAd + topoIl + puan)
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { normalizeAd } from './utils.js';

const container = getContainer();

const RENK = { 5: '#1a7a3a', 4: '#4CAF50', 3: '#8BC34A', 2: '#FFC107', 1: '#FF7043', 0: '#d8d4ce' };
const puanRenk  = p => RENK[p] ?? RENK[0];
const fillOpak  = p => p > 0 ? 0.85 : 0.55;

let _instance = null;

export async function adminTrHaritaYukle() {
  if (_instance) { _instance.invalidateSize(); return; }

  const yukleEl  = document.getElementById('admin-harita-yukle');
  const haritaEl = document.getElementById('admin-harita');
  if (!yukleEl || !haritaEl) return;

  try {
    const [eslesmeEntities, ilceGeo, ilGeo] = await Promise.all([
      container.harita.get().execute('TR'),
      fetch('./assets/ilce.geojson?v=2').then(r => { if (!r.ok) throw new Error(`ilce.geojson: ${r.status}`); return r.json(); }),
      fetch('./assets/il.geojson?v=2').then(r => { if (!r.ok) throw new Error(`il.geojson: ${r.status}`); return r.json(); }),
    ]);

    // topoAd_topoIl → { puan, docId }
    const puanMap = {};
    eslesmeEntities.forEach(e => {
      if (!e.topoAd || !e.topoIl) return;
      const key = normalizeAd(e.topoAd) + '_' + normalizeAd(e.topoIl);
      puanMap[key] = { puan: e.puan ?? 0, docId: e.docId ?? null };
    });

    // ── Harita render ──────────────────────────────────────────────────
    yukleEl.style.display     = 'none';
    haritaEl.style.visibility = 'visible';

    const L      = window.L;
    const harita = L.map('admin-harita', {
      zoomControl: true, scrollWheelZoom: true, attributionControl: false,
      zoomSnap: 0.25, center: [39.0, 35.0], zoom: 5.5,
      minZoom: 5, maxZoom: 10,
      maxBounds: [[33.5, 22.0], [44.5, 48.0]], maxBoundsViscosity: 0.85,
      preferCanvas: true,
    });
    _instance = harita;

    const ResetCtrl = L.Control.extend({
      options: { position: 'topleft' },
      onAdd() {
        const btn = L.DomUtil.create('button', 'leaflet-bar leaflet-control');
        btn.innerHTML = '⌂'; btn.title = "Türkiye'ye dön";
        btn.style.cssText = 'width:30px;height:30px;font-size:1rem;cursor:pointer;background:white;border:none;display:flex;align-items:center;justify-content:center;';
        L.DomEvent.on(btn, 'click', L.DomEvent.stopPropagation);
        L.DomEvent.on(btn, 'click', L.DomEvent.preventDefault);
        L.DomEvent.on(btn, 'click', () => harita.setView([39.0, 35.0], 5.5));
        return btn;
      },
    });
    new ResetCtrl().addTo(harita);

    // Tooltip — HTML'deki static element kullan, DOM'a append etme
    let tooltip = document.getElementById('admin-harita-tooltip');
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.id = 'admin-harita-tooltip';
      tooltip.style.cssText = 'position:fixed;background:rgba(255,255,255,0.97);border:1px solid #DEB898;border-radius:10px;padding:7px 13px;font-size:0.82rem;font-weight:700;color:#2A1F16;box-shadow:0 4px 16px rgba(0,0,0,0.12);pointer-events:none;z-index:9999;display:none;white-space:nowrap;';
      document.body.appendChild(tooltip);
    }
    tooltip.style.display = 'none';

    harita.on('mousemove', e => {
      if (tooltip.style.display !== 'none') {
        tooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
        tooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
      }
    });

    let seciliLayer = null;
    let seciliKey   = null;
    let seciliFeat  = null;

    const ilceKatman = L.geoJSON(ilceGeo, {
      style: feature => {
        const ad   = feature.properties?.ilce_adi || '';
        const il   = feature.properties?.il_adi   || '';
        const key  = normalizeAd(ad) + '_' + normalizeAd(il);
        const puan = puanMap[key]?.puan ?? 0;
        return { fillColor: puanRenk(puan), fillOpacity: fillOpak(puan), color: '#b8a898', weight: 0.8, opacity: 1 };
      },
      onEachFeature: (feature, layer) => {
        const ad  = feature.properties?.ilce_adi || '';
        const il  = feature.properties?.il_adi   || '';
        const key = normalizeAd(ad) + '_' + normalizeAd(il);

        layer.on('mouseover', e => {
          if (layer !== seciliLayer) e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#9B6240' });
          e.target.bringToFront();
          const puan = puanMap[key]?.puan ?? 0;
          tooltip.innerHTML =
            `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${puanRenk(puan)};margin-right:6px;vertical-align:middle;"></span>${ad}` +
            (il ? `<span style="display:block;font-size:0.71rem;color:#9B6240;font-weight:400;">${il}</span>` : '');
          tooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
          tooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
          tooltip.style.display = 'block';
        });

        layer.on('mouseout', e => {
          if (layer !== seciliLayer) ilceKatman.resetStyle(e.target);
          tooltip.style.display = 'none';
        });

        layer.on('click', () => {
          if (seciliLayer) ilceKatman.resetStyle(seciliLayer);
          seciliLayer = layer;
          seciliKey   = key;
          seciliFeat  = feature;
          layer.setStyle({ weight: 2.5, color: '#9B6240', fillOpacity: 0.95 });

          const puan = puanMap[key]?.puan ?? 0;
          document.getElementById('harita-secim-panel').style.display = '';
          document.getElementById('harita-kaydet-alert').innerHTML = '';
          document.getElementById('harita-feature-idx').textContent = `${ad} / ${il}`;
          document.getElementById('harita-puan-select').value = puan;
        });
      },
    }).addTo(harita);

    L.geoJSON(ilGeo, {
      style: () => ({ fillColor: 'transparent', fillOpacity: 0, color: '#6b4423', weight: 2, opacity: 1 }),
      interactive: false,
    }).addTo(harita);

    harita.invalidateSize();
    setTimeout(() => { harita.invalidateSize(); harita.setView([39.0, 35.0], 5.5); }, 400);

    // ── Kaydet ────────────────────────────────────────────────────────────
    document.getElementById('harita-kaydet-btn').onclick = async () => {
      if (!seciliKey || !seciliFeat) return;

      const puan    = parseInt(document.getElementById('harita-puan-select').value);
      const alertEl = document.getElementById('harita-kaydet-alert');
      const btn     = document.getElementById('harita-kaydet-btn');
      btn.disabled = true; btn.textContent = 'Kaydediliyor...';

      try {
        const topoAd  = seciliFeat.properties?.ilce_adi || '';
        const topoIl  = seciliFeat.properties?.il_adi   || '';
        const docId   = puanMap[seciliKey]?.docId ?? null;

        const yeniDocId = await container.harita.save().execute(docId, {
          topoAd, topoIl, puan, ulke: 'TR'
        });

        puanMap[seciliKey] = { puan, docId: yeniDocId };

        // Haritada rengi güncelle
        ilceKatman.eachLayer(l => {
          if (!l.feature) return;
          const lKey = normalizeAd(l.feature.properties?.ilce_adi || '') + '_' + normalizeAd(l.feature.properties?.il_adi || '');
          if (lKey === seciliKey) {
            l.setStyle({ fillColor: puanRenk(puan), fillOpacity: fillOpak(puan), color: '#b8a898', weight: 0.8 });
          }
        });

        seciliLayer = null;
        alertEl.innerHTML = '<div class="alert alert-success">✅ Kaydedildi!</div>';
      } catch (err) {
        alertEl.innerHTML = `<div class="alert alert-error">Hata: ${err.message}</div>`;
      } finally {
        btn.disabled = false; btn.textContent = 'Kaydet';
      }
    };

    document.getElementById('harita-iptal-btn').onclick = () => {
      if (seciliLayer) { ilceKatman.resetStyle(seciliLayer); seciliLayer = null; }
      document.getElementById('harita-secim-panel').style.display = 'none';
    };

  } catch (err) {
    console.error('TR admin harita hatası:', err);
    if (yukleEl) {
      yukleEl.innerHTML = `<div class="empty-state"><p>Harita yüklenemedi: ${err.message}</p></div>`;
      yukleEl.style.display = '';
    }
  }
}
