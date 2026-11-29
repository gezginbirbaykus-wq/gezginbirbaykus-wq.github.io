/**
 * pages/ulke.js — ulke.html sayfa mantığı
 * Clean Architecture: direkt Container kullanır
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { initTheme } from '../theme.js';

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

    // Meta description
    _metaAyarla('description', `${ulke.ad} illeri ve ilçeleri gezilecek yerler rehberi. Gezginbirbaykus ile keşfet.`);

    // OG etiketleri
    _ogAyarla('og:title',       `${ulke.ad} Gezilecek Yerler | Gezginbirbaykus`);
    _ogAyarla('og:description', `${ulke.ad} illeri ve ilçeleri gezilecek yerler rehberi.`);
    if (ulke.fotograf) _ogAyarla('og:image', ulke.fotograf);

    // Hero
    document.getElementById('ulke-ad-yedek').textContent       = ulke.ad;
    document.getElementById('ulke-aciklama-yedek').textContent = ulke.aciklama || '';
    document.getElementById('ulke-kapak-hero').style.display   = 'none';
    document.getElementById('ulke-hero-no-foto').style.display = '';
    document.getElementById('ulke-hero').style.display         = '';
    document.getElementById('iller-baslik').textContent        = `${ulke.ad} — İller`;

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

    liste.innerHTML = iller.map(il => `
      <a href="./il.html?id=${il.id}" class="story-card">
        <div class="story-ring">
          <div class="story-inner">
            ${il.fotograf ? `<img src="${il.fotograf}" alt="${il.ad}" loading="lazy" />` : '🏙️'}
          </div>
        </div>
        <span class="story-name">${il.ad}</span>
        ${il.plaka ? `<span class="story-plaka">${il.plaka}</span>` : ''}
      </a>`).join('');

  } catch (err) {
    console.error('Ülke sayfası yüklenemedi:', err);
    document.getElementById('il-listesi').innerHTML =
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
