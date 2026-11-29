/**
 * pages/il.js — il.html sayfa mantığı
 * Clean Architecture: direkt Container kullanır
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { initTheme } from '../theme.js';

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

    // Meta
    _metaAyarla('description', `${il.ad} ilçeleri gezilecek yerler rehberi. Gezginbirbaykus ile ${il.ad} ilçelerini keşfet.`);
    _ogAyarla('og:title',       `${il.ad} İlçeleri | Gezginbirbaykus`);
    _ogAyarla('og:description', `${il.ad} ilçeleri gezilecek yerler rehberi.`);
    if (il.kapakFotograf || il.fotograf) {
      _ogAyarla('og:image', il.kapakFotograf || il.fotograf);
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

    liste.innerHTML = ilceler.map(ilce => `
      <a href="./ilce.html?id=${ilce.id}" class="story-card">
        <div class="story-ring">
          <div class="story-inner">
            ${ilce.fotograf ? `<img src="${ilce.fotograf}" alt="${ilce.ad}" loading="lazy" />` : '📍'}
          </div>
        </div>
        <span class="story-name">${ilce.ad}</span>
      </a>`).join('');

  } catch (err) {
    console.error('İl sayfası yüklenemedi:', err);
    document.getElementById('ilce-listesi').innerHTML =
      `<div class="empty-state"><div class="owl-icon">🦉</div><p>Bir hata oluştu. Lütfen sayfayı yenileyin.</p></div>`;
  }
}

function _metaAyarla(name, content) {
  let el = document.querySelector(`meta[name="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
  el.content = content;
}

function _ogAyarla(property, content) {
  let el = document.querySelector(`meta[property="${property}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute('property', property); document.head.appendChild(el); }
  el.content = content;
}

yukle();
