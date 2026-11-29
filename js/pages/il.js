/**
 * pages/il.js — il.html sayfa mantığı
 * 
 * REFACTORED: Clean Architecture - Container kullanıyor
 */
import { getContainer } from '../infrastructure/DIContainer.js';
import { initTheme } from '../theme.js';

initTheme();

const container = getContainer();
const params = new URLSearchParams(window.location.search);
const ilId   = params.get('id');

async function yukle() {
  if (!ilId) { window.location.href = './index.html'; return; }

  // Use Case ile il getir
  const ilEntity = await container.il.getById().execute(ilId);
  if (!ilEntity) { window.location.href = './index.html'; return; }

  // Entity'yi plain object'e çevir
  const il = {
    id: ilEntity.id,
    ad: ilEntity.ad,
    ulkeId: ilEntity.ulkeId,
    plaka: ilEntity.plaka,
    fotograf: ilEntity.fotograf,
    kapakFotograf: ilEntity.kapakFotograf
  };

  document.title = `${il.ad} İlçeleri | Gezginbirbaykus`;
  document.getElementById('bc-il').textContent = il.ad;

  // Hero
  if (il.kapakFotograf) {
    document.getElementById('il-kapak-foto').src = il.kapakFotograf;
    document.getElementById('il-ad').textContent = il.ad;
    document.getElementById('il-aciklama').textContent = il.plaka ? `Plaka: ${il.plaka}` : '';
    document.getElementById('il-kapak-hero').style.display   = '';
    document.getElementById('il-hero-no-foto').style.display = 'none';
  } else {
    document.getElementById('il-ad-yedek').textContent         = il.ad;
    document.getElementById('il-aciklama-yedek').textContent   = il.plaka ? `Plaka: ${il.plaka}` : '';
    document.getElementById('il-kapak-hero').style.display     = 'none';
    document.getElementById('il-hero-no-foto').style.display   = '';
  }
  document.getElementById('il-hero').style.display = '';
  document.getElementById('ilceler-baslik').textContent = `${il.ad} — İlçeler`;

  // Meta
  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement('meta');
    metaDesc.name = 'description';
    document.head.appendChild(metaDesc);
  }
  metaDesc.content = `${il.ad} ilçeleri gezilecek yerler rehberi. Gezginbirbaykus ile ${il.ad} ilçelerini keşfet.`;

  // Ülke breadcrumb - Use Case ile getir
  if (il.ulkeId) {
    const ulkeEntity = await container.ulke.getById().execute(il.ulkeId);
    if (ulkeEntity) {
      const link = document.getElementById('bc-ulke-link');
      link.textContent = ulkeEntity.ad;
      link.href        = `./ulke.html?id=${il.ulkeId}`;
    }
  }

  // İlçeler listesi - Use Case ile getir
  const liste  = document.getElementById('ilce-listesi');
  const ilcelerEntities = await container.ilce.getByIlId().execute(ilId);

  // Entity'leri plain object'e çevir
  const ilceler = ilcelerEntities.map(e => ({
    id: e.id,
    ad: e.ad,
    fotograf: e.fotograf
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
          ${ilce.fotograf ? `<img src="${ilce.fotograf}" alt="${ilce.ad}" />` : '📍'}
        </div>
      </div>
      <span class="story-name">${ilce.ad}</span>
    </a>`).join('');
}

yukle();
