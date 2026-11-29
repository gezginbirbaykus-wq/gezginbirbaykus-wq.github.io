/**
 * admin/ui-harita-tr.js — Türkiye admin harita editörü
 * Clean Architecture: direkt Container kullanır
 *
 * Dışarıdan bağımlılık: window.L (Leaflet)
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { normalizeAd } from './utils.js';

const container = getContainer();

const RENK = { 5: '#1a7a3a', 4: '#4CAF50', 3: '#8BC34A', 2: '#FFC107', 1: '#FF7043', 0: '#f5f0eb' };
const puanRenk  = p => RENK[p] ?? RENK[0];
const puanOpak  = p => (p === 0 ? 0.6 : 0.85);
const fillColor = (p, kayitli) => (p > 0 ? puanRenk(p) : kayitli ? '#ffffff' : '#d8d4ce');
const fillOpak  = (p, kayitli) => (p > 0 ? 0.85 : kayitli ? 0.9 : 0.55);

// Modül seviyesinde instance — çift init'i engeller
let _trHaritaInstance = null;

export async function adminTrHaritaYukle() {
  if (_trHaritaInstance) {
    _trHaritaInstance.invalidateSize();
    return;
  }
  const yukleEl  = document.getElementById('admin-harita-yukle');
  const haritaEl = document.getElementById('admin-harita');
  if (!yukleEl || !haritaEl) return;

  try {
    // Veri paralel çek (Use Case'ler ile)
    const [ilceEntities, ilEntities, eslesmeEntities, ilceGeo, ilGeo] = await Promise.all([
      container.ilce.getAll().execute(),
      container.il.getAll().execute(),
      container.harita.get().execute('TR'),
      fetch('./assets/ilce.geojson?v=2').then(r => r.json()),
      fetch('./assets/il.geojson?v=2').then(r => r.json()),
    ]);

    // ── Veri yapıları ─────────────────────────────────────────────────────
    const illerMap = {};
    ilEntities.forEach(e => { illerMap[e.id] = e.ad; });

    const ilcelerById = {};
    ilceEntities.forEach(e => {
      const puan = e.puan ?? (e.durum === 'gezildi' ? 5 : e.durum === 'kismen' ? 3 : e.durum === 'gecildi' ? 1 : 0);
      ilcelerById[e.id] = { id: e.id, ad: e.ad, puan, il: illerMap[e.ilId] || '' };
    });

    // Eşleşme haritaları: svgId (feature index string) → değer
    const eslesmeMap  = {};  // svgId → ilceId
    const topoAdMap   = {};  // svgId → topoAd
    const topoIlMap   = {};  // svgId → topoIl
    const topoPuanMap = {};  // svgId → puan
    const docIdMap    = {};  // svgId → Firestore doc id

    eslesmeEntities.forEach(e => {
      if (e.svgId == null) return;
      const k = String(e.svgId);
      if (e.ilceId)          eslesmeMap[k]  = e.ilceId;
      if (e.topoAd)          topoAdMap[k]   = e.topoAd;
      if (e.topoIl)          topoIlMap[k]   = e.topoIl;
      if (e.puan !== undefined) topoPuanMap[k] = e.puan;
      docIdMap[k] = e.docId;
    });

    // ad_il → puan ters haritası
    const adPuanMap = {};
    Object.entries(topoAdMap).forEach(([idx, ad]) => {
      const il   = topoIlMap[idx] || '';
      const puan = topoPuanMap[idx] ?? 0;
      if (puan > 0 && il) adPuanMap[normalizeAd(ad) + '_' + normalizeAd(il)] = puan;
    });

    // İlçe seç selectini doldur
    const eslesmeSelect = document.getElementById('harita-eslesme-select');
    const ilcelerSirali = ilceEntities
      .slice()
      .sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
    eslesmeSelect.innerHTML =
      '<option value="">— Firestore İlçesi Seç —</option>' +
      ilcelerSirali.map(e => {
        const ilAd = illerMap[e.ilId] || '';
        return `<option value="${e.id}">${e.ad}${ilAd ? ' — ' + ilAd : ''}</option>`;
      }).join('');

    // ── Harita render ─────────────────────────────────────────────────────
    yukleEl.style.display     = 'none';
    haritaEl.style.visibility = 'visible';

    const L      = window.L;
    const harita = L.map('admin-harita', {
      zoomControl: true, scrollWheelZoom: true, attributionControl: false,
      zoomSnap: 0.25, center: [39.0, 35.0], zoom: 5.5,
      minZoom: 5, maxZoom: 10,
      maxBounds: [[33.5, 22.0], [44.5, 48.0]], maxBoundsViscosity: 0.85,
    });
    _trHaritaInstance = harita;

    // Reset butonu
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

    // Tooltip
    const tooltip = document.createElement('div');
    tooltip.style.cssText = 'position:fixed;background:rgba(255,255,255,0.97);border:1px solid #DEB898;border-radius:10px;padding:7px 13px;font-size:0.82rem;font-weight:700;color:#2A1F16;box-shadow:0 4px 16px rgba(0,0,0,0.12);pointer-events:none;z-index:9999;display:none;white-space:nowrap;';
    document.body.appendChild(tooltip);

    let seciliLayer = null;
    let seciliIdx   = null;

    // ── GeoJSON katmanı ───────────────────────────────────────────────────
    const ilceKatman = L.geoJSON(ilceGeo, {
      style: feature => {
        const idx      = String(ilceGeo.features.indexOf(feature));
        const ilceId   = eslesmeMap[idx];
        const veri     = ilceId ? ilcelerById[ilceId] : null;
        const topoAd   = topoAdMap[idx] || '';
        const topoIl   = topoIlMap[idx] || '';
        const normKey  = normalizeAd(topoAd) + '_' + normalizeAd(topoIl);
        const propAd   = feature.properties?.ilce_adi || '';
        const propIl   = feature.properties?.il_adi   || '';
        const propNorm = normalizeAd(propAd) + '_' + normalizeAd(propIl);
        const kayitli  = !!(ilceId || topoPuanMap[idx] !== undefined || (topoAd && topoIl));
        const puan     = veri ? veri.puan
          : topoPuanMap[idx] !== undefined ? topoPuanMap[idx]
          : (topoAd && topoIl) ? (adPuanMap[normKey] ?? 0)
          : (propAd && propIl) ? (adPuanMap[propNorm] ?? 0) : 0;
        return { fillColor: fillColor(puan, kayitli), fillOpacity: fillOpak(puan, kayitli), color: '#b8a898', weight: 1, opacity: 1 };
      },
      onEachFeature: (feature, layer) => {
        const idx = String(ilceGeo.features.indexOf(feature));

        layer.on({
          mouseover(e) {
            if (layer !== seciliLayer) e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#9B6240' });
            e.target.bringToFront();
            const ilceId = eslesmeMap[idx];
            const veri   = ilceId ? ilcelerById[ilceId] : null;
            const puan   = veri ? veri.puan : (topoPuanMap[idx] ?? 0);
            const ad     = veri ? veri.ad   : (topoAdMap[idx] || '');
            const il     = veri ? veri.il   : (topoIlMap[idx] || '');
            if (ad) {
              tooltip.innerHTML =
                `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${puanRenk(puan)};margin-right:6px;vertical-align:middle;"></span>${ad}` +
                (il ? `<span style="display:block;font-size:0.71rem;color:#9B6240;font-weight:400;">${il}</span>` : '');
              tooltip.style.display = 'block';
            }
          },
          mouseout(e) {
            if (layer !== seciliLayer) ilceKatman.resetStyle(e.target);
            tooltip.style.display = 'none';
          },
          mousemove(e) {
            tooltip.style.left = (e.originalEvent.clientX + 14) + 'px';
            tooltip.style.top  = (e.originalEvent.clientY - 10) + 'px';
          },
          click() {
            if (seciliLayer) ilceKatman.resetStyle(seciliLayer);
            seciliLayer = layer;
            seciliIdx   = idx;
            layer.setStyle({ weight: 2.5, color: '#9B6240', fillOpacity: 0.95 });

            const ilceId = eslesmeMap[idx];
            const veri   = ilceId ? ilcelerById[ilceId] : null;
            const puan   = veri ? veri.puan : (topoPuanMap[idx] ?? 0);
            const ad     = veri ? veri.ad   : (topoAdMap[idx] || '');
            let   il     = veri ? veri.il   : (topoIlMap[idx] || '');

            // Yakın komşudan il tahmini
            if (!il) il = _yakinIlTahmini(idx, ilceGeo, topoIlMap);

            document.getElementById('harita-topo-ad-input').value = ad;
            document.getElementById('harita-topo-il-input').value = il;
            document.getElementById('harita-secim-panel').style.display = '';
            document.getElementById('harita-kaydet-alert').innerHTML = '';
            document.getElementById('harita-feature-idx').textContent = `#${idx}`;
            document.getElementById('harita-eslesme-select').value = ilceId || '';
            document.getElementById('harita-puan-select').value    = puan;
          },
        });
      },
    }).addTo(harita);

    // İl sınırları katmanı
    const ilSinir = L.geoJSON(ilGeo, {
      style: () => ({ fillColor: 'transparent', fillOpacity: 0, color: '#6b4423', weight: 2, opacity: 1 }),
      interactive: false,
    }).addTo(harita);
    ilSinir.bringToFront();
    harita.on('zoomend moveend', () => ilSinir.bringToFront());
    harita.invalidateSize();
    setTimeout(() => { harita.invalidateSize(); harita.setView([39.0, 35.0], 5.5); }, 400);

    // ── Kaydet butonu ─────────────────────────────────────────────────────
    document.getElementById('harita-kaydet-btn').onclick = async () => {
      const ilceId  = document.getElementById('harita-eslesme-select').value;
      const puan    = parseInt(document.getElementById('harita-puan-select').value);
      const topoAd  = document.getElementById('harita-topo-ad-input').value.trim();
      const topoIl  = document.getElementById('harita-topo-il-input').value.trim();
      const alertEl = document.getElementById('harita-kaydet-alert');

      if (!topoAd) { alertEl.innerHTML = '<div class="alert alert-error">Lütfen ilçe adını yaz.</div>'; return; }

      const btn = document.getElementById('harita-kaydet-btn');
      btn.disabled = true; btn.textContent = 'Kaydediliyor...';
      try {
        if (ilceId) await container.ilce.update().execute(ilceId, { puan });

        const kayitData = { svgId: seciliIdx, topoAd, topoIl, puan, ulke: 'TR' };
        if (ilceId) kayitData.ilceId = ilceId;

        const yeniDocId = await container.harita.save().execute(docIdMap[seciliIdx] ?? null, kayitData);
        docIdMap[seciliIdx] = yeniDocId;

        // Yerel cache güncelle
        topoAdMap[seciliIdx]   = topoAd;
        topoIlMap[seciliIdx]   = topoIl;
        topoPuanMap[seciliIdx] = puan;
        if (ilceId) { eslesmeMap[seciliIdx] = ilceId; if (ilcelerById[ilceId]) ilcelerById[ilceId].puan = puan; }
        const normKey = normalizeAd(topoAd) + '_' + normalizeAd(topoIl);
        if (topoAd && topoIl && puan > 0) adPuanMap[normKey] = puan;

        // Haritada aynı ad+il'e sahip tüm parçaları güncelle
        ilceKatman.eachLayer(l => {
          const lIdx = String(ilceGeo.features.indexOf(l.feature));
          if (lIdx === seciliIdx) return;
          const lAd = topoAdMap[lIdx] || '', lIl = topoIlMap[lIdx] || '';
          if (normalizeAd(lAd) === normalizeAd(topoAd) && normalizeAd(lIl) === normalizeAd(topoIl)) {
            l.setStyle({ fillColor: puanRenk(puan), fillOpacity: puanOpak(puan), color: '#b8a898', weight: 0.5 });
          }
        });

        if (seciliLayer) {
          seciliLayer.setStyle({ fillColor: puanRenk(puan), fillOpacity: puanOpak(puan), color: '#b8a898', weight: 0.5 });
          seciliLayer = null;
        }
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
    if (yukleEl) yukleEl.innerHTML = `<div class="empty-state"><p>Harita yüklenemedi: ${err.message}</p></div>`;
    if (yukleEl) yukleEl.style.display = '';
  }
}

function _yakinIlTahmini(idx, geo, topoIlMap) {
  const feat = geo.features[parseInt(idx)];
  if (!feat) return '';
  const coords = feat.geometry.type === 'Polygon'
    ? feat.geometry.coordinates[0]
    : feat.geometry.coordinates[0][0];
  const cLon = coords.reduce((a, b) => a + b[0], 0) / coords.length;
  const cLat = coords.reduce((a, b) => a + b[1], 0) / coords.length;
  let minDist = Infinity, bulunan = '';
  geo.features.forEach((f, fi) => {
    const fIl = topoIlMap[String(fi)] || '';
    if (!fIl) return;
    const rc   = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
    const fLon = rc.reduce((a, b) => a + b[0], 0) / rc.length;
    const fLat = rc.reduce((a, b) => a + b[1], 0) / rc.length;
    const d    = (cLon - fLon) ** 2 + (cLat - fLat) ** 2;
    if (d < minDist) { minDist = d; bulunan = fIl; }
  });
  return bulunan;
}
