/**
 * harita-tr.js — Türkiye Leaflet haritası (ilçe renklendirme)
 * İsim bazlı eşleştirme: svgId yerine il_adi + ilce_adi kullanır.
 */
import { getContainer } from './infrastructure/DIContainer.js';

const container = getContainer();

function hn(ad) {
  return (ad || '')
    .toLowerCase()
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ş/g, 's')
    .replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .trim();
}

const RENK = { 5: '#1a7a3a', 4: '#4CAF50', 3: '#8BC34A', 2: '#FFC107', 1: '#FF7043', 0: '#f5f0eb' };
function puanRenk(p) { return RENK[p] ?? RENK[0]; }

export async function haritaTrYukle() {
  const yukleEl  = document.getElementById('h-yukle');
  const haritaEl = document.getElementById('h-leaflet');
  if (!yukleEl || !haritaEl) return;

  try {
    const [ilcelerEntities, illerEntities, eslesmeEntities, ilceGeo, ilGeo] = await Promise.all([
      container.ilce.getAll().execute(),
      container.il.getAll().execute(),
      container.harita.get().execute('TR'),
      fetch('./assets/ilce.geojson?v=2').then(r => { if (!r.ok) throw new Error(`ilce.geojson: ${r.status}`); return r.json(); }),
      fetch('./assets/il.geojson?v=2').then(r => { if (!r.ok) throw new Error(`il.geojson: ${r.status}`); return r.json(); }),
    ]);

    const illerMap = {};
    illerEntities.forEach(e => { illerMap[e.id] = e.ad; });

    // Firestore ilçe puanları: "ilce_hn_il_hn" → { puan, id }
    const ilcePuanMap = {};
    ilcelerEntities.forEach(e => {
      const puan = e.puan ?? (e.durum === 'gezildi' ? 5 : e.durum === 'kismen' ? 3 : e.durum === 'gecildi' ? 1 : 0);
      if (puan > 0) {
        const ilAd = illerMap[e.ilId] || '';
        const key  = hn(e.ad) + '_' + hn(ilAd);
        ilcePuanMap[key] = { puan, id: e.id, ad: e.ad, il: ilAd };
      }
    });

    // haritaEslesme: topoAd + topoIl → puan (isim bazlı, svgId yok sayılır)
    eslesmeEntities.forEach(e => {
      if (!e.topoAd || !e.topoIl) return;
      const puan = e.puan ?? 0;
      if (puan > 0) {
        const key = hn(e.topoAd) + '_' + hn(e.topoIl);
        // Firestore ilçe kaydı varsa onu tercih et, yoksa eslesme puanını al
        if (!ilcePuanMap[key]) {
          ilcePuanMap[key] = { puan, id: null, ad: e.topoAd, il: e.topoIl };
        }
      }
    });

    // İstatistik: GeoJSON feature'larının puanlarını say
    const sayilar = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ilceGeo.features.forEach(f => {
      const key  = hn(f.properties?.ilce_adi || '') + '_' + hn(f.properties?.il_adi || '');
      const puan = ilcePuanMap[key]?.puan ?? 0;
      sayilar[puan]++;
    });

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('sayi-p5', sayilar[5]);
    set('sayi-p4', sayilar[4]);
    set('sayi-p3', sayilar[3]);
    set('sayi-p2', sayilar[2]);
    set('sayi-p1', sayilar[1]);
    set('sayi-toplam', 973);

    const T = 973;
    const toplamPuan = Object.entries(sayilar).reduce((acc, [p, s]) => acc + parseInt(p) * s, 0);
    set('progress-yuzde', (toplamPuan / (5 * T) * 100).toFixed(1) + '%');
    set('progress-metin', `${sayilar[5]} her yer · ${sayilar[4]} çok · ${sayilar[3]} orta · ${sayilar[2]} az · ${sayilar[1]} yoldan`);

    const bar = (id, w) => { const el = document.getElementById(id); if (el) el.style.width = w; };
    bar('bar-p5', (sayilar[5] / T * 100).toFixed(2) + '%');
    bar('bar-p4', (sayilar[4] / T * 100).toFixed(2) + '%');
    bar('bar-p3', (sayilar[3] / T * 100).toFixed(2) + '%');
    bar('bar-p2', (sayilar[2] / T * 100).toFixed(2) + '%');
    bar('bar-p1', (sayilar[1] / T * 100).toFixed(2) + '%');

    yukleEl.style.display     = 'none';
    haritaEl.style.display    = '';
    haritaEl.style.background = '#e8f0f5';

    const L      = window.L;
    const harita = L.map('h-leaflet', {
      zoomControl: true, scrollWheelZoom: true, attributionControl: false,
      zoomSnap: 0.25, center: [39.0, 35.0], zoom: 5.5,
      minZoom: 5, maxZoom: 10,
      maxBounds: [[33.5, 22.0], [44.5, 48.0]], maxBoundsViscosity: 0.85,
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
    const tooltipGizle = () => { if (tooltip) tooltip.style.display = 'none'; };
    window.addEventListener('scroll', tooltipGizle, { passive: true });
    haritaEl.addEventListener('mouseleave', tooltipGizle);

    const ilceKatman = L.geoJSON(ilceGeo, {
      style: (feature) => {
        const propAd = feature.properties?.ilce_adi || '';
        const propIl = feature.properties?.il_adi   || '';
        const key    = hn(propAd) + '_' + hn(propIl);
        const veri   = ilcePuanMap[key];
        const puan   = veri?.puan ?? 0;
        return {
          fillColor:   puan > 0 ? puanRenk(puan) : '#d8d4ce',
          fillOpacity: puan > 0 ? 0.85 : 0.55,
          color: '#b8a898', weight: 1, opacity: 1,
        };
      },
      onEachFeature: (feature, layer) => {
        const propAd = feature.properties?.ilce_adi || '';
        const propIl = feature.properties?.il_adi   || '';
        const key    = hn(propAd) + '_' + hn(propIl);
        const veri   = ilcePuanMap[key];
        const puan   = veri?.puan ?? 0;
        const ad     = veri?.ad   || propAd;
        const il     = veri?.il   || propIl;

        layer.on({
          mouseover(e) {
            e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#7a5540' });
            e.target.bringToFront();
            if (ad && tooltip) {
              tooltip.innerHTML =
                `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${puanRenk(puan)};margin-right:6px;vertical-align:middle;border:1px solid rgba(0,0,0,0.2);"></span>` +
                `${ad}<span style="display:block;font-size:0.71rem;color:#9B6240;font-weight:400;">${il}</span>` +
                (puan >= 4 ? '<span style="display:block;font-size:0.7rem;color:#27ae60;">→ içeriğe git</span>' : '');
              tooltip.style.display = 'block';
            }
          },
          mouseout(e) {
            ilceKatman.resetStyle(e.target);
            if (tooltip) tooltip.style.display = 'none';
          },
          mousemove(e) {
            if (tooltip) {
              tooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
              tooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
            }
          },
          click() {
            if (puan >= 4 && veri?.id) window.location.href = `./ilce.html?id=${veri.id}`;
          },
        });
      },
    }).addTo(harita);

    const ilSinirKatman = L.geoJSON(ilGeo, {
      style: () => ({ fillColor: 'transparent', fillOpacity: 0, color: '#6b4423', weight: 2, opacity: 1 }),
      interactive: false,
    }).addTo(harita);

    ilSinirKatman.bringToFront();
    harita.on('zoomend moveend', () => ilSinirKatman.bringToFront());

  } catch (err) {
    console.error('Türkiye harita hatası:', err);
    if (yukleEl) {
      yukleEl.innerHTML = `<div style="text-align:center;padding:40px;color:var(--text-faint);">🦉 Harita yüklenemedi: ${err.message}</div>`;
      yukleEl.style.display = '';
    }
  }
}
