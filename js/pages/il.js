/**
 * pages/il.js — il.html sayfa mantığı
 * Clean Architecture: direkt Container kullanır
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { initTheme } from '../theme.js';
import DOMPurify from 'https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.es.mjs';
import { metaAyarla, ogAyarla, canonicalAyarla } from '../utils/meta.js';

initTheme();

const container = getContainer();
const params  = new URLSearchParams(window.location.search);
const ilId    = params.get('id');

async function yukle() {
  if (!ilId) { window.location.href = './index.html'; return; }

  try {
    const ilEntity = await container.il.getById().execute(ilId);
    if (!ilEntity) { window.location.href = './index.html'; return; }

    const il = {
      id:            ilEntity.id,
      ad:            ilEntity.ad,
      ulkeId:        ilEntity.ulkeId,
      plaka:         ilEntity.plaka,
      fotograf:      ilEntity.fotograf,
      kapakFotograf: ilEntity.kapakFotograf,
    };

    document.title = `${il.ad} İlçeleri | Gezginbirbaykus`;
    document.getElementById('bc-il').textContent = il.ad;

    // Canonical'ı dinamik güncelle
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = `https://gezginbirbaykus-wq.github.io/il.html?id=${ilId}`;
    ogAyarla('og:url', `https://gezginbirbaykus-wq.github.io/il.html?id=${ilId}`);

    // Meta
    metaAyarla('description', `${il.ad} ilçeleri gezilecek yerler rehberi. Gezginbirbaykus ile ${il.ad} ilçelerini keşfet.`);
    ogAyarla('og:title',       `${il.ad} İlçeleri | Gezginbirbaykus`);
    ogAyarla('og:description', `${il.ad} ilçeleri gezilecek yerler rehberi.`);
    if (il.kapakFotograf || il.fotograf) {
      ogAyarla('og:image', il.kapakFotograf || il.fotograf);
    }

    // Hero
    if (il.kapakFotograf || il.fotograf) {
      const heroFoto = il.kapakFotograf || il.fotograf;
      document.getElementById('il-kapak-foto').src        = heroFoto;
      document.getElementById('il-ad').textContent        = il.ad;
      document.getElementById('il-aciklama').textContent  = il.plaka ? `Plaka: ${il.plaka}` : '';
      document.getElementById('il-kapak-hero').style.display   = '';
      document.getElementById('il-hero-no-foto').style.display = 'none';
    } else {
      document.getElementById('il-ad-yedek').textContent       = il.ad;
      document.getElementById('il-aciklama-yedek').textContent = il.plaka ? `Plaka: ${il.plaka}` : '';
      document.getElementById('il-kapak-hero').style.display   = 'none';
      document.getElementById('il-hero-no-foto').style.display = '';
    }
    document.getElementById('il-hero').style.display          = '';
    document.getElementById('ilceler-baslik').textContent     = `${il.ad} — İlçeler`;

    // Ülke breadcrumb
    if (il.ulkeId) {
      const ulkeEntity = await container.ulke.getById().execute(il.ulkeId);
      if (ulkeEntity) {
        const link = document.getElementById('bc-ulke-link');
        link.textContent = ulkeEntity.ad;
        link.href        = `./ulke.html?id=${il.ulkeId}`;
      }
    }

    // İlçeler listesi
    const liste          = document.getElementById('ilce-listesi');
    const ilcelerEntities = await container.ilce.getByIlId().execute(ilId);
    const ilceler        = ilcelerEntities.map(e => ({
      id: e.id, ad: e.ad, fotograf: e.fotograf,
    }));

    if (!ilceler.length) {
      liste.innerHTML = `<div class="empty-state"><div class="owl-icon">🦉</div><p>Henüz ilçe eklenmemiş.</p></div>`;
      return;
    }

    ilceler.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));

    liste.innerHTML = '';
    ilceler.forEach(ilce => {
      const a = document.createElement('a');
      a.href = `./ilce.html?id=${encodeURIComponent(ilce.id)}`;
      a.className = 'story-card';

      const ring = document.createElement('div');
      ring.className = 'story-ring';
      const inner = document.createElement('div');
      inner.className = 'story-inner';
      if (ilce.fotograf) {
        const img = document.createElement('img');
        img.src = DOMPurify.sanitize(ilce.fotograf);
        img.alt = ilce.ad;
        img.loading = 'lazy';
        inner.appendChild(img);
      } else { inner.textContent = '📍'; }
      ring.appendChild(inner);

      const nameEl = document.createElement('span');
      nameEl.className = 'story-name';
      nameEl.textContent = ilce.ad;

      a.appendChild(ring);
      a.appendChild(nameEl);
      liste.appendChild(a);
    });

  } catch (err) {
    console.error('İl sayfası yüklenemedi:', err);
    document.getElementById('ilce-listesi').innerHTML =
      `<div class="empty-state"><div class="owl-icon">🦉</div><p>Bir hata oluştu. Lütfen sayfayı yenileyin.</p></div>`;
  }
}

function metaAyarla(name, content) {
  let el = document.querySelector(`meta[name="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
  el.content = content;
}

function ogAyarla(property, content) {
  let el = document.querySelector(`meta[property="${property}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute('property', property); document.head.appendChild(el); }
  el.content = content;
}

yukle();
