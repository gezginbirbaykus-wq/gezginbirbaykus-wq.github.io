/**
 * pages/ulke.js — ulke.html sayfa mantığı
 * 
 * REFACTORED: Clean Architecture - Container kullanıyor
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { initTheme } from '../theme.js';

initTheme();

const container = getContainer();
const params = new URLSearchParams(window.location.search);
const ulkeId = params.get('id');

async function yukle() {
  if (!ulkeId) { window.location.href = './index.html'; return; }

  // Use Case ile ülke getir
  const ulkeEntity = await container.ulke.getById().execute(ulkeId);
  if (!ulkeEntity) { window.location.href = './index.html'; return; }

  // Entity'yi plain object'e çevir
  const ulke = {
    id:       ulkeEntity.id,
    ad:       ulkeEntity.ad,
    fotograf: ulkeEntity.fotograf,
    aciklama: ulkeEntity.aciklama,
  };

  document.title = `${ulke.ad} Gezilecek Yerler | Gezginbirbaykus`;
  document.getElementById('bc-ulke').textContent = ulke.ad;

  // Hero — ülkelerin kapak fotoğrafı yoktur, story fotoğrafı kullanılır
  document.getElementById('ulke-ad-yedek').textContent         = ulke.ad;
  document.getElementById('ulke-aciklama-yedek').textContent   = ulke.aciklama || '';
  document.getElementById('ulke-kapak-hero').style.display     = 'none';
  document.getElementById('ulke-hero-no-foto').style.display   = '';
  document.getElementById('ulke-hero').style.display = '';
  document.getElementById('iller-baslik').textContent = `${ulke.ad} — İller`;

  // Meta
  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement('meta');
    metaDesc.name = 'description';
    document.head.appendChild(metaDesc);
  }
  metaDesc.content = `${ulke.ad} illeri ve ilçeleri gezilecek yerler rehberi. Gezginbirbaykus ile keşfet.`;

  // İller listesi - Use Case ile getir
  const liste = document.getElementById('il-listesi');
  const illerEntities = await container.il.getByUlkeId().execute(ulkeId);
  
  // Entity'leri plain object'e çevir
  const iller = illerEntities.map(e => ({
    id: e.id,
    ad: e.ad,
    fotograf: e.fotograf,
    plaka: e.plaka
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
          ${il.fotograf ? `<img src="${il.fotograf}" alt="${il.ad}" />` : '🏙️'}
        </div>
      </div>
      <span class="story-name">${il.ad}</span>
      ${il.plaka ? `<span class="story-plaka">${il.plaka}</span>` : ''}
    </a>`).join('');
}

yukle();
