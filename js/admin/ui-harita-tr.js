/**
 * admin/ui-harita-tr.js — Türkiye admin harita editörü
 * İsim bazlı eşleştirme: svgId yerine il_adi + ilce_adi kullanır.
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { normalizeAd } from './utils.js';

const container = getContainer();

const RENK = { 5: '#1a7a3a', 4: '#4CAF50', 3: '#8BC34A', 2: '#FFC107', 1: '#FF7043', 0: '#f5f0eb' };
const puanRenk  = p => RENK[p] ?? RENK[0];
const fillColor = p => p > 0 ? puanRenk(p) : '#d8d4ce';
const fillOpak  = p => p > 0 ? 0.85 : 0.55;

let _trHaritaInstance = null;

export async function adminTrHaritaYukle() {
  if (_trHaritaInstance) { _trHaritaInstance.invalidateSize(); return; }

  const yukleEl  = document.getElementById('admin-harita-yukle');
  const haritaEl = document.getElementById('admin-harita');
  if (!yukleEl || !haritaEl) return;

  try {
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

    // ilceId → { id, ad, puan, il }
    const ilcelerById = {};
    ilceEntities.forEach(e => {
      const puan = e.puan ?? (e.durum === 'gezildi' ? 5 : e.durum === 'kismen' ? 3 : e.durum === 'gecildi' ? 1 : 0);
      ilcelerById[e.id] = { id: e.id, ad: e.ad, puan, il: illerMap[e.ilId] || '' };
    });

    // "ilce_hn_il_hn" → { puan, ilceId, docId }
    const puanMap = {};

    // Önce Firestore ilçe puanlarını yükle
    ilceEntities.forEach(e => {
      const puan = e.puan ?? (e.durum === 'gezildi' ? 5 : e.durum === 'kismen' ? 3 : e.durum === 'gecildi' ? 1 : 0);
      const ilAd = illerMap[e.ilId] || '';
      const key  = normalizeAd(e.ad) + '_' + normalizeAd(ilAd);
      puanMap[key] = { puan, ilceId: e.id, docId: null };
    });

    // Sonra haritaEslesme'den topoAd+topoIl bazlı puanları ekle/güncelle
    eslesmeEntities.forEach(e => {
      if (!e.topoAd || !e.topoIl) return;
      const key  = normalizeAd(e.topoAd) + '_' + normalizeAd(e.topoIl);
      const puan = e.puan ?? 0;
      if (!puanMap[key]) puanMap[key] = { puan, ilceId: e.ilceId || null, docId: e.docId };
      else {
        // docId'yi güncelle, puanı haritaEslesme'den al (daha spesifik)
        puanMap[key].docId = e.docId;
        if (puan > 0) puanMap[key].puan = puan;
        if (e.ilceId) puanMap[key].ilceId = e.ilceId;
      }
    });

    // İlçe seç selectini doldur
    const eslesmeSelect = document.getElementById('harita-eslesme-select');
    const ilcelerSirali = ilceEntities.slice().sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));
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

    const tooltip = document.createElement('div');
    tooltip.style.cssText = 'position:fixed;background:rgba(255,255,255,0.97);border:1px solid #DEB898;border-radius:10px;padding:7px 13px;font-size:0.82rem;font-weight:700;color:#2A1F16;box-shadow:0 4px 16px rgba(0,0,0,0.12);pointer-events:none;z-index:9999;display:none;white-space:nowrap;';
    document.body.appendChild(tooltip);

    let seciliLayer = null;
    let seciliKey   = null; // "ilce_hn_il_hn"
    let seciliFeat  = null;

    const ilceKatman = L.geoJSON(ilceGeo, {
      style: feature => {
        const propAd = feature.properties?.ilce_adi || '';
        const propIl = feature.properties?.il_adi   || '';
        const key    = normalizeAd(propAd) + '_' + normalizeAd(propIl);
        const puan   = puanMap[key]?.puan ?? 0;
        return { fillColor: fillColor(puan), fillOpacity: fillOpak(puan), color: '#b8a898', weight: 1, opacity: 1 };
      },
      onEachFeature: (feature, layer) => {
        const propAd = feature.properties?.ilce_adi || '';
        const propIl = feature.properties?.il_adi   || '';
        const key    = normalizeAd(propAd) + '_' + normalizeAd(propIl);

        layer.on({
          mouseover(e) {
            if (layer !== seciliLayer) e.target.setStyle({ weight: 1.5, fillOpacity: 0.95, color: '#9B6240' });
            e.target.bringToFront();
            const puan = puanMap[key]?.puan ?? 0;
            if (propAd) {
              tooltip.innerHTML =
                `<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${puanRenk(puan)};margin-right:6px;vertical-align:middle;"></span>${propAd}` +
                (propIl ? `<span style="display:block;font-size:0.71rem;color:#9B6240;font-weight:400;">${propIl}</span>` : '');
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
            seciliKey   = key;
            seciliFeat  = feature;
            layer.setStyle({ weight: 2.5, color: '#9B6240', fillOpacity: 0.95 });

            const kayit  = puanMap[key];
            const puan   = kayit?.puan ?? 0;
            const ilceId = kayit?.ilceId || '';

            document.getElementById('harita-topo-ad-input').value = propAd;
            document.getElementById('harita-topo-il-input').value = propIl;
            document.getElementById('harita-secim-panel').style.display = '';
            document.getElementById('harita-kaydet-alert').innerHTML = '';
            document.getElementById('harita-feature-idx').textContent = key;
            document.getElementById('harita-eslesme-select').value = ilceId;
            document.getElementById('harita-puan-select').value    = puan;
          },
        });
      },
    }).addTo(harita);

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
      if (!seciliKey || !seciliFeat) return;

      const ilceId = document.getElementById('harita-eslesme-select').value;
      const puan   = parseInt(document.getElementById('harita-puan-select').value);
      const topoAd = document.getElementById('harita-topo-ad-input').value.trim();
      const topoIl = document.getElementById('harita-topo-il-input').value.trim();
      const alertEl = document.getElementById('harita-kaydet-alert');

      if (!topoAd || !topoIl) { alertEl.innerHTML = '<div class="alert alert-error">İlçe ve il adı gerekli.</div>'; return; }

      const btn = document.getElementById('harita-kaydet-btn');
      btn.disabled = true; btn.textContent = 'Kaydediliyor...';

      try {
        // Firestore ilçe puanını güncelle
        if (ilceId) await container.ilce.update().execute(ilceId, { puan });

        // haritaEslesme kaydını güncelle (topoAd+topoIl bazlı)
        const mevcut = puanMap[seciliKey];
        const kayitData = { topoAd, topoIl, puan, ulke: 'TR' };
        if (ilceId) kayitData.ilceId = ilceId;

        const yeniDocId = await container.harita.save().execute(mevcut?.docId ?? null, kayitData);

        // Yerel cache güncelle
        puanMap[seciliKey] = { puan, ilceId: ilceId || null, docId: yeniDocId };
        if (ilceId && ilcelerById[ilceId]) ilcelerById[ilceId].puan = puan;

        // Haritada ilçenin rengini güncelle
        ilceKatman.eachLayer(l => {
          if (!l.feature) return;
          const lAd = l.feature.properties?.ilce_adi || '';
          const lIl = l.feature.properties?.il_adi   || '';
          const lKey = normalizeAd(lAd) + '_' + normalizeAd(lIl);
          if (lKey === seciliKey) {
            l.setStyle({ fillColor: fillColor(puan), fillOpacity: fillOpak(puan), color: '#b8a898', weight: 1 });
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
