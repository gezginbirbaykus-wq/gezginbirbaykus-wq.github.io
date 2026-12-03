/**
 * pages/ulke.js — ulke.html sayfa mantığı
 * Clean Architecture: direkt Container kullanır
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { initTheme } from '../theme.js';
import DOMPurify from 'https://cdn.jsdelivr.net/npm/dompurify@3.1.6/dist/purify.es.mjs';
import { metaAyarla, ogAyarla, canonicalAyarla } from '../utils/meta.js';

initTheme();

const container = getContainer();
const params  = new URLSearchParams(window.location.search);
const ulkeId  = params.get('id');

async function yukle() {
  if (!ulkeId) { window.location.href = './index.html'; return; }

  try {
    const ulkeEntity = await container.ulke.getById().execute(ulkeId);
    if (!ulkeEntity) { window.location.href = './index.html'; return; }

    const ulke = {
      id:       ulkeEntity.id,
      ad:       ulkeEntity.ad,
      fotograf: ulkeEntity.fotograf,
      aciklama: ulkeEntity.aciklama,
    };

    document.title = `${ulke.ad} Gezilecek Yerler | Gezginbirbaykus`;
    document.getElementById('bc-ulke').textContent = ulke.ad;

    // Canonical güncelle
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = `https://gezginbirbaykus-wq.github.io/ulke.html?id=${ulkeId}`;
    ogAyarla('og:url', `https://gezginbirbaykus-wq.github.io/ulke.html?id=${ulkeId}`);

    // Meta description
    metaAyarla('description', `${ulke.ad} illeri ve ilçeleri gezilecek yerler rehberi. Gezginbirbaykus ile keşfet.`);

    // OG etiketleri
    ogAyarla('og:title',       `${ulke.ad} Gezilecek Yerler | Gezginbirbaykus`);
    ogAyarla('og:description', `${ulke.ad} illeri ve ilçeleri gezilecek yerler rehberi.`);
    if (ulke.fotograf) ogAyarla('og:image', ulke.fotograf);

    // Hero — fotoğraf varsa göster
    document.getElementById('ulke-ad-yedek').textContent       = ulke.ad;
    document.getElementById('ulke-aciklama-yedek').textContent = ulke.aciklama || '';
    document.getElementById('ulke-hero').style.display         = '';
    document.getElementById('iller-baslik').textContent        = `${ulke.ad} — İller`;
    if (ulke.fotograf) {
      const kapakImg = document.getElementById('ulke-kapak-foto');
      if (kapakImg) { kapakImg.src = ulke.fotograf; kapakImg.alt = ulke.ad; }
      document.getElementById('ulke-kapak-hero').style.display   = '';
      document.getElementById('ulke-hero-no-foto').style.display = 'none';
    } else {
      document.getElementById('ulke-kapak-hero').style.display   = 'none';
      document.getElementById('ulke-hero-no-foto').style.display = '';
    }

    // İller listesi
    const liste         = document.getElementById('il-listesi');
    const illerEntities = await container.il.getByUlkeId().execute(ulkeId);
    const iller         = illerEntities.map(e => ({
      id: e.id, ad: e.ad, fotograf: e.fotograf, plaka: e.plaka,
    }));

    if (!iller.length) {
      liste.innerHTML = `<div class="empty-state"><div class="owl-icon">🦉</div><p>Henüz il eklenmemiş.</p></div>`;
      return;
    }

    iller.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'));

    liste.innerHTML = '';
    iller.forEach(il => {
      const a = document.createElement('a');
      a.href = `./il.html?id=${encodeURIComponent(il.id)}`;
      a.className = 'story-card';

      const ring = document.createElement('div');
      ring.className = 'story-ring';
      const inner = document.createElement('div');
      inner.className = 'story-inner';
      if (il.fotograf) {
        const img = document.createElement('img');
        img.src = DOMPurify.sanitize(il.fotograf);
        img.alt = il.ad;
        img.loading = 'lazy';
        inner.appendChild(img);
      } else { inner.textContent = '🏙️'; }
      ring.appendChild(inner);

      const nameEl = document.createElement('span');
      nameEl.className = 'story-name';
      nameEl.textContent = il.ad;

      a.appendChild(ring);
      a.appendChild(nameEl);

      if (il.plaka) {
        const plakaEl = document.createElement('span');
        plakaEl.className = 'story-plaka';
        plakaEl.textContent = il.plaka;
        a.appendChild(plakaEl);
      }
      liste.appendChild(a);
    });

  } catch (err) {
    console.error('Ülke sayfası yüklenemedi:', err);
    document.getElementById('il-listesi').innerHTML =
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
