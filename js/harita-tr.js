/**
 * harita-tr.js — Türkiye Leaflet haritası (ilçe renklendirme)
 *
 * Kullanım:
 *   import { haritaTrYukle } from '../js/harita-tr.js';
 *   haritaTrYukle({ ilcelerMap, eslesmeSnap })
 *
 * Dışarıdan bağımlılık: window.L (Leaflet global)
 * 
 * REFACTORED: Clean Architecture - Container kullanıyor
 */
import { getContainer } from './infrastructure/DIContainer.js';

const container = getContainer();

// ── Normalize yardımcısı (admin/utils.js ile aynı mantık) ─────────────────
function hn(ad) {
  return (ad || '')
    .toLowerCase()
    .replace(/\s*\(.*?\)\s*/g, '')
    .replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ş/g, 's')
    .replace(/ç/g, 'c').replace(/ö/g, 'o').replace(/ü/g, 'u')
    .trim();
}

const RENK = {
  5: '#1a7a3a',
  4: '#4CAF50',
  3: '#8BC34A',
  2: '#FFC107',
  1: '#FF7043',
  0: '#f5f0eb',
};
function puanRenk(p) { return RENK[p] ?? RENK[0]; }

// ── Ana fonksiyon ─────────────────────────────────────────────────────────
export async function haritaTrYukle() {
  const yukleEl  = document.getElementById('h-yukle');
  const haritaEl = document.getElementById('h-leaflet');
  if (!yukleEl || !haritaEl) return;

  try {
    // Use Case'ler ile veri çek
    const [ilcelerEntities, illerEntities, eslesmeEntities, ilceGeo, ilGeo] = await Promise.all([
      container.ilce.getAll().execute(),
      container.il.getAll().execute(),
      container.harita.get().execute('TR'),
      fetch('./assets/ilce.geojson?v=2').then(r => r.json()),
      fetch('./assets/il.geojson?v=2').then(r => r.json()),
    ]);

    // Entity'leri plain object'e çevir
    const ilceler = ilcelerEntities.map(e => ({
      id: e.id,
      ad: e.ad,
      ilId: e.ilId,
      puan: e.puan,
      durum: e.durum
    }));

    const iller = illerEntities.map(e => ({
      id: e.id,
      ad: e.ad
    }));

    const eslesmeArr = eslesmeEntities.map(e => ({
      svgId: e.shapeId,
      ilceId: e.ilceId,
      topoAd: e.topoAd,
      topoIl: e.topoIl,
      puan: e.puan
    }));

    // İl adı haritası
    const illerMap = {};
    iller.forEach(il => { illerMap[il.id] = il.ad; });

    // Firestore ilçe verileri: id → { id, ad, puan, il }
    const byId   = {};
    const byNorm = {};
    ilceler.forEach(ilce => {
      const puan = ilce.puan ?? (
        ilce.durum === 'gezildi' ? 5 :
        ilce.durum === 'kismen'  ? 3 :
        ilce.durum === 'gecildi' ? 1 : 0
      );
      const obj = { id: ilce.id, ad: ilce.ad, puan, il: illerMap[ilce.ilId] || '' };
      byId[ilce.id]            = obj;
      byNorm[hn(ilce.ad)]      = obj;
    });

    // haritaEslesme: svgId → { ilceId, topoAd, topoIl, puan }
    const eslesme         = {};   // svgId → ilceId
    const eslesmeTopoAd   = {};   // svgId → topoAd
    const eslesmeTopoIl   = {};   // svgId → topoIl
    const eslesmeTopoKendi = {};  // svgId → puan (doğrudan kayıtlı)

    eslesmeArr.forEach(d => {
      if (d.svgId == null) return;
      const key = d.svgId;
      if (d.ilceId)             eslesme[key]          = d.ilceId;
      if (d.topoAd)             eslesmeTopoAd[key]    = d.topoAd;
      if (d.topoIl)             eslesmeTopoIl[key]    = d.topoIl;
      if (d.puan !== undefined) eslesmeTopoKendi[key] = d.puan;
      else if (d.durum)         eslesmeTopoKendi[key] = (
        d.durum === 'gezildi' ? 5 :
        d.durum === 'kismen'  ? 3 :
        d.durum === 'gecildi' ? 1 : 0
      );
    });

    // "ilceAdi_ilAdi" → puan ters haritası (renk çözmek için)
    const adPuanMap = {};
    Object.entries(eslesmeTopoAd).forEach(([idx, ad]) => {
      const il   = eslesmeTopoIl[idx] || '';
      const norm = hn(ad) + '_' + hn(il);
      const puan = eslesmeTopoKendi[idx] ?? 0;
      if (puan > 0 && il) adPuanMap[norm] = puan;
    });
    Object.entries(eslesme).forEach(([idx, ilceId]) => {
      const veri = byId[ilceId];
      if (veri && veri.puan > 0) {
        const il   = eslesmeTopoIl[idx] || '';
        const norm = hn(veri.ad) + '_' + hn(il);
        if (il) adPuanMap[norm] = veri.puan;
      }
    });

    // İstatistik sayaçları
    const sayilar = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    Object.values(eslesmeTopoKendi).forEach(p => {
      sayilar[p] = (sayilar[p] || 0) + 1;
    });

    // DOM güncelle
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('sayi-p5', sayilar[5]);
    set('sayi-p4', sayilar[4]);
    set('sayi-p3', sayilar[3]);
    set('sayi-p2', sayilar[2]);
    set('sayi-p1', sayilar[1]);
    set('sayi-toplam', 973);

    const toplamPuan = Object.entries(sayilar).reduce((acc, [p, s]) => acc + parseInt(p) * s, 0);
    const oran       = (toplamPuan / (5 * 973) * 100);
    set('progress-yuzde', oran.toFixed(1) + '%');
    set('progress-metin',
      `${sayilar[5]} her yer · ${sayilar[4]} çok · ${sayilar[3]} orta · ${sayilar[2]} az · ${sayilar[1]} yoldan`
    );

    const T = 973;
    const bar = (id, w) => { const el = document.getElementById(id); if (el) el.style.width = w; };
    bar('bar-p5', (sayilar[5] / T * 100).toFixed(2) + '%');
    bar('bar-p4', (sayilar[4] / T * 100).toFixed(2) + '%');
    bar('bar-p3', (sayilar[3] / T * 100).toFixed(2) + '%');
    bar('bar-p2', (sayilar[2] / T * 100).toFixed(2) + '%');
    bar('bar-p1', (sayilar[1] / T * 100).toFixed(2) + '%');

    // Harita render
    yukleEl.style.display      = 'none';
    haritaEl.style.visibility  = 'visible';
    haritaEl.style.background  = '#e8f0f5';

    const L      = window.L;
    const harita = L.map('h-leaflet', {
      zoomControl:         true,
      scrollWheelZoom:     true,
      attributionControl:  false,
      zoomSnap:            0.25,
      center:              [39.0, 35.0],
      zoom:                5.5,
      minZoom:             5,
      maxZoom:             10,
      maxBounds:           [[33.5, 22.0], [44.5, 48.0]],
      maxBoundsViscosity:  0.85,
    });
    window._trHarita = harita;

    // Reset butonu
    const ResetControl = L.Control.extend({
      options: { position: 'topleft' },
      onAdd() {
        const btn = L.DomUtil.create('button', 'leaflet-bar leaflet-control');
        btn.innerHTML = '⌂';
        btn.title     = "Türkiye'ye dön";
        btn.style.cssText =
          'width:30px;height:30px;font-size:1rem;cursor:pointer;background:white;border:none;display:flex;align-items:center;justify-content:center;';
        L.DomEvent.on(btn, 'click', L.DomEvent.stopPropagation);
        L.DomEvent.on(btn, 'click', L.DomEvent.preventDefault);
        L.DomEvent.on(btn, 'click', () => harita.setView([39.0, 35.0], 5.5));
        return btn;
      },
    });
    new ResetControl().addTo(harita);

    const tooltip = document.getElementById('h-tooltip');

    // Scroll veya harita dışına çıkınca tooltip'i gizle
    const tooltipGizle = () => { if (tooltip) tooltip.style.display = 'none'; };
    window.addEventListener('scroll', tooltipGizle, { passive: true });
    haritaEl.addEventListener('mouseleave', tooltipGizle);

    // İlçe GeoJSON katmanı
    const ilceKatman = L.geoJSON(ilceGeo, {
      style: (feature) => {
        const idx    = String(ilceGeo.features.indexOf(feature));
        const ilceId = eslesme[idx];
        const veri   = ilceId ? byId[ilceId] : null;
        const topoAd = eslesmeTopoAd[idx] || '';
        const topoIl = eslesmeTopoIl[idx] || '';
        const normKey = hn(topoAd) + '_' + hn(topoIl);

        // GeoJSON property'leri de dene (properties.ilce_adi / properties.il_adi)
        const propAd = feature.properties?.ilce_adi || '';
        const propIl = feature.properties?.il_adi   || '';
        const propNorm = hn(propAd) + '_' + hn(propIl);

        const kayitliMi =
          ilceId ||
          eslesmeTopoKendi[idx] !== undefined ||
          (topoAd && topoIl) ||
          (propAd && propIl && adPuanMap[propNorm] !== undefined);

        const puan =
          veri ? veri.puan :
          eslesmeTopoKendi[idx] !== undefined ? eslesmeTopoKendi[idx] :
          (topoAd && topoIl) ? (adPuanMap[normKey] ?? 0) :
          (propAd && propIl) ? (adPuanMap[propNorm] ?? 0) : 0;

        const fillColor   = puan > 0 ? puanRenk(puan) : kayitliMi ? '#ffffff' : '#d8d4ce';
        const fillOpacity = puan > 0 ? 0.85 : kayitliMi ? 0.9 : 0.55;

        return { fillColor, fillOpacity, color: '#b8a898', weight: 1, opacity: 1 };
      },
      onEachFeature: (feature, layer) => {
        const idx    = String(ilceGeo.features.indexOf(feature));
        const ilceId = eslesme[idx];
        const veri   = ilceId ? byId[ilceId] : null;
        const topoAd = eslesmeTopoAd[idx] || '';
        const topoIl = eslesmeTopoIl[idx] || '';
        const normKey = hn(topoAd) + '_' + hn(topoIl);

        const propAd  = feature.properties?.ilce_adi || '';
        const propIl  = feature.properties?.il_adi   || '';
        const propNorm = hn(propAd) + '_' + hn(propIl);

        let puan, adGoster, ilGoster, gosterIlceId;
        if (veri) {
          puan = veri.puan; adGoster = veri.ad; ilGoster = veri.il; gosterIlceId = ilceId;
        } else if (eslesmeTopoKendi[idx] !== undefined) {
          puan = eslesmeTopoKendi[idx]; adGoster = topoAd; ilGoster = topoIl; gosterIlceId = null;
        } else {
          puan = (topoAd && topoIl) ? (adPuanMap[normKey] ?? 0)
               : (propAd && propIl) ? (adPuanMap[propNorm] ?? 0) : 0;
          adGoster = topoAd || propAd;
          ilGoster = topoIl || propIl;
          gosterIlceId = null;
        }

        layer.on({
          mouseover(e) {
            e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#7a5540' });
            e.target.bringToFront();
            if (adGoster && tooltip) {
              tooltip.innerHTML =
                `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${puanRenk(puan)};margin-right:6px;vertical-align:middle;border:1px solid rgba(0,0,0,0.2);"></span>` +
                `${adGoster}` +
                `<span style="display:block;font-size:0.71rem;color:#9B6240;font-weight:400;">${ilGoster}</span>` +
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
            const hedefId = gosterIlceId || (veri ? veri.id : null);
            if (puan >= 4 && hedefId) window.location.href = `./ilce.html?id=${hedefId}`;
          },
        });
      },
    }).addTo(harita);

    // İl sınırları katmanı (ilçenin üstünde)
    const ilSinirKatman = L.geoJSON(ilGeo, {
      style: () => ({
        fillColor:   'transparent',
        fillOpacity: 0,
        color:       '#6b4423',
        weight:      2,
        opacity:     1,
      }),
      interactive: false,
    }).addTo(harita);

    ilSinirKatman.bringToFront();
    harita.on('zoomend moveend', () => ilSinirKatman.bringToFront());

    // Harita div visibility:hidden'dan geldiği için boyutu doğru hesaplanır
    // fitBounds ile Türkiye sınırlarına tam sığdır
    setTimeout(() => {
      harita.invalidateSize();
      harita.fitBounds([[35.8, 25.6], [42.1, 44.8]], { padding: [20, 20] });
    }, 300);

  } catch (err) {
    console.error('Türkiye harita hatası:', err);
    if (yukleEl) {
      yukleEl.innerHTML =
        `<div style="text-align:center;padding:40px;color:var(--text-faint);">🦉 Harita yüklenemedi: ${err.message}</div>`;
      yukleEl.style.display = '';
    }
  }
}
