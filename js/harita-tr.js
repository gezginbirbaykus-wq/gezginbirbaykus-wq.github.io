/**
 * harita-tr.js — Türkiye Leaflet haritası
 * Kaynak: haritaEslesme koleksiyonu (topoAd + topoIl + puan)
 */
import { getContainer } from './infrastructure/DIContainer.js';
import { normalizeAd } from './admin/utils.js';

const container = getContainer();
let _yuklendi = false;

function hn(ad) { return normalizeAd(ad); }

const RENK = { 5: '#1a7a3a', 4: '#4CAF50', 3: '#8BC34A', 2: '#FFC107', 1: '#FF7043', 0: '#d8d4ce' };
function puanRenk(p) { return RENK[p] ?? RENK[0]; }

export async function haritaTrYukle() {
  if (_yuklendi) {
    if (window._trHarita) window._trHarita.invalidateSize();
    return;
  }
  _yuklendi = true;

  const yukleEl  = document.getElementById('h-yukle');
  const haritaEl = document.getElementById('h-leaflet');
  if (!yukleEl || !haritaEl) return;

  try {
    const [eslesmeEntities, ilcelerEntities, illerEntities, ilceGeo, ilGeo] = await Promise.all([
      container.harita.get().execute('TR'),
      container.ilce.getAll().execute(),
      container.il.getAll().execute(),
      fetch('./assets/ilce.geojson?v=2').then(r => { if (!r.ok) throw new Error(`ilce.geojson: ${r.status}`); return r.json(); }),
      fetch('./assets/il.geojson?v=2').then(r => { if (!r.ok) throw new Error(`il.geojson: ${r.status}`); return r.json(); }),
    ]);

    // ilce adı → id eşleştirme (tıklayınca sayfaya gitmek için)
    const illerMap = {};
    illerEntities.forEach(e => { illerMap[e.id] = e.ad; });
    const ilceIdMap = {}; // "ilce_hn_il_hn" → ilce id
    ilcelerEntities.forEach(e => {
      const ilAd = illerMap[e.ilId] || '';
      ilceIdMap[hn(e.ad) + '_' + hn(ilAd)] = e.id;
    });

    // Debug: Burhaniye kontrolü
    const _testKey = hn('Burhaniye') + '_' + hn('Balıkesir');
    console.log('[harita-tr] burhaniye key:', _testKey, '→', ilceIdMap[_testKey] ?? 'BULUNAMADI');
    console.log('[harita-tr] ilceIdMap toplam:', Object.keys(ilceIdMap).length);

    // topoAd_topoIl → { puan, id }
    const puanMap = {};
    eslesmeEntities.forEach(e => {
      if (!e.topoAd || !e.topoIl) return;
      const key = hn(e.topoAd) + '_' + hn(e.topoIl);
      // ilceId yoksa isim eşleştirmesiyle bul
      const ilceId = e.ilceId ?? ilceIdMap[key] ?? null;
      puanMap[key] = { puan: e.puan ?? 0, id: ilceId };
    });

    // İstatistik
    const sayilar = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ilceGeo.features.forEach(f => {
      const key = hn(f.properties?.ilce_adi || '') + '_' + hn(f.properties?.il_adi || '');
      sayilar[puanMap[key]?.puan ?? 0]++;
    });

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    const bar = (id, w)   => { const el = document.getElementById(id); if (el) el.style.width = w; };
    const T = ilceGeo.features.length;
    set('sayi-p5', sayilar[5]); set('sayi-p4', sayilar[4]); set('sayi-p3', sayilar[3]);
    set('sayi-p2', sayilar[2]); set('sayi-p1', sayilar[1]); set('sayi-toplam', T);
    const toplamPuan = Object.entries(sayilar).reduce((acc, [p, s]) => acc + parseInt(p) * s, 0);
    set('progress-yuzde', (toplamPuan / (5 * T) * 100).toFixed(1) + '%');
    set('progress-metin', `${sayilar[5]} her yer · ${sayilar[4]} çok · ${sayilar[3]} orta · ${sayilar[2]} az · ${sayilar[1]} yoldan`);
    bar('bar-p5', (sayilar[5]/T*100).toFixed(2)+'%'); bar('bar-p4', (sayilar[4]/T*100).toFixed(2)+'%');
    bar('bar-p3', (sayilar[3]/T*100).toFixed(2)+'%'); bar('bar-p2', (sayilar[2]/T*100).toFixed(2)+'%');
    bar('bar-p1', (sayilar[1]/T*100).toFixed(2)+'%');

    yukleEl.style.display     = 'none';
    haritaEl.style.display    = '';
    haritaEl.style.background = '#e8f0f5';

    const L      = window.L;
    const harita = L.map('h-leaflet', {
      zoomControl: true, scrollWheelZoom: true, attributionControl: false,
      zoomSnap: 0.25, center: [39.0, 35.0], zoom: 5.5,
      minZoom: 5, maxZoom: 10,
      maxBounds: [[33.5, 22.0], [44.5, 48.0]], maxBoundsViscosity: 0.85,
      preferCanvas: true,
    });
    window._trHarita = harita;

    const ResetControl = L.Control.extend({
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
    new ResetControl().addTo(harita);

    const tooltip = document.getElementById('h-tooltip');
    harita.on('mousemove', e => {
      if (tooltip && tooltip.style.display !== 'none') {
        tooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
        tooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
      }
    });
    const tooltipGizle = () => { if (tooltip) tooltip.style.display = 'none'; };
    window.addEventListener('scroll', tooltipGizle, { passive: true });
    haritaEl.addEventListener('mouseleave', tooltipGizle);

    const ilceKatman = L.geoJSON(ilceGeo, {
      style: (feature) => {
        const key  = hn(feature.properties?.ilce_adi || '') + '_' + hn(feature.properties?.il_adi || '');
        const puan = puanMap[key]?.puan ?? 0;
        return {
          fillColor:   puanRenk(puan),
          fillOpacity: puan > 0 ? 0.85 : 0.55,
          color: '#b8a898', weight: 0.8, opacity: 1,
        };
      },
      onEachFeature: (feature, layer) => {
        const key  = hn(feature.properties?.ilce_adi || '') + '_' + hn(feature.properties?.il_adi || '');
        const veri = puanMap[key];
        const puan = veri?.puan ?? 0;
        const ad   = feature.properties?.ilce_adi || '';
        const il   = feature.properties?.il_adi   || '';

        layer.on('mouseover', e => {
          e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#7a5540' });
          if (ad && tooltip) {
            tooltip.innerHTML = '';
            const dot = document.createElement('span');
            dot.style.cssText = `display:inline-block;width:8px;height:8px;border-radius:50%;background:${puanRenk(puan)};margin-right:6px;vertical-align:middle;border:1px solid rgba(0,0,0,0.2);`;
            const adEl = document.createTextNode(ad);
            const ilEl = document.createElement('span');
            ilEl.style.cssText = 'display:block;font-size:0.71rem;color:#9B6240;font-weight:400;';
            ilEl.textContent = il;
            tooltip.appendChild(dot);
            tooltip.appendChild(adEl);
            tooltip.appendChild(ilEl);
            if (puan >= 4) {
              const git = document.createElement('span');
              git.style.cssText = 'display:block;font-size:0.7rem;color:#27ae60;';
              git.textContent = '→ içeriğe git';
              tooltip.appendChild(git);
            }
            tooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
            tooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
            tooltip.style.display = 'block';
          }
        });

        layer.on('mouseout', e => {
          ilceKatman.resetStyle(e.target);
          if (tooltip) tooltip.style.display = 'none';
        });

        layer.on('click', () => {
          if (puan >= 4 && veri?.id) window.location.href = `./ilce.html?id=${veri.id}`;
        });
      },
    }).addTo(harita);

    L.geoJSON(ilGeo, {
      style: () => ({ fillColor: 'transparent', fillOpacity: 0, color: '#6b4423', weight: 2, opacity: 1 }),
      interactive: false,
    }).addTo(harita);

    harita.invalidateSize();
    setTimeout(() => { harita.invalidateSize(); harita.setView([39.0, 35.0], 5.5); }, 400);

  } catch (err) {
    console.error('Türkiye harita hatası:', err);
    _yuklendi = false;
    if (yukleEl) {
      yukleEl.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-faint);">🦉 Harita yüklenemedi: ${err.message}</div>`;
      yukleEl.style.display = '';
    }
  }
}
